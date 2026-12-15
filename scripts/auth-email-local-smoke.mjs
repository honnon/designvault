import { spawn, execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';

const origin = 'http://localhost:3000';
const mailpitUrl = 'http://127.0.0.1:54324';
const email = `designvault-smoke-${Date.now()}-${randomBytes(3).toString('hex')}@example.test`;
const password = `${randomBytes(18).toString('base64url')}Aa1!`;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function localSupabase() {
  const command = process.platform === 'win32' ? 'cmd.exe' : 'node_modules/.bin/supabase';
  const args = process.platform === 'win32'
    ? ['/d', '/c', 'node_modules\\.bin\\supabase.cmd status --output json']
    : ['status', '--output', 'json'];
  const output = execFileSync(command, args, {
    encoding: 'utf8',
    env: { ...process.env, SUPABASE_TELEMETRY_DISABLED: '1' },
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const status = JSON.parse(output);
  if (!status.API_URL?.startsWith('http://127.0.0.1:') || !status.PUBLISHABLE_KEY) {
    throw new Error('Supabase local chưa chạy. Hãy chạy supabase start trước.');
  }
  return status;
}

async function waitForReady(server, output) {
  for (let i = 0; i < 100; i++) {
    if (output().includes('Ready')) return;
    if (server.exitCode !== null) throw new Error(`Next.js dừng sớm: ${output().slice(-400)}`);
    await pause(200);
  }
  throw new Error(`Next.js chưa sẵn sàng: ${output().slice(-400)}`);
}

async function waitForEmail() {
  for (let i = 0; i < 40; i++) {
    const response = await fetch(`${mailpitUrl}/api/v1/messages`);
    if (!response.ok) throw new Error(`Mailpit trả ${response.status}`);
    const inbox = await response.json();
    const found = inbox.messages?.find((message) => JSON.stringify(message.To).toLowerCase().includes(email));
    if (found) {
      const detail = await fetch(`${mailpitUrl}/api/v1/message/${encodeURIComponent(found.ID)}`);
      if (!detail.ok) throw new Error(`Mailpit không đọc được thư: ${detail.status}`);
      return detail.json();
    }
    await pause(250);
  }
  throw new Error('Mailpit chưa nhận được thư xác nhận cho tài khoản thử nghiệm.');
}

async function main() {
  const supabase = localSupabase();
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-p', '3000'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: supabase.API_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: supabase.PUBLISHABLE_KEY,
      NEXT_PUBLIC_SITE_URL: origin,
      NEXT_PUBLIC_ENABLE_DEVELOPMENT_MOCK_AUTH: 'false',
      NEXT_PUBLIC_ENABLE_LOCAL_JSON_AUTH: 'false',
    },
  });
  let serverOutput = '';
  server.stdout.on('data', (chunk) => { serverOutput += chunk; });
  server.stderr.on('data', (chunk) => { serverOutput += chunk; });
  let browser;
  try {
    await waitForReady(server, () => serverOutput);
    const response = await fetch(`${origin}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'DesignVault Smoke Test', email, password, returnTo: '/account' }),
    });
    const signup = await response.json().catch(() => ({}));
    if (response.status !== 202 || !signup.needsEmailConfirmation) {
      throw new Error(`Đăng ký thất bại (${response.status}): ${signup.code ?? signup.error ?? 'không rõ lỗi'}`);
    }
    console.log('1/4 Đăng ký local: đạt');

    const message = await waitForEmail();
    const href = message.HTML?.match(/href="([^"]+)"/i)?.[1]?.replaceAll('&amp;', '&');
    if (!href) throw new Error('Thư Mailpit không có nút xác nhận.');
    const confirmation = new URL(href);
    if (confirmation.origin !== origin || confirmation.pathname !== '/auth/confirm') {
      throw new Error('Nút trong email không dẫn về trang xác nhận của ứng dụng.');
    }
    console.log('2/4 Mailpit nhận thư và nút đúng URL: đạt');

    const edgePath = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
    browser = await chromium.launch({ headless: true, ...(existsSync(edgePath) ? { executablePath: edgePath } : {}) });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(confirmation.toString());
    await page.getByRole('heading', { name: 'Email đã xác nhận' }).waitFor({ timeout: 15000 });
    if (page.url().includes('token_hash=')) throw new Error('Mã xác nhận còn trên thanh địa chỉ.');
    console.log('3/4 Bấm link trên trình duyệt điện thoại: đạt');

    const me = await page.request.get(`${origin}/api/auth/me`);
    const profile = await me.json().catch(() => ({}));
    if (!me.ok() || profile.user?.email !== email) {
      throw new Error(`Cookie/Profile chưa hoạt động (${me.status()}).`);
    }
    console.log('4/4 Phiên và profile sau xác nhận: đạt');
  } finally {
    await browser?.close();
    server.kill();
  }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
