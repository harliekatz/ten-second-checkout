import type { Page } from '@playwright/test';
import { expect, expectAccessible, test } from './fixtures';

/** Each address is opened directly, the way a search result or a shared link would. */
const PAGES = [
  ['/', 'Verified codes that SIMPLY work.'],
  ['/about', 'How codes are verified'],
  ['/stores', 'Stores with verified codes'],
  ['/stores?kind=Beauty', 'Beauty stores'],
  ['/cart', 'Find codes for your cart'],
  ['/store/vistaprint.com', 'VistaPrint Promo Codes and Discounts'],
  ['/store/adidas.com', 'adidas Promo Codes and Discounts'],
  ['/store/doordash.com', 'DoorDash Promo Codes and Discounts'],
  ['/store/sephora.com', 'Sephora Promo Codes and Discounts'],
  ['/store/crocs.com', 'Crocs Promo Codes and Discounts'],
  ['/store/nike.com', 'Nike Promo Codes and Discounts'],
  ['/store/apple.com', 'Apple Promo Codes and Discounts'],
  ['/store/constructor', 'We can’t find constructor.'],
  ['/store/temu.com', 'Temu promo codes'],
  ['/store/nosuchstore.example', 'We can’t find nosuchstore.example.'],
  ['/store/%E0%A4%A', 'We can’t find that page.'],
  ['/nothing-here', 'We can’t find that page.'],
];
const spill = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const [path, heading] of PAGES)
  test(`${path} opens directly, fits the screen and has no accessibility violations`, async ({
    page,
    isMobile,
  }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    expect(await spill(page)).toBe(0);
    await expectAccessible(page);
    // The smallest phone, a tablet on its side, and just either side of where the store page gains its column.
    for (const width of isMobile ? [320] : [768, 1024, 1099, 1100]) {
      await page.setViewportSize({ width, height: 800 });
      expect([width, await spill(page)]).toEqual([width, 0]);
    }
  });

test('search opens a store with the keyboard, and a refresh stays there', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('combobox', { name: 'Find codes for a store' });
  await search.fill('crocs promo code');
  await expect(page.getByRole('listbox').getByRole('option')).toHaveCount(1);
  await search.press('Enter');
  await expect(page).toHaveURL('/store/crocs.com');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('heading', { name: '20% off full-price styles' })).toBeVisible();
});

test('categories filter the store list, and "All stores" brings it back', async ({
  page,
  isMobile,
}) => {
  await page.goto('/stores?kind=Beauty');
  if (isMobile) await page.getByLabel('Category').selectOption('');
  else await page.getByRole('link', { name: 'All stores' }).click();
  await expect(page).toHaveURL('/stores');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Stores with verified codes');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Beauty stores');
});

test('Back finds the store list as long as it was', async ({ page }) => {
  await page.goto('/stores');
  await page.getByRole('button', { name: 'Show more' }).click();
  const tiles = page.locator('.tiles.four > li');
  await expect(tiles).toHaveCount(96);
  await tiles.nth(70).getByRole('link').click();
  await expect(page).toHaveURL(/\/store\//);
  await page.goBack();
  await expect(tiles).toHaveCount(96);
});

test('filters keep only the codes that could work, and Clear brings them back', async ({
  page,
}) => {
  await page.goto('/store/nike.com');
  const codes = page.locator('#codes').getByRole('heading', { level: 3 });
  await expect(codes).toHaveCount(6);
  const filters = page.getByRole('form', { name: 'Filters' });
  await filters.getByLabel('Cart total').fill('100');
  await expect(codes).toHaveCount(5);
  await filters
    .getByRole('group', { name: 'Member' })
    .getByRole('button', { name: 'No', exact: true })
    .click();
  await expect(codes).toHaveCount(4);
  await expect(filters).toContainText('4 of 6 codes shown');
  await filters.getByRole('button', { name: 'Clear' }).click();
  await expect(codes).toHaveCount(6);
  await expect(filters.getByLabel('Cart total')).toBeFocused();
});

test('every code on a page opens its details, with no accessibility violations', async ({
  page,
}) => {
  await page.goto('/store/vistaprint.com');
  const buttons = page.getByRole('button', { name: /^See details/ });
  const count = await buttons.count();
  expect(count).toBe(7);
  for (let i = 0; i < count; i++) await buttons.first().click();
  await expect(page.getByText('Times used')).toHaveCount(count);
  await expectAccessible(page);
});

test('a store without codes says so, and how else to save', async ({ page }) => {
  await page.goto('/store/apple.com');
  await expect(page.getByText('0 verified codes as of')).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'No working Apple codes right now' }),
  ).toBeVisible();
  await expect(page.getByRole('region', { name: 'Best deals' }).getByRole('link')).not.toHaveCount(
    0,
  );
  await expect(page.getByRole('button', { name: /^Upload cart/ })).toBeHidden();
});

test('the phone on the homepage runs with animation on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.locator('[data-phone]')).toHaveAttribute('data-live', '');
});

test('the arrow beside Categories opens the list for a finger, and goes to the stores for a mouse', async ({
  page,
  isMobile,
}) => {
  await page.goto('/about');
  const arrow = page.getByRole('button', { name: 'List categories' });
  const list = page.locator('.cats-menu');
  if (!isMobile) {
    await arrow.click();
    await expect(page).toHaveURL('/stores');
    return;
  }
  await arrow.tap();
  await expect(list).toBeVisible();
  await arrow.tap();
  await expect(list).toBeHidden();
  // Safari can report the click after a tap as a mouse's.
  await arrow.evaluate((button) => {
    button.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
    button.dispatchEvent(
      new PointerEvent('click', { pointerType: 'mouse', detail: 1, bubbles: true }),
    );
  });
  await expect(list).toBeVisible();
  await expect(page).toHaveURL('/about');
});

test('the promo code terms come after every code on phones', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Wide screens have them in the left column');
  for (const store of ['vistaprint.com', 'sephora.com', 'nike.com']) {
    await page.goto(`/store/${store}`);
    const terms = await page.getByRole('heading', { name: 'Promo code terms' }).boundingBox();
    const lastCode = await page.locator('.code-card').last().boundingBox();
    expect(terms!.y).toBeGreaterThan(lastCode!.y + lastCode!.height);
  }
});
