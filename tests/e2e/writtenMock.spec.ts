import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectNoHorizontalScroll, outlineTopicIds, readStore, saveLook, seedLearner } from './helpers';

/** Mocks of the papers of Intermediate and Final: multiple choice on cases, and written answers the learner marks. */

type Group = { label: string; ids: string[]; compulsory: boolean };
type Started = { mockId: string; kind: string; courseId: string; questionIds: string[]; paper: { marks: number; answerAny: number; groups: Group[] } };
type Bridge = {
  __fl: {
    startMock: (input: { courseId: string; kind: string; topicIds: string[]; topicId?: string; seed?: string }) => Promise<string>;
    mockAnswerKey: (mockId: string) => Promise<Record<string, string>>;
    answerMock: (mockId: string, change: { questionId: string; option?: string | null; marked?: boolean; msSpent: number }) => Promise<void>;
  };
};
type Row = { type: string; payload: Record<string, unknown> };

const stored = async (page: Page, type: string) => (await readStore<Row>(page, 'events')).filter((e) => e.type === type);
const paperOf = async (page: Page) => (await stored(page, 'mock_started'))[0]?.payload as unknown as Started;

/** The test bridge is there once the store is open, a moment after the page. */
const bridge = (page: Page) => page.waitForFunction(() => Boolean((window as unknown as Partial<Bridge>).__fl));

const start = async (page: Page, courseId: string, kind: 'full' | 'sprint') => {
  await bridge(page);
  return page.evaluate((input) => (window as unknown as Bridge).__fl.startMock(input), { courseId, kind, topicIds: outlineTopicIds(courseId), seed: 'e2e' });
};

/** Answers questions of the open paper through the store: `right` ones with the key, `done` ones on paper. */
async function answer(page: Page, mockId: string, right: readonly string[], done: readonly string[]): Promise<void> {
  await bridge(page);
  await page.evaluate(
    async ([id, choices, written]) => {
      const { mockAnswerKey, answerMock } = (window as unknown as Bridge).__fl;
      const key = await mockAnswerKey(id);
      for (const q of choices) await answerMock(id, { questionId: q, option: key[q] ?? null, msSpent: 1000 });
      for (const q of written) await answerMock(id, { questionId: q, option: 'done', msSpent: 1000 });
    },
    [mockId, right, done] as const,
  );
}

const wide = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;
async function openPalette(page: Page) {
  if (wide(page)) return page.getByRole('complementary', { name: 'Question palette' });
  await page.getByRole('button', { name: 'Questions', exact: true }).click();
  return page.getByRole('dialog', { name: 'Question palette' });
}

test('a paper of Intermediate is started, sat, handed in and marked by the learner', async ({ page }) => {
  await seedLearner(page, { courseId: 'S' });
  await page.goto('/mock/');
  await expect(page.getByText('50 marks · 1 h 30 min')).toBeVisible();
  // A paper of 50 marks is a half already.
  await expect(page.getByRole('button', { name: /^Start/ })).toHaveCount(3);
  await page.getByRole('button', { name: 'Start full paper' }).click();
  await expect(page).toHaveURL(/\/mock\/run\/\?id=/);

  // The first question is on a case, whose text is above it.
  await expect(page.getByRole('heading', { level: 2, name: 'Multiple choice 1' })).toBeVisible();
  await expect(page.locator('details[open] > summary', { hasText: 'The case' })).toBeVisible();
  const paper = await paperOf(page);
  expect(paper).toMatchObject({ courseId: 'S', kind: 'full', paper: { marks: 50, answerAny: 2 } });
  await page.getByRole('radiogroup', { name: 'Choose one answer' }).getByRole('radio').first().click();

  // A written question says what must be answered, and is ticked once it is on paper.
  const [compulsory, , , last] = paper.paper.groups;
  const palette = await openPalette(page);
  await palette.getByRole('button', { name: /^Question 1a?, / }).click();
  await expect(page.getByText('Question 1 is compulsory. Answer any 2 of the other 3.').first()).toBeVisible();
  await page.getByRole('checkbox', { name: 'I have written this answer' }).check();
  await expect.poll(async () => (await stored(page, 'mock_answer')).some((e) => e.payload.questionId === compulsory?.ids[0] && e.payload.option === 'done')).toBe(true);

  // One question more than asked for is said so.
  await page.goto('/mock/');
  await answer(page, paper.mockId, [], paper.paper.groups.slice(1).map((g) => g.ids[0] as string));
  await page.goto(`/mock/run/?id=${paper.mockId}`);
  await (await openPalette(page)).getByRole('button', { name: /^Question 4a?, / }).click();
  await expect(page.getByText('You have begun 3. Only the first 2 in the paper are counted', { exact: false })).toBeVisible();

  await page.getByRole('button', { name: 'Submit', exact: true }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: /^Submit/ }).click();
  await expect(page).toHaveURL(/\/mock\/result\/\?id=/);
  await expect(page.getByText('3 written answers are waiting for you to mark.', { exact: false })).toBeVisible();

  // Marking the first answer: tick its first step, save, and the count goes down.
  const first = page.getByRole('article', { name: compulsory?.label ?? '', exact: true });
  await first.getByRole('checkbox').first().check();
  await first.getByRole('button', { name: /^Save marks/ }).click();
  await expect(first.getByText(/^You gave /)).toBeVisible();
  await expect(page.getByText('2 written answers are waiting for you to mark.', { exact: false })).toBeVisible();
  expect((await stored(page, 'mock_marked')).map((e) => e.payload)).toMatchObject([{ mockId: paper.mockId, questionId: compulsory?.ids[0], ticked: [0] }]);
  await expect(page.getByRole('article', { name: last?.label ?? '', exact: true }).getByText('Not counted: more than asked for')).toBeVisible();

  // The marks are still there after a reload, and in the history.
  await page.reload();
  await expect(page.getByRole('article', { name: compulsory?.label ?? '', exact: true }).getByText(/^You gave /)).toBeVisible();
  await page.goto('/mock/');
  await expect(page.getByText(/ of 50 .*so far · 2 written answers to mark/)).toBeVisible();
});

test('the open-book paper sets five case studies, each with its text over its written part', async ({ page }) => {
  await seedLearner(page, { courseId: 'I' });
  await page.goto('/mock/');
  await expect(page.getByText('100 marks · 4 hours')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Start/ })).toHaveCount(4);
  await expect(page.getByRole('button', { name: 'Start full paper' })).toBeVisible();
  const id = await start(page, 'I', 'full');
  await page.goto(`/mock/run/?id=${id}`);
  await expect(page.getByRole('heading', { level: 2, name: 'Case 1, question 1' })).toBeVisible();
  await expect(page.getByText('Answer any 4 of the 5 case studies.', { exact: false })).toBeVisible();
  // The case is read first, so a question on a new case opens at its top.
  await expect(page.locator('details[open] > summary', { hasText: 'The case' })).toBeInViewport();
  const palette = await openPalette(page);
  await expect(palette.getByRole('list', { name: /^Case \d$/ })).toHaveCount(5);
  await palette.getByRole('button', { name: /^Case 2, question \d, written, / }).click();
  await expect(page.getByRole('heading', { level: 2, name: /^Case 2, question \d, written/ })).toBeVisible();
  await expect(page.locator('details[open] > summary', { hasText: 'The case' })).toBeVisible();
});

test('a multiple-choice sprint all right scores full marks, and Progress lists it', async ({ page }) => {
  await seedLearner(page, { courseId: 'F' });
  const id = await start(page, 'F', 'sprint');
  const { questionIds } = await paperOf(page);
  await answer(page, id, questionIds, []);
  await page.goto(`/mock/run/?id=${id}`);
  await page.getByRole('button', { name: 'Submit', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: /^Submit/ }).click();
  await expect(page).toHaveURL(/\/mock\/result\/\?id=/);
  await expect(page.getByRole('region', { name: 'Your mark' }).getByText('15 of 15', { exact: true })).toBeVisible();
  await page.goto('/progress/');
  await expect(page.getByText('15 of 15 (100%)')).toBeVisible();
});

for (const [skin, theme] of [
  ['quantmaster', 'light'],
  ['lumen', 'dark'],
] as const) {
  test(`the hub, a written question and the result pass axe and fit 320 px (${theme})`, async ({ page }) => {
    await saveLook(page, skin, theme, { courseId: 'F' });
    const check = async () => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      const size = page.viewportSize();
      await page.setViewportSize({ width: 320, height: 720 });
      // The page may still be laying itself out for the new width; what stays too wide fails.
      await expect(() => expectNoHorizontalScroll(page)).toPass({ timeout: 5000 });
      if (size) await page.setViewportSize(size);
    };
    await page.goto('/mock/');
    await expect(page.getByRole('button', { name: 'Start full paper' })).toBeVisible();
    await check();
    const id = await start(page, 'F', 'full');
    const { questionIds, paper } = await paperOf(page);
    const written = paper.groups.flatMap((g) => g.ids);
    await answer(page, id, questionIds.filter((q) => !written.includes(q)).slice(0, 3), written.slice(0, 1));
    await page.goto(`/mock/run/?id=${id}`);
    await expect(page.getByRole('heading', { level: 2, name: 'Multiple choice 1' })).toBeVisible();
    await check();
    await (await openPalette(page)).getByRole('button', { name: /^Question 1a?, / }).click();
    await expect(page.getByRole('checkbox', { name: 'I have written this answer' })).toBeChecked();
    await check();
    await page.getByRole('button', { name: 'Submit', exact: true }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: /^Submit/ }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Written answers' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Multiple choice, marked' })).toBeVisible();
    await check();
  });
}
