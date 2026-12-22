type SupabaseAuthErrorLike = { code?: string; message?: string; status?: number };

export function isSupabaseEmailRateLimit(error: SupabaseAuthErrorLike): boolean {
  return error.code?.toLowerCase() === 'over_email_send_rate_limit' || Boolean(error.message?.toLowerCase().includes('email rate limit exceeded'));
}

export function isSupabaseRequestRateLimit(error: SupabaseAuthErrorLike): boolean {
  return isSupabaseEmailRateLimit(error)
    || error.code === 'over_request_rate_limit'
    || error.status === 429;
}

export function getSupabaseAuthCooldownSeconds(error: SupabaseAuthErrorLike): number | undefined {
  // Supabase does not return the exact remaining project-wide email quota window.
  // Use only the documented per-user recovery window as a short client backoff.
  if (isSupabaseEmailRateLimit(error)) return 60;
  if (isSupabaseRequestRateLimit(error)) return 60;
  return undefined;
}

export function getSupabaseAuthErrorMessage(error: SupabaseAuthErrorLike): string {
  const code = error.code?.toLowerCase();
  const message = error.message?.toLowerCase() ?? '';

  if (code === 'email_address_not_authorized') {
    return 'Email này chưa được phép nhận thư từ mailer mặc định của Supabase. Để gửi tới Gmail cá nhân, hãy cấu hình SMTP riêng trong Supabase Dashboard.';
  }
  if (code === 'redirect_to_not_allowed' || (message.includes('redirect') && (message.includes('not allowed') || message.includes('allow list')))) {
    return 'Supabase đang chặn URL quay lại sau khi đặt lại mật khẩu. Hãy thêm URL callback của ứng dụng vào Authentication → URL Configuration trong Supabase.';
  }
  if (code === 'email_provider_disabled' || code === 'email_provider_not_enabled') {
    return 'Đăng nhập bằng email đang bị tắt trong Supabase Auth. Hãy bật Email provider trong cấu hình Authentication.';
  }
  if (isSupabaseEmailRateLimit(error)) {
    return 'Supabase đang giới hạn gửi email. Mailer mặc định có hạn mức thấp cho toàn dự án; chờ một lúc rồi thử lại, hoặc cấu hình SMTP riêng để nhận email ổn định hơn.';
  }
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return 'Email này chưa được xác nhận. Mở email xác nhận trước khi đăng nhập.';
  }
  if (code === 'over_request_rate_limit' || error.status === 429) {
    return 'Bạn thử quá nhiều lần. Hãy chờ một chút rồi thử lại.';
  }
  if (code === 'user_already_exists' || message.includes('user already registered')) {
    return 'Email này đã có tài khoản. Hãy đăng nhập hoặc gửi lại email xác nhận.';
  }
  if (code === 'weak_password' || message.includes('password should be')) {
    return 'Mật khẩu chưa đạt yêu cầu bảo mật của Supabase. Hãy chọn mật khẩu mạnh hơn rồi thử lại.';
  }
  if (code === 'unexpected_failure' || code === 'hook_timeout' || code === 'hook_failed') {
    return 'Supabase Auth không gửi được email. Kiểm tra Email provider, SMTP và Auth Logs trong Supabase Dashboard.';
  }
  if (message.includes('fetch failed') || message.includes('network') || message.includes('timeout')) {
    return 'Không kết nối được tới Supabase Auth. Kiểm tra mạng và trạng thái dịch vụ Supabase rồi thử lại.';
  }
  if (code) {
    return `Supabase Auth từ chối yêu cầu (${code}). Mở Authentication → Logs trong Supabase để xem nguyên nhân.`;
  }
  return 'Supabase Auth chưa xử lý được yêu cầu. Kiểm tra Authentication → Logs trong Supabase rồi thử lại.';
}

export function getSupabaseLoginErrorMessage(error: SupabaseAuthErrorLike): string {
  if (error.code === 'email_not_confirmed' || error.message?.toLowerCase().includes('email not confirmed')) {
    return 'Email này chưa được xác nhận. Mở email xác nhận trước khi đăng nhập.';
  }
  if (isSupabaseRequestRateLimit(error)) return getSupabaseAuthErrorMessage(error);
  return 'Email, số điện thoại hoặc mật khẩu không đúng.';
}
