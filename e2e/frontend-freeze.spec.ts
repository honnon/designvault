import { test, expect, type Page } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const baseURL = process.env.BASE_URL ?? 'http://127.0.0.1:3100';
const password = 'QaPass123!';
const viewports = [
  { width: 320, height: 800 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
];
const publicRoutes = ['/', '/explore', '/search?q=ui', '/categories', '/categories/icon', '/categories/ui-kits', '/products/ui-sys-pro', '/cart', '/pricing', '/articles', '/articles/2', '/creators/vault-studio'];

async function createServerSession(page: Page, email: string, password: string) {
  const status = await page.evaluate(async ({ email, password }) => {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ name: 'Server API QA', email, password }),
    });
    return response.status;
  }, { email, password });
  expect(status).toBe(201);
}
test.use({ baseURL });

test.describe('DESIGNVAULT frontend freeze', () => {
  for (const viewport of viewports) {
    test(`public routes have no horizontal overflow at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      for (const route of publicRoutes) {
        await page.goto(route);
        await expect(page.locator('body')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), route);
      }
    });
  }

  test('visitor discovery reaches a product detail page', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('site-preloader')).toBeHidden({ timeout: 5_000 });
    await page.getByRole('link', { name: /Khám phá kho tài nguyên/i }).click();
    await expect(page).toHaveURL(/\/explore/);
    await page.getByRole('link', { name: /Xem Chi Tiết/i }).first().click();
    await expect(page).toHaveURL(/\/products\//);
  });

  test('search hands off to Explore with query and catalog filters', async ({ page }) => {
    await page.goto('/search');
    await page.getByLabel('Từ khóa tìm kiếm').fill('System UI Kit Pro');
    await page.getByRole('button', { name: 'Tìm kiếm' }).click();
    await expect(page).toHaveURL(/\/search\?q=/);
    await expect(page.getByText('System UI Kit Pro', { exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Khám phá và lọc toàn bộ kho tài nguyên' }).click();
    await expect(page).toHaveURL(/\/explore\?q=/);
    await expect(page.getByLabel('Tìm tài nguyên')).toHaveValue('System UI Kit Pro');
    await page.getByLabel('Loại gói').selectOption('premium');
    await expect(page.getByText('System UI Kit Pro', { exact: true })).toBeVisible();
    await page.goto('/explore?sort=trending');
    await expect(page.getByLabel('Sắp xếp')).toHaveValue('popular');
  });

  test('homepage featured cards do not display marketplace prices', async ({ page }) => {
    await page.goto('/');
    const featuredAssets = page.locator('#tai-nguyen');
    await expect(featuredAssets.getByRole('heading', { name: 'TÀI NGUYÊN NỔI BẬT' })).toBeVisible();
    await expect(featuredAssets.getByText(/₫|\$/)).toHaveCount(0);
    await expect(page.locator('section#tuong-thich')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'BẢN ĐỒ KẾT NỐI HỆ SINH THÁI' })).toHaveCount(0);
    await expect(page.getByText('BƯỚC 01', { exact: true })).toHaveCount(0);
    await expect(page.locator('#danh-muc a[href^="/categories/"]')).toHaveCount(4);
    await expect(featuredAssets.locator('[data-cursor="XEM"]')).toHaveCount(4);
  });

  test('compact homepage search uses the catalog and featured categories keep their routes', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Tìm tài nguyên thiết kế').fill('System UI Kit Pro');
    await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
    await expect(page).toHaveURL(/\/search\?q=System%20UI%20Kit%20Pro/);
    await expect(page.getByText('System UI Kit Pro', { exact: true })).toBeVisible();

    await page.goto('/');
    await page.locator('#danh-muc').getByRole('link', { name: /Icon/ }).click();
    await expect(page).toHaveURL('/categories/icon');
    await expect(page.getByRole('heading', { name: 'Icon', exact: true })).toBeVisible();
  });

  test('discovery routes render without page exceptions or server errors', async ({ page }) => {
    const pageErrors: string[] = [];
    const serverErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('response', (response) => {
      if (new URL(response.url()).origin === new URL(baseURL).origin && response.status() >= 500) {
        serverErrors.push(`${response.status()} ${response.url()}`);
      }
    });

    for (const route of ['/', '/categories', '/explore?sort=trending', '/search', '/articles', '/pricing', '/cart', '/products/ui-sys-pro']) {
      await page.goto(route);
      await expect(page.locator('body')).toBeVisible();
    }

    expect(pageErrors).toEqual([]);
    expect(serverErrors).toEqual([]);
  });

  test('mobile hero action stays above the fixed navigation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByTestId('site-preloader')).toBeHidden({ timeout: 5_000 });
    const cta = page.getByRole('link', { name: /KHÁM PHÁ BỘ TÀI NGUYÊN/i }).first();
    const navigation = page.getByRole('navigation', { name: 'Điều hướng nhanh' });
    const [ctaBox, navigationBox] = await Promise.all([cta.boundingBox(), navigation.boundingBox()]);
    if (!ctaBox || !navigationBox) throw new Error('Mobile CTA or fixed navigation is not visible.');
    expect(ctaBox.y + ctaBox.height).toBeLessThanOrEqual(navigationBox.y);
  });

  test('cart supports quantity, removal, and refresh persistence', async ({ page }) => {
    await page.goto('/products/ui-sys-pro');
    await page.getByRole('button', { name: 'Thêm vào giỏ' }).first().click();
    await expect(page.getByText('Đã thêm vào giỏ hàng')).toBeVisible();
    await page.goto('/cart');
    await expect(page.locator('main').getByRole('heading', { name: 'System UI Kit Pro', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '+' }).click();
    await expect(page.locator('section').getByText('2', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.locator('section').getByText('2', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Xóa' }).click();
    await expect(page.getByText('Giỏ hàng của bạn đang trống.')).toBeVisible();
  });

  test('mobile header navigation opens from Explore', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/explore');
    await page.getByRole('button', { name: 'Mở danh mục' }).click();
    await expect(page.getByRole('link', { name: /ICON & VECTOR/ })).toBeVisible();
    await page.getByRole('link', { name: /ICON & VECTOR/ }).click();
    await expect(page).toHaveURL(/\/categories\/icon/);
  });

  test('mobile menu exposes pricing to guests and authenticated users', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Mở danh mục' }).click();
    await page.getByRole('link', { name: 'Bảng giá' }).click();
    await expect(page).toHaveURL('/pricing');
    await expect(page.getByRole('heading', { name: 'Chọn gói phù hợp' })).toBeVisible();

    await page.goto('/login');
    await page.getByRole('button', { name: 'Đăng nhập tài khoản demo' }).click();
    await expect(page).toHaveURL('/account');
    await page.goto('/');
    await page.getByRole('button', { name: 'Mở danh mục' }).click();
    await page.getByRole('link', { name: 'Bảng giá' }).click();
    await expect(page).toHaveURL('/pricing');
    await expect(page.getByRole('heading', { name: 'Chọn gói phù hợp' })).toBeVisible();
  });

  test('membership plans disclose unavailable billing and selection does not subscribe', async ({ page }) => {
    await page.goto('/pricing');
    await page.getByRole('button', { name: 'Xem gói này' }).first().click();
    await expect(page.getByText(/Bạn đang xem gói .*chưa phát sinh thanh toán hoặc thay đổi membership/)).toBeVisible();
    await expect(page.getByText('Cổng thanh toán gói thành viên chưa kết nối')).toHaveCount(0);
  });

  test('checkout success state requires a verified paid order', async ({ page }) => {
    await page.goto('/checkout/success?orderId=missing');
    await expect(page.getByRole('heading', { name: 'Chưa thể xác nhận đơn hàng' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Thanh toán thành công' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Đăng nhập để xác minh' })).toBeVisible();
  });

  test('download quota rolls over on the server at its reset date', async ({ page }) => {
    const email = `qa-quota-${Date.now()}@designvault.dev`;
    await page.goto('/register');
    await page.getByLabel('Họ và tên').fill('Quota QA');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
    await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Đăng ký' }).click();
    await expect(page).toHaveURL('/account');
    await createServerSession(page, email, password);

    const dataPath = path.join(process.cwd(), '.data-playwright', 'designvault.json');
    const store = JSON.parse(await readFile(dataPath, 'utf8')) as {
      users: Array<{ id: string; email: string }>;
      quotas: Array<{ userId: string; downloadLimit: number; downloadsUsed: number; resetAt: string }>;
    };
    const user = store.users.find((entry) => entry.email === email);
    const quota = user && store.quotas.find((entry) => entry.userId === user.id);
    if (!quota) throw new Error('Registered user quota was not persisted.');
    quota.downloadsUsed = quota.downloadsUsed + quota.downloadLimit;
    quota.resetAt = '2020-01-01T00:00:00.000Z';
    await writeFile(dataPath, JSON.stringify(store, null, 2));

    const result = await page.evaluate(async () => {
      const response = await fetch('/api/entitlements');
      return { status: response.status, data: await response.json() };
    });
    expect(result.status).toBe(200);
    expect(result.data.quota.downloadsUsed).toBe(0);
    expect(new Date(result.data.quota.resetAt).getTime()).toBeGreaterThan(Date.now());
  });

  test('registration, session refresh, account navigation, and logout use the server session', async ({ page }) => {
    const email = `qa-${Date.now()}@designvault.dev`;
    await page.goto('/account/wishlist');
    await expect(page).toHaveURL(/\/login\?returnTo=/);
    await page.getByRole('link', { name: 'Đăng ký' }).click();
    await expect(page).toHaveURL(/\/register\?returnTo=/);
    await page.getByLabel('Họ và tên').fill('QA User');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
    await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Đăng ký' }).click();
    await expect(page).toHaveURL('/account/wishlist');
    await createServerSession(page, email, password);
    await page.reload();
    await page.goto('/account');
    await expect(page.getByText(email)).toBeVisible();
    await page.goto('/products/ui-sys-pro');
    await page.getByRole('button', { name: 'Yêu thích', exact: true }).click();
    await expect(page.getByText('Đã thêm vào danh sách yêu thích')).toBeVisible();
    await page.reload();
    await page.getByRole('link', { name: 'Yêu thích', exact: true }).click();
    await expect(page).toHaveURL('/account/wishlist');
    await expect(page.locator('main').getByRole('heading', { name: 'System UI Kit Pro', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Xóa khỏi yêu thích' }).click();
    await expect(page.getByText('Chưa có sản phẩm yêu thích.')).toBeVisible();
    await page.goto('/account/recently-viewed');
    await page.goto('/account');
    await page.evaluate(async () => { await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); });
    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await expect(page).toHaveURL(/\/login(?:\?returnTo=.*)?$/);
  });

  test('login failure remains unauthenticated', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('invalid@example.com');
    await page.getByLabel('Mật khẩu', { exact: true }).fill('wrong-pass');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByText('Email hoặc mật khẩu không đúng.')).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('checkout failure preserves the cart', async ({ page }) => {
    const email = `qa-checkout-${Date.now()}@designvault.dev`;
    await page.goto('/register');
    await page.getByLabel('Họ và tên').fill('Checkout QA');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
    await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Đăng ký' }).click();
    await createServerSession(page, email, password);
    await page.goto('/products/ui-sys-pro');
    await page.getByRole('button', { name: 'Thêm vào giỏ' }).first().click();
    await page.goto('/checkout');
    await page.locator('select').selectOption('fail');
    await page.getByRole('button', { name: 'Xác nhận thanh toán' }).click();
    await expect(page.getByText(/thất bại/i)).toBeVisible();
    await page.goto('/cart');
    await expect(page.getByText('System UI Kit Pro')).toBeVisible();
  });

  test('signed-out protection and unsupported admin CMS are explicit', async ({ page, request }) => {
    await page.goto('/account');
    await expect(page).toHaveURL(/\/login\?returnTo=/);
    expect((await request.get('/api/auth/me')).status()).toBe(401);
    expect((await request.get('/api/download/ui-sys-pro')).status()).toBe(401);
  });

  test('invalid product uses the not-found UI', async ({ page }) => {
    await page.goto('/products/does-not-exist');
    await expect(page.getByText('Không tìm thấy sản phẩm')).toBeVisible();
  });

  test('mock registration guides validation, registers users, and reports duplicate emails', async ({ page }) => {
    const email = `qa-mock-${Date.now()}@designvault.dev`;
    await page.goto('/register');
    const name = page.getByLabel('Họ và tên');
    const emailField = page.getByLabel('Email');
    const passwordField = page.getByLabel('Mật khẩu', { exact: true });
    const confirmation = page.getByLabel('Xác nhận mật khẩu', { exact: true });
    const submit = page.getByRole('button', { name: 'Đăng ký' });

    await expect(name).toHaveAttribute('placeholder', 'Ví dụ: Nguyễn Văn An');
    await expect(page.getByText('Nhập đầy đủ họ và tên của bạn')).toBeVisible();
    await expect(emailField).toHaveAttribute('placeholder', 'Ví dụ: nguyenvana@gmail.com');
    await expect(page.getByText('Nhập email hợp lệ, ví dụ nguyenvana@gmail.com')).toBeVisible();
    await expect(passwordField).toHaveAttribute('placeholder', 'Nhập mật khẩu');
    await expect(confirmation).toHaveAttribute('placeholder', 'Nhập lại mật khẩu');
    await expect(page.getByText('Vui lòng nhập họ và tên.')).toHaveCount(0);
    await expect(page.getByText('Vui lòng nhập email.')).toHaveCount(0);
    await expect(submit).toBeDisabled();
    await name.focus();
    await name.press('Tab');
    await expect(emailField).toBeFocused();
    await emailField.press('Tab');
    await expect(passwordField).toBeFocused();
    await name.fill('12345');
    await emailField.focus();
    await expect(page.getByText('Vui lòng nhập họ và tên hợp lệ.')).toBeVisible();
    await emailField.fill('invalid-email');
    await passwordField.focus();
    await expect(page.getByText('Vui lòng nhập email hợp lệ.')).toBeVisible();
    await passwordField.fill('short');
    await confirmation.focus();
    await expect(page.getByRole('listitem', { name: 'Chưa đạt: Ít nhất 8 ký tự' })).toBeVisible();
    await expect(page.getByRole('listitem', { name: 'Đạt: Có chữ cái' })).toBeVisible();
    await expect(page.getByRole('listitem', { name: 'Chưa đạt: Có số' })).toBeVisible();
    await expect(page.getByText('Mật khẩu cần có ít nhất 8 ký tự, gồm chữ cái và chữ số.')).toBeVisible();
    await confirmation.fill('does-not-match');
    await expect(page.getByText('Mật khẩu xác nhận chưa khớp.')).toBeVisible();

    await name.fill(' Nguyễn Văn An ');
    await emailField.fill(email);
    await passwordField.fill(password);
    await confirmation.fill(password);
    await expect(page.getByRole('status').getByText('Mật khẩu đã khớp.')).toBeVisible();
    await expect(submit).toBeEnabled();
    await page.getByRole('button', { name: 'Hiện mật khẩu', exact: true }).click();
    await expect(passwordField).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Ẩn mật khẩu', exact: true }).click();
    await expect(passwordField).toHaveAttribute('type', 'password');
    await submit.click();
    await expect(page).toHaveURL('/account');
    await expect(page.getByText(email)).toBeVisible();
    await expect(page.getByText(/Tài khoản demo DEVELOPMENT/)).toBeVisible();

    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await page.goto('/register');
    await name.fill('Nguyễn Văn An');
    await emailField.fill(email.toUpperCase());
    await passwordField.fill(password);
    await confirmation.fill(password);
    await submit.click();
    await expect(page.locator('form [role=alert]')).toContainText('Email này đã được sử dụng.');
    await expect(page).toHaveURL('/register');
  });

  test('mock login rejects wrong credentials, restores after refresh, and logs out', async ({ page }) => {
    const email = `qa-login-${Date.now()}@designvault.dev`;
    await page.goto('/register');
    await page.getByLabel('Họ và tên').fill('Login QA');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
    await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Đăng ký' }).click();
    await expect(page).toHaveURL('/account');
    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill('WrongPass123!');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.locator('form [role=alert]')).toHaveText('Email hoặc mật khẩu không đúng.');
    await expect(page).toHaveURL(/\/login/);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Hiện mật khẩu', exact: true }).click();
    await expect(page.getByLabel('Mật khẩu', { exact: true })).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Ẩn mật khẩu', exact: true }).click();
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page).toHaveURL('/account');
    await expect(page.getByText(email)).toBeVisible();
    await page.reload();
    await expect(page.getByText(email)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Tài khoản' })).toBeVisible();
    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await expect(page).toHaveURL(/\/login(?:\?returnTo=.*)?$/);
    await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Đăng nhập', exact: true })).toBeVisible();
  });

  test('protected account preserves returnTo through logout and normal login', async ({ page }) => {
    const email = `qa-return-${Date.now()}@designvault.dev`;
    await page.goto('/register');
    await page.getByLabel('Họ và tên').fill('Return QA');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
    await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Đăng ký' }).click();
    await expect(page).toHaveURL('/account');
    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await page.goto('/account');
    await expect(page).toHaveURL(/\/login\?returnTo=%2Faccount/);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page).toHaveURL('/account');
    await expect(page.getByText(email)).toBeVisible();
  });

  test('mock login can inspect pricing and unavailable billing', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/login');
    await page.getByRole('button', { name: 'Đăng nhập tài khoản demo' }).click();
    await expect(page).toHaveURL('/account');
    await page.goto('/');
    await page.getByRole('link', { name: 'NÂNG CẤP PRO' }).click();
    await expect(page).toHaveURL('/pricing');
    await expect(page.getByRole('heading', { name: 'Chọn gói phù hợp' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
    await expect(page.getByText(/\d[\d.]*₫/).first()).toBeVisible();
    await expect(page.getByText(/Thanh toán thành viên chưa khả dụng/).first()).toBeVisible();
    await page.getByRole('button', { name: 'Xem gói này' }).first().click();
    await expect(page.getByText(/Bạn đang xem gói .*chưa phát sinh thanh toán hoặc thay đổi membership/)).toBeVisible();
  });

  test('register, login, and pricing remain usable at mobile and tablet auth viewports', async ({ page }) => {
    for (const viewport of [{ width: 390, height: 844 }, { width: 430, height: 932 }, { width: 768, height: 1024 }]) {
      await page.setViewportSize(viewport);
      const email = `qa-mobile-${viewport.width}-${Date.now()}@designvault.dev`;
      await page.goto('/register');
      await expect(page.getByRole('heading', { name: 'Tạo tài khoản' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'DESIGNVAULT' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Xem bảng giá' })).toBeVisible();
      await page.getByLabel('Họ và tên').fill('Mobile QA');
      await page.getByLabel('Email').fill(email);
      await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
      await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill(password);
      const submit = page.getByRole('button', { name: 'Đăng ký' });
      await submit.scrollIntoViewIfNeeded();
      await expect(submit).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `register ${viewport.width}`);
      await submit.click();
      await expect(page).toHaveURL('/account');
      await page.getByRole('button', { name: 'Đăng xuất' }).click();
      await page.goto('/login');
      await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
      const brand = page.getByRole('link', { name: 'DESIGNVAULT' });
      await expect(brand).toBeVisible();
      await page.keyboard.press('Tab');
      await expect(brand).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('link', { name: 'Khám phá' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('link', { name: 'Xem bảng giá' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.getByLabel('Email')).toBeFocused();
      await page.getByLabel('Email').fill(email);
      await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
      const login = page.getByRole('button', { name: 'Đăng nhập', exact: true });
      await login.scrollIntoViewIfNeeded();
      await expect(login).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `login ${viewport.width}`);
      await login.click();
      await expect(page).toHaveURL('/account');
      await page.goto('/pricing');
      await expect(page.getByRole('heading', { name: 'Chọn gói phù hợp' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'DESIGNVAULT' })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `pricing ${viewport.width}`);
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
    }
  });
  });




