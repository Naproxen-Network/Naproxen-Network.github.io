import { test, expect, type Page } from '@playwright/test';

async function prepareMap(page: Page) {
  // Exercise the official widget's DOM structure without sending analytics visits.
  await page.route('**/waust.at/**', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.mapMounts = (window.mapMounts || 0) + 1;
      document.getElementById('visitor-map-embed').insertAdjacentHTML('beforeend',
        '<span><img alt="Test map" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22250%22 height=%22125%22%3E%3Crect width=%22250%22 height=%22125%22 fill=%22%23c8dedf%22/%3E%3C/svg%3E"><a href="https://whos.amung.us/stats/owy8xz7bj8/" style="position:absolute;left:100px;top:50px;width:8px;height:8px;background:orange" aria-label="Test marker"></a></span>');`,
  }));
  await page.route('**/whos.amung.us/**', route => route.abort());
  await page.goto('/');
  await page.locator('.visitor-map-open').scrollIntoViewIfNeeded();
  await expect(page.locator('#visitor-map-embed > span')).toBeVisible();
}

async function expectMapFits(page: Page) {
  // ResizeObserver updates the map on the next rendering frame after a viewport change.
  await expect.poll(() => page.locator('#visitor-map-embed > span').evaluate(map => {
    const rect = map.getBoundingClientRect();
    const stage = map.closest('.visitor-map-stage')!.getBoundingClientRect();
    return Math.abs(rect.width - Math.min(stage.width, stage.height * 2)) < 2;
  })).toBe(true);
  const dimensions = await page.locator('#visitor-map-embed > span').evaluate(map => {
    const rect = map.getBoundingClientRect();
    const stage = map.closest('.visitor-map-stage')!.getBoundingClientRect();
    const marker = map.querySelector('a')!.getBoundingClientRect();
    return {
      width: rect.width, height: rect.height, stageWidth: stage.width, stageHeight: stage.height,
      left: rect.left - stage.left, top: rect.top - stage.top,
      markerX: (marker.left - rect.left) / rect.width,
      markerY: (marker.top - rect.top) / rect.height,
    };
  });
  expect(dimensions.width).toBeGreaterThan(250);
  expect(dimensions.width / dimensions.height).toBeCloseTo(2);
  expect(dimensions.width).toBeLessThanOrEqual(dimensions.stageWidth + 1);
  expect(dimensions.height).toBeLessThanOrEqual(dimensions.stageHeight + 1);
  expect(dimensions.left).toBeGreaterThanOrEqual(-1);
  expect(dimensions.top).toBeGreaterThanOrEqual(-1);
  expect(dimensions.markerX).toBeCloseTo(.4);
  expect(dimensions.markerY).toBeCloseTo(.4);
}

test('map opens in browser fullscreen and exits without reloading the widget', async ({ page }, testInfo) => {
  await prepareMap(page);
  const open = page.getByRole('button', { name: 'Full screen', exact: true });
  await open.click();
  const viewer = page.getByRole('dialog', { name: 'Visitors around the world' });
  await expect(viewer).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exit full screen' })).toBeFocused();
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.classList.contains('visitor-map-viewer'))).toBe(true);
  }
  await expectMapFits(page);
  await page.screenshot({ path: `test-results/${testInfo.project.name}-visitor-fullscreen.png` });
  await page.getByRole('button', { name: 'Exit full screen' }).click();
  await expect(viewer).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
  await expect(open).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
  await expect(page.locator('#visitor-map-embed')).toHaveCount(1);
  expect(await page.evaluate(() => (window as Window & { mapMounts?: number }).mapMounts)).toBe(1);
  expect((await page.locator('#visitor-map-embed > span').boundingBox())!.width).toBeLessThanOrEqual(250);

  // Browser-controlled exits (including its fullscreen UI) must also collapse the viewer.
  await open.click();
  await expect(viewer).toBeVisible();
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(true);
    await page.evaluate(() => document.exitFullscreen());
  } else {
    await page.keyboard.press('Escape');
  }
  await expect(viewer).toHaveCount(0);
  await expect(open).toBeFocused();
});

test('full-window fallback supports Chinese, resizing, keyboard focus, and Escape', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestFullscreen', { configurable: true, value: undefined });
  });
  await prepareMap(page);
  await page.getByRole('button', { name: '中文', exact: true }).click();
  await page.getByRole('button', { name: '切换深色模式' }).click();
  const open = page.getByRole('button', { name: '全屏', exact: true });
  await open.click();
  const viewer = page.getByRole('dialog', { name: '来自世界各地的访客' });
  await expect(viewer).toBeVisible();
  await expectMapFits(page);
  const close = page.getByRole('button', { name: '退出全屏' });
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(viewer.locator('.visitor-stats-link')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(() => page.evaluate(() => document.querySelector('.visitor-map-viewer')!.clientHeight === innerHeight)).toBe(true);
  await expectMapFits(page);
  await page.keyboard.press('Escape');
  await expect(viewer).toHaveCount(0);
  await expect(open).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
  expect(await page.evaluate(() => (window as Window & { mapMounts?: number }).mapMounts)).toBe(1);
});

test('a rejected fullscreen request still opens the map', async ({ page }) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new TypeError('Fullscreen unavailable'));
  });
  await prepareMap(page);
  await page.getByRole('button', { name: 'Full screen', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectMapFits(page);
  await page.getByRole('button', { name: 'Exit full screen' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
