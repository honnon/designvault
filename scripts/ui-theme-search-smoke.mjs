import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const port = 3189;
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], { cwd: process.cwd(), stdio: 'ignore', windowsHide: true });
let browser;
async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt++) {
    if (server.exitCode !== null) throw new Error(`Server exited: ${server.exitCode}`);
    try { if ((await fetch(origin)).ok) return; } catch { /* waiting */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Timed out waiting for Next.js');
}
async function prepare(viewport, reducedMotion = 'no-preference') {
  const context = await browser.newContext({ viewport, reducedMotion });
  const page = await context.newPage();
  await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401, json: { error: 'Unauthenticated' } }));
  await page.route('**/api/catalog/navigation', (route) => route.fulfill({ json: { categories: [{ id: 'icons', label: 'Icon', slug: 'icon', href: '/explore?category=icon', subcategories: [] }], freeProductCount: 2 } }));
  await page.route('**/api/categories', (route) => route.fulfill({ json: { categories: ['Icon', 'Font & Typography', 'Stock Photos & Backgrounds', 'Mockups'].map((name, index) => ({ id: String(index), name, slug: `category-${index}`, isActive: true, sortOrder: index })) } }));
  await page.route('**/api/products?**', (route) => route.fulfill({ json: { products: Array.from({ length: 12 }, (_, index) => ({ id: `smoke-${index}`, title: `Tài nguyên ${index}`, category: 'Icon', price: { vnd: '0₫', usd: '$0' }, isFree: true, featured: index < 5, rating: 4.5, reviewCount: 0, downloads: 0, formats: [] })) } }));
  await page.route('**/api/membership/plans', (route) => route.fulfill({ json: { plans: [
    { id: 'free', name: 'Free', priceVnd: 0, priceUsd: 0, billingInterval: 'month', downloadLimit: 10 },
    { id: 'pro', name: 'Pro', priceVnd: 99000, priceUsd: 4, billingInterval: 'month', downloadLimit: 50 },
    { id: 'studio', name: 'Studio', priceVnd: 299000, priceUsd: 12, billingInterval: 'month', downloadLimit: 200 },
  ] } }));
  return { context, page };
}

try {
  await waitForServer();
  browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const desktop = await prepare({ width: 1365, height: 800 });
  if (process.env.DESIGNVAULT_DARK_HOME_SCREENSHOT) { await desktop.page.goto(origin); await desktop.page.getByRole('navigation', { name: 'Danh mục nổi bật' }).getByRole('link', { name: /Icon/ }).first().waitFor(); await desktop.page.screenshot({ path: process.env.DESIGNVAULT_DARK_HOME_SCREENSHOT }); }
  await desktop.page.goto(`${origin}/explore`);
  await desktop.page.getByRole('switch', { name: 'Giao diện tối' }).waitFor();
  assert.notEqual(await desktop.page.getByRole('link', { name: 'DESIGNVAULT — Trang chủ' }).first().evaluate((element) => getComputedStyle(element).textShadow), 'none', 'Desktop logo should retain its glow');
  assert.equal(await desktop.page.getByRole('button', { name: /Đổi đơn vị tiền tệ/ }).count(), 0);
  await desktop.page.getByRole('switch', { name: 'Giao diện tối' }).click();
  assert.equal(await desktop.page.evaluate(() => document.documentElement.dataset.theme), 'light');
  assert.equal(await desktop.page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(246, 247, 251)');
  await desktop.page.reload();
  assert.equal(await desktop.page.evaluate(() => document.documentElement.dataset.theme), 'light', 'Theme should survive reload');
  await desktop.page.locator('.surface-card').first().waitFor();
  assert.equal(await desktop.page.locator('.surface-card').first().evaluate((element) => getComputedStyle(element).backgroundColor), 'rgb(255, 255, 255)', 'Cards should become light');
  if (process.env.DESIGNVAULT_LIGHT_EXPLORE_SCREENSHOT) await desktop.page.screenshot({ path: process.env.DESIGNVAULT_LIGHT_EXPLORE_SCREENSHOT });
  await desktop.page.goto(origin);
  await desktop.page.getByRole('navigation', { name: 'Danh mục nổi bật' }).getByRole('link', { name: /Icon/ }).first().waitFor();
  assert.equal(await desktop.page.getByRole('button', { name: 'Tài nguyên trước' }).count(), 0);
  assert.equal(await desktop.page.getByRole('button', { name: 'Tài nguyên tiếp theo' }).count(), 0);
  assert.equal(await desktop.page.getByRole('navigation', { name: 'Danh mục nổi bật' }).locator('a').count(), 8, 'Four real categories should loop once');
  const categoryTrack = desktop.page.getByRole('navigation', { name: 'Danh mục nổi bật' }).locator('div').first();
  assert.notEqual(await categoryTrack.evaluate((element) => getComputedStyle(element).animationName), 'none');
  const firstX = await categoryTrack.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).m41);
  await desktop.page.waitForTimeout(300);
  const secondX = await categoryTrack.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).m41);
  assert.ok(secondX > firstX, 'Category marquee should travel left to right');
  assert.equal(await desktop.page.locator('.hero-brand-glow').first().evaluate((element) => getComputedStyle(element).color), 'rgb(7, 85, 126)', 'Light hero brand must be legible');
  await desktop.page.getByText('Ảnh 2 trên 5', { exact: true }).waitFor({ timeout: 5500 });
  if (process.env.DESIGNVAULT_LIGHT_CATEGORIES_SCREENSHOT) await desktop.page.getByRole('navigation', { name: 'Danh mục nổi bật' }).screenshot({ path: process.env.DESIGNVAULT_LIGHT_CATEGORIES_SCREENSHOT });
  if (process.env.DESIGNVAULT_LIGHT_HOME_SCREENSHOT) { await desktop.page.waitForTimeout(850); await desktop.page.screenshot({ path: process.env.DESIGNVAULT_LIGHT_HOME_SCREENSHOT }); }
  await desktop.page.goto(`${origin}/pricing`);
  await desktop.page.getByRole('radio', { name: 'Theo tháng' }).waitFor();
  assert.equal(await desktop.page.evaluate(() => document.documentElement.dataset.theme), 'light', 'Theme should persist across routes');
  if (process.env.DESIGNVAULT_LIGHT_PRICING_SCREENSHOT) { await desktop.page.waitForTimeout(850); await desktop.page.screenshot({ path: process.env.DESIGNVAULT_LIGHT_PRICING_SCREENSHOT }); }
  await desktop.page.goto(`${origin}/login`);
  assert.equal(await desktop.page.evaluate(() => document.documentElement.dataset.theme), 'light', 'Auth pages should also use light mode');
  if (process.env.DESIGNVAULT_LIGHT_LOGIN_SCREENSHOT) { await desktop.page.waitForTimeout(700); await desktop.page.screenshot({ path: process.env.DESIGNVAULT_LIGHT_LOGIN_SCREENSHOT }); }
  const floatingLabel = desktop.page.locator('label[for="login-email"]');
  const initialTransform = await floatingLabel.evaluate((element) => getComputedStyle(element).transform);
  await desktop.page.locator('#login-email').focus();
  await desktop.page.waitForTimeout(450);
  assert.notEqual(await floatingLabel.evaluate((element) => getComputedStyle(element).transform), initialTransform, 'Login label should float on focus');
  await desktop.page.locator('#login-password').fill('test-password');
  await desktop.page.getByRole('button', { name: 'Hiện mật khẩu' }).click();
  assert.equal(await desktop.page.locator('#login-password').getAttribute('type'), 'text');
  await desktop.page.goto(`${origin}/register`);
  await desktop.page.locator('#register-password').fill('Abcdef12');
  await desktop.page.getByRole('meter', { name: 'Độ mạnh mật khẩu' }).waitFor();
  assert.ok(Number(await desktop.page.getByRole('meter', { name: 'Độ mạnh mật khẩu' }).getAttribute('aria-valuenow')) >= 3);
  assert.equal(await desktop.page.locator('#register-password-rules [data-met="true"]').count(), 3);
  if (process.env.DESIGNVAULT_LIGHT_REGISTER_SCREENSHOT) { await desktop.page.waitForTimeout(700); await desktop.page.screenshot({ path: process.env.DESIGNVAULT_LIGHT_REGISTER_SCREENSHOT }); }
  await desktop.page.goto(`${origin}/explore`);
  await desktop.page.getByRole('button', { name: 'Tìm kiếm tài nguyên' }).waitFor();
  await desktop.page.waitForTimeout(250);
  await desktop.page.keyboard.press('Control+k');
  await desktop.page.getByRole('dialog', { name: 'Tìm kiếm tài nguyên' }).waitFor();
  await desktop.page.keyboard.press('Escape');
  assert.equal(await desktop.page.getByRole('dialog', { name: 'Tìm kiếm tài nguyên' }).count(), 0);
  await desktop.page.getByRole('button', { name: 'Tìm kiếm tài nguyên' }).click();
  const searchBox = desktop.page.getByRole('combobox', { name: 'Từ khóa tìm kiếm' });
  await searchBox.fill('mockup');
  await desktop.page.getByRole('option').first().waitFor();
  await searchBox.press('ArrowDown');
  await searchBox.press('Enter');
  assert.equal(await searchBox.inputValue(), 'Tài nguyên 1', 'Autocomplete should fill the selected real result');
  await searchBox.fill('mockup');
  await desktop.page.getByRole('dialog', { name: 'Tìm kiếm tài nguyên' }).getByRole('button', { name: /Tìm kiếm/ }).click();
  await desktop.page.waitForURL('**/explore?q=mockup');
  await desktop.page.getByRole('switch', { name: 'Giao diện tối' }).click();
  assert.equal(await desktop.page.evaluate(() => document.documentElement.dataset.theme), 'dark', 'Switch should return to dark mode');
  await desktop.page.route('**/api/auth/login', (route) => route.fulfill({ json: { user: { id: 'ui-smoke', name: 'Người kiểm tra', email: 'test@example.com', role: 'member', downloadQuota: 10, downloadsUsed: 0, createdAt: new Date().toISOString() } } }));
  await desktop.page.goto(`${origin}/login`);
  await desktop.page.locator('#login-email').fill('test@example.com');
  await desktop.page.locator('#login-password').fill('valid-password');
  await desktop.page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await desktop.page.getByRole('button', { name: 'Đăng nhập thành công' }).waitFor();
  await desktop.page.waitForURL('**/explore');
  const accountTrigger = desktop.page.getByRole('button', { name: 'Mở menu tài khoản' });
  await accountTrigger.focus();
  await accountTrigger.press('ArrowDown');
  const accountMenu = desktop.page.getByRole('menu', { name: 'Menu tài khoản' });
  await accountMenu.waitFor();
  assert.equal(await accountMenu.getByRole('menuitem').first().evaluate((element) => element === document.activeElement), true, 'Account menu should focus its first item');
  await desktop.page.keyboard.press('ArrowDown');
  assert.equal(await accountMenu.getByRole('menuitem').nth(1).evaluate((element) => element === document.activeElement), true, 'Arrow Down should move menu focus');
  await desktop.page.keyboard.press('Escape');
  assert.equal(await accountMenu.count(), 0, 'Escape should close the account menu');
  assert.equal(await accountTrigger.evaluate((element) => element === document.activeElement), true, 'Escape should restore focus to the avatar');
  await desktop.page.route('**/api/auth/forgot-password', (route) => route.fulfill({ json: { message: 'Nếu email tồn tại, Supabase sẽ gửi hướng dẫn đặt lại mật khẩu.' } }));
  await desktop.page.goto(`${origin}/forgot-password`);
  await desktop.page.getByLabel('Email').fill('test@example.com');
  await desktop.page.getByRole('button', { name: 'Gửi liên kết đặt lại' }).click();
  await desktop.page.getByRole('heading', { name: 'Kiểm tra email của bạn' }).waitFor();
  assert.equal(await desktop.page.getByRole('button', { name: /Gửi lại sau/ }).isDisabled(), true, 'Resend must wait for the local cooldown');
  await desktop.page.getByRole('button', { name: 'Đổi email' }).click();
  await desktop.page.getByLabel('Email').waitFor();
  await desktop.context.close();

  const mobile = await prepare({ width: 375, height: 812 }, 'reduce');
  if (process.env.DESIGNVAULT_DARK_MOBILE_HOME_SCREENSHOT) {
    await mobile.page.goto(origin);
    await mobile.page.getByRole('navigation', { name: 'Danh mục nổi bật' }).getByRole('link', { name: /Icon/ }).first().waitFor();
    await mobile.page.screenshot({ path: process.env.DESIGNVAULT_DARK_MOBILE_HOME_SCREENSHOT });
  }
  await mobile.page.goto(`${origin}/explore`);
  assert.equal(await mobile.page.getByRole('link', { name: 'DESIGNVAULT — Trang chủ' }).first().evaluate((element) => getComputedStyle(element).textShadow), 'none', 'Mobile logo text should stay sharp in dark mode');
  await mobile.page.getByRole('button', { name: 'Mở danh mục' }).click();
  await mobile.page.getByRole('switch', { name: 'Giao diện tối' }).click();
  assert.equal(await mobile.page.evaluate(() => document.documentElement.dataset.theme), 'light');
  await mobile.page.getByRole('button', { name: 'Đóng menu', exact: true }).click();
  assert.equal(await mobile.page.getByRole('link', { name: 'DESIGNVAULT — Trang chủ' }).first().evaluate((element) => getComputedStyle(element).textShadow), 'none', 'Mobile logo text should stay sharp in light mode');
  assert.equal(await mobile.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Mobile page must not overflow');
  if (process.env.DESIGNVAULT_LIGHT_MOBILE_SCREENSHOT) await mobile.page.screenshot({ path: process.env.DESIGNVAULT_LIGHT_MOBILE_SCREENSHOT });
  if (process.env.DESIGNVAULT_LIGHT_MOBILE_SEARCH_SCREENSHOT) {
    await mobile.page.getByRole('button', { name: 'Tìm kiếm tài nguyên' }).click();
    await mobile.page.getByRole('combobox', { name: 'Từ khóa tìm kiếm' }).fill('mockup');
    await mobile.page.getByRole('option').first().waitFor();
    await mobile.page.screenshot({ path: process.env.DESIGNVAULT_LIGHT_MOBILE_SEARCH_SCREENSHOT });
    await mobile.page.keyboard.press('Escape');
  }
  await mobile.page.goto(origin);
  await mobile.page.getByRole('navigation', { name: 'Danh mục nổi bật' }).getByRole('link', { name: /Icon/ }).first().waitFor();
  assert.equal(await mobile.page.getByRole('navigation', { name: 'Danh mục nổi bật' }).locator('div').first().evaluate((element) => getComputedStyle(element).animationName), 'none', 'Marquee must stop with reduced motion');
  for (const path of ['/pricing', '/login', '/register', '/forgot-password', '/categories', '/cart']) {
    await mobile.page.goto(`${origin}${path}`);
    assert.equal(await mobile.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${path} must not overflow mobile width`);
    if (path === '/login' && process.env.DESIGNVAULT_LIGHT_MOBILE_LOGIN_SCREENSHOT) await mobile.page.screenshot({ path: process.env.DESIGNVAULT_LIGHT_MOBILE_LOGIN_SCREENSHOT });
    if (path === '/forgot-password' && process.env.DESIGNVAULT_LIGHT_MOBILE_RESET_SCREENSHOT) await mobile.page.screenshot({ path: process.env.DESIGNVAULT_LIGHT_MOBILE_RESET_SCREENSHOT });
  }
  if (process.env.DESIGNVAULT_LIGHT_MOBILE_ACCOUNT_SCREENSHOT) {
    await mobile.page.route('**/api/auth/login', (route) => route.fulfill({ json: { user: { id: 'mobile-ui-smoke', name: 'Người kiểm tra', email: 'test@example.com', role: 'member', downloadQuota: 10, downloadsUsed: 0, createdAt: new Date().toISOString() } } }));
    await mobile.page.goto(`${origin}/login`);
    await mobile.page.locator('#login-email').fill('test@example.com');
    await mobile.page.locator('#login-password').fill('valid-password');
    await mobile.page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await mobile.page.waitForURL('**/explore');
    await mobile.page.getByRole('button', { name: 'Mở menu tài khoản' }).click();
    await mobile.page.getByRole('menu', { name: 'Menu tài khoản' }).waitFor();
    assert.equal(await mobile.page.getByRole('menuitem', { name: /Đăng xuất/ }).evaluate((element) => getComputedStyle(element).animationName), 'none', 'Reduced-motion account items should appear immediately');
    await mobile.page.screenshot({ path: process.env.DESIGNVAULT_LIGHT_MOBILE_ACCOUNT_SCREENSHOT });
  }
  await mobile.context.close();
  console.log('OK: light/dark persistence, page surfaces, pricing/login, Ctrl+K, search routing, mobile toggle, reduced motion');
} finally {
  await browser?.close();
  server.kill();
}
