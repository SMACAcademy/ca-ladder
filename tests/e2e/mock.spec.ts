import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { BLUEPRINT } from '../../src/content/blueprint';
import { COMBINATIONS, expectNoHorizontalScroll, greeting, outlineTopicIds, readStore, saveLook, seedLearner, type Fixture } from './helpers';

/** A live Paper 3 topic: a topic test on it loads one topic only, so the paper opens fast. */
const TOPIC = 'Q05';

type StartInput = { courseId: 'Q' | 'E'; kind: 'full' | 'half' | 'sprint' | 'topic'; topicIds: string[]; topicId?: string; seed?: string };
type AnswerChange = { questionId: string; option?: string | null; marked?: boolean; msSpent: number };
type Bridge = {
  __fl: {
    startMock: (input: StartInput) => Promise<string>;
    mockAnswerKey: (mockId: string) => Promise<Record<string, string>>;
    answerMock: (mockId: string, change: AnswerChange) => Promise<void>;
  };
};
type Row = { type: string; at: number; payload: Record<string, unknown> };

/** Sets a topic test on Q05 for the active learner (test bridge) and returns its id. */
function startTopicTest(page: Page): Promise<string> {
  return page.evaluate(
    (topicId) => (window as unknown as Bridge).__fl.startMock({ courseId: 'Q', kind: 'topic', topicId, topicIds: [topicId], seed: 'e2e' }),
    TOPIC,
  );
}

const questionHeading = (page: Page) => page.getByRole('heading', { level: 2, name: /^Question \d+ of \d+/ });

async function expectQuestion(page: Page, n: number): Promise<void> {
  await expect(questionHeading(page)).toHaveText(new RegExp(`^Question ${n} of \\d+`));
}

/** Seeds a Paper 3 learner, sets a topic test and opens it at its first question. */
async function openPaper(page: Page, fixture: Fixture = {}): Promise<string> {
  await seedLearner(page, { courseId: 'Q', ...fixture });
  const id = await startTopicTest(page);
  await page.goto(`/mock/run/?id=${id}`);
  await expectQuestion(page, 1);
  // Focus is on the question once the paper is ready, keys and all.
  await expect(questionHeading(page)).toBeFocused();
  return id;
}

/** The paper as stored: its questions and deadline. */
async function paperOf(page: Page): Promise<{ questionIds: string[]; deadline: number; startedAt: number }> {
  return (await stored(page, 'mock_started'))[0]?.payload as { questionIds: string[]; deadline: number; startedAt: number };
}

const radios = (page: Page) => page.getByRole('radiogroup', { name: 'Choose one answer' }).getByRole('radio');

/** The right option's radio for question `n` of the paper on screen (the page itself marks none). */
async function rightOption(page: Page, mockId: string, n: number): Promise<Locator> {
  const key = await page.evaluate((id) => (window as unknown as Bridge).__fl.mockAnswerKey(id), mockId);
  const qid = (await paperOf(page)).questionIds[n - 1] as string;
  return radios(page).nth('abcd'.indexOf(key[qid] as string));
}

const wide = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;

/** The palette: beside the paper from 1024 px, else in a sheet opened from the bar. */
async function openPalette(page: Page): Promise<Locator> {
  if (wide(page)) return page.getByRole('complementary', { name: 'Question palette' });
  await page.getByRole('button', { name: 'Questions', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Question palette' });
  await expect(sheet).toBeVisible();
  return sheet;
}

async function closePalette(page: Page): Promise<void> {
  if (wide(page)) return;
  await page.getByRole('dialog', { name: 'Question palette' }).getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog', { name: 'Question palette' })).toHaveCount(0);
}

async function expectInPalette(page: Page, name: string): Promise<void> {
  const palette = await openPalette(page);
  await expect(palette.getByRole('button', { name, exact: true })).toBeVisible();
  await closePalette(page);
}

/** Seconds left on the paper's clock ("17:59" or "1:59:59"). */
async function secondsLeft(page: Page): Promise<number> {
  const text = (await page.getByRole('timer').first().innerText()).trim();
  return text.split(':').reduce((total, part) => total * 60 + Number(part), 0);
}

/** The mock's stored events of `type`. */
async function stored(page: Page, type: string): Promise<Row[]> {
  return (await readStore<Row>(page, 'events')).filter((e) => e.type === type);
}

/** Axe on the open sheet, once its opening animation has finished (mid-fade colours are not its colours). */
async function axeSheet(page: Page) {
  await page.waitForFunction(() =>
    (document.querySelector('dialog[open]')?.getAnimations({ subtree: true }) ?? []).every((a) => a.playState !== 'running'),
  );
  return (await new AxeBuilder({ page }).include('dialog[open]').analyze()).violations;
}

/** Pretends the tab was hidden (or shown again), as switching tabs does. */
async function setVisibility(page: Page, state: 'hidden' | 'visible'): Promise<void> {
  await page.evaluate((s) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => s === 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);
}

test('answering, changing, clearing and marking show in the palette', async ({ page }) => {
  await openPaper(page);
  const options = page.getByRole('radiogroup', { name: 'Choose one answer' }).getByRole('radio');
  const total = (await stored(page, 'mock_started'))[0]?.payload.questionIds as string[];

  await expectInPalette(page, 'Question 1, seen');
  await expectInPalette(page, 'Question 2, not visited');

  await options.nth(0).click();
  await expect(options.nth(0)).toHaveAttribute('aria-checked', 'true');
  await expectInPalette(page, 'Question 1, answered');

  await options.nth(1).click();
  await expect(options.nth(1)).toHaveAttribute('aria-checked', 'true');
  await expectInPalette(page, 'Question 1, answered');

  await page.getByRole('button', { name: 'Clear answer' }).click();
  await expect(options.nth(1)).toHaveAttribute('aria-checked', 'false');
  await expectInPalette(page, 'Question 1, seen');

  await page.getByRole('button', { name: 'Mark for review' }).click();
  await expect(page.getByRole('button', { name: 'Mark for review' })).toHaveAttribute('aria-pressed', 'true');
  await expectInPalette(page, 'Question 1, marked for review');

  await options.nth(2).click();
  await expectInPalette(page, 'Question 1, answered, marked for review');

  // Each question keeps its own answer.
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expectQuestion(page, 2);
  await expect(page.getByRole('button', { name: 'Mark for review' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[role="radio"][aria-checked="true"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Previous' }).click();
  await expectQuestion(page, 1);
  await expect(options.nth(2)).toHaveAttribute('aria-checked', 'true');

  // The filters: marked shows question 1 only; unanswered shows every other question.
  const palette = await openPalette(page);
  await palette.getByRole('button', { name: 'Marked', exact: true }).click();
  await expect(palette.getByRole('button', { name: /^Question \d+,/ })).toHaveCount(1);
  await palette.getByRole('button', { name: 'Unanswered', exact: true }).click();
  await expect(palette.getByRole('button', { name: /^Question \d+,/ })).toHaveCount(total.length - 1);
  await expect(palette.getByRole('button', { name: 'Question 2, seen', exact: true })).toBeVisible();
  await palette.getByRole('button', { name: 'All', exact: true }).click();
  await expect(palette.getByRole('button', { name: /^Question \d+,/ })).toHaveCount(total.length);
  // Choosing a question in the palette opens it.
  await palette.getByRole('button', { name: /^Question 3,/ }).click();
  await expectQuestion(page, 3);

  // Only the last state is stored: question 1 answered and marked.
  await expect
    .poll(async () => {
      const answers = (await stored(page, 'mock_answer')).filter((e) => e.payload.questionId === total[0]);
      const last = answers[answers.length - 1]?.payload;
      return last ? { option: last.option, marked: last.marked } : null;
    })
    .toEqual({ option: 'c', marked: true });
});

test('keys drive the paper', async ({ page }) => {
  await openPaper(page);
  const options = page.getByRole('radiogroup', { name: 'Choose one answer' }).getByRole('radio');
  await page.keyboard.press('a');
  await expect(options.nth(0)).toHaveAttribute('aria-checked', 'true');
  // Up and down move focus between the options without changing the answer; Space chooses.
  await options.nth(0).focus();
  await page.keyboard.press('ArrowDown');
  await expect(options.nth(1)).toBeFocused();
  await expect(options.nth(0)).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowUp');
  await expect(options.nth(0)).toBeFocused();
  await expect(options.nth(1)).toHaveAttribute('aria-checked', 'false');
  // Left and right move between questions, even with an option focused.
  await options.nth(0).focus();
  await page.keyboard.press('ArrowRight');
  await expectQuestion(page, 2);
  await page.keyboard.press('3');
  await expect(options.nth(2)).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('m');
  await expect(page.getByRole('button', { name: 'Mark for review' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowLeft');
  await expectQuestion(page, 1);
  await expect(options.nth(0)).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('p');
  if (wide(page)) {
    await expect(page.getByRole('complementary', { name: 'Question palette' }).getByRole('button', { name: 'Question 1, answered', exact: true })).toBeFocused();
  } else {
    const sheet = page.getByRole('dialog', { name: 'Question palette' });
    await expect(sheet.getByRole('button', { name: 'Question 2, answered, marked for review', exact: true })).toBeVisible();
    // Keys meant for the paper do nothing while the sheet is open.
    await page.keyboard.press('s');
    await expect(page.getByRole('dialog', { name: 'Submit the paper?' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
  }
  await page.keyboard.press('s');
  await expect(page.getByRole('dialog', { name: 'Submit the paper?' })).toBeVisible();
});

test('the clock does not stop when the tab is hidden', async ({ page }) => {
  await page.clock.install();
  await openPaper(page);
  const before = await secondsLeft(page);
  await setVisibility(page, 'hidden');
  await page.clock.fastForward('05:00');
  await setVisibility(page, 'visible');
  await expect.poll(() => secondsLeft(page)).toBeLessThanOrEqual(before - 300);
  expect(await secondsLeft(page)).toBeGreaterThanOrEqual(before - 303);

  // Escape (nothing open) does not stop it either; ten minutes before the end it says so, politely.
  await page.keyboard.press('Escape');
  const left = await secondsLeft(page);
  await page.clock.fastForward((left - 590) * 1000);
  await expect(page.getByText('10 minutes left', { exact: true })).toBeAttached();
  await expect(page.getByRole('timer')).toHaveAttribute('data-level', 'warn');
});

test('time running out submits', async ({ page }) => {
  await page.clock.install();
  const id = await openPaper(page);
  await page.getByRole('radiogroup', { name: 'Choose one answer' }).getByRole('radio').nth(0).click();
  await page.clock.fastForward((await secondsLeft(page)) * 1000 + 2000);
  await expect(page).toHaveURL(new RegExp(`/mock/result/\\?id=${id}$`));
  await expect(page.getByText('Time up', { exact: false }).first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  const submitted = await stored(page, 'mock_submitted');
  const started = (await stored(page, 'mock_started'))[0];
  expect(submitted).toHaveLength(1);
  expect(submitted[0]?.payload).toMatchObject({ mockId: id, reason: 'time', at: started?.payload.deadline });
});

test('reopening after time is up shows the result', async ({ page, context }) => {
  await page.clock.install();
  const id = await openPaper(page);
  await (await rightOption(page, id, 1)).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expectQuestion(page, 2);
  await (await rightOption(page, id, 2)).click();
  // Both answers are stored before the page goes.
  await expect.poll(async () => new Set((await stored(page, 'mock_answer')).filter((e) => e.payload.option !== null).map((e) => e.payload.questionId)).size).toBe(2);
  const started = (await stored(page, 'mock_started'))[0]?.payload as { deadline: number; questionIds: string[] };
  const deadline = started.deadline;
  await page.close();

  await context.clock.fastForward('20:00');
  const reopened = await context.newPage();
  await reopened.goto('/');
  await expect(reopened.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
  // Opening the app hands the paper in, at its deadline, with the 2 answers.
  await expect.poll(async () => (await stored(reopened, 'mock_submitted')).length).toBe(1);
  const events = await readStore<Row>(reopened, 'events');
  const submitted = events.filter((e) => e.type === 'mock_submitted');
  expect(submitted).toHaveLength(1);
  expect(submitted[0]?.payload).toMatchObject({ mockId: id, reason: 'time', at: deadline });
  const attempts = events.filter((e) => e.type === 'attempt' && e.payload.levelId === `mock:${id}`);
  expect(attempts).toHaveLength(2);
  expect(attempts.every((a) => a.at === deadline)).toBe(true);
  // Recent activity lists it with the 2 right answers.
  await reopened.goto('/progress/');
  const main = reopened.getByRole('main');
  await expect(main.getByText('Topic test · Simple and compound interest')).toBeVisible();
  await expect(main.getByText(`2 of ${started.questionIds.length} (net 2)`)).toBeVisible();

  // The paper's own link now opens its result, never negative time.
  await reopened.goto(`/mock/run/?id=${id}`);
  await expect(reopened).toHaveURL(new RegExp(`/mock/result/\\?id=${id}$`));
  await expect(reopened.getByText('Time up', { exact: false }).first()).toBeVisible();
});

test('submit asks first when questions are unanswered', async ({ page }) => {
  const id = await openPaper(page);
  await (await rightOption(page, id, 1)).click();
  await page.getByRole('button', { name: 'Mark for review' }).click();
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Submit the paper?' });
  await expect(sheet).toContainText('1 answered');
  await expect(sheet).toContainText('1 marked for review');
  await expect(sheet).toContainText(/\d+ questions are unanswered and 1 question is marked for review\./);
  await sheet.getByRole('button', { name: 'Back to the paper' }).click();
  await expect(sheet).toHaveCount(0);
  await expectQuestion(page, 1);
  await expect(page).toHaveURL(new RegExp(`/mock/run/\\?id=${id}$`));

  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.getByRole('dialog', { name: 'Submit the paper?' }).getByRole('button', { name: 'Submit paper' }).click();
  await expect(page).toHaveURL(new RegExp(`/mock/result/\\?id=${id}$`));
  // Focus lands on the result's heading.
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  const submitted = await stored(page, 'mock_submitted');
  expect(submitted).toHaveLength(1);
  expect(submitted[0]?.payload).toMatchObject({ mockId: id, reason: 'submit' });
});

test('leaving the paper keeps it open', async ({ page }) => {
  const id = await openPaper(page);
  const right = await rightOption(page, id, 1);
  await right.click();
  // Leaving through the app's own navigation stores the answer and leaves the paper open.
  // (Not Home: in development the framework's own badge sits over it on a phone.)
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Cards' }).click();
  await expect(page).toHaveURL(/\/cards\/$/);
  await expect.poll(async () => (await stored(page, 'mock_answer')).some((e) => e.payload.option !== null)).toBe(true);
  await page.goto(`/mock/run/?id=${id}`);
  await expectQuestion(page, 1);
  await expect(right).toHaveAttribute('aria-checked', 'true');
  expect(await stored(page, 'mock_submitted')).toHaveLength(0);
});

type Stored = Row & { id: number };

/** The mock_answer events of one question, in log order. */
async function answersTo(page: Page, questionId: string): Promise<Stored[]> {
  return (await readStore<Stored>(page, 'events')).filter((e) => e.type === 'mock_answer' && e.payload.questionId === questionId);
}

/** Stops the page's timers: none runs until the clock is moved on again. */
async function pauseClock(page: Page): Promise<void> {
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
}

test('an answer just before the deadline counts; one just after is refused', async ({ page }) => {
  await page.clock.install();
  const id = await openPaper(page);
  const { deadline, questionIds } = await paperOf(page);
  await page.clock.pauseAt(deadline - 5000);
  await page.clock.setSystemTime(deadline - 300);
  const right = await rightOption(page, id, 1);
  await right.click();
  await expect(right).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expectQuestion(page, 2);

  await page.clock.setSystemTime(deadline + 100);
  await radios(page).nth(0).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Time is up' })).toBeVisible();
  await expect(radios(page).nth(0)).toHaveAttribute('aria-checked', 'false');
  await expectInPalette(page, 'Question 2, seen');

  await page.clock.resume();
  await expect(page).toHaveURL(new RegExp(`/mock/result/\\?id=${id}$`));
  const events = await readStore<Stored>(page, 'events');
  const handIn = events.find((e) => e.type === 'mock_submitted');
  const q1 = events.filter((e) => e.type === 'mock_answer' && e.payload.questionId === questionIds[0] && e.payload.option !== null);
  expect(q1.length).toBeGreaterThan(0);
  // The answer is stored before the hand-in and counted; nothing of question 2 is.
  expect(q1.every((e) => e.id < (handIn?.id ?? 0))).toBe(true);
  const attempts = events.filter((e) => e.type === 'attempt' && e.payload.levelId === `mock:${id}`);
  expect(attempts.map((a) => a.payload.questionId)).toEqual([questionIds[0]]);
  expect(events.some((e) => e.type === 'mock_answer' && e.payload.questionId === questionIds[1] && e.payload.option !== null)).toBe(false);
});

test('an answer still waiting to be saved is stored before the hand-in', async ({ page }) => {
  await page.clock.install();
  const id = await openPaper(page);
  const { questionIds } = await paperOf(page);
  // Paused, the 400 ms save never comes on its own: only the hand-in can store the answer.
  await pauseClock(page);
  await (await rightOption(page, id, 1)).click();
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.getByRole('dialog', { name: 'Submit the paper?' }).getByRole('button', { name: 'Submit paper' }).click();
  await expect(page).toHaveURL(new RegExp(`/mock/result/\\?id=${id}$`));
  const events = await readStore<Stored>(page, 'events');
  const handIn = events.find((e) => e.type === 'mock_submitted');
  const answer = events.find((e) => e.type === 'mock_answer' && e.payload.questionId === questionIds[0] && e.payload.option !== null);
  expect(Boolean(answer && handIn && answer.id < handIn.id)).toBe(true);
  expect(events.filter((e) => e.type === 'attempt' && e.payload.levelId === `mock:${id}`)).toHaveLength(1);
});

test('five quick changes are stored once, as the last', async ({ page }) => {
  await page.clock.install();
  await openPaper(page);
  const q1 = (await paperOf(page)).questionIds[0] as string;
  await pauseClock(page);
  const before = (await answersTo(page, q1)).length;
  for (const n of [0, 1, 2, 3, 1]) await radios(page).nth(n).click();
  await page.clock.runFor(399);
  expect((await answersTo(page, q1)).length).toBe(before);
  await page.clock.runFor(2);
  await expect.poll(async () => (await answersTo(page, q1)).length).toBe(before + 1);
  expect((await answersTo(page, q1)).at(-1)?.payload.option).toBe('b');
});

test('time on a question adds up when it is left and when the page is hidden, once', async ({ page }) => {
  await page.clock.install();
  await openPaper(page);
  const q2 = (await paperOf(page)).questionIds[1] as string;
  await pauseClock(page);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expectQuestion(page, 2);
  await page.clock.runFor(5000);
  await setVisibility(page, 'hidden');
  await expect.poll(async () => (await answersTo(page, q2)).at(-1)?.payload.msSpent).toBe(5000);
  // Hidden time does not count, and hiding again adds nothing more.
  await page.clock.runFor(60_000);
  await setVisibility(page, 'hidden');
  await setVisibility(page, 'visible');
  await page.clock.runFor(3000);
  await page.getByRole('button', { name: 'Previous' }).click();
  await expectQuestion(page, 1);
  await expect.poll(async () => (await answersTo(page, q2)).at(-1)?.payload.msSpent).toBe(8000);
});

test('a tab that only viewed a question never changes its stored option', async ({ page }) => {
  await page.clock.install();
  const id = await openPaper(page);
  const q1 = (await paperOf(page)).questionIds[0] as string;
  await pauseClock(page);
  await page.clock.runFor(4000);
  // Another tab chooses and marks question 1 while this one shows it.
  await page.evaluate(([m, q]) => (window as unknown as Bridge).__fl.answerMock(m, { questionId: q, option: 'c', marked: true, msSpent: 2000 }), [id, q1] as const);
  // Counted from here: an earlier time-only save of question 1 (a remount on opening) may come before it.
  const before = (await answersTo(page, q1)).length;
  expect((await answersTo(page, q1)).at(-1)?.payload).toMatchObject({ option: 'c', marked: true });
  // This tab only viewed it: leaving stores its time, and nothing else.
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expectQuestion(page, 2);
  await expect.poll(async () => (await answersTo(page, q1)).length).toBe(before + 1);
  const last = (await answersTo(page, q1)).at(-1)?.payload;
  expect(last).toMatchObject({ option: 'c', marked: true });
  expect(last?.msSpent as number).toBeGreaterThanOrEqual(4000);
});

test('leaving asks first only while a change is not saved', async ({ page }) => {
  await page.clock.install();
  await openPaper(page);
  const prompts = () =>
    page.evaluate(() => {
      const e = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(e);
      return e.defaultPrevented;
    });
  await expect.poll(prompts).toBe(false);
  await pauseClock(page);
  await radios(page).nth(0).click();
  expect(await prompts()).toBe(true);
  await page.clock.runFor(500);
  await expect.poll(prompts).toBe(false);
});

test('the clock says nothing when the paper opens inside a warning, then 1 minute left', async ({ page }) => {
  await page.clock.install();
  await seedLearner(page, { courseId: 'Q' });
  const id = await startTopicTest(page);
  // The paper is opened for the first time with 5 minutes left: inside the 10-minute warning.
  await page.clock.fastForward((await paperOf(page)).deadline - 5 * 60_000 - (await page.evaluate(() => Date.now())));
  await page.goto(`/mock/run/?id=${id}`);
  await expectQuestion(page, 1);
  await expect(page.getByRole('timer')).toHaveAttribute('data-level', 'warn');
  // Not colour alone: the icon changes at each warning too.
  await expect(page.getByRole('timer').locator('svg')).toHaveAttribute('data-icon', 'warn');
  const announced = page.locator('[aria-live="polite"]').filter({ hasText: /left/ });
  await expect(announced).toHaveCount(0);
  await page.clock.fastForward(((await secondsLeft(page)) - 55) * 1000);
  await expect(announced).toHaveText('1 minute left');
  await expect(page.getByRole('timer')).toHaveAttribute('data-level', 'last');
  await expect(page.getByRole('timer').locator('svg')).toHaveAttribute('data-icon', 'last');
});

test('a question changed since the paper was set is shown so and not scored', async ({ page }) => {
  await openPaper(page);
  const { questionIds } = await paperOf(page);
  // A paper whose first question was set from another version of its template.
  const old = (questionIds[0] as string).replace(/^(gen:.+):(\d+):(\d+)$/, (_m, t: string, v: string, seed: string) => `${t}:${Number(v) + 100}:${seed}`);
  const ids = [old, ...questionIds.slice(1)];
  const now = await page.evaluate(() => Date.now());
  await seedLearner(page, {
    courseId: 'Q',
    events: [
      {
        type: 'mock_started',
        courseId: 'Q',
        at: now,
        payload: { mockId: 'changed', kind: 'topic', courseId: 'Q', topicId: TOPIC, seed: 'e2e', questionIds: ids, startedAt: now, deadline: now + ids.length * 72_000, isFull: false },
      },
    ],
  });
  await page.goto('/mock/run/?id=changed');
  await expectQuestion(page, 1);
  await expect(page.getByText('This question has changed since the paper was set.')).toBeVisible();
  await expect(page.getByRole('radiogroup')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Mark for review' })).toBeDisabled();
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Submit the paper?' });
  await expect(sheet).toContainText('1 not scored (changed since the paper was set).');
  await expect(sheet).toContainText(`${ids.length - 1} unanswered`);
});

test('the paper gives no feedback', async ({ page }) => {
  const id = await openPaper(page);
  await (await rightOption(page, id, 1)).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expectQuestion(page, 2);
  await radios(page).nth(0).click();
  await page.getByRole('button', { name: 'Previous' }).click();
  await expectQuestion(page, 1);
  const main = page.getByRole('main');
  // No answer is marked in the page, not even for tests, and nothing tells right from wrong.
  await expect(page.locator('[data-testid="correct"]')).toHaveCount(0);
  await expect(main.locator('[class*="correct"], [class*="wrong"], [aria-invalid]')).toHaveCount(0);
  for (const verdict of ['Correct', 'Not quite', 'Partly right', 'Why', 'Working', 'Skipped']) {
    await expect(main.getByText(verdict, { exact: true })).toHaveCount(0);
  }
  await expect(main.getByText(/What went wrong|right answer|marks? (gained|lost)|\bnet\b|\+1\b|−¼/i)).toHaveCount(0);
});

test('P shows the question on screen even when a filter hides it', async ({ page }) => {
  test.skip(test.info().project.name !== 'laptop', 'The palette sits beside the paper from 1024 px.');
  await openPaper(page);
  const palette = page.getByRole('complementary', { name: 'Question palette' });
  await palette.getByRole('button', { name: 'Marked', exact: true }).click();
  await expect(palette.getByRole('button', { name: /^Question \d+,/ })).toHaveCount(0);
  await questionHeading(page).focus();
  await page.keyboard.press('p');
  await expect(palette.getByRole('button', { name: 'Question 1, seen', exact: true })).toBeFocused();
  await expect(palette.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

for (const { skin, theme } of COMBINATIONS) {
  test(`the paper passes axe at 1280 and 390 px (${skin} ${theme})`, async ({ page }) => {
    test.skip(test.info().project.name !== 'laptop', 'Both widths are set here; one project is enough.');
    await page.clock.install();
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await saveLook(page, skin, theme, { courseId: 'Q' });
      const id = await startTopicTest(page);
      await page.goto(`/mock/run/?id=${id}`);
      await expectQuestion(page, 1);
      await page.getByRole('button', { name: 'Mark for review' }).click();
      expect((await new AxeBuilder({ page }).exclude('nextjs-portal').analyze()).violations).toEqual([]);
      const palette = await openPalette(page);
      await expect(palette).toBeVisible();
      if (width < 1024) expect(await axeSheet(page)).toEqual([]);
      await closePalette(page);
      await page.getByRole('button', { name: 'Submit', exact: true }).click();
      await expect(page.getByRole('dialog', { name: 'Submit the paper?' })).toBeVisible();
      expect(await axeSheet(page)).toEqual([]);
      await page.getByRole('dialog', { name: 'Submit the paper?' }).getByRole('button', { name: 'Back to the paper' }).click();
      // The clock's warning looks: under 10 minutes, then under 1 minute.
      for (const [left, level] of [
        [590, 'warn'],
        [50, 'last'],
      ] as const) {
        await page.clock.fastForward(((await secondsLeft(page)) - left) * 1000);
        await expect(page.getByRole('timer')).toHaveAttribute('data-level', level);
        expect((await new AxeBuilder({ page }).exclude('nextjs-portal').analyze()).violations).toEqual([]);
      }
    }
  });
}

test('the paper fits 320 px without scrolling sideways', async ({ page }) => {
  test.skip(test.info().project.name !== 'phone', 'The width is set here; one project is enough.');
  await page.setViewportSize({ width: 320, height: 640 });
  await page.clock.install();
  await openPaper(page);
  await expect(page.getByRole('timer').locator('svg')).toHaveAttribute('data-icon', 'calm');
  await expectNoHorizontalScroll(page);
  // The clock's warning looks fit too.
  for (const [left, level] of [
    [590, 'warn'],
    [50, 'last'],
  ] as const) {
    await page.clock.fastForward(((await secondsLeft(page)) - left) * 1000);
    await expect(page.getByRole('timer').locator('svg')).toHaveAttribute('data-icon', level);
    await expectNoHorizontalScroll(page);
  }
  await openPalette(page);
  await expectNoHorizontalScroll(page);
});

// ---- The result ----

/** Pages whose clock is installed (once a page). */
const clocked = new WeakSet<Page>();

/** How the seeded learner answers question `i` (0-based) of the paper. */
type Plan = (i: number) => { answer: 'right' | 'wrong' | null; marked?: boolean; msSpent?: number };

/**
 * Sets a mock (test bridge), then seeds a fresh learner with that paper and the answers `plan` gives
 * (as the player stores them), opens it and submits it through the sheet, so the hand-in writes its
 * attempts as it would. The clock is paused while the paper is open, so no time is added to the plan's.
 */
async function handIn(
  page: Page,
  input: StartInput,
  plan: Plan,
  look?: { skin: string; theme: string },
  /** Fields of the stored paper to change before it is seeded. */
  patch: Record<string, unknown> = {},
): Promise<{ id: string; questionIds: string[]; isFull: boolean }> {
  if (!clocked.has(page)) await page.clock.install();
  clocked.add(page);
  // The look is saved with the first learner; the settings (and so the look) stay with the second.
  if (look) await saveLook(page, look.skin, look.theme, { courseId: input.courseId });
  else await seedLearner(page, { courseId: input.courseId });
  const id = await page.evaluate((i) => (window as unknown as Bridge).__fl.startMock(i), input);
  const key = await page.evaluate((m) => (window as unknown as Bridge).__fl.mockAnswerKey(m), id);
  // The store holds every learner's events: this paper's start is the one with its id.
  const started = (await stored(page, 'mock_started')).find((e) => e.payload.mockId === id)?.payload as { questionIds: string[]; startedAt: number; isFull: boolean };
  const answers = started.questionIds.flatMap((questionId, i) => {
    const { answer, marked = false, msSpent } = plan(i);
    // A question never answered, marked or timed has nothing stored, as when it is never opened.
    if (answer === null && !marked && msSpent === undefined) return [];
    const right = key[questionId] as string;
    const option = answer === null ? null : answer === 'right' ? right : right === 'a' ? 'b' : 'a';
    return [{ type: 'mock_answer', at: started.startedAt + 1000 + i, payload: { mockId: id, questionId, option, marked, msSpent: msSpent ?? 30_000 } }];
  });
  const paper = { ...started, ...patch };
  const fixture: Fixture = { courseId: input.courseId, events: [{ type: 'mock_started', at: started.startedAt, payload: paper }, ...answers] };
  await seedLearner(page, fixture);
  await page.goto(`/mock/run/?id=${id}`);
  await expectQuestion(page, 1);
  await pauseClock(page);
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.getByRole('dialog', { name: 'Submit the paper?' }).getByRole('button', { name: 'Submit paper' }).click();
  await expect(page).toHaveURL(new RegExp(`/mock/result/\\?id=${id}$`));
  // The result's detail loads apart, which needs the page's timers running again.
  await page.clock.resume();
  await expect(page.getByRole('heading', { level: 2, name: 'Marked script' })).toBeVisible();
  return { id, questionIds: started.questionIds, isFull: Boolean(paper.isFull) };
}

const LIVE_Q = () => outlineTopicIds('Q');

/** A mark as the result writes it: two places at most, with a true minus sign. */
const markOf = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return r < 0 ? `−${-r}` : String(r);
};

/** "45 s" or "2 min 5 s", as the script writes a time. */
const durationOf = (ms: number) => {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;
};

const topicOfId = (questionId: string) => (/^gen:([^.]+)\./.exec(questionId) as RegExpExecArray)[1] as string;
const chapterOfTopic = (topicId: string) => BLUEPRINT.Q.find((c) => c.topicIds.includes(topicId)) as (typeof BLUEPRINT.Q)[number];

/** The sprint of the result tests: 12 right, 4 wrong, 4 skipped; 6 marked (2 right, 4 wrong); later questions slower. */
const SPRINT_PLAN: Plan = (i) => ({
  answer: i < 12 ? 'right' : i < 16 ? 'wrong' : null,
  marked: i >= 10 && i < 16,
  msSpent: (20 + 5 * i) * 1000,
});

test('the result: headline, marks by part and chapter, what to practise, time, coach, script and mistakes', async ({ page }) => {
  test.setTimeout(90_000);
  const { questionIds } = await handIn(page, { courseId: 'Q', kind: 'sprint', topicIds: LIVE_Q(), seed: 'result' }, SPRINT_PLAN);
  expect(questionIds).toHaveLength(20);
  const main = page.getByRole('main');

  // Headline: the net mark with its parts. A sprint has no pass line.
  await expect(main.getByText('12 right, 4 wrong (−1), 4 skipped: 11 of 20', { exact: true })).toBeVisible();
  await expect(main.getByText(/^Pass line/)).toHaveCount(0);

  // The figures the page should show, worked out here from the paper as stored.
  const rows = questionIds.map((id, i) => {
    const p = SPRINT_PLAN(i);
    return { id, topicId: topicOfId(id), chapter: chapterOfTopic(topicOfId(id)), answer: p.answer, ms: p.msSpent as number };
  });
  const chapters = [...new Set(rows.map((r) => r.chapter))].sort((a, b) => BLUEPRINT.Q.indexOf(a) - BLUEPRINT.Q.indexOf(b));
  const tally = (rs: typeof rows) => {
    const right = rs.filter((r) => r.answer === 'right').length;
    const wrong = rs.filter((r) => r.answer === 'wrong').length;
    return { n: rs.length, net: right - wrong / 4, share: (right - wrong / 4) / rs.length };
  };

  // Marks by part and chapter: Paper 3's three parts, each chapter's net of its questions.
  const marks = page.getByRole('region', { name: 'Marks by part and chapter' });
  for (const part of ['A', 'B', 'C']) await expect(marks.getByRole('heading', { level: 3, name: new RegExp(`^Part ${part}`) })).toBeVisible();
  for (const chapter of chapters) {
    const t = tally(rows.filter((r) => r.chapter === chapter));
    await expect(marks.getByRole('listitem').filter({ hasText: chapter.title })).toContainText(`${markOf(t.net)} of ${t.n}`);
  }
  // A part with questions heads its mark; one without says so (which parts have live topics comes from the outline, ruling R2).
  for (const part of ['A', 'B', 'C'] as const) {
    const name = new RegExp(`^Part ${part}`);
    const heading = marks.getByRole('heading', { level: 3, name });
    // `has` is matched inside each div, so it names the heading from the page, not from the region.
    const block = marks.locator('div').filter({ has: page.getByRole('heading', { level: 3, name }) });
    const inPaper = chapters.filter((c) => c.part === part);
    if (inPaper.length > 0) {
      await expect(heading).toContainText(` of ${rows.filter((r) => r.chapter.part === part).length}`);
    } else {
      await expect(block).toContainText('No questions from this part in this paper.');
    }
  }

  // What to practise: the weakest 3 chapters (that lost marks), each to its weakest topic.
  const weak = chapters
    .map((chapter, order) => ({ chapter, order, ...tally(rows.filter((r) => r.chapter === chapter)) }))
    .filter((c) => c.net < c.n)
    .sort((a, b) => a.share - b.share || a.order - b.order)
    .slice(0, 3)
    .map(({ chapter }) => {
      const topics = [...new Set(rows.filter((r) => r.chapter === chapter).map((r) => r.topicId))];
      const scored = topics.map((topicId, order) => ({ topicId, order, ...tally(rows.filter((r) => r.topicId === topicId)) }));
      return (scored.sort((a, b) => a.share - b.share || a.order - b.order)[0] as { topicId: string }).topicId;
    });
  expect(weak.length).toBeGreaterThan(0);
  const practise = page.getByRole('region', { name: 'What to practise' }).getByRole('link', { name: /^Practise this/ });
  await expect(practise).toHaveCount(weak.length);
  for (const [i, topicId] of weak.entries()) {
    await expect(practise.nth(i)).toHaveAttribute('href', `/practice/play/?mode=topic&scope=${topicId}`);
  }

  // Time report: seconds a question by chapter against 72 s; of the chapters over it, the slowest two named.
  const time = page.getByRole('region', { name: 'Time per question' });
  await expect(time).toContainText("against the exam's pace of 72 s");
  const seconds = chapters.map((chapter) => {
    const rs = rows.filter((r) => r.chapter === chapter);
    return { chapter, s: Math.round(rs.reduce((n, r) => n + r.ms, 0) / rs.length / 1000) };
  });
  // The question open at hand-in gains a moment on screen, so a one-question chapter can read a second over.
  for (const { chapter, s } of seconds) await expect(time.getByRole('listitem').filter({ hasText: chapter.title })).toContainText(new RegExp(`(?<!\\d)(${s}|${s + 1}) s a question`));
  // The plan makes later questions slower (20 s, then 5 s more each), so the last chapters of this
  // paper run over 72 s: at least two are named.
  const slowest = seconds.filter(({ s }) => s > 72).sort((a, b) => b.s - a.s).slice(0, 2);
  expect(slowest).toHaveLength(2);
  const named = time.getByText(/^Slowest chapters:/);
  await expect(named).toHaveText(`Slowest chapters: ${slowest.map(({ chapter, s }) => `${chapter.title} (${s} s a question)`).join(' and ')}.`);
  await expect(time.getByText('Slowest', { exact: true })).toHaveCount(2);

  // Coach: 6 marked answers are not enough to advise on.
  const coach = page.getByRole('region', { name: 'Answer or skip?' });
  await expect(coach).toContainText('Mark the questions you are unsure of. After a few papers this card will tell you whether to answer or skip them.');
  await expect(coach).toContainText('6 answers marked for review, 2 right (33%), net +1');

  // Marked script: every question with the answer, the right answer, why and the time; filters.
  const script = page.getByRole('region', { name: 'Marked script' });
  const items = script.getByRole('article');
  await expect(items).toHaveCount(20);
  const wrong = script.getByRole('article', { name: 'Question 13', exact: true });
  await expect(wrong).toContainText('Wrong');
  await expect(wrong).toContainText('Your answer');
  await expect(wrong).toContainText('Right answer');
  await expect(wrong).toContainText('Why');
  await expect(wrong).toContainText(`Time: ${durationOf(SPRINT_PLAN(12).msSpent as number)}`);
  await expect(wrong).toContainText('Marked for review');
  await expect(wrong.getByRole('link', { name: 'Practise this concept: question 13' })).toHaveAttribute('href', /mode=concept&scope=Q\d+%3A/);
  const show = script.getByRole('group', { name: 'Show' });
  await show.getByRole('button', { name: 'Wrong', exact: true }).click();
  await expect(items).toHaveCount(4);
  await expect(script).toContainText('Showing 4 of 20 questions.');
  await show.getByRole('button', { name: 'Marked', exact: true }).click();
  await expect(items).toHaveCount(6);
  await show.getByRole('button', { name: 'All', exact: true }).click();
  await expect(items).toHaveCount(20);

  // The wrong answers opened mistakes.
  await page.goto('/mistakes/');
  await expect(page.getByRole('region', { name: 'Review' })).toContainText('4 mistakes waiting');
});

test('a practice paper and a full paper show the pass line', async ({ page }) => {
  test.setTimeout(90_000);
  const five: Plan = (i) => ({ answer: i < 5 ? 'right' : null });
  // With a chapter's only topic left out, the paper is the partial practice paper: its line is 40% of its marks.
  const fewerTopics = LIVE_Q().filter((id) => id !== 'Q15');
  const practice = await handIn(page, { courseId: 'Q', kind: 'full', topicIds: fewerTopics, seed: 'pass' }, five);
  expect(practice.isFull).toBe(false);
  const n = practice.questionIds.length;
  const mark = page.getByRole('region', { name: 'Your mark' });
  await expect(mark).toContainText(`Pass line: ${markOf(0.4 * n)} of ${n} (40% of the marks, as in the exam).`);
  await expect(mark).toContainText(`You are ${markOf(0.4 * n - 5)} short of it.`);

  // The same paper stored as a full one (every chapter ready) states the line plainly.
  await handIn(page, { courseId: 'Q', kind: 'full', topicIds: fewerTopics, seed: 'pass-full' }, five, undefined, { isFull: true });
  const full = page.getByRole('region', { name: 'Your mark' });
  await expect(full).toContainText(/Pass line: [\d.]+ of \d+\. You are [\d.]+ short of it\./);
  await expect(full).not.toContainText('as in the exam');
});

test('the coach says to skip more when not-sure answers lose marks', async ({ page }) => {
  // 11 marked answers, 1 right: 9% against the 20% break-even.
  await handIn(page, { courseId: 'Q', kind: 'topic', topicId: TOPIC, topicIds: [TOPIC], seed: 'coach' }, (i) => ({
    answer: i === 0 ? 'right' : i <= 10 ? 'wrong' : null,
    marked: i <= 10,
  }));
  const coach = page.getByRole('region', { name: 'Answer or skip?' });
  await expect(coach).toContainText('Your not-sure answers are costing marks: skip a question unless you can rule out at least two options.');
  await expect(coach).toContainText('11 answers marked for review, 1 right (9%), net −1.5');
  // Every question took 30 s: nothing to call slowest. A topic test has no pass line.
  await expect(page.getByRole('region', { name: 'Time per question' })).toContainText('All chapters within the 72-second pace.');
  await expect(page.getByRole('region', { name: 'Time per question' }).getByText(/^Slowest/)).toHaveCount(0);
  await expect(page.getByText(/^Pass line/)).toHaveCount(0);
});

test('a Paper 3 time report points to Calculator practice with a full page load; Paper 4 does not', async ({ page }) => {
  test.setTimeout(90_000);
  await handIn(page, { courseId: 'Q', kind: 'topic', topicId: TOPIC, topicIds: [TOPIC], seed: 'calc' }, (i) => ({ answer: i % 2 ? 'right' : 'wrong' }));
  const time = page.getByRole('region', { name: 'Time per question' });
  await expect(time.getByText('Slow on calculations? Practise on Calculator practice')).toBeVisible();
  // A plain link: Keypad Coach is a standalone page outside the app's router.
  await expect(time.getByRole('link', { name: 'Calculator practice' })).toHaveAttribute('href', '/numpad/');

  const economics = outlineTopicIds('E')[0];
  test.skip(economics === undefined, 'No Paper 4 topic is live yet.');
  await handIn(page, { courseId: 'E', kind: 'topic', topicId: economics as string, topicIds: [economics as string], seed: 'calc-e' }, () => ({ answer: 'right' }));
  await expect(page.getByRole('region', { name: 'Time per question' })).toContainText("against the exam's pace of 72 s");
  await expect(page.getByRole('region', { name: 'Time per question' }).getByRole('link', { name: 'Calculator practice' })).toHaveCount(0);
});

test('when no question was opened, the time report says so and judges no pace', async ({ page }) => {
  // A paper handed in by its clock with nothing stored: no question was ever opened.
  await seedLearner(page, { courseId: 'Q' });
  const id = await startTopicTest(page);
  const paper = (await stored(page, 'mock_started')).find((e) => e.payload.mockId === id)?.payload as { startedAt: number; deadline: number };
  await seedLearner(page, {
    courseId: 'Q',
    events: [
      { type: 'mock_started', at: paper.startedAt, payload: paper },
      { type: 'mock_submitted', at: paper.deadline, payload: { mockId: id, reason: 'time', at: paper.deadline } },
    ],
  });
  await page.goto(`/mock/result/?id=${id}`);
  const time = page.getByRole('region', { name: 'Time per question' });
  await expect(time).toContainText('No question was opened.');
  await expect(time).not.toContainText('All chapters within');
  await expect(time.getByText(/^Slowest/)).toHaveCount(0);
});

test('the result fits 320 px without scrolling sideways', async ({ page }) => {
  test.skip(test.info().project.name !== 'phone', 'The width is set here; one project is enough.');
  await page.setViewportSize({ width: 320, height: 640 });
  await handIn(page, { courseId: 'Q', kind: 'topic', topicId: TOPIC, topicIds: [TOPIC], seed: 'narrow' }, (i) => ({ answer: i % 3 === 0 ? 'wrong' : 'right', marked: i % 4 === 0 }));
  await expectNoHorizontalScroll(page);
});

for (const { skin, theme } of COMBINATIONS) {
  test(`the result passes axe at 1280 and 390 px (${skin} ${theme})`, async ({ page }) => {
    test.skip(test.info().project.name !== 'laptop', 'Both widths are set here; one project is enough.');
    test.setTimeout(90_000);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await handIn(
        page,
        { courseId: 'Q', kind: 'topic', topicId: TOPIC, topicIds: [TOPIC], seed: `axe-${width}` },
        (i) => ({ answer: i % 3 === 0 ? 'wrong' : i % 5 === 0 ? null : 'right', marked: i % 4 === 0 }),
        { skin, theme },
      );
      expect((await new AxeBuilder({ page }).exclude('nextjs-portal').analyze()).violations).toEqual([]);
    }
  });
}

// ---- The hub, history and the ways in ----

/** The rules every rehearsal card states before it starts. */
const RULES = '−¼ for each wrong answer; skipped questions score 0; the clock cannot be paused.';

/** "N of M chapters ready" for the topics of `courseId` in the outline, by the blueprint, and the full paper's size. */
function coverageOf(courseId: 'Q' | 'E'): { line: string; full: number } {
  const live = new Set(outlineTopicIds(courseId));
  const chapters = BLUEPRINT[courseId].filter((c) => c.topicIds.some((id) => live.has(id)));
  return { line: `${chapters.length} of ${BLUEPRINT[courseId].length} chapters ready`, full: chapters.reduce((n, c) => n + c.questions, 0) };
}

const rehearsals = (page: Page) => page.getByRole('region', { name: 'Rehearsals' });
/** Chooses a paper on the hub (a radio drawn as a chip: the click lands on its label). */
const choosePaper = (page: Page, n: number) => page.getByRole('radiogroup', { name: 'Paper' }).locator('label').filter({ hasText: `Paper ${n} ·` }).click();

test('the hub offers the four rehearsals with the coverage, starts one, and offers to resume it', async ({ page }) => {
  await seedLearner(page, { courseId: 'Q' });
  await page.goto('/mock/');
  await expect(page.getByRole('heading', { level: 1, name: 'Mock papers' })).toBeVisible();
  await expect(page.getByRole('radio', { name: /^Paper 3/ })).toBeChecked();
  const { line, full } = coverageOf('Q');
  await expect(page.getByText(line, { exact: true })).toBeVisible();

  const cards = rehearsals(page).getByRole('listitem');
  await expect(cards).toHaveCount(4);
  const fullTitle = full === 100 ? 'Full paper' : `Practice paper (${full} questions)`;
  await expect(cards.getByRole('heading', { level: 2 })).toHaveText([fullTitle, 'Half paper', 'MCQ sprint', 'Topic test']);
  await expect(cards.nth(0)).toContainText(full === 100 ? '100 questions · 2 hours' : `${full} questions · `);
  await expect(cards.nth(1)).toContainText(`${Math.round(full / 2)} questions · `);
  await expect(cards.nth(2)).toContainText('20 questions · 24 minutes');
  await expect(cards.nth(3)).toContainText('15 questions · 18 minutes');
  await expect(rehearsals(page).getByText(RULES, { exact: true })).toHaveCount(4);
  // Each Start keeps its live region, which leaves no gap under the button until it speaks.
  await expect(rehearsals(page).getByRole('status')).toHaveCount(4);
  for (const button of await rehearsals(page).getByRole('button', { name: /^Start/ }).all()) {
    const below = await button.evaluate((b) => (b.parentElement as HTMLElement).getBoundingClientRect().bottom - b.getBoundingClientRect().bottom);
    expect(below).toBeLessThanOrEqual(1);
  }

  // A topic test on a live topic, started from the hub, opens the paper.
  await cards.nth(3).getByRole('combobox', { name: 'Topic' }).selectOption(TOPIC);
  await page.getByRole('button', { name: 'Start topic test' }).click();
  await expect(page).toHaveURL(/\/mock\/run\/\?id=/);
  await expectQuestion(page, 1);
  const started = (await stored(page, 'mock_started'))[0]?.payload as { mockId: string; kind: string; topicId: string; questionIds: string[] };
  expect(started).toMatchObject({ kind: 'topic', topicId: TOPIC });
  expect(started.questionIds).toHaveLength(15);

  // Back at the hub, the open paper is resumed rather than started again.
  await page.goto('/mock/');
  const resume = page.getByRole('link', { name: 'Resume: 18 min left' });
  await expect(resume).toHaveAttribute('href', `/mock/run/?id=${started.mockId}`);
  await expect(page.getByRole('button', { name: /^Start/ })).toHaveCount(0);
  await resume.click();
  await expectQuestion(page, 1);
  expect(await stored(page, 'mock_started')).toHaveLength(1);
});

test('a paper with no topics offers no mock', async ({ page }) => {
  // Paper 4 as it was before its first topics: the outline holds none of them.
  await page.route('**/outline.2.json', async (route) => {
    const outline = (await (await route.fetch()).json()) as { courses: { id: string; units: { topics: unknown[] }[] }[] };
    for (const course of outline.courses) if (course.id === 'E') course.units = course.units.map((u) => ({ ...u, topics: [] }));
    await route.fulfill({ json: outline });
  });
  await seedLearner(page, { courseId: 'E' });
  await page.goto('/mock/');
  await expect(page.getByRole('radio', { name: /^Paper 4/ })).toBeChecked();
  await expect(page.getByText('No topics of this paper are ready yet.')).toBeVisible();
  await expect(rehearsals(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Start/ })).toHaveCount(0);

  // The written papers have no mocks yet.
  await choosePaper(page, 1);
  await expect(page.getByText('Written-paper mocks come later.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Start/ })).toHaveCount(0);
  await choosePaper(page, 3);
  await expect(page.getByText(coverageOf('Q').line, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Start/ })).toHaveCount(4);
});

/** Each history paper: when it was set (days ago), its time used, how it was handed in, and its answers. */
const HISTORY: readonly { id: string; daysAgo: number; minutes: number; reason: 'submit' | 'time'; answer: (i: number) => 'right' | 'wrong' | null }[] = [
  { id: 'hist-1', daysAgo: 3, minutes: 10, reason: 'submit', answer: (i) => (i < 10 ? 'right' : 'wrong') },
  { id: 'hist-2', daysAgo: 2, minutes: 12, reason: 'submit', answer: (i) => (i < 12 ? 'right' : null) },
  { id: 'hist-3', daysAgo: 1, minutes: 18, reason: 'time', answer: (i) => (i < 6 ? 'right' : i < 10 ? 'wrong' : null) },
];

/**
 * Seeds a Paper 3 learner with three handed-in topic tests on the same 15 questions (HISTORY): nets
 * 8.75, 12 and 5 of 15 (58%, 80%, 33%), accuracy 67%, 100% and 60%.
 */
async function seedHistory(page: Page, look?: { skin: string; theme: string }): Promise<void> {
  if (look) await saveLook(page, look.skin, look.theme, { courseId: 'Q' });
  else await seedLearner(page, { courseId: 'Q' });
  const id = await startTopicTest(page);
  const key = await page.evaluate((m) => (window as unknown as Bridge).__fl.mockAnswerKey(m), id);
  const paper = (await stored(page, 'mock_started')).find((e) => e.payload.mockId === id)?.payload as { questionIds: string[] };
  const events: NonNullable<Fixture['events']> = [];
  for (const h of HISTORY) {
    const startedAt = new Date().setHours(9, 0, 0, 0) - h.daysAgo * 86_400_000;
    const deadline = startedAt + paper.questionIds.length * 72_000;
    events.push({ type: 'mock_started', at: startedAt, payload: { ...paper, mockId: h.id, startedAt, deadline } });
    paper.questionIds.forEach((questionId, i) => {
      const answer = h.answer(i);
      if (answer === null) return;
      const right = key[questionId] as string;
      const option = answer === 'right' ? right : right === 'a' ? 'b' : 'a';
      events.push({ type: 'mock_answer', at: startedAt + 1000 + i, payload: { mockId: h.id, questionId, option, marked: false, msSpent: 30_000 } });
    });
    const at = h.reason === 'time' ? deadline : startedAt + h.minutes * 60_000;
    events.push({ type: 'mock_submitted', at, payload: { mockId: h.id, reason: h.reason, at } });
  }
  await seedLearner(page, { courseId: 'Q', events });
}

const TREND = 'Net mark of the last 3 papers, oldest first: 58%, 80%, 33%';

test('the history lists past papers newest first with their figures and a trend, and each opens its result', async ({ page }) => {
  await seedHistory(page);
  await page.goto('/mock/');
  const history = page.getByRole('region', { name: 'Your mock papers' });
  const rows = history.getByRole('listitem');
  await expect(rows).toHaveCount(3);
  for (const [i, figures] of [
    ['Net 5 of 15 (33%)', 'Accuracy 60%', 'Time used 18 minutes'],
    ['Net 12 of 15 (80%)', 'Accuracy 100%', 'Time used 12 minutes'],
    ['Net 8.75 of 15 (58%)', 'Accuracy 67%', 'Time used 10 minutes'],
  ].entries()) {
    for (const text of figures) await expect(rows.nth(i)).toContainText(text);
    await expect(rows.nth(i)).toContainText('Topic test · Simple and compound interest');
  }
  await expect(history.getByRole('img', { name: TREND })).toBeVisible();

  await rows.nth(0).getByRole('link').click();
  await expect(page).toHaveURL(/\/mock\/result\/\?id=hist-3$/);
  await expect(page.getByText('6 right, 4 wrong (−1), 5 skipped: 5 of 15', { exact: true })).toBeVisible();

  // The progress page shows the same history and trend.
  await page.goto('/progress/');
  const mocks = page.getByRole('region', { name: 'Mock papers' });
  await expect(mocks.getByRole('img', { name: TREND })).toBeVisible();
  await expect(mocks.getByRole('listitem')).toHaveCount(3);
  await expect(mocks.getByText('No Paper 4 mocks handed in yet.')).toBeVisible();
});

test('the Practice screen has a Mock papers tile that opens the hub', async ({ page }) => {
  await seedLearner(page, { courseId: 'Q' });
  await page.goto('/practice/');
  const tile = page.getByRole('region', { name: 'Ways to practise' }).getByRole('link', { name: 'Mock papers', exact: true });
  await expect(tile).toHaveAccessibleDescription(
    /^Exam-style papers for Papers 3 and 4: the real clock, −¼ marking, and a result that tells you what to practise\./,
  );
  await tile.click();
  await expect(page).toHaveURL(/\/mock\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Mock papers' })).toBeVisible();
});

test('"Go to" offers Mock papers and each paper\'s mock', async ({ page }) => {
  await seedLearner(page, { courseId: 'Q' });
  await page.goto('/practice/');
  await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible();
  const apple = await page.evaluate(() => /mac|iphone|ipad|ipod/i.test(navigator.platform) || /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent));
  await page.keyboard.press(apple ? 'Meta+k' : 'Control+k');
  const dialog = page.getByRole('dialog', { name: 'Go to' });
  await expect(dialog).toBeVisible();
  await page.keyboard.type('mock');
  await expect(dialog.getByRole('option')).toHaveText([/^Mock papers/, /^Paper 3 mock/, /^Paper 4 mock/]);
  await dialog.getByRole('option', { name: /^Paper 4 mock/ }).click();
  await expect(page).toHaveURL(/\/mock\/\?paper=E$/);
  await expect(page.getByRole('radio', { name: /^Paper 4/ })).toBeChecked();
});

for (const { skin, theme } of COMBINATIONS) {
  test(`the hub and the mock history pass axe at 1280 and 390 px (${skin} ${theme})`, async ({ page }) => {
    test.skip(test.info().project.name !== 'laptop', 'Both widths are set here; one project is enough.');
    test.setTimeout(90_000);
    await seedHistory(page, { skin, theme });
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/mock/');
      await expect(page.getByRole('region', { name: 'Your mock papers' }).getByRole('img')).toBeVisible();
      expect((await new AxeBuilder({ page }).exclude('nextjs-portal').analyze()).violations).toEqual([]);
      await page.goto('/progress/');
      await expect(page.getByRole('region', { name: 'Mock papers' }).getByRole('img')).toBeVisible();
      expect((await new AxeBuilder({ page }).exclude('nextjs-portal').analyze()).violations).toEqual([]);
    }
  });
}

test('the hub and the history fit 320 px without scrolling sideways', async ({ page }) => {
  test.skip(test.info().project.name !== 'phone', 'The width is set here; one project is enough.');
  await page.setViewportSize({ width: 320, height: 640 });
  await seedHistory(page);
  await page.goto('/mock/');
  await expect(page.getByRole('region', { name: 'Your mock papers' }).getByRole('img')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.goto('/progress/');
  await expect(page.getByRole('region', { name: 'Mock papers' }).getByRole('img')).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test('on the hub and a paper, the sidebar marks Mock papers alone', async ({ page }) => {
  test.skip(test.info().project.name !== 'laptop', 'The sidebar shows from 1024 px.');
  await seedLearner(page, { courseId: 'Q' });
  const id = await startTopicTest(page);
  const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true });
  const current = nav.locator('a[aria-current]');
  await page.goto('/mock/');
  await expect(page.getByRole('heading', { level: 1, name: 'Mock papers' })).toBeVisible();
  await expect(current).toHaveCount(1);
  await expect(nav.getByRole('link', { name: 'Mock papers' })).toHaveAttribute('aria-current', 'page');
  await page.goto(`/mock/run/?id=${id}`);
  await expectQuestion(page, 1);
  await expect(current).toHaveCount(1);
  await expect(nav.getByRole('link', { name: 'Mock papers' })).toHaveAttribute('aria-current', 'true');
  await expect(nav.getByRole('link', { name: 'Practice', exact: true })).not.toHaveAttribute('aria-current');
});
