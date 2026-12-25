import { card, codeButton, expect, expectAccessible, pasted, test } from './fixtures';

const LABELED = '25% off styles labeled “Extra 25% off”';

test('one press shows the code, copies it and opens the bag in a new tab', async ({
  page,
  context,
  stores,
}) => {
  await page.goto('/store/nike.com');
  await expect(page.locator('#codes')).not.toContainText('FINISH');
  const code = codeButton(page, LABELED);
  await expect(code).toHaveAccessibleName(/^Show code for .+ opens cart at Nike in a new tab$/);
  expect(stores.visited).toEqual([]);

  const opened = context.waitForEvent('page');
  await code.click();
  await expect(code).toContainText('FINISH');
  await opened;
  await expect.poll(() => stores.visited).toEqual(['https://www.nike.com/cart']);
  await expect(page).toHaveURL('/store/nike.com');
  await expect(code).toHaveAccessibleName(/^FINISH Copied\. Copy again/);
  await page.bringToFront();
  expect(await pasted(page)).toBe('FINISH');

  // Back from the store, the same press works again.
  const again = context.waitForEvent('page');
  await code.click();
  await again;
  await expect.poll(() => stores.visited).toHaveLength(2);
});

test('the keyboard does the same, and stays on the button', async ({ page, context }) => {
  await page.goto('/store/nike.com');
  const code = codeButton(page, LABELED);
  await code.focus();
  const opened = context.waitForEvent('page');
  await page.keyboard.press('Enter');
  await expect(code).toContainText('FINISH');
  await expect(code).toBeFocused();
  await opened;
});

test('the button says what it did, a beat after the cover slides off', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.open = () => {
      document.body.dataset.opened = String(performance.now());
      return {} as Window;
    };
    document.addEventListener(
      'click',
      () => (document.body.dataset.pressed ??= String(performance.now())),
      true,
    );
  });
  await page.goto('/store/nike.com');
  const code = codeButton(page, LABELED);
  await code.click();
  await expect(code).toHaveAttribute('data-sliding', 'true');
  await expect(page.locator('.code-link .code-tip')).toHaveText('Copied. Opening cart…');
  await expect(page.locator('body')).toHaveAttribute('data-opened', /./);
  const wait = await page.evaluate(
    () => Number(document.body.dataset.opened) - Number(document.body.dataset.pressed),
  );
  expect(wait).toBeGreaterThan(800);
  // Safari lets a page open a tab for about a second after a press.
  expect(wait).toBeLessThan(1000);
  await context.close();
});

test('a double click opens the store once', async ({ page, context }) => {
  await page.goto('/store/nike.com');
  await codeButton(page, LABELED).dblclick();
  await page.waitForTimeout(1500);
  expect(context.pages()).toHaveLength(2);
});

test('leaving the page before the store opens calls it off', async ({ page, context }) => {
  await page.goto('/store/nike.com');
  await codeButton(page, LABELED).click();
  await page.goBack().catch(() => {});
  await page.goto('/about');
  await page.waitForTimeout(1200);
  expect(context.pages()).toHaveLength(1);
});

test('a blocked copy opens nothing, and leaves the code selected', async ({ page, stores }) => {
  await page.goto('/store/nike.com?noclip');
  await codeButton(page, LABELED).click();
  await expect(card(page, LABELED)).toContainText('Your browser blocked the copy.');
  await expect(card(page, LABELED).getByRole('link', { name: /^Open cart/ })).toBeFocused();
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('FINISH');
  await page.waitForTimeout(1000);
  expect(stores.visited).toEqual([]);
});

test('a code stays shown after a refresh', async ({ page, context }) => {
  await page.goto('/store/nike.com');
  const opened = context.waitForEvent('page');
  await codeButton(page, LABELED).click();
  await opened;
  await page.reload();
  await expect(codeButton(page, LABELED)).toContainText('FINISH');
});

test('asks if the code worked once it’s copied, and takes an answer back', async ({ page }) => {
  await page.goto('/store/nike.com');
  const nike = card(page, LABELED);
  await expect(nike.getByText('Did the code work?')).toBeHidden();
  await codeButton(page, LABELED).click();
  await expect(nike.getByText('Did the code work?')).toBeVisible({ timeout: 5000 });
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
  test(`on a ${width}px touch screen, the words under the button say what it does`, async ({
    page,
    context,
    isMobile,
  }) => {
    test.skip(!isMobile, 'A mouse shows the words by pointing');
    await page.setViewportSize({ width, height: 812 });
    /** Showing, inside the card and over nothing else. */
    const isClear = () =>
      page
        .locator('.code-tip')
        .first()
        .evaluate((tip) => {
          const box = tip.closest('.code-card')!;
          const a = tip.getBoundingClientRect();
          const c = box.getBoundingClientRect();
          const covers = [...box.querySelectorAll('.card-foot button, .did-it-work > span')].some(
            (e) => {
              const b = e.getBoundingClientRect();
              return (
                b.width > 0 &&
                a.left < b.right &&
                b.left < a.right &&
                a.top < b.bottom &&
                b.top < a.bottom
              );
            },
          );
          const inside = a.left >= c.left && a.right <= c.right && a.bottom <= c.bottom;
          return getComputedStyle(tip).opacity === '1' && inside && !covers;
        });
    for (const [store, words] of [
      ['vistaprint.com', 'Copies code & opens cart'],
      ['doordash.com', 'Copies & opens DoorDash'],
    ]) {
      await page.goto(`/store/${store}`);
      const button = page.locator('.code-card .act').first();
      const tip = page.locator('.code-tip').first();
      await expect(tip).toHaveText(words, { useInnerText: true });
      await expect.poll(isClear).toBe(true);
      const opened = context.waitForEvent('page');
      await tip.tap();
      await (await opened).close();
      await expect(page.getByRole('button', { name: /^Hide details/ })).toHaveCount(0);
      const code = await page.locator('.code-text').innerText();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code.trim());

      // The browser holds the store's tab back, so the words stay and say what to do.
      await page.evaluate(() => sessionStorage.clear());
      await page.reload();
      await page.evaluate(() => {
        window.open = () => null;
      });
      await button.tap();
      await expect(tip).toContainText('Press again to open');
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

test('the words follow the mouse without covering the code', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Touch screens have the words under the button');
  await page.goto('/store/nike.com');
  const button = codeButton(page, LABELED);
  const tip = button.locator('.code-tip');
  const box = (await button.boundingBox())!;
  for (const across of [0.1, 0.5, 0.9]) {
    await page.mouse.move(box.x + box.width * across, box.y + box.height / 2);
    await expect(tip).toHaveCSS('opacity', '1');
    await expect(tip).toHaveText('Copy & open cart', { useInnerText: true });
    const words = (await tip.boundingBox())!;
    expect(words.x).toBeGreaterThanOrEqual(box.x - 9);
    expect(words.x + words.width).toBeLessThanOrEqual(box.x + box.width + 9);
    expect(words.y + words.height).toBeLessThanOrEqual(box.y + 11);
  }
  await page.mouse.move(5, 5);
  await expect(tip).toHaveCSS('opacity', '0');
});

test('the words stay under the button when a phone reports a tap as a mouse’s', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Only touch screens have the words there');
  await page.goto('/store/nike.com');
  const button = codeButton(page, LABELED);
  const tip = button.locator('.code-tip');
  await page.waitForTimeout(300);
  const before = (await tip.boundingBox())!;
  await button.hover();
  const after = (await tip.boundingBox())!;
  const drift = (await button.boundingBox())!;
  expect(after.x).toBeCloseTo(before.x, 0);
  expect(after.y).toBeGreaterThan(drift.y + drift.height);
});
