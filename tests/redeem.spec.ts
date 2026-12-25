import { card, expect, expectAccessible, pasted, showCode, test } from './fixtures';

const LABELED = '25% off styles labeled “Extra 25% off”';

test('shows the code, then one press copies it and opens the bag in a new tab', async ({
  page,
  context,
  stores,
}) => {
  await page.goto('/store/nike.com');
  await expect(page.locator('#codes')).not.toContainText('FINISH');
  const code = await showCode(page, LABELED);
  await expect(code).toContainText('FINISH');
  expect(stores.visited).toEqual([]);

  const opened = context.waitForEvent('page');
  await code.click();
  await opened;
  await expect.poll(() => stores.visited).toEqual(['https://www.nike.com/cart']);
  await expect(page).toHaveURL('/store/nike.com');
  await expect(code).toHaveAccessibleName(/Copied\. Copy again/);
  await page.bringToFront();
  expect(await pasted(page)).toBe('FINISH');
});

test('a double click shows the code without opening the store', async ({ page, context }) => {
  await page.goto('/store/nike.com');
  await card(page, LABELED)
    .getByRole('button', { name: /^Show code/ })
    .dblclick();
  await expect(card(page, LABELED).getByRole('link')).toContainText('FINISH');
  await page.waitForTimeout(900);
  expect(context.pages()).toHaveLength(1);
});

test('a blocked copy opens nothing, and leaves the code selected', async ({ page, stores }) => {
  await page.goto('/store/nike.com?noclip');
  await (await showCode(page, LABELED)).click();
  await expect(card(page, LABELED)).toContainText('Your browser blocked the copy.');
  await expect(card(page, LABELED).getByRole('link', { name: /^Open bag/ })).toBeFocused();
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('FINISH');
  expect(stores.visited).toEqual([]);
});

test('a code stays shown after a refresh', async ({ page }) => {
  await page.goto('/store/nike.com');
  await showCode(page, LABELED);
  await page.reload();
  await expect(card(page, LABELED).getByRole('link')).toContainText('FINISH');
});

test('asks if the code worked once it’s copied, and takes an answer back', async ({ page }) => {
  await page.goto('/store/nike.com');
  const nike = card(page, LABELED);
  await expect(nike.getByText('Did the code work?')).toBeHidden();
  await (await showCode(page, LABELED)).click();
  await page.waitForTimeout(800);
  await page.bringToFront();

  await nike.getByRole('button', { name: 'No', exact: true }).click();
  await expect(nike.getByText('Reported')).toBeVisible();
  await nike.getByRole('textbox').fill('Members only');
  await expectAccessible(page);
  await nike.getByRole('textbox').press('Enter');
  await expect(nike.getByText('Sent for review')).toBeVisible();
  await page.reload();
  await expect(nike.getByText('Sent for review')).toBeVisible();
  await nike.getByRole('button', { name: /^Undo/ }).click();
  await expect(nike.getByText('Did the code work?')).toBeVisible();
});
