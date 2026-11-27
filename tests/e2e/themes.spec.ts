import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { atLocalNoon, COMBINATIONS, expectNoHorizontalScroll, greeting, openSession, passed, saveLook, seedLearner, type Fixture } from './helpers';

type FirstPaint = { __firstPaint?: { skin: string | null; theme: string | null; frame: string | null } };

/** Records the look on <html> and the browser frame's colour (the first theme-color meta wins) when <body> first appears, before any app script can change them. */
async function recordFirstPaint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!document.body) return;
      const html = document.documentElement;
      const frame = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content ?? null;
      (window as unknown as FirstPaint).__firstPaint = { skin: html.getAttribute('data-skin'), theme: html.getAttribute('data-theme'), frame };
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  });
}

const cssVar = (page: Page, name: string) =>
  page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);

/** The content of every `theme-color` meta on the page. */
const themeColors = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((m) => m.content));

for (const { skin, theme, bg, font } of COMBINATIONS) {
  test(`saved skin and theme apply before first paint (${skin} ${theme})`, async ({ page }) => {
    await saveLook(page, skin, theme);
    // The device asks for the other mode: the saved theme still wins.
    await page.emulateMedia({ colorScheme: theme === 'dark' ? 'light' : 'dark' });
    await recordFirstPaint(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();

    expect(await page.evaluate(() => (window as unknown as FirstPaint).__firstPaint)).toEqual({ skin, theme, frame: bg });
    await expect(page.locator('html')).toHaveAttribute('data-skin', skin);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    expect(await cssVar(page, '--bg')).toBe(bg);
    // Headings use the skin's display font.
    expect(await page.getByRole('heading', { level: 1 }).evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(font);
    // The browser frame takes the page background of the chosen look, whatever the device's mode, and keeps it on the next screen.
    // Every theme-color meta: the layout's two, and the one the inline script put first for the first paint.
    await expect.poll(() => themeColors(page)).toEqual([bg, bg, bg]);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Settings' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    expect(await themeColors(page)).toEqual([bg, bg, bg]);
  });

  test(`home passes axe (${skin} ${theme})`, async ({ page }) => {
    await saveLook(page, skin, theme);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-skin', skin);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    // The dev server's own overlay is not the app.
    const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
    expect(results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) }))).toEqual([]);
  });
}

const SCREENS = [
  { path: '/', heading: greeting() },
  { path: '/practice/', heading: 'Practice' },
  // Long option titles that wrap at 320 px.
  { path: '/practice/marathon/', heading: 'Marathon' },
  { path: '/settings/', heading: 'Settings' },
] as const;

for (const { skin, theme } of COMBINATIONS) {
  test(`components render in each skin without horizontal scroll and pass axe (${skin} ${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await saveLook(page, skin, theme);
    for (const screen of SCREENS) {
      await page.goto(screen.path);
      await expect(page.getByRole('heading', { level: 1, name: screen.heading })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-skin', skin);
      await expectNoHorizontalScroll(page);
      const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
      expect(
        results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) })),
        screen.path,
      ).toEqual([]);
    }

    // The page shows the skin's gradient glows, fixed behind the content.
    const body = await page.evaluate(() => {
      const style = getComputedStyle(document.body);
      return { image: style.backgroundImage, attachment: style.backgroundAttachment };
    });
    expect(body.image).toMatch(/radial-gradient/);
    expect(body.attachment).toMatch(/fixed/);

    // Cards take the skin's fill, radius and shadow.
    const card = page.locator('section.fl-card').first();
    const cardStyle = await card.evaluate((el) => {
      const style = getComputedStyle(el);
      return { image: style.backgroundImage, radius: style.borderTopLeftRadius, shadow: style.boxShadow };
    });
    expect(cardStyle.image).toMatch(/linear-gradient/);
    expect(cardStyle.radius).toBe((await cssVar(page, '--radius-card')).trim());
    expect(cardStyle.shadow).not.toBe('none');

    // The primary button is an accent gradient in the skin's control radius.
    const primary = page.locator('.fl-btn-primary').first();
    if (await primary.count()) {
      const button = await primary.evaluate((el) => ({ image: getComputedStyle(el).backgroundImage, radius: getComputedStyle(el).borderTopLeftRadius }));
      expect(button.image).toMatch(/linear-gradient/);
      expect(button.radius).toBe(await cssVar(page, '--radius-control'));
    }

    // The bottom navigation is frosted, with an accent pill behind the current section.
    const nav = page.getByRole('navigation', { name: 'Main' });
    expect(await nav.evaluate((el) => getComputedStyle(el).backdropFilter)).toMatch(/blur/);
    const current = nav.getByRole('link', { name: 'Settings' });
    await expect(current).toHaveAttribute('aria-current', 'page');
    const pill = await current.locator('span').first().evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(pill).not.toBe('rgba(0, 0, 0, 0)');
    const other = await nav.getByRole('link', { name: 'Home' }).locator('span').first().evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(other).toBe('rgba(0, 0, 0, 0)');
  });
}

test.describe('with a mouse', () => {
  // Touch screens have no hover, so the lift is only drawn where a pointer can hover.
  test.use({ hasTouch: false, isMobile: false });

  test('interactive cards lift and glow on hover, but not with reduced motion', async ({ page }) => {
    await seedLearner(page);
    await page.goto('/practice/');
    await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible();
    const tile = page.locator('li.fl-card-interactive').first();
    const look = () => tile.evaluate((el) => ({ transform: getComputedStyle(el).transform, shadow: getComputedStyle(el).boxShadow }));
    const resting = await look();
    await tile.hover();
    await expect.poll(async () => (await look()).transform).not.toBe(resting.transform);
    expect((await look()).shadow).not.toBe(resting.shadow);

    await page.mouse.move(0, 0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(async () => (await look()).transform).toBe('none');
    await tile.hover();
    expect((await look()).transform).toBe('none');
  });

  test('the chosen paper keeps its inset ring under the pointer and the keyboard', async ({ page }) => {
    await saveLook(page, 'quantmaster', 'light');
    await page.goto('/');
    const chosen = page.getByRole('region', { name: 'Your papers' }).getByRole('button', { pressed: true });
    await expect(chosen).toBeVisible();
    const shadow = () => chosen.evaluate((el) => getComputedStyle(el).boxShadow);
    const resting = await shadow();
    expect(resting).toMatch(/inset/);
    await chosen.hover();
    await expect.poll(shadow).toBe(resting);
    await page.mouse.move(0, 0);
    await chosen.focus();
    expect(await shadow()).toBe(resting);
  });
});

test('a rupee amount renders in the skin font, not a fallback', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'reads the rendered fonts through the Chrome DevTools protocol');
  await saveLook(page, 'quantmaster', 'light');
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
  await page.evaluate(async () => {
    const p = document.createElement('p');
    p.id = 'amount';
    p.textContent = '₹1,250';
    document.querySelector('main')?.append(p);
    await document.fonts.ready;
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#amount' });
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  // Every glyph, the rupee sign included, comes from the bundled Inter.
  expect(fonts.map((f) => f.familyName)).toEqual([expect.stringMatching(/inter/i)]);
});

/** A one-question run of an mcq level, open to play (the timer off, so nothing runs out). */
const MCQ_QUESTION = 'gen:A09.mcq-method-suits-asset:1:101';
const ONE_QUESTION_RUN: Fixture = {
  settings: { unlockAll: true, challengeTimer: false },
  events: [passed('A09.L01'), passed('A09.L02'), openSession('A09.L10', [MCQ_QUESTION])],
};

/** Picks an option that is not the right one, submits, and waits for the feedback. */
async function answerWrong(page: Page): Promise<void> {
  await page.locator('button[role="radio"]:not([data-testid="correct"])').first().click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /^(Not quite|Partly right)$/ })).toBeVisible();
}

for (const skin of ['lumen', 'quantmaster'] as const) {
  test(`print is black on white with no gradients or shadows (${skin} dark)`, async ({ page }) => {
    await saveLook(page, skin, 'dark', ONE_QUESTION_RUN);
    const printed = async () => {
      await page.emulateMedia({ media: 'print' });
      return page.evaluate(() => {
        const visible = (el: Element) => (el as HTMLElement).offsetParent !== null || getComputedStyle(el).position === 'fixed';
        const body = getComputedStyle(document.body);
        const main = getComputedStyle(document.getElementById('main')!);
        return {
          body: [body.backgroundColor, body.backgroundImage, body.color],
          main: [main.backgroundColor, main.backgroundImage],
          heading: getComputedStyle(document.querySelector('h1')!).color,
          shadows: [...document.querySelectorAll('.fl-card, .fl-btn-primary')]
            .filter(visible)
            .map((el) => getComputedStyle(el).boxShadow)
            .filter((s) => s !== 'none'),
          images: [...document.querySelectorAll('.fl-card')].filter(visible).map((el) => getComputedStyle(el).backgroundImage).filter((i) => i !== 'none'),
          buttons: [...document.querySelectorAll('.fl-btn-primary')]
            .filter(visible)
            .map((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).backgroundImage, getComputedStyle(el).color]),
          // Any colour left anywhere on the page (text, fills, borders, icons, gradients): only greys may print.
          colours: [...document.body.querySelectorAll('*')].filter(visible).flatMap((el) => {
            const style = getComputedStyle(el);
            const values = [style.color, style.backgroundColor, style.backgroundImage, style.boxShadow, style.fill, style.stroke];
            for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
              if (parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0) values.push(style.getPropertyValue(`border-${side.toLowerCase()}-color`));
            }
            return values
              // Chromium reports color-mix() results as color(srgb …), with 0–1 channels.
              .flatMap((v) => v.match(/rgba?\([^)]+\)|color\(srgb [^)]+\)/g) ?? [])
              .filter((c) => {
                const [r, g, b, a = 1] = c.slice(c.indexOf('(') + 1, -1).replace(/^srgb\s+/, '').split(/[\s,/]+/).filter(Boolean).map(Number);
                return a > 0 && !(r === g && g === b);
              })
              .map((c) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}: ${c}`);
          }),
        };
      });
    };
    const expectPlain = (look: Awaited<ReturnType<typeof printed>>) => {
      // White under every layer, with no gradient layer left.
      expect([look.body[0], look.body[2]]).toEqual(['rgb(255, 255, 255)', 'rgb(0, 0, 0)']);
      expect(look.body[1]).toMatch(/^none(, none)*$/);
      expect(look.main[0]).toMatch(/^(rgba\(0, 0, 0, 0\)|rgb\(255, 255, 255\))$/);
      expect(look.main[1]).toBe('none');
      expect(look.heading).toBe('rgb(0, 0, 0)');
      expect(look.shadows).toEqual([]);
      expect(look.images).toEqual([]);
      for (const button of look.buttons) expect(button).toEqual(['rgb(255, 255, 255)', 'none', 'rgb(0, 0, 0)']);
      expect(look.colours).toEqual([]);
    };

    // The quick sheet, the page meant for printing.
    await page.goto('/topic/Q05/sheet/');
    await expect(page.getByRole('heading', { level: 1, name: /^Quick sheet: / })).toBeVisible();
    expectPlain(await printed());

    // Home, with plain, accent and interactive cards and a primary button.
    await page.emulateMedia({ media: 'screen' });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: greeting() })).toBeVisible();
    const look = await printed();
    expect(look.buttons.length).toBeGreaterThan(0);
    expectPlain(look);

    // A level question with the feedback on a wrong answer, which is framed in the wrong hue on screen.
    await page.emulateMedia({ media: 'screen' });
    await page.goto('/play/?level=A09.L10');
    await expect(page.getByRole('heading', { level: 2, name: /^Question 1 of 1/ })).toBeVisible();
    await answerWrong(page);
    expectPlain(await printed());

    // The result screen.
    await page.emulateMedia({ media: 'screen' });
    await page.getByRole('button', { name: 'See your result' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /^Level passed|^Not passed yet/ })).toBeVisible();
    expectPlain(await printed());
  });
}

test('a chosen chip shows a heavier border as well as its colour, without changing size', async ({ page }) => {
  await saveLook(page, 'quantmaster', 'light');
  await page.goto('/course/A/');
  const group = page.getByRole('group', { name: 'Show topics' });
  await expect(group).toBeVisible();
  const chips = group.getByRole('button');
  const first = chips.first();
  const second = chips.nth(1);
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  const shadow = (chip: typeof first) => chip.evaluate((el) => getComputedStyle(el).boxShadow);
  expect(await shadow(first)).toMatch(/inset/);
  expect(await shadow(second)).toBe('none');
  const before = await second.boundingBox();
  await second.click();
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  expect(await shadow(second)).toMatch(/inset/);
  expect(await shadow(first)).toBe('none');
  expect(await second.boundingBox()).toEqual(before);
});

test('choosing Lumen in Settings changes the look at once and after reload', async ({ page }) => {
  await seedLearner(page);
  await page.goto('/settings/');
  const look = page.getByRole('group', { name: 'Look' });
  await expect(look.getByRole('radio', { name: 'QuantMaster' })).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'quantmaster');
  const before = await cssVar(page, '--bg');

  await look.getByRole('radio', { name: 'Lumen' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'lumen');
  expect(await cssVar(page, '--bg')).not.toBe(before);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('fl-skin'))).toBe('lumen');

  await page.reload();
  await expect(page.getByRole('group', { name: 'Look' }).getByRole('radio', { name: 'Lumen' })).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'lumen');
});

test('the Look choice comes before the theme choice', async ({ page }) => {
  await seedLearner(page);
  await page.goto('/settings/');
  await expect(page.getByRole('group', { name: 'Theme' })).toBeVisible();
  const legends = await page.locator('fieldset > legend').allTextContents();
  expect(legends.indexOf('Look')).toBeGreaterThanOrEqual(0);
  expect(legends.indexOf('Look')).toBeLessThan(legends.indexOf('Theme'));
});

/** A token's colour as the browser computes it (rgb), read through a probe element. */
const tokenColour = (page: Page, name: string) =>
  page.evaluate((n) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${n})`;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, name);

/** The hue a card wears, as a computed rgb colour. */
const hueOf = (locator: Locator) =>
  locator.evaluate((el) => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--hue)';
    el.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  });

test('practice tiles wear the hue of their kind of practice', async ({ page }) => {
  await saveLook(page, 'lumen', 'dark', { events: [passed('A09.L01')] });
  await page.goto('/practice/');
  await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible();
  const tiles = page.getByRole('region', { name: 'Ways to practise' }).getByRole('listitem');
  const expected = {
    'Topic practice': '--learn',
    'Fresh questions': '--learn',
    'Smart practice': '--learn',
    'Review mistakes': '--review',
    'Revise cards': '--review',
    Marathon: '--challenge',
    'Daily challenge': '--challenge',
    'Daily mission': '--correct',
  };
  for (const [title, token] of Object.entries(expected)) {
    const tile = tiles.filter({ has: page.getByRole('link', { name: title, exact: true }) });
    expect(await hueOf(tile), title).toBe(await tokenColour(page, token));
    // The hue shows as a stripe along the top of the card.
    expect(await tile.evaluate((el) => getComputedStyle(el).backgroundImage), title).toMatch(/^linear-gradient/);
  }
  // Learning, review, challenge and the mission are told apart.
  const distinct = await Promise.all(['--learn', '--review', '--challenge', '--correct'].map((t) => tokenColour(page, t)));
  expect(new Set(distinct).size).toBe(4);
});

test('each paper wears its own hue on Home, in its catalogue and on its topic page', async ({ page }) => {
  await saveLook(page, 'quantmaster', 'light');
  await page.goto('/');
  const papers = page.getByRole('region', { name: 'Your papers' });
  await expect(papers.getByRole('button')).toHaveCount(4);
  const hues = { Accounting: '--paper-a', 'Business Laws': '--paper-l', 'Quantitative Aptitude': '--paper-q', 'Business Economics': '--paper-e' };
  for (const [title, token] of Object.entries(hues)) {
    const tile = papers.getByRole('button', { name: new RegExp(`^${title}`) });
    expect(await hueOf(tile), title).toBe(await tokenColour(page, token));
  }
  // The chosen paper is bordered in its hue, and says so in words.
  const chosen = papers.getByRole('button', { pressed: true });
  await expect(chosen).toContainText('Current paper');
  expect(await chosen.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe(await tokenColour(page, '--paper-a'));

  await page.goto('/course/Q/');
  const header = page.locator('header').filter({ has: page.getByRole('heading', { level: 1, name: 'Quantitative Aptitude' }) });
  await expect(header).toBeVisible();
  expect(await hueOf(header)).toBe(await tokenColour(page, '--paper-q'));
  expect(await header.evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/linear-gradient/);
  const topic = page.getByRole('main').getByRole('listitem').filter({ has: page.getByRole('link') }).first();
  expect(await hueOf(topic)).toBe(await tokenColour(page, '--paper-q'));

  await page.goto('/topic/A09/');
  const topicHeader = page.locator('header').filter({ has: page.getByRole('heading', { level: 1, name: 'Depreciation and amortisation' }) });
  await expect(topicHeader).toBeVisible();
  expect(await hueOf(topicHeader)).toBe(await tokenColour(page, '--paper-a'));
});

test('feedback is framed in the correct or wrong hue, with its words and icon', async ({ page }) => {
  await saveLook(page, 'quantmaster', 'dark', ONE_QUESTION_RUN);
  await page.goto('/play/?level=A09.L10');
  await expect(page.getByRole('heading', { level: 2, name: /^Question 1 of 1/ })).toBeVisible();
  await answerWrong(page);
  const feedback = page.getByRole('region', { name: /^Feedback: / });
  expect(await feedback.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe(await tokenColour(page, '--wrong'));
  await expect(feedback.locator('h2 svg')).toHaveCount(1);
  await expect(feedback.getByText('Correct answer')).toBeVisible();

  await saveLook(page, 'quantmaster', 'dark', ONE_QUESTION_RUN);
  await page.goto('/play/?level=A09.L10');
  await page.getByTestId('correct').click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Correct' })).toBeVisible();
  const right = page.getByRole('region', { name: 'Feedback: Correct' });
  expect(await right.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe(await tokenColour(page, '--correct'));

  // A passed level is celebrated on the accent and challenge washes.
  await page.getByRole('button', { name: 'See your result' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Level passed' })).toBeVisible();
  const card = page.locator('.fl-hero').filter({ has: page.getByRole('heading', { name: 'Level passed' }) });
  expect(await card.evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/linear-gradient/);
});

test('home greets on a gradient card, with stat pills and a glowing bar for today', async ({ page }) => {
  // The Today card holds the pills and the week chart on phones (from 1024 px they are in the top bar and This week).
  await page.setViewportSize({ width: 390, height: 844 });
  await saveLook(page, 'lumen', 'light', {
    events: [
      { type: 'xp', at: atLocalNoon(1), payload: { amount: 12, reason: 'answer' } },
      { type: 'xp', payload: { amount: 12, reason: 'answer' } },
    ],
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const hero = page.locator('header').filter({ has: page.getByRole('heading', { level: 1, name: greeting() }) });
  await expect(hero).toBeVisible();
  expect(await hero.evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/linear-gradient/);

  const today = page.getByRole('region', { name: 'Today' });
  const pills = today.locator('.fl-stat-pill');
  await expect(pills).toHaveCount(3);
  await expect(pills.filter({ hasText: 'days in a row' })).toContainText('2');
  await expect(pills.filter({ hasText: 'in all' })).toContainText('24 XP');

  // The bars are an accent gradient; today's glows and breathes.
  expect(await today.locator('.fl-bar').first().evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/linear-gradient/);
  const todayBar = today.locator('.fl-bar-today');
  const look = () => todayBar.evaluate((el) => ({ shadow: getComputedStyle(el).boxShadow, animation: getComputedStyle(el).animationName }));
  expect((await look()).shadow).not.toBe('none');
  expect((await look()).animation).toBe('fl-glow');

  // With reduced motion it still glows, but does not move.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(async () => (await look()).animation).toBe('none');
  expect((await look()).shadow).not.toBe('none');
});

/** A wrong answer stored by an earlier session, with the named mistake it matched. */
const SEEDED_MISTAKE = {
  type: 'attempt',
  at: Date.now() - 60_000,
  payload: {
    sessionId: 'seed-session',
    levelId: 'A09.L03',
    questionId: 'hw:A09:01',
    templateId: 'hw',
    topicId: 'A09',
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    response: { kind: 'tf', value: true },
    result: {
      correct: false,
      score: 0,
      maxScore: 2,
      feedback: {
        mistake: 'Treated depreciation as the fall in the asset’s market price.',
        why: 'Depreciation shares cost over the years of use; changes in market price do not cancel it.',
      },
    },
    hintsUsed: 0,
    ms: 1000,
  },
};

for (const { skin, theme } of COMBINATIONS) {
  test(`screens in their hues pass axe without horizontal scroll (${skin} ${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await saveLook(page, skin, theme, { ...ONE_QUESTION_RUN, events: [...(ONE_QUESTION_RUN.events ?? []), SEEDED_MISTAKE] });
    const audit = async (name: string) => {
      await expect(page.locator('html')).toHaveAttribute('data-skin', skin);
      await expectNoHorizontalScroll(page);
      const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze();
      expect(
        results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) })),
        name,
      ).toEqual([]);
    };

    await page.goto('/practice/');
    await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible();
    await audit('practice');

    await page.goto('/play/?level=A09.L10');
    await expect(page.getByRole('heading', { level: 2, name: /^Question 1 of 1/ })).toBeVisible();
    await answerWrong(page);
    await audit('level question with feedback');

    await page.getByRole('button', { name: 'See your result' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /^Level passed|^Not passed yet/ })).toBeVisible();
    await audit('result');

    await page.goto('/mistakes/');
    await expect(page.getByText('What went wrong: Treated depreciation').first()).toBeVisible();
    await audit('mistakes');

    await page.goto('/course/A/');
    await expect(page.getByRole('heading', { level: 1, name: 'Accounting' })).toBeVisible();
    await audit('catalogue');

    await page.goto('/topic/A09/');
    await expect(page.getByRole('heading', { level: 1, name: 'Depreciation and amortisation' })).toBeVisible();
    await audit('topic');
  });
}
