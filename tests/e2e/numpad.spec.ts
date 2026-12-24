import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { COMBINATIONS, expectNoHorizontalScroll, greeting, isStatic, saveLook, seedLearner } from './helpers';

/**
 * Keypad Coach, the standalone trainer in public/numpad/ (index.html, which loads app.js and app.css by
 * relative URL). `next dev` serves public files
 * only by their exact name, so the dev run opens /numpad/index.html; the static export also answers /numpad/.
 */
const PAGE = isStatic ? '/numpad/' : '/numpad/index.html';
const STORE = 'fl-numpad-v1';

/** Starts with onboarding done (and a layout) unless this browser already holds progress. */
async function seed(page: Page, layout: 'pad' | 'calc' = 'pad', theme?: 'light' | 'dark'): Promise<void> {
  await page.addInitScript(
    ([key, l, t]) => {
      if (t) localStorage.setItem('fl-theme', t);
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ v: 1, onboarded: true, layout: l }));
    },
    [STORE, layout, theme ?? ''] as const,
  );
}

const tape = (page: Page) => page.locator('#tape');
/** The token the tape expects next, once the drill has drawn its first frame. */
async function nextToken(page: Page): Promise<string> {
  await expect(tape(page)).toHaveAttribute('data-next', /.+/);
  return (await tape(page).getAttribute('data-next')) ?? '';
}
const CODE: Record<string, string> = {
  '.': 'NumpadDecimal', '+': 'NumpadAdd', '-': 'NumpadSubtract', '*': 'NumpadMultiply', '/': 'NumpadDivide', enter: 'NumpadEnter',
};
const codeOf = (t: string) => CODE[t] ?? `Numpad${t}`;

/** Opens a sidebar entry; on narrow screens the sidebar is a drawer behind the menu button. */
async function openNav(page: Page, selector: string): Promise<void> {
  const menu = page.locator('#menuBtn');
  if (await menu.isVisible()) await menu.click();
  await page.locator(selector).click();
}

test('loads with no console errors and offers both layouts', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(PAGE);
  const onboarding = page.locator('#dOnb');
  await expect(onboarding.getByRole('heading', { name: 'I practise on…' })).toBeVisible();
  await onboarding.getByRole('button', { name: 'Computer number pad' }).click();
  await onboarding.getByRole('button', { name: /^Skip/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Home keys' })).toBeVisible();
  await nextToken(page);
  expect(errors).toEqual([]);
});

test('number pad keys by code advance Lesson 1, and a wrong key counts an error without advancing', async ({ page }) => {
  await seed(page);
  await page.goto(PAGE);
  await expect(page.locator('#tapeCount')).toHaveText('Item 1 of 16');
  // The first item of Lesson 1 is always 456.
  expect(await nextToken(page)).toBe('4');
  await page.keyboard.press('Numpad4');
  await expect(tape(page)).toHaveAttribute('data-next', '5');
  await page.keyboard.press('Numpad5');
  // No speed figure until there is enough to measure (10 presses and 3 seconds).
  await expect(page.locator('#sKpm')).toHaveText('—');
  await page.keyboard.press('Numpad6');
  await expect(page.locator('#tapeCount')).toHaveText('Item 2 of 16');

  const expected = await nextToken(page);
  const wrong = expected === '9' ? 'Numpad8' : 'Numpad9';
  await page.keyboard.press(wrong);
  await expect(page.locator('#sErr')).toHaveText('1');
  await expect(page.locator('#tapeMsg')).toContainText('Wrong key');
  await expect(tape(page)).toHaveAttribute('data-next', expected);
  await expect(page.locator('#tapeCount')).toHaveText('Item 2 of 16');
});

test('switching to the Simple calculator shows GT and M+', async ({ page }) => {
  await seed(page);
  await page.goto(PAGE);
  await expect(page.locator('#pad [data-t="gt"]')).toHaveCount(0);
  await openNav(page, '[data-layout="calc"]');
  await expect(page.locator('#pad [data-t="gt"]')).toBeVisible();
  await expect(page.locator('#pad [data-t="m+"]')).toBeVisible();
  await expect(page.locator('#lcdNum')).toBeVisible();
});

test('the emulator keeps a constant for powers and works out × %', async ({ page }) => {
  await seed(page, 'calc');
  await page.goto(PAGE);
  await openNav(page, '[data-go="calcfree"]');
  await expect(page.getByRole('heading', { level: 1, name: 'Free calculator' })).toBeVisible();
  for (const k of ['Numpad1', 'NumpadDecimal', 'Numpad0', 'Numpad8', 'NumpadMultiply', 'NumpadEnter', 'NumpadEnter', 'NumpadEnter']) {
    await page.keyboard.press(k);
  }
  await expect(page.locator('#lcdNum')).toHaveText('1.36048896');
  await page.keyboard.press('Shift+Escape');
  for (const k of ['Numpad2', 'Numpad4', 'Numpad5', 'Numpad0', 'NumpadMultiply', 'Numpad1', 'Numpad8', '%']) await page.keyboard.press(k);
  await expect(page.locator('#lcdNum')).toHaveText('441.');
});

/** Keys as written on the calculator, typed on the keyboard in the free calculator (Esc is C there). */
const CALC_KEYS: Record<string, string> = {
  '+': 'NumpadAdd', '−': 'NumpadSubtract', '×': 'NumpadMultiply', '÷': 'NumpadDivide', '=': 'NumpadEnter', '%': '%', '√': 's', 'M+': 'p', C: 'Escape',
};
async function keySeq(page: Page, seq: string): Promise<void> {
  await page.keyboard.press('Shift+Escape');
  for (const w of seq.split(' ')) {
    if (CALC_KEYS[w]) await page.keyboard.press(CALC_KEYS[w]);
    else for (const ch of w) await page.keyboard.press(ch === '.' ? 'NumpadDecimal' : `Numpad${ch}`);
  }
}

test('no stale constant, full precision behind the display, and C pressed twice', async ({ page }) => {
  await seed(page, 'calc');
  await page.goto(PAGE);
  await openNav(page, '[data-go="calcfree"]');
  const lcd = page.locator('#lcdNum');
  const cases: [string, string][] = [
    ['5 + 3 = 2450 × 18 % =', '441.'],
    ['3 × 5 = 100 + 10 % =', '110.'],
    ['5 + 3 = 9 √ =', '3.'],
    ['5 + 3 = 100 M+ =', '100.'],
    ['2 ÷ 3 =', '0.666666666667'],
    ['1 ÷ 3 × 3 =', '1.'],
    ['1000 ÷ 3 × 3 =', '1000.'],
    ['5 + 3 C C 4 =', '4.'],
  ];
  for (const [seq, shown] of cases) {
    await keySeq(page, seq);
    await expect(lcd, seq).toHaveText(shown);
  }
});

test('Enter on a real control acts on it during a drill, and Resume works from the keyboard', async ({ page }) => {
  await seed(page);
  await page.goto(PAGE);
  await nextToken(page);
  await page.keyboard.press('Numpad4');
  await expect(tape(page)).toHaveAttribute('data-next', '5');
  const help = page.locator('#helpBtn');
  if (!(await help.isVisible())) test.skip();
  for (let i = 0; i < 40 && !(await help.evaluate((el) => el === document.activeElement)); i += 1) await page.keyboard.press('Shift+Tab');
  await expect(help).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#dHelp')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#dHelp')).toBeHidden();
  // Esc now pauses the drill; Enter on the focused Resume button resumes it.
  await page.keyboard.press('Escape');
  await expect(page.locator('#ovl')).toBeVisible();
  await expect(page.locator('#ovlBtn')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#ovl')).toBeHidden();
  await page.keyboard.press('Numpad5');
  await expect(tape(page)).toHaveAttribute('data-next', '6');
});

/** The Simple calculator side, set to follow Lesson 1 at 200 keys a minute; `extra` merges into the saved state. */
async function seedFollow(page: Page, extra: Record<string, unknown> = {}): Promise<void> {
  await page.addInitScript(
    ([key, more]) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify({ v: 1, onboarded: true, layout: 'calc', hints: { numlock: true }, settings: { unlockAll: true }, tempo: { L1: 200 }, ...more }));
      }
    },
    [STORE, extra] as const,
  );
}
const step = (page: Page) => page.evaluate(() => Number(document.getElementById('tape')?.dataset.step ?? 0));

test.describe('Simple calculator: follow along', () => {
  test('rolls on with no key input, shows the display after =, and Space and the arrows control it', async ({ page }) => {
    await seedFollow(page);
    await page.goto(PAGE);
    await page.getByRole('button', { name: 'Start the lesson' }).click();
    // No key is pressed: the drill advances on its own after the 3-2-1 count-in.
    await expect.poll(() => step(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(3);
    // After =, the hint shows what the display should read, worked out by the emulator.
    await expect(page.locator('#rollHint')).toContainText('Your display should read', { timeout: 20_000 });
    const hint = (await page.locator('#rollHint').textContent()) ?? '';
    const lcd = (await page.locator('#lcdNum').textContent()) ?? '';
    expect(hint.replace(/^.*read: /, '').replace(/,/g, '')).toBe(lcd.replace(/\.$/, ''));
    // Space pauses and resumes; the arrows step the pace down and up.
    await page.keyboard.press('Space');
    await expect(page.locator('#rPause')).toHaveText('Resume');
    const held = await step(page);
    await page.waitForTimeout(900);
    expect(await step(page)).toBe(held);
    await page.keyboard.press('Space');
    await expect.poll(() => step(page)).toBeGreaterThan(held);
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#rollTempo')).toHaveText('180');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#rollTempo')).toHaveText('200');
  });

  test('the self-check skips itself after 5 seconds and the session rolls on', async ({ page }) => {
    await page.clock.install();
    await seedFollow(page);
    await page.goto(PAGE);
    await page.getByRole('button', { name: 'Start the lesson' }).click();
    const prompt = page.getByRole('heading', { name: /^Did (it|your display match)\?$/ });
    // Step the clock until the drill ends (about 35 s at this pace); nothing is pressed.
    for (let i = 0; i < 90 && !(await prompt.isVisible()); i += 1) await page.clock.runFor(500);
    await expect(prompt).toBeVisible();
    await expect(page.locator('.selfcheck')).toContainText('Your display should read');
    await page.clock.runFor(10_500);
    await expect(prompt).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Drill 2 of 3' })).toBeVisible();
  });

  test('pausing in the last seconds of a drill and resuming still ends the drill', async ({ page }) => {
    await page.clock.install();
    await seedFollow(page);
    await page.goto(PAGE);
    await page.getByRole('button', { name: 'Start the lesson' }).click();
    const total = await page.locator('#track .ch').count();
    for (let i = 0; i < 200 && (await step(page)) < total; i += 1) await page.clock.runFor(250);
    expect(await step(page)).toBe(total);
    // One more beat finishes the last item; the drill is then waiting out its last 2 seconds.
    await page.clock.runFor(400);
    await page.keyboard.press('Space');
    await expect(page.locator('#rPause')).toHaveText('Resume');
    await page.clock.runFor(3_000);
    await expect(page.locator('.selfcheck')).toHaveCount(0);
    await page.keyboard.press('Space');
    await page.clock.runFor(2_500);
    await expect(page.locator('.selfcheck')).toBeVisible();
  });

  test('speeding up just before a drill ends records the pace held, not the last one', async ({ page }) => {
    await page.clock.install();
    await seedFollow(page, { tempo: { L1: 60 } });
    await page.goto(PAGE);
    await page.getByRole('button', { name: 'Start the lesson' }).click();
    const total = await page.locator('#track .ch').count();
    for (let i = 0; i < 400 && (await step(page)) < total - 2; i += 1) await page.clock.runFor(500);
    for (let i = 0; i < 6; i += 1) await page.keyboard.press('ArrowRight');
    await expect(page.locator('#rollTempo')).toHaveText('200');
    const prompt = page.getByRole('heading', { name: /^Did (it|your display match)\?$/ });
    for (let i = 0; i < 40 && !(await prompt.isVisible()); i += 1) await page.clock.runFor(500);
    await page.keyboard.press('y');
    await expect(prompt).toBeHidden();
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), STORE);
    expect(saved.hist.at(-1).k).toBe(60);
    expect(saved.calc.best).toBe(60);
  });

  test('a hidden page freezes the count-in and pauses a running drill', async ({ page }) => {
    await seedFollow(page);
    await page.goto(PAGE);
    const hide = (hidden: boolean) =>
      page.evaluate((h) => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    await page.getByRole('button', { name: 'Start the lesson' }).click();
    await hide(true);
    await page.waitForTimeout(3_500);
    expect(await step(page)).toBe(0);
    await expect(page.locator('#ovl')).toBeVisible();
    await hide(false);
    await expect.poll(() => step(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(2);
    await hide(true);
    await expect(page.locator('#rPause')).toHaveText('Resume');
    const held = await step(page);
    await page.waitForTimeout(800);
    expect(await step(page)).toBe(held);
  });

  test('a ladder run hidden before 10 keys ends with no score, no best and no XP', async ({ page }) => {
    await seedFollow(page, { tempo: { ladder: 45 } });
    await page.goto(PAGE);
    await openNav(page, '[data-go="ladder"]');
    await page.getByRole('button', { name: 'Start' }).click();
    await expect.poll(() => step(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(1);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(page.getByRole('heading', { name: 'Too short to score' })).toBeVisible();
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), STORE);
    expect(saved.calc.ladder).toBe(0);
    expect(saved.xp).toBe(0);
  });

  test('pausing cancels speech', async ({ page }) => {
    await page.addInitScript(() => {
      const log = { cancels: 0, said: [] as string[] };
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak: (u: { text: string }) => log.said.push(u.text), cancel: () => { log.cancels += 1; }, getVoices: () => [] } });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class { text: string; constructor(t: string) { this.text = t; } } });
      Object.defineProperty(window, 'speechLog', { value: log });
    });
    await seedFollow(page, { settings: { unlockAll: true, speak: 'figure' } });
    await page.goto(PAGE);
    await page.getByRole('button', { name: 'Start the lesson' }).click();
    const log = () => page.evaluate(() => (window as unknown as { speechLog: { cancels: number; said: string[] } }).speechLog);
    await expect.poll(async () => (await log()).said.length, { timeout: 10_000 }).toBeGreaterThan(0);
    const before = (await log()).cancels;
    await page.keyboard.press('Space');
    await expect(page.locator('#rPause')).toHaveText('Resume');
    expect((await log()).cancels).toBeGreaterThan(before);
  });

  test('the side panel shows the lesson target and lessons at target, in keys a minute', async ({ page }) => {
    await seedFollow(page);
    await page.goto(PAGE);
    const stats = page.locator('#stats');
    await expect(stats).toContainText('This lesson’s target');
    await expect(stats).toContainText('60 keys a minute');
    await expect(stats).toContainText('Lessons at target: 0 of 14');
    await expect(stats).not.toContainText('KPM');
  });

  test('games that need checked keys are not offered on the calculator side', async ({ page }) => {
    await seedFollow(page);
    await page.goto(PAGE);
    await expect(page.locator('#side [data-go="ladder"]')).toHaveCount(1);
    for (const game of ['rain', 'sprint', 'zero']) await expect(page.locator(`#side [data-go="${game}"]`)).toHaveCount(0);
  });

  test('read aloud by figure speaks the figure', async ({ page }) => {
    await page.addInitScript(() => {
      const said: string[] = [];
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak: (u: { text: string }) => said.push(u.text), cancel: () => undefined, getVoices: () => [] } });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class { text: string; constructor(t: string) { this.text = t; } } });
      Object.defineProperty(window, 'saidAloud', { value: said });
    });
    await seedFollow(page, { settings: { unlockAll: true, speak: 'figure' } });
    await page.goto(PAGE);
    await page.getByRole('button', { name: 'Start the lesson' }).click();
    // Lesson 1 always opens with 456.
    await expect.poll(() => page.evaluate(() => (window as unknown as { saidAloud: string[] }).saidAloud.join(' | ')), { timeout: 10_000 }).toContain('four hundred and fifty-six plus');
  });
});

test('a fresh result card ignores Enter for 600 ms, so the last Enter of a drill cannot skip it', async ({ page }) => {
  await page.addInitScript((key) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ v: 1, onboarded: true, layout: 'pad', settings: { unlockAll: true } }));
  }, STORE);
  await page.goto(PAGE);
  await openNav(page, '[data-go="lesson"][data-arg="10"]');
  await expect(page.locator('#stSub')).toContainText('Drill 1 of 3');
  await nextToken(page);
  let last = '';
  for (let i = 0; i < 200; i += 1) {
    const t = await page.evaluate(() => document.getElementById('tape')?.dataset.next || null);
    if (!t) break;
    last = t;
    await page.keyboard.press(codeOf(t));
  }
  expect(last).toBe('enter');
  const card = page.locator('#resCard');
  await expect(card).toBeVisible();
  await expect(page.locator('#bNext')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('NumpadEnter');
  await expect(card).toBeVisible();
  await page.waitForTimeout(700);
  await page.keyboard.press('Enter');
  await expect(page.locator('#stSub')).toContainText('Drill 2 of 3');
  await expect(tape(page)).toBeVisible();
});

test('a hostile or out-of-range import does not break the page or pollute objects', async ({ page }) => {
  await seed(page);
  await page.goto(PAGE);
  await nextToken(page);
  const files = [
    '{"v":1,"settings":{},"lessons":{"pad":{"1":{"s":10}}}}',
    '{"v":1,"settings":{"__proto__":{"polluted":1}},"__proto__":{"polluted":1},"lessons":{"__proto__":{"polluted":1}},"daily":{"__proto__":{"polluted":1}}}',
  ];
  for (const body of files) {
    await page.locator('#setBtn').click();
    await page.locator('#fImport').setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(body) });
    await expect(page.locator('#toast')).toContainText('Progress imported');
    await expect(page.locator('#dSet')).toBeHidden();
    if (body.includes('"s":10')) {
      const stars = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').lessons.pad['1'].s, STORE);
      expect(stars).toBe(3);
    }
  }
  expect(await page.evaluate(() => ({} as Record<string, unknown>).polluted)).toBeUndefined();
  await page.reload();
  await expect(page.locator('#stTitle')).toBeVisible();
  await nextToken(page);
});

test('the in-page self-test passes', async ({ page }) => {
  await seed(page);
  const logs: string[] = [];
  page.on('console', (m) => logs.push(m.text()));
  await page.goto(`${PAGE}?selftest`);
  await expect.poll(() => logs.find((l) => /\[selftest\] \d+ of \d+ passed/.test(l))).toBeTruthy();
  const summary = logs.find((l) => /\[selftest\] \d+ of \d+ passed/.test(l)) ?? '';
  const [, pass, total] = /(\d+) of (\d+)/.exec(summary) ?? [];
  expect(pass).toBe(total);
});

test('lesson progress survives a reload', async ({ page }) => {
  test.slow();
  await seed(page);
  await page.goto(PAGE);
  for (let drill = 0; drill < 3; drill += 1) {
    if (drill > 0) await page.getByRole('button', { name: 'Next drill' }).click();
    await nextToken(page);
    for (let i = 0; i < 200; i += 1) {
      // Read without waiting: the tape goes away when the drill ends.
      const t = await page.evaluate(() => document.getElementById('tape')?.dataset.next || null);
      if (!t) break;
      await page.keyboard.press(codeOf(t));
    }
  }
  await expect(page.getByRole('heading', { name: /^(Perfect lesson|Lesson passed)/ })).toBeVisible();
  await page.reload();
  // The first lesson without stars opens: Lesson 2, now unlocked.
  await expect(page.getByRole('heading', { level: 1, name: 'Index reach' })).toBeVisible();
  const stars = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').lessons.pad['1'].s, STORE);
  expect(stars).toBeGreaterThanOrEqual(1);
});

for (const theme of ['light', 'dark'] as const) {
  test(`axe finds no violations in ${theme}`, async ({ page }) => {
    await seed(page, 'pad', theme);
    await page.goto(PAGE);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await nextToken(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await openNav(page, '[data-layout="calc"]');
    if (await page.locator('#menuBtn').isVisible()) await page.locator('#menuBtn').click();
    await expect(page.locator('#lcdNum')).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test('no horizontal scroll at 320 px on either layout', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seed(page);
  await page.goto(PAGE);
  await nextToken(page);
  await expectNoHorizontalScroll(page);
  await openNav(page, '[data-layout="calc"]');
  await page.locator('#menuBtn').click();
  await expect(page.locator('#lcdNum')).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test.describe('reached from the app', () => {
  const tile = (page: Page) => page.getByRole('region', { name: 'Ways to practise' }).getByRole('link', { name: 'Calculator practice' });

  test('the Practice hub tile links to Keypad Coach with a full page load', async ({ page }) => {
    await seedLearner(page, { courseId: 'A' });
    await page.goto('/practice/');
    await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible();
    await expect(tile(page)).toHaveAttribute('href', '/numpad/');
    await expect(tile(page)).toHaveAccessibleDescription(/simple calculator allowed in the exam.*Keypad Coach/);
    // `next dev` does not serve /numpad/; the arrival is checked against the static export.
    if (!isStatic) return;
    await tile(page).click();
    await expect(page).toHaveURL(/\/numpad\/$/);
    await expect(page).toHaveTitle(/Keypad Coach/);
    await expect(page.locator('#dOnb').getByRole('heading', { name: 'I practise on…' })).toBeVisible();
  });

  test('the sidebar link arrives with the app look, and Back to the app keeps the learner', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await saveLook(page, 'lumen', 'dark', { courseId: 'A' });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
    const link = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Calculator practice' });
    await expect(link).toHaveAttribute('href', '/numpad/');
    if (!isStatic) return;
    await link.click();
    await expect(page).toHaveURL(/\/numpad\/$/);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveAttribute('data-skin', 'lumen');
    // The first visit opens a welcome box a moment after the page: Escape before that would close nothing.
    await expect(page.locator('#dOnb')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'Back to the app' }).click();
    await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
  });

  for (const look of COMBINATIONS) {
    test(`axe is clean on the Practice hub with the new tile (${look.skin} ${look.theme})`, async ({ page }) => {
      await saveLook(page, look.skin, look.theme, { courseId: 'A' });
      await page.goto('/practice/');
      await expect(tile(page)).toBeVisible();
      const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
      expect(results.violations).toEqual([]);
    });
  }

  test('the Practice hub has no horizontal scroll at 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await seedLearner(page, { courseId: 'A' });
    await page.goto('/practice/');
    await expect(tile(page)).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test('Keypad Coach opens offline from the installed shell', async ({ page, context }) => {
    test.skip(!isStatic, 'The service worker is registered by production builds only; run with BASE=static.');
    await seedLearner(page);
    await page.goto('/?__sw=1');
    await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    // The page, its script and its style are all in the installed shell.
    const worker = await (await page.request.get('/sw.js')).text();
    for (const file of ['/numpad/index.html', '/numpad/app.js', '/numpad/app.css']) expect(worker).toContain(`"${file}"`);
    await context.setOffline(true);
    await page.goto('/numpad/');
    await expect(page).toHaveTitle(/Keypad Coach/);
    await expect(page.locator('#dOnb').getByRole('heading', { name: 'I practise on…' })).toBeVisible();
    expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
    await context.setOffline(false);
  });
});
