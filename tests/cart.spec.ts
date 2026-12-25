import type { Browser, Locator, Page } from '@playwright/test';
import { card, expect, expectAccessible, showCode, test } from './fixtures';

const BLANK = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
const png = (buffer: Buffer) => ({ name: 'cart.png', mimeType: 'image/png', buffer });

/** A picture of a cart, the way a shopper's screenshot would look. */
async function drawCart(browser: Browser, store: string, rows: [string, string][]) {
  const page = await browser.newPage({ viewport: { width: 900, height: 500 } });
  await page.setContent(
    `<body style="font: 26px Arial; margin: 40px"><h1>${store}</h1>${rows
      .map(([label, value]) => `<p style="display: flex; gap: 300px">${label}<b>${value}</b></p>`)
      .join('')}`,
  );
  const picture = await page.screenshot();
  await page.close();
  return png(picture);
}

async function upload(page: Page, opener: Locator, file: ReturnType<typeof png>) {
  await opener.click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Upload a screenshot' }).click();
  await (await chooser).setFiles(file);
}
const VISTAPRINT_BEST = '15% off 1 item, 20% off 2, 25% off 3+ at regular prices';
const uploadButton = (page: Page) => page.getByRole('button', { name: /^Upload cart/ }).first();
const myCart = (page: Page) => page.getByRole('region', { name: 'Codes for my cart' });

const DOORDASH_CART: [string, string][] = [
  ['Pad Thai', '$24.50'],
  ['Green Curry', '$21.75'],
  ['Subtotal', '$46.25'],
  ['Delivery Fee', '$1.99'],
  ['Total', '$48.24'],
];

test('reads a screenshot and puts the best code first', async ({ page, browser }) => {
  await page.goto('/store/doordash.com');
  await upload(page, uploadButton(page), await drawCart(browser, 'DoorDash', DOORDASH_CART));
  await expect(myCart(page)).toContainText('$46.25', { timeout: 20_000 });
  await expect(myCart(page)).toContainText('$36.25');
  const first = page.locator('#codes').getByRole('listitem').first();
  await expect(first).toContainText('Best for your cart');
  await expect(first).toContainText('Saves about $10');
  await expectAccessible(page);
});

test('a screenshot on the homepage finds its own store', async ({ page, browser }) => {
  await page.goto('/');
  await upload(page, uploadButton(page), await drawCart(browser, 'DoorDash', DOORDASH_CART));
  await expect(page).toHaveURL('/store/doordash.com', { timeout: 20_000 });
  await expect(myCart(page)).toContainText('$46.25');
});

test('says to keep a sale price that a code would raise', async ({ page }) => {
  await page.goto('/store/vistaprint.com?sample=mug');
  await expect(myCart(page)).toContainText('Keep your sale price', { timeout: 20_000 });
  await expect(myCart(page)).toContainText('$9.77');
  await expect(page.getByText('Best for your cart')).toBeHidden();
});

test('takes typed totals, and points at what is missing', async ({ page }) => {
  await page.goto('/store/vistaprint.com');
  await upload(page, uploadButton(page), png(BLANK));
  const panel = myCart(page);
  await expect(panel).toContainText('We couldn’t find a subtotal', { timeout: 20_000 });
  await panel.getByRole('button', { name: 'Enter it manually' }).click();
  await panel.getByRole('button', { name: 'Compare codes' }).click();
  await expect(panel).toContainText('Choose a number.');
  await expect(panel.getByRole('radio', { name: '1', exact: true })).toBeFocused();
  await expectAccessible(page);
  await panel.getByRole('radio', { name: '3 or more' }).check();
  await panel.getByLabel('Subtotal').fill('80');
  // Savings that can't be read are never taken as none.
  await panel.getByLabel('Savings so far').fill('6..52');
  await panel.getByRole('button', { name: 'Compare codes' }).click();
  await expect(panel).toContainText('Enter an amount, like 42.50.');
  await panel.getByLabel('Savings so far').fill('');
  await panel.getByRole('button', { name: 'Compare codes' }).click();
  await expect(panel).toContainText('Estimated total');
  await expect(card(page, VISTAPRINT_BEST)).toContainText('Best for your cart');
});

test('a cart stays after a refresh, and removing it brings the filters back', async ({ page }) => {
  await page.goto('/store/vistaprint.com?sample=both');
  await expect(myCart(page)).toContainText('Estimated savings', { timeout: 20_000 });
  await page.goto('/store/vistaprint.com');
  await expect(myCart(page)).toContainText('Estimated savings');
  await myCart(page).getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByRole('form', { name: 'Filters' })).toBeVisible();
  await expect(myCart(page)).toBeHidden();
});

test('a screenshot with no store on it asks, and never traps anyone', async ({ page }) => {
  await page.goto('/');
  await upload(page, uploadButton(page), png(BLANK));
  await expect(page).toHaveURL('/cart');
  await expect(page.getByRole('main').getByRole('button', { name: 'Crocs' })).toBeVisible({
    timeout: 20_000,
  });
  await expectAccessible(page);
  await page.goBack();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Verified codes');
});

test('Escape closes the menu and returns to its button', async ({ page }) => {
  await page.goto('/store/nike.com');
  await uploadButton(page).click();
  await expectAccessible(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Upload a screenshot' })).toBeHidden();
  await expect(uploadButton(page)).toBeFocused();
});

test('a file that is not a picture is turned down', async ({ page }) => {
  await page.goto('/store/nike.com');
  await upload(page, uploadButton(page), {
    ...png(BLANK),
    name: 'cart.pdf',
    mimeType: 'application/pdf',
  });
  await expect(page.getByRole('alert')).toContainText('isn’t a picture');
});

test('the best code for a cart still shows, copies and opens like any other', async ({
  page,
  stores,
}) => {
  await page.goto('/store/vistaprint.com?sample=both');
  await expect(page.getByText('Best for your cart')).toBeVisible({ timeout: 20_000 });
  await (await showCode(page, VISTAPRINT_BEST)).click();
  await expect.poll(() => stores.visited).toHaveLength(1);
  expect(stores.visited[0]).toContain('vistaprint.com');
});
