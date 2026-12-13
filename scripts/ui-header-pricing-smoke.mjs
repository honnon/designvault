import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const port = 3188;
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

async function prepare(viewport, reducedMotion = 'no-preference') {
  const context = await browser.newContext({ viewport, reducedMotion });
  const page = await context.newPage();
  await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401, json: { error: 'Unauthenticated' } }));
  await page.route('**/api/catalog/navigation', (route) => route.fulfill({ json: { categories: [], freeProductCount: 0 } }));
  await page.route('**/api/categories', (route) => route.fulfill({ json: { categories: [] } }));
  await page.route('**/api/products?**', (route) => route.fulfill({ json: { products: Array.from({ length: 30 }, (_, index) => ({ id: `smoke-${index}`, title: `Tài nguyên ${index}`, category: 'Icon', price: { vnd: 0, usd: 0 }, isFree: true, rating: 4.5, reviewCount: 0, downloads: 0, formats: [] })) } }));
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
  await desktop.page.goto(`${origin}/explore`);
  await desktop.page.getByRole('navigation', { name: 'Phân trang tài nguyên' }).waitFor();
  const header = desktop.page.locator('header').first();
  await desktop.page.evaluate(() => window.scrollTo(0, 700));
  await desktop.page.waitForTimeout(450);
  assert.equal(await header.evaluate((element) => element.getBoundingClientRect().bottom < 0), true, 'Header should hide on downward scroll');
  await desktop.page.evaluate(() => window.scrollBy(0, -30));
  await desktop.page.waitForTimeout(450);
  assert.equal(await header.evaluate((element) => element.getBoundingClientRect().bottom > 0), true, 'Header should return on upward scroll');
  assert.equal(await header.evaluate((element) => element.getBoundingClientRect().height < 116), true, 'Returned header should be compact');
  assert.equal(await desktop.page.locator('header > span[aria-hidden="true"]').evaluate((element) => getComputedStyle(element).opacity), '1', 'Reading progress should be visible after scrolling');
  if (process.env.DESIGNVAULT_HEADER_SCREENSHOT) await desktop.page.screenshot({ path: process.env.DESIGNVAULT_HEADER_SCREENSHOT });
  await desktop.page.evaluate(() => window.scrollTo(0, 0));
  await desktop.page.waitForTimeout(450);
  assert.equal(await header.evaluate((element) => element.getBoundingClientRect().height >= 116), true, 'Header should regain full height at top');
  await desktop.context.close();

  const pricing = await prepare({ width: 1365, height: 800 });
  await pricing.page.goto(`${origin}/pricing`);
  await pricing.page.getByRole('radio', { name: 'Theo tháng' }).waitFor();
  assert.equal(await pricing.page.locator('[aria-label="99.000 đồng"]').count(), 1, 'Monthly Pro price must use API data');
  await pricing.page.getByRole('radio', { name: 'Theo tháng' }).focus();
  await pricing.page.keyboard.press('ArrowRight');
  assert.equal(await pricing.page.getByRole('radio', { name: /12 tháng/ }).getAttribute('aria-checked'), 'true', 'Arrow key must choose 12-month estimate');
  await pricing.page.locator('[aria-label="1.188.000 đồng"]').waitFor();
  const frame = pricing.page.locator('fieldset > span[aria-hidden="true"]');
  const frameBefore = await frame.getAttribute('style');
  await pricing.page.getByRole('radio', { name: 'Chọn gói Studio để so sánh' }).check();
  assert.equal(await pricing.page.getByRole('radio', { name: 'Chọn gói Studio để so sánh' }).isChecked(), true);
  assert.notEqual(await frame.getAttribute('style'), frameBefore, 'Selection frame must move to the chosen plan');
  await pricing.page.getByRole('button', { name: 'Xem quyền lợi Studio' }).click();
  await pricing.page.getByRole('table').getByText('3.588.000₫').waitFor();
  await pricing.page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  assert.equal(await pricing.page.getByRole('radiogroup', { name: 'Cách hiển thị giá' }).evaluate((element) => getComputedStyle(element).backgroundColor), 'rgb(255, 255, 255)', 'Light theme tokens must work');
  if (process.env.DESIGNVAULT_PRICING_SCREENSHOT) { await pricing.page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; window.scrollTo(0, 0); }); await pricing.page.waitForTimeout(900); await pricing.page.screenshot({ path: process.env.DESIGNVAULT_PRICING_SCREENSHOT }); }
  await pricing.context.close();

  const mobile = await prepare({ width: 375, height: 812 }, 'reduce');
  await mobile.page.goto(`${origin}/explore`);
  await mobile.page.getByRole('navigation', { name: 'Phân trang tài nguyên' }).waitFor();
  const mobileHeader = mobile.page.locator('header').first();
  await mobile.page.evaluate(() => window.scrollTo(0, 700));
  await mobile.page.waitForTimeout(80);
  assert.equal(await mobileHeader.evaluate((element) => element.getBoundingClientRect().bottom < 0), true, 'Mobile header should hide on downward scroll');
  await mobile.page.evaluate(() => window.scrollBy(0, -30));
  await mobile.page.waitForTimeout(80);
  await mobile.page.getByRole('button', { name: 'Mở danh mục' }).click();
  assert.equal(await mobileHeader.evaluate((element) => element.getBoundingClientRect().bottom > 0), true, 'Mobile drawer must remain accessible');
  await mobile.page.goto(`${origin}/pricing`);
  await mobile.page.getByRole('radio', { name: 'Theo tháng' }).waitFor();
  await mobile.page.getByRole('radio', { name: /12 tháng/ }).click();
  await mobile.page.locator('[aria-label="1.188.000 đồng"]').waitFor();
  assert.equal(await mobile.page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true, 'Reduced-motion preference must be active');
  assert.equal(await mobile.page.locator('[aria-label="1.188.000 đồng"] span[style*="--digit"]').first().evaluate((element) => parseFloat(getComputedStyle(element).transitionDuration) < 0.01), true, 'Digit motion must stop under reduced motion');
  assert.equal(await mobile.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Pricing must fit mobile width');
  if (process.env.DESIGNVAULT_PRICING_MOBILE_SCREENSHOT) { await mobile.page.waitForTimeout(900); await mobile.page.screenshot({ path: process.env.DESIGNVAULT_PRICING_MOBILE_SCREENSHOT, fullPage: true }); }
  await mobile.context.close();
  console.log('OK: hide/show header, compact return, monthly/12-month real prices, keyboard, selection, mobile width, reduced motion');
} finally {
  await browser?.close();
  server.kill();
}
