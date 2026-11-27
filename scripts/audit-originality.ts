/**
 * Originality audit: keeps study-book identities and source phrases out of the repository.
 *
 * - Denylist terms (book, author and publisher names) are checked against the content and the
 *   path of every tracked file. The list comes from env ORIGINALITY_DENYLIST (newline separated)
 *   or the gitignored file .audit/denylist.txt (one term per line; blank lines and lines starting
 *   with # are ignored). Matching is case-insensitive after collapsing whitespace.
 * - GENERIC_PATTERNS are checked against the content of learner-facing code and assets
 *   (src/**, app/**, public/**) and against every tracked file name.
 *
 * Findings carry only the file path and a category, never the matched text. Exit code 1 on any
 * finding. Run with `npm run audit:originality`.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const GENERIC_PATTERNS: RegExp[] = [
  // "the book value" and "the book of original entry" are accounting terms, not references to a study book.
  /\bthe book\b(?!\s+values?\b|\s+of\s+original\s+entry\b)/i,
  /\bthe author\b/i,
  /\bas given in\b/i,
  /\bpage\s+\d+/i,
  /\bISBN\b/,
  /\bpublisher\b/i,
  /study material\b/i,
  /\brefer(?:ence)? material\b/i,
];

/** Where GENERIC_PATTERNS apply to file content. */
export const DEFAULT_GENERIC_GLOBS = ['src/**', 'app/**', 'public/**'];

/**
 * Font licences shipped word for word (the OFL says "the Author(s)"): skipped by GENERIC_PATTERNS
 * only; the denylist still applies to them.
 */
export const LICENCE_FILES = /(^|\/)OFL\.txt$/;

export type AuditCategory = 'denylist' | 'generic' | 'filename';
export interface AuditFinding {
  file: string;
  category: AuditCategory;
}

const BINARY_EXTENSIONS = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|eot|pdf|zip|gz|mp3|mp4|wasm)$/i;

const collapse = (s: string): string => s.replace(/\s+/g, ' ').trim().toLowerCase();

const parseDenylist = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));

/** Denylist terms from env ORIGINALITY_DENYLIST when set, otherwise from `<root>/.audit/denylist.txt`. */
export function loadDenylist(root: string = process.cwd()): string[] {
  const fromEnv = parseDenylist(process.env.ORIGINALITY_DENYLIST ?? '');
  if (fromEnv.length > 0) return fromEnv;
  const file = join(root, '.audit', 'denylist.txt');
  return existsSync(file) ? parseDenylist(readFileSync(file, 'utf8')) : [];
}

/** Converts a glob made of literal segments, `*` and `**` into a RegExp over posix paths. */
function globToRegExp(glob: string): RegExp {
  let source = '';
  for (let i = 0; i < glob.length; i++) {
    const ch = glob.charAt(i);
    if (ch === '*') {
      if (glob.charAt(i + 1) === '*') {
        source += '.*';
        i++;
        if (glob.charAt(i + 1) === '/') i++;
      } else {
        source += '[^/]*';
      }
    } else {
      source += ch.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`^${source}$`);
}

const SEPARATORS = /[-_./\s]+/g;

/**
 * Checks a file path in three forms so slugs cannot slip through: as written, with separators
 * (- _ . /) turned into spaces (matches the-author-notes and page_12), and with all separators
 * removed (matches ZorblaxPress and zorblax_press against a denylist term with its spaces removed).
 * Generic patterns use the first two forms; denylist terms use all three.
 */
function pathMatches(file: string, terms: string[]): boolean {
  const spaced = file.replace(/[-_./]+/g, ' ');
  if (GENERIC_PATTERNS.some((p) => p.test(file) || p.test(spaced))) return true;
  const forms = [collapse(file), collapse(spaced)];
  if (terms.some((t) => forms.some((f) => f.includes(t)))) return true;
  const stripped = file.toLowerCase().replace(SEPARATORS, '');
  return terms.some((t) => t.replace(SEPARATORS, '') !== '' && stripped.includes(t.replace(SEPARATORS, '')));
}

export interface AuditOptions {
  /** Directory the file paths are relative to (default: the current directory). */
  root?: string;
  /** Globs of files whose content is checked against GENERIC_PATTERNS (default: src, app, public). */
  genericGlobs?: string[];
}

/**
 * Audit `files` (paths relative to `opts.root`, posix separators). Returns at most one finding per
 * file and category, in input order. The matched text is never returned or printed.
 */
export function auditPaths(files: string[], denylist: string[], opts: AuditOptions = {}): AuditFinding[] {
  const root = opts.root ?? process.cwd();
  const terms = denylist.map(collapse).filter((t) => t !== '');
  const genericScope = (opts.genericGlobs ?? DEFAULT_GENERIC_GLOBS).map(globToRegExp);
  const findings: AuditFinding[] = [];

  for (const file of files) {
    if (pathMatches(file, terms)) findings.push({ file, category: 'filename' });
    if (BINARY_EXTENSIONS.test(file)) continue;
    const full = resolve(root, file);
    if (!existsSync(full)) continue;
    const buffer = readFileSync(full);
    if (buffer.subarray(0, 8000).includes(0)) continue; // binary content
    const text = buffer.toString('utf8');

    if (terms.length > 0) {
      const normalised = collapse(text);
      if (terms.some((t) => normalised.includes(t))) findings.push({ file, category: 'denylist' });
    }
    if (!LICENCE_FILES.test(file) && genericScope.some((g) => g.test(file)) && GENERIC_PATTERNS.some((p) => p.test(text))) {
      findings.push({ file, category: 'generic' });
    }
  }
  return findings;
}

/** Tracked files plus untracked files that are not ignored, so new files are audited before commit. */
export function listAuditFiles(root: string): string[] {
  const out = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return [...new Set(out.split('\0').filter((f) => f !== ''))].filter((f) => existsSync(join(root, f)));
}

const invokedDirectly =
  process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

/**
 * True when an empty denylist must fail the audit: --require-denylist, or CI=true. --denylist-optional
 * (the run inside `npm run check`) never requires it, so CI's own audit step stays the required run.
 */
export function denylistRequired(argv: string[], env: Record<string, string | undefined>): boolean {
  if (argv.includes('--denylist-optional')) return false;
  return argv.includes('--require-denylist') || env.CI === 'true';
}

if (invokedDirectly) {
  const root = process.cwd();
  const denylist = loadDenylist(root);
  if (denylist.length === 0) {
    if (denylistRequired(process.argv.slice(2), process.env)) {
      console.error('Error: the denylist is empty but is required (set ORIGINALITY_DENYLIST or create .audit/denylist.txt).');
      process.exit(1);
    }
    console.warn(
      'Warning: the denylist is empty (set ORIGINALITY_DENYLIST or create .audit/denylist.txt); running generic checks only.',
    );
  }
  let files: string[] = [];
  try {
    files = listAuditFiles(root);
  } catch {
    console.error('Error: could not list the repository files with git.');
    process.exit(1);
  }
  if (files.length === 0) {
    console.error('Error: no files to audit; run the audit from the repository root.');
    process.exit(1);
  }
  const findings = auditPaths(files, denylist, { root });
  for (const f of findings) console.log(`${f.category}\t${f.file}`);
  console.log(`Originality audit: ${files.length} file(s) checked, ${findings.length} finding(s).`);
  if (findings.length > 0) process.exitCode = 1;
}
