import { AxeBuilder } from '@axe-core/playwright';
import { test as base, expect, type Page } from '@playwright/test';

/**
 * Every test fails on a console error, an uncaught error or a request to another site.
 * Stores are replaced with a blank page, so nothing here touches a real one.
 */
export const test = base.extend<{ stores: { visited: string[] } }>({
  stores: [
    async ({ context, page, baseURL }, use) => {
      const visited: string[] = [];
      const problems: string[] = [];
      page.on('pageerror', (e) => problems.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') problems.push(m.text());
      });
      await context.route(
        (url) => url.protocol.startsWith('http') && url.origin !== baseURL,
        (route) => {
          const request = route.request();
          if (!request.isNavigationRequest()) problems.push(`Requested ${request.url()}`);
          visited.push(request.url());
          return route.fulfill({ contentType: 'text/html', body: '<title>The store</title>' });
        },
      );
      await use({ visited });
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

/** The card for one code, found by what it takes off, because the code itself is covered. */
export const card = (page: Page, title: string) =>
  page
    .locator('#codes')
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) });

export async function showCode(page: Page, title: string) {
  await card(page, title)
    .getByRole('button', { name: /^Show code/ })
    .click();
  const link = card(page, title).getByRole('link');
  await expect(link).toBeFocused();
  // Presses closer together than this count as a double click, which never opens a store.
  await page.waitForTimeout(550);
  return link;
}

/** What was really copied, read by pasting it. */
export async function pasted(page: Page) {
  const search = page.getByRole('combobox', { name: 'Find codes for a store' }).first();
  await search.fill('');
  await search.press('ControlOrMeta+v');
  const text = await search.inputValue();
  await search.fill('');
  return text;
}

export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
}

export { expect };
