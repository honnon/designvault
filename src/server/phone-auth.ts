export function normalizeVietnamesePhone(value: string): string | null {
  const compact = value.replace(/[\s().-]/g, '');
  if (/^0[35789]\d{8}$/.test(compact)) return `+84${compact.slice(1)}`;
  if (/^\+84[35789]\d{8}$/.test(compact)) return compact;
  return null;
}
