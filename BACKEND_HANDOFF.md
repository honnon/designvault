# Tài liệu bàn giao phần Backend — DesignVault

Tài liệu này dành cho người tiếp quản Backend. Nội dung ghi rõ phần đã kết nối, phần cần kiểm tra tiếp và phần đang để sau theo phạm vi đồ án.

## 1. Kiến trúc hiện tại

Website dùng **Next.js làm giao diện và lớp API trung gian**, kết nối tới **Supabase Auth, PostgreSQL và Storage**. Các API route trong Next.js kiểm tra phiên đăng nhập, gọi Supabase bằng cookie phiên, rồi trả dữ liệu cho giao diện. Phân quyền trong PostgreSQL tiếp tục được bảo vệ bằng RLS (Row Level Security — chính sách giới hạn mỗi tài khoản chỉ xem/sửa dữ liệu được phép).

Hiện chưa có backend Django hoặc một dịch vụ API riêng nào được nối vào website. Các API route của Next.js hiện đảm nhiệm vai trò Backend/BFF (lớp trung gian phục vụ giao diện). Không nên dựng thêm một API song song trước khi thống nhất việc thay thế hay giữ lại các route hiện có.

## 2. Tóm tắt trạng thái

| Trạng thái | Nội dung |
|---|---|
| **Đã lập trình và kiểm tra trên Supabase local** | Đăng ký/đăng nhập, hồ sơ và vai trò; Catalog/bài viết; nhóm API Admin; yêu cầu và duyệt Seller; sản phẩm Seller; đơn hàng chờ; coupon; wishlist; review/báo cáo; nhận quyền tải sản phẩm miễn phí; tải file riêng tư và ghi quota. Bài kiểm tra local đã chạy xuyên suốt đăng ký/xác nhận email, chặn member khỏi Admin, duyệt Seller, tải file riêng tư và cập nhật quota. |
| **Đã áp dụng lên Supabase hosted** | Có 9 migration; 19/19 bảng public bật RLS; có 49 policy public và 15 policy Storage. Catalog mẫu đã có. |
| **Cần kiểm tra trên hosted** | CRUD Admin bằng tài khoản admin; xác nhận member bị từ chối; tạo/duyệt Seller; tải file lên Storage hosted; cấp quyền tải và kiểm tra link tải/quota trên hosted. Hosted hiện chưa có file Storage hay đơn mẫu. |
| **Để sau theo quyết định của chủ dự án** | Tích hợp cổng thanh toán, xác nhận thanh toán/webhook, hoàn tiền, cấp quyền cho đơn trả phí, mua/gia hạn membership và thanh toán cho Seller. Checkout hiện chỉ tạo đơn `pending` và bản chụp dòng sản phẩm. |

Schema có các bảng `payments`, `membership_plans` và `memberships` để giữ cấu trúc tương lai. Có bảng không đồng nghĩa luồng mua bán membership hoặc thanh toán đã được làm. JSON trong `.data/` chỉ là dữ liệu dự phòng khi chạy local và không tự đồng bộ với Supabase.

## 3. Việc đề nghị Backend làm tiếp theo

1. **Lấy đúng nhánh và chạy ứng dụng.** Dùng nhánh `codex/github-publish` hoặc PR đã gửi. Cài gói bằng `npm ci`. Tạo `.env.local` riêng từ `.env.example`; điền Supabase URL và publishable key. Không đưa `.env.local`, mật khẩu database hay `service_role` secret lên Git hoặc vào biến môi trường trình duyệt.
2. **Xác nhận trạng thái migration mà chưa áp dụng gì thêm.** Chạy:

   ```powershell
   npx supabase migration list
   npx supabase db push --dry-run --remote
   ```

   Kết quả mong đợi là 9 migration đã áp dụng và không còn migration chờ. Không chạy `db reset` lên project hosted. Chỉ áp dụng migration mới sau khi đọc SQL và kiểm tra dry-run.

3. **Kiểm tra quyền và CRUD Admin.** Dùng tài khoản admin và member riêng. Admin có thể quản lý user/khóa tài khoản, danh mục, sản phẩm, đơn chờ, review, coupon, báo cáo và yêu cầu Seller. Member phải nhận `403` khi gọi API Admin. Lỗi đọc database phải hiện thành lỗi, không biến thành danh sách rỗng hoặc tổng số 0 giả.
4. **Kiểm tra Seller và file trên hosted.** Dùng dữ liệu thử: gửi yêu cầu Seller, duyệt yêu cầu, tạo sản phẩm, tải một ảnh preview công khai và một file nguồn riêng tư, xuất bản sản phẩm, cấp quyền tải miễn phí cho một member khác, rồi kiểm tra tải file, lịch sử và quota chỉ ghi nhận đúng một lần. Chỉ dọn các dữ liệu thử do mình tạo.
5. **Kiểm tra cấu hình đăng nhập khi triển khai.** Trong Supabase Auth, đặt Site URL và callback allow-list đúng domain chạy website. Cấu hình SMTP trước khi dựa vào email xác nhận/đặt lại mật khẩu cho người dùng thật. Mẫu email trong `supabase/templates/` phải được cập nhật trong Dashboard; đẩy Git không tự thay đổi cấu hình Dashboard.
6. **Báo cáo trước khi đổi kiến trúc.** Nếu muốn chuyển sang Django hoặc backend khác, thống nhất trước nó sẽ thay thế API Next.js hay chỉ đứng phía sau API đó. Sau đó chốt hợp đồng API và chuyển từng nhóm route có kiểm thử.

## 4. Tiêu chí nghiệm thu

- [ ] Clone sạch nhánh này, cấu hình môi trường theo tài liệu và chạy được build.
- [ ] Đăng ký, xác nhận email, đăng nhập, đăng xuất, sửa hồ sơ và khôi phục mật khẩu hoạt động với callback URL đã cấu hình.
- [ ] Member không gọi được API Admin; admin quản lý được user/khóa tài khoản, danh mục, sản phẩm, đơn hàng, review, coupon, báo cáo và yêu cầu Seller.
- [ ] Duyệt Seller cập nhật đúng tài khoản hiện có; Seller chỉ sửa sản phẩm và file thuộc quyền của mình.
- [ ] API Catalog công khai không trả đường dẫn file tải riêng tư.
- [ ] Checkout tính lại giá phía server và tạo đơn `pending` cùng bản chụp sản phẩm; không tạo dòng thanh toán và không cấp quyền tải trả phí.
- [ ] Người đã được cấp entitlement mới tải được đúng file riêng tư; lịch sử/quota chỉ ghi sau khi Storage trả file và chỉ tính một lần.
- [ ] RLS vẫn bật trên cả 19 bảng; không đưa service-role secret vào trình duyệt.
- [ ] Không bật thanh toán, mua membership, hoàn tiền hoặc payout trong giai đoạn này.

## 5. Trạng thái database và các migration

CLI đã xác nhận project `designvault` vào ngày 08-12-2026. Cả local và hosted có 9 migration, từ `202612050001` đến `202612080004`. Hosted có 16 sản phẩm đã xuất bản, 4 danh mục và 4 bài viết đã xuất bản; hiện có một hồ sơ admin, chưa có đơn hàng và chưa có file Storage.

| Migration | Mục đích |
|---|---|
| `202612050001_initial_schema.sql` | Tạo 19 bảng nền tảng và đồng bộ hồ sơ với Supabase Auth. |
| `202612050002_security_policies.sql` | Bật RLS, phân quyền theo vai trò, tạo RPC và hai bucket Storage. |
| `202612060001_runtime_integrations.sql` | Thêm RPC cho checkout chờ, coupon, nhận sản phẩm miễn phí, quota/tải file, duyệt Seller, thống kê review và index. Có thêm dữ liệu gói membership mặc định nếu chưa tồn tại; không ghi đè dữ liệu đã có. |
| `202612070001_admin_storage_policies.sql` | Giới hạn quyền ghi/xóa file của Admin và Seller theo sản phẩm họ quản lý. |
| `202612070002_product_download_counts.sql` | Cập nhật số lượt tải sản phẩm từ sự kiện tải đã được cho phép. |
| `202612080001_download_accounting_after_storage.sql` | Chỉ ghi lượt tải và trừ quota sau khi Storage phục vụ được file. |
| `202612080002_download_charge_guard.sql` | Kiểm tra lại hồ sơ, entitlement và trạng thái sản phẩm trước khi ghi lượt tải. |
| `202612080003_checkout_pending_without_payment_attempt.sql` | Checkout tạo đơn chờ và bản chụp sản phẩm; không tạo payment row. |
| `202612080004_storage_read_policy_security_definer.sql` | Cho Storage kiểm tra quyền đọc file qua helper giới hạn quyền; tránh cấp quyền đọc trực tiếp bảng sản phẩm/entitlement cho vai trò Storage. |

Các migration hiện tại đã áp dụng. Migration mới nhất chỉ cập nhật helper/policy Storage, không thêm, sửa hoặc xóa dòng dữ liệu trong bảng.

## 6. Đăng nhập và cấp quyền Admin

Project hosted hiện đã có tài khoản Auth với hồ sơ `admin`. Không chạy lại SQL nâng quyền cho tài khoản này nếu không có yêu cầu đổi quyền.

Khi tạo project mới, đăng ký hoặc mời tài khoản qua Supabase Auth trước. Trigger tạo hồ sơ `member` mặc định, không tự cấp quyền Admin. Chỉ nâng đúng hồ sơ đã xác minh bằng SQL Editor:

```sql
update public.profiles
set role = 'admin', updated_at = now()
where lower(email) = lower('admin@example.com');
```

Kiểm tra chỉ đúng một dòng được cập nhật. Không gửi mật khẩu thật, database password hoặc service-role key qua Git/chat.

## 7. RLS, Storage và ranh giới bảo mật

- Tất cả 19 bảng public phải tiếp tục bật RLS.
- Route API kiểm tra phiên đăng nhập và vai trò; RLS tiếp tục giới hạn truy cập ở database.
- `product-previews` là bucket công khai để hiển thị ảnh; `product-files` là bucket riêng tư.
- Trình duyệt không được nhận `download_path`. Tải file phải đi qua API server, kiểm tra hồ sơ đang hoạt động, entitlement và quota, rồi mới tạo signed URL ngắn hạn.
- Không sửa lỗi policy bằng cách đưa service-role secret ra client hoặc bỏ qua RLS.

## 8. Danh sách API hiện có

- **Auth:** `/api/auth/login`, `/register`, `/logout`, `/me`, `/profile`, `/forgot-password`, `/reset-password`, `/confirm`, `/resend-confirmation`.
- **Catalog/nội dung:** `/api/products`, `/categories`, `/articles`, `/creators`.
- **Khách mua:** `/api/wishlist`, `/api/orders`, `/api/coupons/validate`, `/api/entitlements`, `/api/membership`, `/api/reviews`, `/api/download/{productId}`. Membership chỉ đọc thông tin; mua membership chưa bật.
- **Seller:** `/api/seller/application` (`GET` xem yêu cầu gần nhất, `POST` gửi yêu cầu), `/api/seller/products`, `/api/seller/sales`, `/api/seller/uploads`.
- **Admin:** `/api/admin/users`, `/categories`, `/orders`, `/products`, `/reviews`, `/coupons`, `/membership`, `/reports`, `/seller-applications`.

API route và RLS đều thuộc lớp bảo vệ quyền truy cập. Hình dạng request/response hiện được định nghĩa trong route handler và type dùng chung; dự án chưa có OpenAPI spec.

## 9. Kiểm tra đã chạy và giới hạn còn lại

Đã chạy build và TypeScript; lint không có lỗi (còn 20 cảnh báo giao diện/code có sẵn). Bài kiểm tra end-to-end trên Supabase local đã chạy qua đăng ký/xác nhận/đăng nhập, tạo hồ sơ và quota, các nhóm API Admin, member bị từ chối API Admin, Catalog, duyệt Seller, upload, kiểm duyệt, entitlement miễn phí, tải file riêng tư và ghi quota một lần. Local schema lint cũng đạt.

Phần code hiện đủ cho phạm vi đã chốt. Việc còn cần backend nghiệm thu là chạy các luồng bằng tài khoản thử và file thật trên Supabase hosted. Đây là bước kiểm tra vận hành hosted; hiện không có migration nào chờ áp dụng. Checkout vẫn chỉ tạo đơn chờ. Không triển khai thanh toán, mua membership, hoàn tiền hoặc payout trong giai đoạn này.
