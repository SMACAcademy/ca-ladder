/**
 * Generates src/generated/outline.json, src/generated/catalogue.ts and one module per topic in
 * src/generated/topics/ from the topic packs under src/content/<course>/<topic>.pack.ts and the
 * template files under src/generators/<course>/<topic>.ts.
 *
 * Run with `npm run catalogue`. Output is deterministic (no clock, stable ordering, LF line
 * endings) so regenerating on a merge never conflicts for no reason.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { OUTLINE_FILE, TOPIC_MARKER_PREFIX } from './build-sw.mjs';
import { packOutline } from '../src/content/outlineWire';
import { COURSES, COURSE_ORDER } from '../src/content/pack';
import { validatePack } from '../src/content/schema';
import type { CourseId, GeneratedOutline, TopicPack } from '../src/content/types';
import type { Template } from '../src/generators/api';

const PACK_FILE = /^[A-Z]\d{2}\.pack\.ts$/;
const GENERATOR_FILE = /^[A-Z]\d{2}\.ts$/;
/** Folder of the generated topic modules, inside the output folder. */
const TOPICS_DIR = 'topics';

interface LoadedTopic {
  pack: TopicPack;
  packFile: string;
  /** Absolute path of the generator file, when there is one. */
  generatorFile: string | undefined;
  templates: Template[];
}

const posix = (p: string): string => p.split(sep).join('/');

/** Files in `<rootDir>/<dir>/<course>/` whose name matches `pattern`, sorted by name. */
function listFiles(rootDir: string, dir: string, course: CourseId, pattern: RegExp): string[] {
  const folder = join(rootDir, dir, course);
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true })
    .filter((e) => e.isFile() && pattern.test(e.name))
    .map((e) => join(folder, e.name))
    .sort();
}

async function loadModule(file: string): Promise<Record<string, unknown>> {
  return (await import(pathToFileURL(file).href)) as Record<string, unknown>;
}

function isTemplateLike(t: unknown): t is Template {
  if (typeof t !== 'object' || t === null) return false;
  const o = t as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.topicId === 'string' &&
    typeof o.generate === 'function' &&
    typeof o.verify === 'function'
  );
}

/** Import import-path text for `file` as seen from `fromDir`: relative, POSIX, no extension. */
function importPath(fromDir: string, file: string): string {
  const noExt = file.replace(/\.ts$/, '');
  const rel = relative(fromDir, noExt);
  if (isAbsolute(rel)) return posix(rel); // different drive: no relative path exists
  const p = posix(rel);
  return p.startsWith('.') ? p : `./${p}`;
}

function sortKey(a: LoadedTopic, b: LoadedTopic): number {
  const course = COURSE_ORDER.indexOf(a.pack.topic.courseId) - COURSE_ORDER.indexOf(b.pack.topic.courseId);
  if (course !== 0) return course;
  if (a.pack.topic.order !== b.pack.topic.order) return a.pack.topic.order - b.pack.topic.order;
  return a.pack.topic.id < b.pack.topic.id ? -1 : a.pack.topic.id > b.pack.topic.id ? 1 : 0;
}

async function loadTopics(rootDir: string, errors: string[]): Promise<LoadedTopic[]> {
  const shown = (file: string) => posix(relative(rootDir, file));
  const topics: LoadedTopic[] = [];
  const generators = new Map<string, string>(); // topic id -> file
  const packIds = new Set<string>();

  for (const course of COURSE_ORDER) {
    for (const file of listFiles(rootDir, 'src/generators', course, GENERATOR_FILE)) {
      const id = file.slice(file.lastIndexOf(sep) + 1, -'.ts'.length);
      if (!id.startsWith(course)) {
        errors.push(`${shown(file)}: file name must start with its folder's course id '${course}'`);
        continue;
      }
      generators.set(id, file);
    }
  }

  for (const course of COURSE_ORDER) {
    for (const file of listFiles(rootDir, 'src/content', course, PACK_FILE)) {
      const fileId = file.slice(file.lastIndexOf(sep) + 1, -'.pack.ts'.length);
      const where = shown(file);
      if (!fileId.startsWith(course)) {
        errors.push(`${where}: file name must start with its folder's course id '${course}'`);
        continue;
      }
      let exported: unknown;
      let packModule: Record<string, unknown>;
      try {
        packModule = await loadModule(file);
        exported = packModule.pack;
      } catch (e) {
        errors.push(`${where}: could not be imported: ${e instanceof Error ? e.message : String(e)}`);
        continue;
      }
      const result = validatePack(exported);
      if (!result.ok) {
        errors.push(...result.errors.map((m) => `${where}: ${m}`));
        continue;
      }
      const { pack } = result;
      if (pack.topic.id !== fileId) {
        errors.push(`${where}: topic.id '${pack.topic.id}' does not match the file name '${fileId}'`);
        continue;
      }
      if (pack.topic.courseId !== course) {
        errors.push(`${where}: topic.courseId '${pack.topic.courseId}' does not match the folder '${course}'`);
        continue;
      }
      packIds.add(fileId);

      // A topic written with defineGuide (src/content/guide.ts) exports its templates beside its pack.
      const generatorFile = generators.get(fileId) ?? (packModule.templates === undefined ? undefined : file);
      let templates: Template[] = [];
      if (generatorFile !== undefined) {
        const at = shown(generatorFile);
        let exportedTemplates: unknown;
        try {
          exportedTemplates = (await loadModule(generatorFile)).templates;
        } catch (e) {
          errors.push(`${at}: could not be imported: ${e instanceof Error ? e.message : String(e)}`);
          continue;
        }
        if (!Array.isArray(exportedTemplates) || !exportedTemplates.every(isTemplateLike)) {
          errors.push(`${at}: must export 'templates', an array of templates`);
          continue;
        }
        templates = exportedTemplates;
        const before = errors.length;
        checkTemplates(pack, templates, at, errors);
        if (errors.length > before) continue;
      } else {
        checkTemplates(pack, templates, where, errors);
      }
      topics.push({ pack, packFile: file, generatorFile, templates });
    }
  }

  for (const [id, file] of generators) {
    if (!packIds.has(id) && !errors.some((e) => e.startsWith(`${shown(file)}:`))) {
      errors.push(`${shown(file)}: no pack found for topic '${id}' (expected ${id}.pack.ts)`);
    }
  }
  return topics.sort(sortKey);
}

/** Template ids, ownership, and the template ids that ladder levels name. */
function checkTemplates(pack: TopicPack, templates: Template[], at: string, errors: string[]): void {
  const topicId = pack.topic.id;
  const ids = new Set<string>();
  templates.forEach((t, i) => {
    if (!t.id.startsWith(`${topicId}.`)) errors.push(`${at}: templates[${i}].id: '${t.id}' must start with '${topicId}.'`);
    if (t.topicId !== topicId) errors.push(`${at}: templates[${i}].topicId: '${t.topicId}' must be '${topicId}'`);
    if (ids.has(t.id)) errors.push(`${at}: templates[${i}].id: duplicate template id '${t.id}'`);
    ids.add(t.id);
  });
  pack.ladder.forEach((level, i) => {
    level.source.templateIds?.forEach((id, j) => {
      if (!ids.has(id)) {
        errors.push(`${at}: ladder[${i}].source.templateIds[${j}]: unknown template '${id}'`);
      }
    });
  });
}

function buildOutline(topics: LoadedTopic[]): GeneratedOutline {
  const courses: GeneratedOutline['courses'] = COURSES.map(({ id, title }) => {
    const mine = topics.filter((t) => t.pack.topic.courseId === id);
    const unitOrder = new Map<string, number>(); // unit id -> smallest topic order
    for (const t of mine) {
      const { unitId, order } = t.pack.topic;
      unitOrder.set(unitId, Math.min(unitOrder.get(unitId) ?? order, order));
    }
    const unitIds = [...unitOrder.keys()].sort(
      (a, b) => unitOrder.get(a)! - unitOrder.get(b)! || (a < b ? -1 : a > b ? 1 : 0),
    );
    const units = unitIds.map((unitId) => {
      const inUnit = mine.filter((t) => t.pack.topic.unitId === unitId);
      return {
        id: unitId,
        title: inUnit[0]!.pack.topic.unitTitle,
        topics: inUnit.map(({ pack, templates }) => ({
          id: pack.topic.id,
          title: pack.topic.title,
          summary: pack.topic.summary,
          order: pack.topic.order,
          levels: pack.ladder.map((l) => ({ id: l.id, kind: l.kind, title: l.title })),
          concepts: pack.concepts.map((c) => ({ id: c.id, title: c.title })),
          counts: {
            concepts: pack.concepts.length,
            cards: pack.cards.length,
            handwritten: pack.handwritten.length,
            templates: templates.length,
          },
        })),
      };
    });
    return { id, title, units };
  });
  const digest = createHash('sha256').update(JSON.stringify({ courses })).digest('hex').slice(0, 12);
  return { generatedAt: `content-${digest}`, courses };
}

function buildCatalogueSource(rootDir: string, outDir: string, topics: LoadedTopic[]): string {
  const apiPath = importPath(outDir, join(rootDir, 'src', 'generators', 'api.ts'));
  const typesPath = importPath(outDir, join(rootDir, 'src', 'content', 'types.ts'));
  const lines = [
    '// Generated by scripts/catalogue.ts. Do not edit: run `npm run catalogue`.',
    `import type { TopicPack } from '${typesPath}';`,
    `import type { Template } from '${apiPath}';`,
    '',
    'export interface CatalogueEntry {',
    '  pack: () => Promise<{ pack: TopicPack }>;',
    '  templates: () => Promise<{ templates: Template[] }>;',
    '}',
    '',
  ];
  if (topics.length === 0) {
    lines.push('export const catalogue: Record<string, CatalogueEntry> = {};');
  } else {
    // Both load the topic's one module, so its pack and templates share one lazily loaded chunk.
    lines.push('export const catalogue: Record<string, CatalogueEntry> = {');
    for (const t of topics) {
      const id = t.pack.topic.id;
      lines.push(
        `  ${id}: {`,
        `    pack: () => import('./${TOPICS_DIR}/${id}'),`,
        `    templates: () => import('./${TOPICS_DIR}/${id}'),`,
        '  },',
      );
    }
    lines.push('};');
  }
  lines.push('');
  const ids = topics.map((t) => `'${t.pack.topic.id}'`).join(', ');
  lines.push(`export const allTopicIds: string[] = [${ids}];`, '');
  return lines.join('\n');
}

/**
 * One topic's module: its pack and templates, and a marker string that scripts/build-sw.mjs finds in
 * the built chunk to list the topic's code for the offline paper download.
 */
function buildTopicModuleSource(rootDir: string, topicsDir: string, t: LoadedTopic): string {
  const id = t.pack.topic.id;
  const lines = [
    '// Generated by scripts/catalogue.ts. Do not edit: run `npm run catalogue`.',
    ...(t.generatorFile === undefined
      ? [`import type { Template } from '${importPath(topicsDir, join(rootDir, 'src', 'generators', 'api.ts'))}';`, '']
      : []),
    '/** Found in the built chunk by scripts/build-sw.mjs, which lists the chunk for offline download. */',
    `export const topicModule = '${TOPIC_MARKER_PREFIX}${id}';`,
    `export { pack } from '${importPath(topicsDir, t.packFile)}';`,
    t.generatorFile === undefined
      ? 'export const templates: Template[] = [];'
      : `export { templates } from '${importPath(topicsDir, t.generatorFile)}';`,
    '',
  ];
  return lines.join('\n');
}

/** Writes `<outDir>/topics/<id>.ts` for each topic and removes topic modules of topics that are gone. */
function writeTopicModules(rootDir: string, outDir: string, topics: LoadedTopic[]): void {
  const topicsDir = join(outDir, TOPICS_DIR);
  mkdirSync(topicsDir, { recursive: true });
  const wanted = new Set(topics.map((t) => `${t.pack.topic.id}.ts`));
  for (const entry of readdirSync(topicsDir, { withFileTypes: true })) {
    if (entry.isFile() && GENERATOR_FILE.test(entry.name) && !wanted.has(entry.name)) rmSync(join(topicsDir, entry.name));
  }
  for (const t of topics) {
    writeFileSync(join(topicsDir, `${t.pack.topic.id}.ts`), buildTopicModuleSource(rootDir, topicsDir, t), 'utf8');
  }
}

/**
 * Read every pack and template file under `rootDir`, validate them, and write `outline.json`,
 * `catalogue.ts` and `topics/<id>.ts` into `outDir`, and its packed form (src/content/outlineWire.ts) as
 * `outline.2.json` into `publicDir` when given (the one static file the app loads at runtime), removing
 * the file of the old form there, which a merge can bring back. Throws one error listing every problem
 * found, before writing.
 */
export async function generateCatalogue(rootDir: string, outDir: string, publicDir?: string): Promise<GeneratedOutline> {
  const root = resolve(rootDir);
  const out = resolve(outDir);
  const errors: string[] = [];
  const topics = await loadTopics(root, errors);
  if (errors.length > 0) {
    throw new Error(`Content problems found:\n${errors.map((e) => `  ${e}`).join('\n')}`);
  }
  const outline = buildOutline(topics);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'outline.json'), `${JSON.stringify(outline, null, 2)}\n`, 'utf8');
  if (publicDir !== undefined) {
    mkdirSync(resolve(publicDir), { recursive: true });
    writeFileSync(join(resolve(publicDir), OUTLINE_FILE), `${JSON.stringify(packOutline(outline))}\n`, 'utf8');
    rmSync(join(resolve(publicDir), 'outline.json'), { force: true });
  }
  writeTopicModules(root, out, topics);
  writeFileSync(join(out, 'catalogue.ts'), buildCatalogueSource(root, out, topics), 'utf8');
  return outline;
}

const invokedDirectly =
  process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (invokedDirectly) {
  const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
  generateCatalogue(root, join(root, 'src', 'generated'), join(root, 'public')).then(
    (outline) => {
      const topics = outline.courses.flatMap((c) => c.units.flatMap((u) => u.topics));
      console.log(`Catalogue written: ${topics.length} topic(s), ${outline.generatedAt}`);
    },
    (e: unknown) => {
      console.error(e instanceof Error ? e.message : e);
      process.exitCode = 1;
    },
  );
}
