import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const port = 3187;
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], { cwd: process.cwd(), stdio: 'ignore', windowsHide: true });
let browser;

async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt++) {
    if (server.exitCode !== null) throw new Error(`Server exited: ${server.exitCode}`);
    try { if ((await fetch(origin)).ok) return; } catch { /* waiting for startup */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Timed out waiting for Next.js');
}

async function preparePage(viewport, reducedMotion = 'no-preference', failLogout = false, productCount = 27) {
  const context = await browser.newContext({ viewport, reducedMotion });
  const page = await context.newPage();
  let signedIn = true;
  let signOutRequests = 0;
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: signedIn ? { user: { id: 'smoke-admin', name: 'Admin Smoke', email: 'smoke@example.invalid', role: 'admin', downloadQuota: 0, downloadsUsed: 0, createdAt: '2026-01-01T00:00:00Z' } } : { error: 'Unauthenticated' }, status: signedIn ? 200 : 401 }));
  await page.route('**/api/auth/logout', (route) => { signOutRequests++; if (!failLogout) signedIn = false; return route.fulfill({ json: failLogout ? { error: 'Sign out failed' } : { ok: true }, status: failLogout ? 503 : 200 }); });
  await page.route('**/api/catalog/navigation', (route) => route.fulfill({ json: { categories: [], freeProductCount: 0 } }));
  await page.route('**/api/categories', (route) => route.fulfill({ json: { categories: [] } }));
  await page.route('**/api/products?**', (route) => route.fulfill({ json: { products: Array.from({ length: productCount }, (_, index) => ({ id: `smoke-${index + 1}`, title: `Tài nguyên ${index + 1}`, category: 'Icon', price: { vnd: 0, usd: 0 }, isFree: true, rating: 4.5, reviewCount: 0, downloads: 0, formats: [] })) } }));
  return { context, page, getSignOutRequests: () => signOutRequests };
}

try {
  await waitForServer();
  browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });

  const desktop = await preparePage({ width: 1365, height: 800 });
  await desktop.page.goto(`${origin}/explore`);
  await desktop.page.getByRole('button', { name: 'Mở menu tài khoản' }).waitFor();
  await desktop.page.getByRole('button', { name: 'Mở menu tài khoản' }).click();
  await desktop.page.getByRole('link', { name: 'Trang quản trị' }).waitFor();
  if (process.env.DESIGNVAULT_UI_SCREENSHOT) await desktop.page.screenshot({ path: process.env.DESIGNVAULT_UI_SCREENSHOT });
  await desktop.page.keyboard.press('Escape');
  assert.equal(await desktop.page.getByRole('button', { name: 'Đăng xuất' }).count(), 0, 'Escape must close the account menu');
  await desktop.page.getByRole('button', { name: 'Mở menu tài khoản' }).click();
  await desktop.page.getByRole('button', { name: 'Đăng xuất' }).click();
  await desktop.page.waitForURL('**/login');
  assert.equal(desktop.getSignOutRequests(), 1, 'Desktop logout must call the API once');
  await desktop.context.close();

  const failed = await preparePage({ width: 1365, height: 800 }, 'no-preference', true);
  await failed.page.goto(`${origin}/explore`);
  await failed.page.getByRole('button', { name: 'Mở menu tài khoản' }).click();
  await failed.page.getByRole('button', { name: 'Đăng xuất' }).click();
  await failed.page.getByRole('alert').filter({ hasText: 'Không thể đăng xuất' }).waitFor();
  assert.equal(new URL(failed.page.url()).pathname, '/explore', 'Failed logout must keep the signed-in page');
  await failed.context.close();

  const mobile = await preparePage({ width: 375, height: 812 }, 'reduce');
  await mobile.page.goto(`${origin}/explore`);
  await mobile.page.getByRole('button', { name: 'Mở danh mục' }).click();
  await mobile.page.getByRole('button', { name: 'Đăng xuất' }).click();
  await mobile.page.waitForURL('**/login');
  assert.equal(mobile.getSignOutRequests(), 1, 'Mobile logout must call the API once');
  await mobile.context.close();

  const catalog = await preparePage({ width: 375, height: 812 }, 'reduce');
  await catalog.page.goto(`${origin}/explore`);
  await catalog.page.getByRole('navigation', { name: 'Phân trang tài nguyên' }).waitFor();
  assert.equal(await catalog.page.getByRole('navigation', { name: 'Phân trang tài nguyên' }).getByText('…').count(), 0, 'Three pages must not show fake ellipses');
  assert.equal(await catalog.page.locator('.resource-grid article').count(), 12, 'First page must show 12 real result cards');
  await catalog.page.getByRole('button', { name: 'Trang sau' }).click();
  await catalog.page.getByRole('status').filter({ hasText: 'Trang 2 trên 3' }).waitFor();
  assert.equal(await catalog.page.locator('.resource-grid article').count(), 12, 'Second page must show 12 cards');
  await catalog.page.getByRole('button', { name: 'Trang 3' }).click();
  await catalog.page.getByRole('status').filter({ hasText: 'Trang 3 trên 3' }).waitFor();
  if (process.env.DESIGNVAULT_PAGINATION_SCREENSHOT) {
    await catalog.page.getByRole('navigation', { name: 'Phân trang tài nguyên' }).scrollIntoViewIfNeeded();
    await catalog.page.screenshot({ path: process.env.DESIGNVAULT_PAGINATION_SCREENSHOT });
  }
  assert.equal(await catalog.page.locator('.resource-grid article').count(), 3, 'Last page must show remaining cards');
  assert.equal(await catalog.page.getByRole('button', { name: 'Trang sau' }).isDisabled(), true, 'Next arrow must dim at the last page');
  assert.equal(await catalog.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Pagination must not overflow mobile width');
  await catalog.page.getByRole('button', { name: 'Trang 2' }).focus();
  await catalog.page.keyboard.press('Enter');
  await catalog.page.getByRole('status').filter({ hasText: 'Trang 2 trên 3' }).waitFor();
  const lightBackground = await catalog.page.evaluate(() => { document.documentElement.dataset.theme = 'light'; return getComputedStyle(document.querySelector('nav[aria-label="Phân trang tài nguyên"]')).backgroundColor; });
  assert.equal(lightBackground, 'rgb(255, 255, 255)', 'Light theme tokens must apply when explicitly selected');
  await catalog.context.close();

  const many = await preparePage({ width: 1365, height: 800 }, 'no-preference', false, 96);
  await many.page.goto(`${origin}/explore`);
  await many.page.getByRole('navigation', { name: 'Phân trang tài nguyên' }).waitFor();
  await many.page.getByRole('button', { name: 'Trang 5' }).click();
  assert.equal(await many.page.getByRole('navigation', { name: 'Phân trang tài nguyên' }).getByText('…').count(), 2, 'Long pagination must show two real ellipses');
  await many.context.close();
  console.log('OK: desktop/mobile admin logout, failure handling, Escape, pagination, keyboard, short/long page windows, mobile width, reduced motion, light theme');
} finally {
  await browser?.close();
  server.kill();
}
