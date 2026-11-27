import type { CourseId } from '@/content/types';

/** Every tunable number in the learning system. Run `npm test` after changing any. */
export const CONFIG = {
  mastery: {
    /** Points a correct answer can add at zero mastery, by difficulty; gains taper as mastery grows. */
    gain: { easy: 8, medium: 12, complex: 16 },
    wrongPenalty: 10,
    /** Days without practice before mastery starts to fade, the points lost per day after that, and how low it can fade (share of the earned value). */
    decayGraceDays: 14,
    decayPerDay: 1,
    decayFloorRatio: 0.6,
  },
  /** Multiplier by hints used (0, 1, 2, 3 or more). Three hints reveals the answer and earns nothing. */
  hintFactors: [1, 0.75, 0.5, 0] as const,
  /** Upper bounds: under `learning` is Learning, under `familiar` Familiar, under `proficient` Proficient, then Mastered. */
  labels: { learning: 40, familiar: 70, proficient: 90 },
  weak: { minAttempts: 3, below: 55 },
  practice: {
    topicCount: 10,
    freshCount: 10,
    conceptCount: 8,
    mistakesMax: 10,
    /** Smart practice: how many questions come from the weakest ideas, the ideas due for review and new ground, and the most in a set. */
    smart: { weak: 4, due: 3, fresh: 3, count: 10 },
    /**
     * Topic practice: the chance of each difficulty for every question, by the learner's mastery of
     * the topic (under `mediumFrom` mostly easy, from `mediumFrom` mostly medium, from `complexFrom`
     * mostly complex). A difficulty the topic has no template for is left out and the rest share its chance.
     */
    topicMix: {
      mediumFrom: 40,
      complexFrom: 70,
      easy: { easy: 0.7, medium: 0.25, complex: 0.05 },
      medium: { easy: 0.2, medium: 0.6, complex: 0.2 },
      complex: { easy: 0.05, medium: 0.3, complex: 0.65 },
    },
  },
  /**
   * Marathon (practice until the learner stops): questions served ahead at a time; a hand-written
   * question is mixed in every `handwrittenEvery` questions; right answers in a row that raise the
   * difficulty one step (a miss lowers it one step); and how a concept's draw weight (101 − mastery)
   * grows with each miss on it in the run and shrinks with each right answer, never below `floor`.
   * Negative marking is offered only on the papers in `negativePapers`.
   */
  marathon: {
    batch: 5,
    handwrittenEvery: 5,
    stepUpAfter: 2,
    weight: { missBoost: 25, correctRelief: 10, floor: 5 },
    negativePapers: ['Q', 'E'] as readonly CourseId[],
  },
  /**
   * Mock papers: the exam's pace (7,200 seconds for 100 questions), the questions in a sprint and in
   * a topic test, the share of each difficulty within a chapter, and the share of the paper's
   * questions a net mark must reach to count as passed in recent activity (the exam's 40 in 100).
   * The player's clock warns at each of `clockWarnMs` left (whole minutes), and an answer change
   * is saved `saveDelayMs` after the last change to that question. The result's negative-marking
   * coach pools the marked-for-review answers of the last `coach.papers` papers and advises only once
   * there are `coach.minMarked` of them; the time report flags the `slowChapters` slowest chapters,
   * and "What to practise" names the `weakestChapters` weakest.
   * The mock history's trend draws the net mark of a paper's last `trendPapers` papers.
   */
  mock: {
    msPerQuestion: 72_000,
    sprintCount: 20,
    topicCount: 15,
    mix: { easy: 0.3, medium: 0.5, complex: 0.2 },
    passShare: 0.4,
    clockWarnMs: [600_000, 60_000] as readonly number[],
    saveDelayMs: 400,
    coach: { papers: 5, minMarked: 10 },
    slowChapters: 2,
    weakestChapters: 3,
    trendPapers: 10,
  },
  /**
   * Exam readiness: the band is the centre less and plus `halfWidth` marks (of 100). A full or
   * practice mock of at least `minMockQuestions` questions, handed in within the last `mockDays`
   * days, moves the centre: `mockShare` of its net percentage and the rest of the projection from
   * mastery (a smaller paper is too small a sample to carry that share). A paper is on track when the
   * band's low end reaches `passMark`; the exam also asks `aggregateShare` of all the marks in one sitting.
   */
  readiness: { halfWidth: 8, mockDays: 21, mockShare: 0.6, minMockQuestions: 30, passMark: 40, aggregateShare: 0.5 },
  /**
   * Daily mission: at most `cards` cards revised first, then `questions` questions chosen as in smart
   * practice plus `hard` of the hardest the paper has. Daily challenge: `challengeCount` questions, the
   * same for everyone on a day. Each pays its bonus xp once a paper and day, when the questions end
   * with at least `bonusMinShare` of their marks.
   */
  daily: { mission: { cards: 5, questions: 8, hard: 2 }, challengeCount: 5, bonus: { mission: 50, challenge: 30 }, bonusMinShare: 0.5 },
  /** The home screen's next step: the open mistakes, and the cards due, from which each is worth a step of its own. */
  recommend: { mistakes: 3, dueCards: 5 },
  /**
   * Streak: a day counts with `qualifyingXp` xp or a finished level. The learner starts with
   * `startingFreezes`, earns one every `freezeEveryDays` days of a run (holding at most `maxFreezes`),
   * and each missed day uses one. A broken streak of `repairMinLength` days or more is won back by
   * answering `repairQuestions` in one day within `repairWindowDays` of coming back. The repair window
   * opens on the first qualifying day back (a day back with too little xp does not open it) and lasts
   * `repairWindowDays` days counting that day.
   */
  streak: { qualifyingXp: 10, startingFreezes: 1, maxFreezes: 2, freezeEveryDays: 7, repairMinLength: 3, repairWindowDays: 3, repairQuestions: 15 },
  /** Ranks by total xp, lowest first. */
  ranks: [
    { name: 'Aspirant', xp: 0 },
    { name: 'Foundation learner', xp: 500 },
    { name: 'Dedicated', xp: 1500 },
    { name: 'Article ready', xp: 3500 },
    { name: 'Exam ready', xp: 7000 },
    { name: 'Topper', xp: 12000 },
  ],
  xp: { mistakeFixed: 14 },
  /** Most cards never seen before that one review session brings in. */
  cards: { newPerSession: 10 },
  /**
   * A topic that has not loaded by then counts as not loaded: offline, a topic not saved on the
   * device may never answer; online, a slow connection gets longer to fetch it the first time.
   */
  topicLoadTimeoutMs: { offline: 10_000, online: 45_000 },
  /** A paper download that hears nothing from the service worker for this long is given up. */
  downloadIdleTimeoutMs: 30_000,
} as const;
