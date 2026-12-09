import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false, userAgent: 'facebookexternalhit/1.1' });

test('the homepage advertises one fetchable portfolio image for social previews', async ({ page, baseURL }) => {
  await page.goto('/');

  const head = page.locator('head');
  const openGraph = (name: string) => head.locator(`meta[property="og:${name}"]`);
  const twitter = (name: string) => head.locator(`meta[name="twitter:${name}"]`);
  const title = 'Rafael Maghari - Fullstack Developer';
  const description = await head.locator('meta[name="description"]').getAttribute('content');
  const alt = 'Rafael Maghari, Fullstack Developer, holding a laptop in a Code Coffee and Chill illustration';
  const image = new URL('https://rafmaghari.com/rafael-maghari-social-card.jpg');

  expect(description).toBeTruthy();
  await expect(openGraph('title')).toHaveAttribute('content', title);
  await expect(openGraph('description')).toHaveAttribute('content', description!);
  await expect(openGraph('url')).toHaveAttribute('content', /^https:\/\/rafmaghari\.com\/?$/);
  await expect(openGraph('site_name')).toHaveAttribute('content', 'Rafael Maghari');
  await expect(openGraph('type')).toHaveAttribute('content', 'website');
  await expect(openGraph('image')).toHaveAttribute('content', image.href);
  await expect(openGraph('image:width')).toHaveAttribute('content', '1200');
  await expect(openGraph('image:height')).toHaveAttribute('content', '630');
  await expect(openGraph('image:alt')).toHaveAttribute('content', alt);
  await expect(twitter('card')).toHaveAttribute('content', 'summary_large_image');
  await expect(twitter('title')).toHaveAttribute('content', title);
  await expect(twitter('description')).toHaveAttribute('content', description!);
  await expect(twitter('image')).toHaveAttribute('content', image.href);
  await expect(twitter('image:alt')).toHaveAttribute('content', alt);

  // The production URL is canonical; fetch its path from the deployment under test.
  const response = await page.goto(new URL(image.pathname, baseURL).href);
  expect(response?.status()).toBe(200);
  expect(response?.headers()['content-type']).toBe('image/jpeg');
  expect((await response!.body()).length).toBeLessThan(300_000);
  await expect(page.locator('img')).toHaveJSProperty('naturalWidth', 1200);
  await expect(page.locator('img')).toHaveJSProperty('naturalHeight', 630);
});
