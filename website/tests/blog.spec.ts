import { test, expect } from '@playwright/test';

test('Jeju blog post is reachable from navigation and news in both languages', async ({ page }, testInfo) => {
  await page.route('**/waust.at/**', route => route.abort());
  await page.route('**/whos.amung.us/**', route => route.abort());
  await page.goto('/');

  const post = page.locator('#blog article#jeju-2026');
  const photo = post.locator('button').filter({ has: page.locator('img') });
  const dialog = page.getByRole('dialog');
  for (const zh of [false, true]) {
    if (zh) {
      await page.getByRole('button', { name: '中文', exact: true }).click();
      await page.getByRole('button', { name: '切换深色模式' }).click();
    }
    await expect(page.locator('html')).toHaveAttribute('data-theme', zh ? 'dark' : 'light');
    const destination = zh ? '济州岛' : 'Jeju Island';
    const news = page.locator('.news-list li').filter({ hasText: 'SIGKDD 2026' });
    await expect(news).toContainText(destination);
    await expect(news.getByRole('link', { name: /SIGKDD 2026/ })).toHaveAttribute('href', 'https://kdd2026.kdd.org/');
    const postLink = news.getByRole('link', { name: zh ? '博客' : 'Blog' });
    await expect(postLink).toHaveAttribute('href', '#jeju-2026');

    const menu = page.locator('.menu-toggle');
    if (await menu.isVisible()) await menu.click();
    const link = page.getByRole('navigation').getByRole('link', { name: zh ? '博客' : 'Blog', exact: true });
    await expect(link).toHaveAttribute('href', '#blog');
    await link.click();
    await expect(page).toHaveURL(/#blog$/);
    await expect(post).toBeInViewport();
    await expect(page.locator('.desktop-nav a[href="#blog"]')).toHaveAttribute('aria-current', 'location');
    const peak = zh ? '城山日出峰' : 'Seongsan Ilchulbong';
    await expect(post.locator('h3')).toContainText(destination);
    await expect(post.locator('h3')).toContainText(peak);
    await expect(post.locator('time[datetime="2026-08"]')).toBeVisible();
    const dimensions = await photo.locator('img').evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return { size: [img.naturalWidth, img.naturalHeight], ratio: img.clientWidth / img.clientHeight };
    });
    expect(dimensions.size).toEqual([1440, 1920]);
    expect(dimensions.ratio).toBeCloseTo(0.75, 2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('#blog').screenshot({ path: `test-results/${testInfo.project.name}-blog-${zh ? 'zh' : 'en'}.png` });

    await photo.click();
    await expect(dialog.locator('img')).toBeVisible();
    await expect(dialog.locator('figcaption')).toContainText(peak);
    await page.screenshot({ path: `test-results/${testInfo.project.name}-blog-photo-${zh ? 'zh' : 'en'}.png` });
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(photo).toBeFocused();
    await postLink.click();
    await expect(page).toHaveURL(/#jeju-2026$/);
    await expect(post).toBeInViewport();
  }
});
