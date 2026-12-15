# Xác nhận email với Supabase

## Luồng hiện tại

1. `/api/auth/register` hoặc `/api/auth/resend-confirmation` gửi email qua Supabase Auth. Hai route dùng luồng `implicit` để liên kết mở được trên thiết bị khác.
2. Nút trong email của Supabase xác nhận địa chỉ email rồi chuyển về `/auth/confirm` trên website.
3. Trang này nhận phiên trong URL, xóa mã khỏi lịch sử trình duyệt, lưu phiên bằng cookie qua `/api/auth/confirm`, rồi kiểm tra `/api/auth/me`.
4. Trang báo rõ thành công hoặc lỗi. Liên kết cũ tới `/api/auth/confirm` vẫn được chuyển tiếp.

## Thiết lập môi trường

- Khi chạy local trên điện thoại, máy tính và điện thoại phải cùng Wi-Fi; `npm run dev` phải còn chạy trên cổng 3000.
- `NEXT_PUBLIC_SITE_URL` trong `.env.local` cần là `http://<IP-LAN-của-máy-tính>:3000`. Địa chỉ IP hiện tại đã cấu hình là `192.168.1.201`; nếu đổi mạng hoặc IP, cập nhật lại biến này và khởi động lại dev server.
- Supabase hosted → **Authentication → URL Configuration** cần cho phép URL callback từ cả `http://localhost:3000/**` và `http://<IP-LAN>:3000/**`. Site URL cũng đang trỏ đến IP LAN để liên kết mở được trên điện thoại cùng Wi-Fi.
- Email cũ có thể chứa URL `localhost` hoặc mã đã dùng. Sau khi đổi cấu hình, gửi email xác nhận **mới** rồi mở email mới nhất.
- Khi triển khai công khai, thay Site URL và `NEXT_PUBLIC_SITE_URL` bằng URL HTTPS thật, thêm `https://<domain>/**` vào Redirect URLs, rồi gửi email mới. Khi đó điện thoại có thể mở ở mọi mạng.

## Giới hạn gói Supabase hiện tại

Project hosted đang dùng bộ gửi email mặc định trên gói miễn phí. Supabase từ chối chỉnh mẫu email hosted trong cấu hình này. File `supabase/templates/confirm-signup.html` chỉ áp dụng cho Supabase local; email hosted tiếp tục dùng nút mặc định “Confirm your email address”. Các route trên hỗ trợ mẫu mặc định đó. Không chạy `supabase config push` từ `supabase/config.toml` gốc để cập nhật URL hosted vì file đó còn chứa cấu hình local và mẫu email không được phép đẩy.

## Kiểm tra sau khi đổi URL

1. Dùng tài khoản **chưa xác nhận**, đăng ký hoặc gửi lại email. Không dùng email đã xác nhận.
   Thư được gửi đến chính địa chỉ đã nhập; email trường không tự chuyển sang Gmail cá nhân nếu chưa thiết lập chuyển tiếp. Tài khoản đã xác nhận sẽ không nhận thêm thư xác nhận: hãy đăng nhập.
2. Mở email mới nhất trên máy tính hoặc điện thoại cùng Wi-Fi, nhấn nút xác nhận một lần.
3. Trang `/auth/confirm` phải báo **Email đã xác nhận**; nút **Vào tài khoản** phải mở được `/account`.
4. Nếu email báo link hết hạn, gửi link mới. Nếu link dẫn tới `localhost` trên điện thoại, kiểm tra IP LAN và Redirect URLs ở trên.

Không cần migration hay thay đổi bảng dữ liệu cho luồng này.

## Vòng kiểm thử tự động không dùng hạn mức Gmail

Khi Supabase local/Docker đang chạy và cổng 3000 còn trống, chạy `npm run smoke:auth-email` (hoặc `node scripts/auth-email-local-smoke.mjs`). Script tạo **một tài khoản thử trong database local**, gửi thư vào Mailpit local, đọc nút trong thư, bấm bằng trình duyệt Edge ở kích thước điện thoại, rồi kiểm tra `/api/auth/me` và profile. Script không dùng Supabase hosted, không gửi Gmail thật và không sửa dữ liệu hosted. Thư và tài khoản thử local được giữ lại để có thể đối chiếu khi lỗi.

## Các lỗi thường gặp và cách phân biệt

| Dấu hiệu | Nơi kiểm tra | Cách xử lý |
| --- | --- | --- |
| Form không gửi request | Network của trình duyệt, chế độ mock, biến Supabase trong `.env.local` | Mở đúng server/worktree, tắt mock, khởi động lại dev server. |
| API đăng ký trả lỗi 4xx/5xx | Phản hồi `/api/auth/register`, Supabase Auth Logs | Sửa dữ liệu nhập, cấu hình Auth/SMTP, URL chuyển hướng hoặc chờ hạn mức theo mã lỗi thật. |
| API trả 202/200 nhưng không có thư | Auth Logs có `mail.send` cho **đúng địa chỉ** không; tài khoản đã tồn tại hoặc đã xác nhận chưa | Không coi 202/200 là bằng chứng giao thư. Nếu đã xác nhận, đăng nhập; nếu chưa, kiểm tra Auth Logs trước khi gửi lại. |
| Thư vào sai hộp | Trường `To` trong thư/Auth Logs | Mở hộp thư của chính email đã nhập. Email trường không tự chuyển sang Gmail cá nhân. |
| Auth Logs có `mail.send`, hộp thư không có | Tìm toàn bộ Inbox, Spam, Trash, bộ lọc/chuyển tiếp của hộp nhận | Kiểm tra nhà cung cấp hộp thư; log gửi không bảo đảm thư đã được giao. |
| Supabase chặn gửi hoặc gửi lại rất lâu | Mã `email_address_not_authorized` hoặc `over_email_send_rate_limit` | Bộ gửi mặc định giới hạn người nhận/hạn mức; dùng Mailpit để test lặp, cấu hình SMTP riêng khi cần gửi tới người dùng thật. |
| Nút email dẫn về `/` hoặc `localhost` | URL thật của nút, Supabase Auth URL Configuration | Thêm Redirect URL phù hợp, dùng email mới; điện thoại không mở được `localhost` của máy tính. |
| Link hết hạn/đã dùng | URL có `otp_expired`, Auth Logs `/verify` | Chỉ mở link mới nhất một lần; nếu tài khoản đã xác nhận thì đăng nhập. |
| Email đã xác nhận nhưng web chưa đăng nhập | `/auth/confirm`, cookie, `/api/auth/me`, profile | Kiểm tra callback và cookie; nếu phiên không khôi phục được, đăng nhập bằng email/mật khẩu. |
| Không thấy profile sau xác nhận | `public.profiles`, trigger và RLS | Sửa riêng luồng tạo profile/RLS; không gửi thêm email để chữa lỗi profile. |

Để kiểm thử Gmail hosted trọn vòng, cần một **tài khoản thử chưa xác nhận** và quyền đọc đúng hộp thư nhận. Không gửi lặp liên tục: [bộ gửi mặc định của Supabase](https://supabase.com/docs/guides/auth/auth-smtp) có giới hạn người nhận và [hạn mức Auth email](https://supabase.com/docs/guides/auth/rate-limits). Khi cần gửi ổn định tới Gmail bất kỳ, cấu hình SMTP riêng; CLI không thể buộc tài khoản đã xác nhận nhận thêm email xác nhận.
