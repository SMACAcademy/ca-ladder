import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GENERIC_PATTERNS,
  auditPaths,
  denylistRequired,
  listAuditFiles,
  loadDenylist,
} from '../../../scripts/audit-originality';

let root: string;

function put(rel: string, content: string): string {
  const full = join(root, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
  return rel;
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'audit-test-'));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('auditPaths', () => {
  it('audit flags a generic source phrase in a fixture file without printing it', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const file = put('src/content/sample.ts', "export const t = 'Work out the figure as given in the textbook';\n");
    const findings = auditPaths([file], [], { root });
    expect(findings).toEqual([{ file, category: 'generic' }]);
    expect(JSON.stringify(findings)).not.toContain('as given in');
    expect(log).not.toHaveBeenCalled();
    expect(err).not.toHaveBeenCalled();
  });

  it('audit flags a denylisted word from env', () => {
    vi.stubEnv('ORIGINALITY_DENYLIST', 'Zorblax Press\n\nquuxington');
    const denylist = loadDenylist(root);
    expect(denylist).toEqual(['Zorblax Press', 'quuxington']);
    const file = put('docs/notes.md', 'Adapted from the  ZORBLAX\n   press edition.\n');
    const other = put('docs/clean.md', 'Nothing to see here.\n');
    const findings = auditPaths([file, other], denylist, { root });
    expect(findings).toEqual([{ file, category: 'denylist' }]);
    expect(JSON.stringify(findings)).not.toContain('Zorblax');
  });

  it('flags a denylisted term in a file name', () => {
    const file = put('docs/quuxington-summary.md', 'Plain text.\n');
    expect(auditPaths([file], ['quuxington'], { root })).toEqual([{ file, category: 'filename' }]);
  });

  it('applies generic patterns only to learner-facing locations', () => {
    const inDocs = put('docs/plan.md', 'Refer to the book for the table on page 12.\n');
    const inApp = put('app/page.tsx', "export default () => 'See page 12';\n");
    const inPublic = put('public/data.json', '{"note":"the author says so"}\n');
    const findings = auditPaths([inDocs, inApp, inPublic], [], { root });
    expect(findings).toEqual([
      { file: inApp, category: 'generic' },
      { file: inPublic, category: 'generic' },
    ]);
  });

  it('catches slugged names for generic phrases and denylist terms', () => {
    const slugs = [
      'docs/the-author-notes.md',
      'docs/page_12.txt',
      'docs/study_material.md',
      'docs/zorblax-press.md',
      'docs/ZorblaxPress.md',
      'docs/zorblax_press.md',
      'docs/zorblax.press.md',
    ];
    for (const rel of slugs) put(rel, 'Plain text.\n');
    const findings = auditPaths(slugs, ['Zorblax Press'], { root });
    expect(findings).toEqual(slugs.map((file) => ({ file, category: 'filename' })));
  });

  it('does not flag ordinary names', () => {
    const files = ['src/app/page.tsx', 'docs/plans/phase-1-foundation.md', 'tests/unit/content/A09.test.ts'];
    for (const rel of files) put(rel, 'Plain text.\n');
    expect(auditPaths(files, ['Zorblax Press'], { root })).toEqual([]);
  });

  it('honours explicit generic globs', () => {
    const file = put('lib/x.ts', "const a = 'the book';\n");
    expect(auditPaths([file], [], { root })).toEqual([]);
    expect(auditPaths([file], [], { root, genericGlobs: ['lib/**'] })).toEqual([{ file, category: 'generic' }]);
  });

  it('skips binary files for content but still checks their names', () => {
    const rel = 'public/icon.png';
    mkdirSync(join(root, 'public'), { recursive: true });
    writeFileSync(join(root, rel), Buffer.from([0x89, 0x50, 0x00, 0x74, 0x68, 0x65, 0x20, 0x62, 0x6f, 0x6f, 0x6b]));
    expect(auditPaths([rel], ['the book'], { root })).toEqual([]);
  });

  it('reports each file and category once', () => {
    const file = put('src/a.ts', "'the book' 'the author' 'ISBN'\n");
    expect(auditPaths([file], [], { root })).toEqual([{ file, category: 'generic' }]);
  });

  it('reports a clean tree with no findings', () => {
    const file = put('src/clean.ts', "export const ok = 'Straight-line depreciation';\n");
    expect(auditPaths([file], ['quuxington'], { root })).toEqual([]);
  });
});

describe('loadDenylist', () => {
  it('reads .audit/denylist.txt, ignoring blanks and comments', () => {
    vi.stubEnv('ORIGINALITY_DENYLIST', '');
    put('.audit/denylist.txt', '# comment\nalpha term\n\n  beta  \n');
    expect(loadDenylist(root)).toEqual(['alpha term', 'beta']);
  });

  it('returns an empty list when nothing is configured', () => {
    vi.stubEnv('ORIGINALITY_DENYLIST', '');
    expect(loadDenylist(root)).toEqual([]);
  });
});

describe('GENERIC_PATTERNS', () => {
  it('matches the source-reference phrases', () => {
    const samples = [
      'the book',
      'The Author',
      'as given in',
      'page 7',
      'ISBN',
      'publisher',
      'study material',
      'reference material',
      'refer material',
    ];
    for (const s of samples) expect(GENERIC_PATTERNS.some((p) => p.test(s)), s).toBe(true);
  });

  it('allows the accounting term "book value"', () => {
    for (const s of ['the book value', 'The book\nvalue falls', 'the book values']) {
      expect(GENERIC_PATTERNS.some((p) => p.test(s)), s).toBe(false);
    }
  });

  it('allows the accounting term "book of original entry"', () => {
    for (const s of ['the book of original entry', 'The book\nof original entry']) {
      expect(GENERIC_PATTERNS.some((p) => p.test(s)), s).toBe(false);
    }
    expect(GENERIC_PATTERNS.some((p) => p.test('the book of rules')), 'the book of rules').toBe(true);
  });
});

describe('denylistRequired', () => {
  it('is true for --require-denylist or CI=true only', () => {
    expect(denylistRequired([], {})).toBe(false);
    expect(denylistRequired(['--require-denylist'], {})).toBe(true);
    expect(denylistRequired([], { CI: 'true' })).toBe(true);
    expect(denylistRequired([], { CI: 'false' })).toBe(false);
  });
});

const SCRIPT = fileURLToPath(new URL('../../../scripts/audit-originality.ts', import.meta.url));
const TSX = fileURLToPath(new URL('../../../node_modules/tsx/dist/cli.mjs', import.meta.url));

function git(args: string[]): void {
  execFileSync('git', args, { cwd: root, stdio: 'ignore' });
}

/** A fresh git repository in the temp dir. */
function initRepo(): void {
  git(['init', '-q']);
}

interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runCli(env: Record<string, string>, args: string[] = []): CliResult {
  const base: NodeJS.ProcessEnv = { ...process.env };
  delete base.CI;
  delete base.ORIGINALITY_DENYLIST;
  const r = spawnSync(process.execPath, [TSX, SCRIPT, ...args], {
    cwd: root,
    env: { ...base, ...env },
    encoding: 'utf8',
  });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

describe('listAuditFiles and the command line', () => {
  it('lists tracked and untracked-not-ignored files but never ignored ones', () => {
    initRepo();
    put('.gitignore', 'BookRef/\n');
    put('BookRef/notes.md', 'quuxington\n');
    put('docs/tracked.md', 'quuxington\n');
    put('docs/untracked.md', 'quuxington\n');
    git(['add', '.gitignore', 'docs/tracked.md']);
    expect(listAuditFiles(root).sort()).toEqual(['.gitignore', 'docs/tracked.md', 'docs/untracked.md']);
  });

  it('exits 1 with only path and category in the output', () => {
    initRepo();
    put('.gitignore', 'BookRef/\n');
    put('BookRef/notes.md', 'quuxington\n');
    put('docs/tracked.md', 'quuxington\n');
    put('docs/untracked.md', 'quuxington\n');
    put('docs/clean.md', 'Nothing here.\n');
    git(['add', '.gitignore', 'docs/tracked.md', 'docs/clean.md']);
    const r = runCli({ ORIGINALITY_DENYLIST: 'quuxington' });
    expect(r.status).toBe(1);
    expect(r.stdout.split('\n').filter((l) => l.includes('\t')).sort()).toEqual([
      'denylist\tdocs/tracked.md',
      'denylist\tdocs/untracked.md',
    ]);
    expect(r.stdout).toContain('4 file(s) checked, 2 finding(s)');
    expect(r.stdout + r.stderr).not.toContain('quuxington');
    expect(r.stdout + r.stderr).not.toContain('BookRef');
  });

  it('exits 0 on a clean repository', () => {
    initRepo();
    put('docs/clean.md', 'Nothing here.\n');
    const r = runCli({ ORIGINALITY_DENYLIST: 'quuxington' });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('1 file(s) checked, 0 finding(s)');
  });

  it('fails when there are no files to audit', () => {
    initRepo();
    const r = runCli({ ORIGINALITY_DENYLIST: 'quuxington' });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('no files to audit');
  });

  it('warns about an empty denylist and carries on, unless it is required', () => {
    initRepo();
    put('docs/clean.md', 'Nothing here.\n');
    const warned = runCli({});
    expect(warned.status).toBe(0);
    expect(warned.stderr).toContain('denylist is empty');

    const flagged = runCli({}, ['--require-denylist']);
    expect(flagged.status).toBe(1);
    expect(flagged.stderr).toContain('denylist is empty but is required');

    const ci = runCli({ CI: 'true' });
    expect(ci.status).toBe(1);
    expect(ci.stderr).toContain('denylist is empty but is required');
  });
});
