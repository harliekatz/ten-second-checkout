import { expect, test } from './fixtures';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
const picture = { name: 'cart.png', mimeType: 'image/png', buffer: PNG };

test('recommends a code when it beats the sale price', async ({ page }) => {
  await page.goto('/store/vistaprint.com?sample=both');
  await page.getByRole('button', { name: 'Compare codes' }).click();
  const panel = page.getByRole('region', { name: 'Codes for my cart' });
  await expect(panel.getByRole('heading')).toHaveText('AFFBMSM should save you about $27.64');
  await panel.getByRole('link', { name: /^AFFBMSM/ }).click();
  await expect(page).toHaveURL(/vistaprint\.com\/c/);
});

test('says to keep a sale price that a code would raise', async ({ page }) => {
  await page.goto('/store/vistaprint.com?sample=mug');
  await page.getByRole('button', { name: 'Compare codes' }).click();
  const panel = page.getByRole('region', { name: 'Codes for my cart' });
  await expect(panel.getByRole('heading')).toHaveText('Keep the price you have');
  await expect(panel).toContainText('$9.77');
  await expect(panel).toContainText('$13.84');
});

test('takes typed totals, and points at what is missing', async ({ page }) => {
  await page.goto('/store/vistaprint.com');
  await page.getByRole('button', { name: 'Compare my cart' }).click();
  await page.getByRole('button', { name: 'Compare codes' }).click();
  await expect(page.getByText('Choose a number.')).toBeVisible();
  await expect(page.getByRole('radio', { name: '1', exact: true })).toBeFocused();
  await page.getByRole('radio', { name: '3 or more' }).check();
  await page.getByLabel('Subtotal').fill('80');
  await page.getByRole('button', { name: 'Compare codes' }).click();
  await expect(page.getByText('AFFBMSM should save you about $20')).toBeVisible();
});

test('a screenshot from the homepage asks whose it is, then opens that store', async ({ page }) => {
  await page.goto('/');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: /^Upload a screenshot/ }).click();
  await (await chooser).setFiles(picture);
  await expect(page.getByRole('heading', { name: 'Which store is this from?' })).toBeVisible();
  await page.getByRole('main').getByRole('button', { name: 'Crocs' }).click();
  await expect(page).toHaveURL('/store/crocs.com');

  await page.getByLabel('Subtotal').fill('80');
  await page.getByRole('button', { name: 'Show my codes' }).click();
  await expect(page.getByText('Your $80 order reaches the $75 minimum.')).toBeVisible();
  await expect(page.getByText('Add $20 to use it.')).toBeVisible();
});

test('a screenshot without a store never traps anyone on the cart page', async ({ page }) => {
  await page.goto('/');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: /^Upload a screenshot/ }).click();
  await (await chooser).setFiles(picture);
  await expect(page).toHaveURL('/cart');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Verified codes');
  await expect(page).toHaveURL('/');
  await page.goForward();
  const search = page.getByRole('combobox', { name: 'Find codes for a store' });
  await search.fill('nike');
  await search.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nike promo codes');
  await expect(page).toHaveURL('/store/nike.com');
});

test('savings that cannot be read are never taken as none', async ({ page }) => {
  await page.goto('/store/vistaprint.com');
  await page.getByRole('button', { name: 'Compare my cart' }).click();
  await page.getByRole('radio', { name: '1', exact: true }).check();
  await page.getByLabel('Subtotal').fill('16.29');
  await page.getByLabel('Savings so far').fill('6..52');
  await page.getByRole('button', { name: 'Compare codes' }).click();
  await expect(page.getByText('Enter an amount, like 42.50.')).toBeVisible();
  await expect(page.getByLabel('Savings so far')).toBeFocused();
  await page.getByLabel('Savings so far').fill('6.52');
  await page.getByRole('button', { name: 'Compare codes' }).click();
  await expect(page.getByText('Keep the price you have')).toBeVisible();
});

test('Back brings an answer back, and a new cart replaces it', async ({ page }) => {
  await page.goto('/store/vistaprint.com?sample=both');
  await page.getByRole('button', { name: 'Compare codes' }).click();
  const panel = page.getByRole('region', { name: 'Codes for my cart' });
  await panel.getByRole('link', { name: /^AFFBMSM/ }).click();
  await expect(page).toHaveURL(/vistaprint\.com\/c/);
  await page.goBack();
  await expect(panel.getByRole('heading')).toHaveText('AFFBMSM should save you about $27.64');
  // A new cart comes in by way of the homepage.
  await page.getByRole('link', { name: 'SimplyCodes home' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: /^Upload a screenshot/ }).click();
  await (await chooser).setFiles(picture);
  await page.getByRole('main').getByRole('button', { name: 'VistaPrint' }).click();
  await expect(panel.getByRole('heading')).toHaveText('What does your cart say?');
});

test('matching a code asks one question, and closing it returns to the button', async ({
  page,
}) => {
  await page.goto('/store/sephora.com');
  const match = page.getByRole('button', { name: 'Match a code to my cart' });
  await match.click();
  const panel = page.getByRole('region', { name: 'Codes for my cart' });
  await panel.getByRole('button', { name: 'Full-size fragrance' }).click();
  await expect(panel.getByRole('link', { name: /^SAVESCENTS/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(match).toBeFocused();
});

test('a file that is not a picture is turned down', async ({ page }) => {
  await page.goto('/store/temu.com');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: /^Upload screenshot/ }).click();
  await (await chooser).setFiles({ ...picture, name: 'a.pdf', mimeType: 'application/pdf' });
  await expect(page.getByRole('alert')).toHaveText('That file isn’t a picture. Try a PNG or JPG.');
});
