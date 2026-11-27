export const PRECACHE_BUDGET_BYTES: number;
export const TOPIC_BUDGET_BYTES: number;
export const INDEX_BYTES_PER_TOPIC: number;
export const LAZY_SHELL_BUDGET_BYTES: number;
/** Topic modules export this string followed by their topic id (see scripts/catalogue.ts). */
export const TOPIC_MARKER_PREFIX: string;
export const OFFLINE_PACKS_FILE: string;
export const OUTLINE_FILE: string;

export interface BuildServiceWorkerOptions {
  /** Path of the worker template. Defaults to src/sw/sw.template.js. */
  templatePath?: string;
  /** Largest allowed precache (app shell) total in bytes. Defaults to PRECACHE_BUDGET_BYTES. */
  budgetBytes?: number;
  /** Largest allowed total of one topic's chunks in bytes. Defaults to TOPIC_BUDGET_BYTES. */
  topicBudgetBytes?: number;
  /** Largest allowed size per topic of outline.2.json and offline-packs.2.json together. Defaults to INDEX_BYTES_PER_TOPIC. */
  indexBytesPerTopic?: number;
  /** Largest allowed total of the shell's chunks that no page names. Defaults to LAZY_SHELL_BUDGET_BYTES. */
  lazyShellBudgetBytes?: number;
  /** Topic ids the catalogue lists; the build fails when any of them has no chunk of its own. */
  topicIds?: string[];
  /** The sub-path the site is served under, '' or '/name'; the worker puts it in front of every path. Defaults to ''. */
  basePath?: string;
}

export interface BuildServiceWorkerResult {
  /** 12 hex characters; changes whenever any exported file changes. */
  version: string;
  /** URL paths in the precache list, sorted. */
  files: string[];
  totalBytes: number;
  /** The part of the shell in chunks no page names. */
  lazyShellBytes: number;
  /** URL paths of each topic's chunks and pages; offline-packs.2.json holds them in short form. */
  topics: Record<string, string[]>;
  /** The `__next._full.txt` files left out because they repeat their `index.txt` byte for byte (POSIX paths, sorted). */
  twins: string[];
}

/** The `__next._full.txt` files among `relPaths` that are byte for byte the `index.txt` beside them. */
export function payloadTwins(outDir: string, relPaths: string[]): Promise<Set<string>>;

/**
 * Splits the export's chunks: each topic's own chunks and the chunks only topics load, as POSIX paths relative to `outDir`. Throws
 * when a chunk other than the catalogue's loader names only some topics' chunks.
 */
export function classifyChunks(outDir: string, relPaths: string[]): Promise<{ topics: Record<string, string[]>; lazyChunks: string[] }>;

/**
 * Throws when a chunk a topic's loader list fetches is neither in the shell nor in that topic's pack, or
 * when a chunk only single-topic lists name stays in the shell. `texts` maps chunk paths to their text;
 * a chunk in no list of `topics` counts as shell.
 */
export function assertLoaderChunksPlaced(
  texts: Map<string, string>,
  otherText: string,
  topicOf: Map<string, string>,
  topics: Record<string, string[]>,
): void;

/** The topic ids in `allTopicIds` of the generated catalogue file. */
export function catalogueTopicIds(catalogueFile: string): Promise<string[]>;

/**
 * Writes `<outDir>/sw.js` and `<outDir>/offline-packs.2.json` for the static export in `outDir`.
 * Throws, writing nothing, when the precache or any one topic exceeds its budget, or a listed topic has no chunk.
 */
export function buildServiceWorker(outDir: string, opts?: BuildServiceWorkerOptions): Promise<BuildServiceWorkerResult>;
