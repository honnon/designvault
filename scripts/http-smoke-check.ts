export {};

const baseURL = process.env.BASE_URL ?? 'http://127.0.0.1:3000';

const pageChecks: Array<[string, number, string]> = [
  ['/', 200, 'DESIGNVAULT'],
  ['/explore', 200, 'Khám phá'],
  ['/products/ui-sys-pro', 200, 'System UI Kit Pro'],
  ['/products/does-not-exist', 200, 'Không tìm thấy sản phẩm'],
  ['/api/products/does-not-exist', 404, 'Product not found'],
  ['/cart', 200, 'Giỏ hàng'],
];

for (const [path, expectedStatus, expectedText] of pageChecks) {
  const response = await fetch(`${baseURL}${path}`);
  const body = await response.text();
  if (response.status !== expectedStatus || !body.includes(expectedText)) {
    throw new Error(`${path}: expected ${expectedStatus} and "${expectedText}", received ${response.status}`);
  }
  console.log(`PASS ${path} (${response.status})`);
}

for (const path of ['/api/auth/me', '/api/membership', '/api/download/ui-sys-pro']) {
  const response = await fetch(`${baseURL}${path}`);
  if (response.status !== 401) {
    throw new Error(`${path}: expected 401, received ${response.status}`);
  }
  console.log(`PASS ${path} (401)`);
}
