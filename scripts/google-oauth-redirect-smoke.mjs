import assert from 'node:assert/strict';
import { safeGoogleReturnTo, safeGoogleReturnToForRole } from '../src/server/googleOAuthReturnTo.ts';

const cases = [
  ['member cannot return to admin root', 'member', '/admin', '/account'],
  ['member cannot return to nested admin path', 'member', '/admin/products?tab=pending', '/account'],
  ['encoded admin path is blocked', 'member', '/%61dmin/users', '/account'],
  ['double encoded admin path is blocked', 'member', '/%2561dmin/users', '/account'],
  ['member cannot enter seller studio', 'member', '/seller/products', '/account'],
  ['similar public path remains valid', 'member', '/seller-info', '/seller-info'],
  ['seller cannot return to admin', 'seller', '/admin/settings', '/seller'],
  ['seller may return to seller studio', 'seller', '/seller/products?status=draft', '/seller/products?status=draft'],
  ['seller may return to a public page', 'seller', '/explore?sort=latest', '/explore?sort=latest'],
  ['admin path is preserved for the admin role', 'admin', '/admin/settings', '/admin/settings'],
  ['unknown role falls back to account', 'guest', '/explore', '/account'],
];

for (const [label, role, input, expected] of cases) {
  assert.equal(safeGoogleReturnToForRole(input, role), expected, label);
}

assert.equal(safeGoogleReturnTo('//attacker.example'), '/explore', 'protocol-relative redirect is rejected');
assert.equal(safeGoogleReturnTo('https://attacker.example'), '/explore', 'external redirect is rejected');
assert.equal(safeGoogleReturnTo('/%5c%5cattacker.example'), '/explore', 'encoded backslash redirect is rejected');
assert.equal(safeGoogleReturnTo('/%E0%A4%A'), '/explore', 'malformed encoding is rejected');

console.log(`Google OAuth redirect smoke checks passed (${cases.length + 4} assertions).`);
