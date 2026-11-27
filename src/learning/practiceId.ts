/** The kinds of practice set. Each runs in the player under the level id `practice:<mode>:<scope>`. */
export type PracticeMode = 'topic' | 'fresh' | 'concept' | 'mistakes' | 'smart' | 'marathon' | 'mission' | 'challenge';

const MODES: readonly PracticeMode[] = ['topic', 'fresh', 'concept', 'mistakes', 'smart', 'marathon', 'mission', 'challenge'];

const PREFIX = 'practice:';

/** `practice:<mode>:<scope>`; the scope says what is practised (a topic id, a concept key, a paper). */
export function practiceLevelId(mode: PracticeMode, scope: string): string {
  return `${PREFIX}${mode}:${scope}`;
}

/**
 * Practice sets write attempts and xp but never a level result: they never unlock levels or earn
 * stars, and an unfinished one is never offered again (leaving it just ends it).
 */
export function isPracticeLevel(levelId: string): boolean {
  return levelId.startsWith(PREFIX);
}

/** The mode and scope of a `practice:<mode>:<scope>` level id; null for any other id or an unknown mode. */
export function parsePracticeLevelId(levelId: string): { mode: PracticeMode; scope: string } | null {
  if (!isPracticeLevel(levelId)) return null;
  const rest = levelId.slice(PREFIX.length);
  const colon = rest.indexOf(':');
  if (colon < 0) return null;
  const mode = MODES.find((m) => m === rest.slice(0, colon));
  return mode ? { mode, scope: rest.slice(colon + 1) } : null;
}

const MOCK_PREFIX = 'mock:';

/** `mock:<mockId>`: the level id of a mock paper's attempts. */
export function mockLevelId(mockId: string): string {
  return `${MOCK_PREFIX}${mockId}`;
}

/**
 * Mock papers write attempts and xp but never a level result: like practice sets, they never unlock
 * levels, earn stars or count as an open session.
 */
export function isMockLevel(levelId: string): boolean {
  return levelId.startsWith(MOCK_PREFIX);
}
