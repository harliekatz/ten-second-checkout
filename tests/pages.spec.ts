import { AxeBuilder } from '@axe-core/playwright';
import { expect, redeemButton, test } from './fixtures';

/** Each address is opened directly, the way a search result or a shared link would. */
const PAGES = [
  ['/', 'Verified codes that SIMPLY work.'],
  ['/stores', 'Stores with verified codes'],
  ['/stores?kind=Beauty', 'Beauty stores'],
  ['/cart', 'Find codes for your cart'],
  ['/store/nike.com', 'Nike promo codes'],
  ['/store/vistaprint.com', 'VistaPrint promo codes'],
  ['/store/vistaprint.com?sample=both', 'VistaPrint promo codes'],
  ['/store/sephora.com', 'Sephora promo codes'],
  ['/store/crocs.com', 'Crocs promo codes'],
  ['/store/apple.com', 'Apple promo codes'],
  ['/store/temu.com', 'Temu promo codes'],
  ['/store/nosuchstore.example', 'We can’t find nosuchstore.example.'],
  ['/nothing-here', 'We can’t find that page.'],
];

for (const [path, heading] of PAGES)
  test(`${path} opens directly, fits the screen and has no accessibility violations`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    const spill = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
    expect(await spill()).toBe(0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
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
  await expect(redeemButton(page, 'SUNNYDEAL20')).toBeVisible();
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

test('"How we verify" leads to the homepage section from another page', async ({ page }) => {
  await page.goto('/store/nike.com');
  await page.getByRole('contentinfo').getByRole('link', { name: 'How we verify' }).click();
  await expect(page.getByRole('heading', { name: 'How codes are verified' })).toBeFocused();
  await expect(page.getByRole('heading', { name: 'How codes are verified' })).toBeInViewport();
});

test('eligibility lists what works, what does not and what nobody has confirmed', async ({
  page,
}) => {
  await page.goto('/store/nike.com');
  await page.getByRole('button', { name: /^What’s eligible/ }).click();
  for (const title of ['Works on', 'Doesn’t work on', 'Not confirmed'])
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
});

test('the phone on the homepage runs with animation on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.locator('[data-phone]')).toHaveAttribute('data-live', '');
});
