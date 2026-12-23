import { expect, test } from '@playwright/test';
import { createLearner } from './helpers';

/** Room for the 3 px focus outline and its 2 px offset. */
const FOCUS_RING = 5;

test('keyboard focus on Settings stays clear of the bottom navigation and the top bar', async ({ page }) => {
  await page.goto('/');
  await createLearner(page);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  // The Offline card grows once its check is done, moving every control below it: tab after that.
  const offline = page.getByRole('region', { name: 'Offline', exact: true });
  await expect(
    offline.getByRole('button', { name: /^Download .* for offline use$/ }).first().or(offline.getByText(/^Offline download is available in/)),
  ).toBeVisible();

  const seen = new Set<string>();
  let sidebar = false;
  const navSeen = new Set<string>();
  // The sidebar (from 1024 px) has more stops than the bottom navigation.
  for (let i = 0; i < 60; i += 1) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
      const el = document.activeElement;
      // The Main navigation on screen: the bottom one, or the sidebar from 1024 px.
      const nav = [...document.querySelectorAll('nav[aria-label="Main"]')].find((n) => n.getClientRects().length > 0);
      const bar = document.querySelector('header');
      // Only the page content (the dev overlay and the skip link sit elsewhere).
      const main = document.getElementById('main');
      if (!(el instanceof HTMLElement) || !nav || !main) return null;
      if (!main.contains(el) && !nav.contains(el)) return null;
      const box = el.getBoundingClientRect();
      return {
        name: `${el.tagName.toLowerCase()} ${
          el.getAttribute('aria-label') ??
          (el instanceof HTMLInputElement || el instanceof HTMLSelectElement ? el.labels?.[0]?.textContent : null) ??
          el.textContent ??
          ''
        }`
          .trim()
          .slice(0, 60),
        inNav: nav.contains(el),
        top: box.top,
        bottom: box.bottom,
        // Only a navigation along the bottom can cover the page; the sidebar sits beside it.
        navTop: nav.getBoundingClientRect().top > window.innerHeight / 2 ? nav.getBoundingClientRect().top : window.innerHeight,
        barBottom: bar && bar.getClientRects().length > 0 ? bar.getBoundingClientRect().bottom : 0,
        sidebar: nav.getBoundingClientRect().top <= window.innerHeight / 2,
      };
    });
    if (focused?.inNav) navSeen.add(focused.name);
    if (!focused || focused.inNav) continue;
    seen.add(focused.name);
    expect(focused.bottom + FOCUS_RING, `${focused.name} is hidden behind the navigation`).toBeLessThanOrEqual(
      focused.navTop,
    );
    expect(focused.top - FOCUS_RING, `${focused.name} is hidden behind the top bar`).toBeGreaterThanOrEqual(focused.barBottom);
    sidebar = focused.sidebar;
  }
  // Every control on the page was reached, from the nickname field to "Delete learner"
  // (the two "Follow device" radios share a name, so 14 tab stops give 13 names; the Sound switch is
  // disabled until sounds exist, so it is not a tab stop).
  const names = [...seen];
  expect(names.length, names.join(' | ')).toBeGreaterThanOrEqual(13);
  for (const expected of ['input Nickname', 'button Export backup', 'button Delete learner']) {
    expect(names, names.join(' | ')).toContain(expected);
  }
  // Every item of the navigation, Practice included, is a tab stop too.
  expect([...navSeen].filter((name) => name.startsWith('a '))).toEqual(
    sidebar
      ? ['a CA LadderCA exams, step by step', 'a Home', 'a Learn', 'a Cards', 'a Practice', 'a Mock papers', 'a Smart practice', 'a Marathon', 'a Daily mission', 'a Daily challenge', 'a Calculator practice', 'a Mistakes', 'a CA path', 'a Study plan', 'a One idea, three levels', 'a Official links', 'a Progress', 'a Settings']
      : ['a Home', 'a Learn', 'a Practice', 'a Cards', 'a Settings'],
  );
});
