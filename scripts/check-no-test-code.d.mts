export const TEST_ONLY_NAMES: string[];

/** Files under `dir` that contain a test-only name. */
export function findTestCode(dir: string): Promise<{ file: string; name: string }[]>;
