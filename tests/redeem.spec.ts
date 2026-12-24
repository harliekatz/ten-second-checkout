import { expect, pasted, redeemButton, test } from './fixtures';

test('one press copies the code and opens the store’s cart in the same tab', async ({
  page,
  context,
  stores,
}) => {
  await page.goto('/store/nike.com');
  await redeemButton(page, 'FINISH').click();
  await expect(page).toHaveURL('https://www.nike.com/cart');
  expect(stores.visited).toEqual(['https://www.nike.com/cart']);
  expect(context.pages()).toHaveLength(1);

  await page.goBack();
  await expect(redeemButton(page, 'FINISH')).toContainText('Last copied, open again');
  expect(await pasted(page)).toBe('FINISH');
});

test('Back returns to the same place on the page', async ({ page }) => {
  await page.goto('/store/vistaprint.com');
  await page.getByRole('button', { name: /^View \d+ more$/ }).click();
  const code = page.locator('#more ~ ul .act').nth(10);
  await code.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await code.click();
  await expect(page).toHaveURL(/vistaprint\.com\/c/);
  await page.goBack();
  await expect(code).toContainText('Last copied, open again');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before - 60);
});

test('a blocked copy stays on the page and shows the code', async ({ page, stores }) => {
  await page.goto('/store/nike.com?noclip');
  await redeemButton(page, 'FINISH').click();
  await expect(page.getByText('Copy blocked')).toBeVisible();
  expect(stores.visited).toEqual([]);
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('FINISH');

  await page.getByRole('link', { name: 'Open Nike bag' }).click();
  await expect(page).toHaveURL('https://www.nike.com/cart');
});

test('asks how it went only after a visit to the store, and answers with a next step', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/store/vistaprint.com');
  await expect(page.getByText('Tell us how it went')).toBeHidden();
  await redeemButton(page, 'SAVEBIG').click();
  await expect(page).toHaveURL(/vistaprint\.com\/c/);
  await page.clock.fastForward(30_000);
  await page.goBack();

  await page.getByRole('button', { name: 'Tell us how it went' }).click();
  await page.getByRole('button', { name: 'Code was rejected' }).click();
  await expect(page.getByText('Check that your order is $100 or more.')).toBeVisible();
  await page.getByRole('button', { name: 'Try AFFBMSM' }).click();
  await expect(redeemButton(page, 'AFFBMSM')).toBeFocused();
});

test('the homepage says when a copy was blocked', async ({ page }) => {
  await page.goto('/?noclip');
  await page.getByRole('button', { name: /^COZY20/ }).click();
  await expect(page.getByText('Copy blocked')).toBeVisible();
});

test('the homepage copies without leaving', async ({ page, stores }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^COZY20/ }).click();
  await expect(page.getByRole('status').filter({ hasText: 'COZY20 copied.' })).toBeAttached();
  expect(stores.visited).toEqual([]);
  expect(await pasted(page)).toBe('COZY20');
});
