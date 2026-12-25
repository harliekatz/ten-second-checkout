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

for (const width of [402, 360, 320])
  test(`on a ${width}px touch screen, the words under a code are part of its button`, async ({
    page,
    context,
    isMobile,
  }) => {
    test.skip(!isMobile, 'Only touch screens always show the words');
    await page.setViewportSize({ width, height: 812 });
    /** Inside the card, over nothing else that can be pressed. */
    const isClear = () =>
      page.locator('.code-tip').evaluate((tip) => {
        const box = tip.closest('.code-card')!;
        const a = tip.getBoundingClientRect();
        const c = box.getBoundingClientRect();
        const covered = [...box.querySelectorAll('.card-foot button, .did-it-work > span')].some(
          (e) => {
            const b = e.getBoundingClientRect();
            return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          },
        );
        const inside = a.left >= c.left && a.right <= c.right && a.bottom <= c.bottom;
        return getComputedStyle(tip).opacity === '1' && inside && !covered;
      });
    for (const store of ['vistaprint.com', 'doordash.com']) {
      await page.goto(`/store/${store}`);
      await page
        .getByRole('button', { name: /^Show code/ })
        .first()
        .tap();
      await page.waitForTimeout(550);
      await expect.poll(isClear).toBe(true);
      const code = await page.locator('.code-text').innerText();
      const words = (await page.locator('.code-tip').boundingBox())!;
      const opened = context.waitForEvent('page');
      await page.touchscreen.tap(words.x + words.width / 2, words.y + words.height / 2);
      await (await opened).close();
      expect(context.pages()).toHaveLength(1);
      await expect(page.getByRole('button', { name: /^Hide details/ })).toHaveCount(0);
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code.trim());

      // The browser holds the store's tab back, so the words stay and say what to do.
      await page.evaluate(() => sessionStorage.clear());
      await page.reload();
      await page.evaluate(() => {
        window.open = () => null;
      });
      await page
        .getByRole('button', { name: /^Show code/ })
        .first()
        .tap();
      await page.waitForTimeout(550);
      await page.locator('.code-link').first().tap();
      await expect(page.locator('.code-tip')).toContainText('Press again to open');
      await expect.poll(isClear).toBe(true);
    }
  });

test('the homepage only offers to share a tab where that’s possible', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  await expect(page.locator('main')).toContainText(
    isMobile
      ? 'Upload a screenshot of your cart. We recommend'
      : 'Share your cart’s tab or upload a screenshot. We recommend',
  );
});
