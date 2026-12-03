export const ORDER_STATUS = {
  pending: 'pending',
  completed: 'completed',
  failed: 'failed',
} as const;

export const PAYMENT_STATUS = {
  pending: 'pending',
  paid: 'paid',
  failed: 'failed',
} as const;

export const REVIEW_STATUS = {
  pending: 'pending',
  approved: 'approved',
  rejected: 'rejected',
} as const;

export const ENTITLEMENT_STATUS = {
  active: 'active',
  revoked: 'revoked',
} as const;

export const MEMBERSHIP_STATUS = {
  active: 'active',
  cancelled: 'cancelled',
  expired: 'expired',
  unavailable: 'unavailable',
} as const;

export const COUPON_ERROR = {
  invalid: 'invalid',
  inactive: 'inactive',
  expired: 'expired',
  limit: 'limit',
  minimum: 'minimum',
  forbidden: 'forbidden',
} as const;

export const DOWNLOAD_REASON = {
  unauthenticated: 'unauthenticated',
  not_found: 'not_found',
  payment_required: 'payment_required',
  grant_required: 'grant_required',
  quota_exhausted: 'quota_exhausted',
  entitled: 'entitled',
  free: 'free',
} as const;

export const COUPON_ERROR_MESSAGE: Record<string, string> = {
  invalid: 'Mã giảm giá không hợp lệ.',
  inactive: 'Mã giảm giá không còn hiệu lực.',
  expired: 'Mã giảm giá đã hết hạn.',
  limit: 'Mã giảm giá đã hết lượt sử dụng.',
  minimum: 'Chưa đạt giá trị đơn hàng tối thiểu.',
  forbidden: 'Mã giảm giá không áp dụng cho tài khoản này.',
};
