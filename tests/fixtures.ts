import { test as base, expect, type Page } from '@playwright/test';

const PHOTO = 'https://static.nike.com/';
const EMPTY_PICTURE = '<svg xmlns="http://www.w3.org/2000/svg" width="592" height="592"/>';

/**
 * Every test fails on a console error, an uncaught error or a request to another site.
 * Stores are replaced with a blank page and Nike's photo with an empty picture, so nothing here touches a real site.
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
          if (request.url().startsWith(PHOTO) && new URL(page.url()).pathname === '/store/nike.com')
            return route.fulfill({ contentType: 'image/svg+xml', body: EMPTY_PICTURE });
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

export const redeemButton = (page: Page, code: string) =>
  page.locator('#codes').getByRole('link', { name: new RegExp(`^${code}`) });

/** What was really copied, read by pasting it. */
export async function pasted(page: Page) {
  const search = page.getByRole('combobox', { name: 'Find codes for a store' }).first();
  await search.fill('');
  await search.press('ControlOrMeta+v');
  const text = await search.inputValue();
  await search.fill('');
  return text;
}

export { expect };
