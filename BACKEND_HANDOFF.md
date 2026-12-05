# Bản nháp bàn giao backend

> **Đã lỗi thời về kiến trúc:** lựa chọn hiện tại là Next.js kết nối Supabase trực tiếp. Giữ tài liệu này để tra cứu các route đang có trong repo; không triển khai theo đề xuất Django bên dưới. Xem [SUPABASE_SETUP.md](SUPABASE_SETUP.md) để biết hướng đang chọn.

## Phương án Django cũ (đã thay thế)

Phần này chỉ lưu bối cảnh thảo luận cũ; không dùng làm hướng triển khai hiện tại.


- Next.js chỉ giữ giao diện. Django là backend duy nhất, sở hữu API, đăng nhập, quyền truy cập và database.
- Giữ các URL `/api/*` mà giao diện đang gọi; khi Django API đã chạy, Next.js `rewrites` chuyển các request đó thẳng tới Django. Không viết proxy handler thủ công.
- Dùng Django session auth cho trình duyệt; không thêm JWT access/refresh. Same-origin rewrite tránh cấu hình CORS trong browser, nhưng các request thay đổi dữ liệu vẫn phải có CSRF protection.
- Bắt đầu với bốn **model nghiệp vụ**: Django User, Category, Product, Article. Django còn tạo các bảng hệ thống cho auth/session/permissions, nên đây không phải tổng số bảng vật lý trong database.
- MVP chỉ bao gồm xem catalog, category, article và quản trị nội dung cơ bản. `is_staff` có thể dùng cho quyền staff/admin CMS trong MVP; nó không thay thế mô hình seller, buyer hay ownership của marketplace.

**Chưa bật rewrite trong repo này:** Next.js hiện có các route handler `/api/*` đang phục vụ app, và chưa có Django server hay URL đích. Chỉ thêm rewrite sau khi backend cung cấp URL chạy ổn; lúc chuyển đổi cần gỡ/di chuyển các Next.js API route trùng đường dẫn để Django nhận request. Nếu không, route hiện có có thể được ưu tiên trước rewrite mặc định. Không dùng `beforeFiles` để che xung đột một cách tùy tiện.

### Phạm vi để giữ đúng bốn model nghiệp vụ

Tạm hoãn checkout/order, payment, coupon, membership, download entitlement/quota, wishlist, review, creator/seller pages, seller applications, reports và payout. Các luồng đó đang có trong UI/API hiện tại nhưng cần model và quy tắc nghiệp vụ riêng; bốn model trên không thể lưu hoặc bảo vệ chúng đúng cách. Nếu muốn giữ một luồng nào trong MVP, backend và frontend cần bổ sung schema tương ứng trước khi coi API đó đã tích hợp.

`is_staff` chỉ nên bảo vệ phần quản trị nội dung. Không cho phép frontend tự chọn role khi đăng nhập/đăng ký; quyền được backend xác định từ tài khoản đã đăng nhập.

### Schema nhỏ nhất đề xuất

- **User:** dùng `django.contrib.auth` mặc định.
- **Category:** `id`, `name`, `slug`, `is_active`.
- **Product:** `id`, `title`, `slug`, `description`, `price` (`DecimalField`), `currency`, `image_url`, `category`, `is_published`, `created_at`, `updated_at`. Chỉ giữ thêm các field mà giao diện MVP thực sự hiển thị.
- **Article:** `id`, `title`, `slug`, `content`, `image_url`, `is_published`, `created_at`, `updated_at`.

Lưu tiền bằng decimal/integer theo quy ước đã chốt, không dùng float. Đổi tiền chỉ phục vụ hiển thị thì dùng tỷ giá cấu hình ở frontend cho MVP; không coi giá frontend là giá thanh toán.

Khi bật session auth qua rewrite, Django giữ session bằng cookie HTTP-only, `SameSite=Lax` và `Secure` trên production. Cấp CSRF token cho frontend và gửi token kèm `POST`/`PATCH`/`DELETE`; rewrite không tự xử lý CSRF. Endpoint đăng nhập, đăng xuất và `/api/auth/me` nên theo cùng contract với giao diện.

## API hiện có trong Next.js

`/api/*` là hành vi hiện tại để đối chiếu, chưa phải contract Django đã được duyệt. Nhiều lỗi trả JSON `{ "error": "..." }`; một số endpoint thêm `reason`, `cta` hoặc object theo nghiệp vụ. Quyền được kiểm tra ở server route, nhưng status code 401/403 hiện chưa nhất quán ở mọi admin/seller route.

| Nhóm | Method và endpoint | Truy cập hiện tại | Nội dung chính |
| --- | --- | --- | --- |
| Auth | `POST /api/auth/register` | Khách | Tạo member; hiện đặt cookie phiên. Body: `name`, `email`, `password`; route hiện chấp nhận password từ 6 ký tự. |
| Auth | `POST /api/auth/login` | Khách | Body: `email`, `password`, `targetRole?`; trả `{ user }`, đặt cookie `dv_session`. |
| Auth | `POST /api/auth/logout` | Đã đăng nhập/khách | Xóa phiên; trả `{ ok: true }`. |
| Auth | `GET /api/auth/me` | Đã đăng nhập | Trả `{ user }`; chưa đăng nhập trả 401. |
| Auth | `POST /api/auth/forgot-password` | Khách | Body: `email`; trả thông điệp chung. Chưa gửi email. |
| Auth | `POST /api/auth/reset-password` | Token reset | Body: `token`, `password`; hiện yêu cầu mật khẩu dài ít nhất 8 ký tự. |
| Catalog | `GET /api/products` | Công khai | Query: `q`/`query`, `category`, `software`, `free`, `priceModel`, `featured`, `sort`; trả `{ products }`. |
| Catalog | `GET /api/products/{id}` | Công khai | Trả `{ product }` hoặc 404. Product public không trả `downloadUrl`. |
| Catalog | `GET /api/categories` | Công khai | Trả danh mục đang hoạt động. `POST`, `PATCH`, `DELETE` yêu cầu admin. |
| Creators | `GET /api/creators`, `GET /api/creators/{slug}` | Công khai | Danh sách creator hoặc `{ creator, products }`. |
| Articles | `GET /api/articles`, `GET /api/articles/{slug}` | Công khai | Đọc seed tĩnh; bài không được lưu từ database hiện tại. `POST /api/articles` trả 501. |
| Wishlist | `GET /api/wishlist` | Member | Lấy wishlist. `POST` hoặc `DELETE /api/wishlist/{productId}` thêm/xóa sản phẩm. |
| Coupon | `POST /api/coupons/validate` | Khách; giới hạn coupon theo user nếu có phiên | Body: `productIds`, `code`; trả thông tin coupon và tổng sau giảm. |
| Orders | `GET /api/orders`, `GET /api/orders/{id}` | Member, chỉ dữ liệu của chính mình | Lấy danh sách/chi tiết đơn. |
| Orders | `POST /api/orders` | Member | Body: `productIds[]`, `couponCode?`, `paymentMethod?`; server tự đọc giá sản phẩm. Thanh toán hiện là mock. |
| Entitlements | `GET /api/entitlements` | Member | Trả quyền tải và quota hiện tại. |
| Entitlements | `POST /api/entitlements/{productId}` | Member | Xin quyền tải sản phẩm miễn phí; sản phẩm trả phí cần mua trước. |
| Downloads | `GET /api/download/{productId}` | Member có entitlement và quota | Kiểm tra quyền/quota và ghi nhận lượt tải. File response hiện là development-only. |
| Reviews | `GET /api/reviews?productId=...` | Công khai | Chỉ trả review đã duyệt. `POST /api/reviews` yêu cầu member có entitlement. |
| Membership | `GET /api/membership/plans` | Công khai | Trả plan đang hoạt động. |
| Membership | `GET /api/membership`, `POST /api/membership` | Member | Đọc plan/quota; kích hoạt thanh toán hiện chưa triển khai và trả 501. |
| Seller | `GET /api/seller/products`, `POST /api/seller/products` | Seller/admin | Liệt kê hoặc tạo sản phẩm seller. |
| Seller | `PATCH`, `DELETE /api/seller/products/{id}` | Chủ sản phẩm/admin | Sửa hoặc xóa; route kiểm tra ownership. |
| Seller | `GET /api/seller/sales` | Seller/admin | Doanh số của seller. Payout chưa triển khai. |
| Seller | `POST /api/seller/uploads` | Seller sở hữu sản phẩm/admin | Multipart: `productId`, `file`; hiện lưu file local, không phải object storage production. |
| Admin | `GET /api/admin/products`, `POST/PATCH/DELETE /api/admin/products` | Admin | Quản lý sản phẩm. Body mutation hiện chưa có schema/API spec độc lập. |
| Admin | `GET/PATCH /api/admin/users` | Admin | Liệt kê user và đổi role/trạng thái. |
| Admin | `GET /api/admin/orders` | Admin | Danh sách toàn bộ đơn. |
| Admin | `GET/PATCH /api/admin/reviews` | Admin | Duyệt/từ chối review. |
| Admin | `GET/PATCH /api/admin/coupons`, `POST /api/admin/coupons` | Admin | CRUD cơ bản cho coupon. |
| Admin | `GET/PATCH /api/admin/membership` | Admin | Đọc/cập nhật plan. |
| Admin | `GET/POST/PATCH /api/admin/reports` | Member tạo; admin xem/xử lý | Báo cáo vi phạm và trạng thái xử lý. |
| Admin | `GET/POST/PATCH /api/admin/seller-applications` | Member nộp; admin xem/duyệt | Đơn đăng ký seller. |

### Ví dụ payload và response

Đăng nhập:

```http
POST /api/auth/login
Content-Type: application/json

{"email":"member@example.com","password":"...","targetRole":"member"}
```

```json
{"user":{"id":"usr_...","name":"Member","email":"member@example.com","role":"member"}}
```

Order hiện tại (phương thức thanh toán mock):

```json
{"productIds":["asset-1","asset-2"],"couponCode":"WELCOME10","paymentMethod":"mock-card"}
```

```json
{"order":{"id":"ORD-...","items":[{"productId":"asset-1","quantity":1,"priceVnd":120000}],"totalVnd":108000,"currency":"vnd","status":"completed","paymentStatus":"paid"}}
```

Các response trên là ví dụ theo code hiện tại để tham khảo, không nằm trong contract MVP. Trước khi Django triển khai, chốt schema/response cho auth, category, product và article; order/payment chỉ chốt khi mở lại marketplace.

## Quy tắc contract cần chốt

1. Chuẩn lỗi đề xuất: 400/422 cho dữ liệu sai, 401 khi chưa đăng nhập, 403 khi không đủ quyền, 404 khi không tồn tại/không thuộc người gọi, 409 cho xung đột, 5xx cho lỗi máy chủ. Một số Next.js admin route hiện trả 403 cả khi chưa đăng nhập; nên chuẩn hóa cho Django.
2. Trường dữ liệu trả về phải camelCase nếu muốn giảm sửa frontend, hoặc thống nhất snake_case và thêm chuyển đổi ở một tầng duy nhất.
3. Dùng chuỗi ID để tương thích sản phẩm/đơn hiện tại; timestamp ISO-8601 UTC. Không dùng float cho tiền.
4. Cookie hiện tại của Next là `dv_session`; khi chuyển sang Django, chốt lại tên/tuổi thọ session cookie và luồng CSRF. Dùng Django session auth; không cần giữ tên cookie hiện tại nếu backend không cần tương thích ngược.
5. Không lấy tổng tiền do browser gửi làm nguồn chuẩn; backend đọc lại giá sản phẩm, coupon, currency và tính tổng trong transaction.
6. Frontend registration có thể áp dụng yêu cầu mật khẩu chặt hơn API hiện tại; thống nhất một mức tối thiểu và cùng kiểm tra ở UI/backend trước khi khóa contract.

## Ánh xạ dữ liệu sang PostgreSQL

`database/schema.sql` là nền tảng hiện có, chưa được app sử dụng. Các nhóm chính:

- `users`, `sessions`, `password_reset_tokens` ← account/session/reset state.
- `categories`, `creator_profiles`, `products` ← catalog. JSON product có giá hiển thị dạng chuỗi và giá tính toán `rawVnd`/`rawUsd`; database nên dùng integer/NUMERIC, không float. Liên kết category bằng `category_id`, creator/seller bằng ID.
- `orders`, `order_items`, `payments` ← order và snapshot giá/tên/file lúc mua.
- `entitlements`, `downloads`, `download_quotas` ← quyền tải và quota. Tài liệu DB chọn `download_quotas` làm nguồn quota duy nhất.
- `membership_plans`, `memberships` ← plan và trạng thái membership.
- `wishlist_items`, `reviews`, `coupons`, `coupon_users`, `articles` ← các nghiệp vụ còn lại.

SQL hiện cho phép cùng các role `visitor`, `member`, `seller`, `user`, `admin`; trước migration cần chuẩn hóa `user`/`member` để không tạo hai vai trò thành viên có quyền khác nhau ngoài ý muốn.

**Thiếu trong SQL foundation:** JSON store hiện có `sellerApplications` và `violationReports`, API cũng có route cho hai nhóm này, nhưng `database/schema.sql` chưa có bảng tương ứng. Backend cần bổ sung bảng/quan hệ hoặc thống nhất bỏ/hoãn các API đó. Article table có trong SQL, nhưng runtime hiện chỉ đọc seed và chưa có persistence CMS.

## Ghi chú phạm vi API hiện tại

Danh sách endpoint ở trên mô tả app Next.js hiện tại, gồm cả chức năng bị loại khỏi MVP bốn model. Không triển khai toàn bộ danh sách trong milestone backend đầu tiên. Giữ contract MVP ở auth, category, product và article; hoãn các endpoint còn lại đến khi thống nhất model dữ liệu và phạm vi.

Không giả định SQL seed đã migrate dữ liệu ứng dụng hoặc hành vi endpoint hiện tại đã là contract ổn định. PostgreSQL schema hiện có là nền tảng rộng hơn cho tương lai, không phải yêu cầu tạo mọi bảng trong MVP tối giản.

## Môi trường và bảo mật

- `.data/`, `.env.local`, `node_modules`, build output và `test-results/` không thuộc source bàn giao.
- `.env.example` chỉ là danh sách biến mẫu; thay mọi giá trị `replace-with-*` bằng secrets riêng trong file local/secret manager.
- Không gửi `database/designvault.json`, password hash, session hoặc token reset cho người khác. Dữ liệu store local hiện không được migrate tự động.
- `npm audit` trên bản dependency sau cập nhật phải không còn advisory chưa xử lý; xem build/audit result trong chat bàn giao hiện tại.

## Hướng hiện tại

Kiến trúc được chọn là Next.js + Supabase Auth/PostgreSQL/Storage. Dùng [SUPABASE_SETUP.md](SUPABASE_SETUP.md) và các file trong `supabase/` làm tài liệu triển khai. Bảng endpoint ở phần trên chỉ là danh mục hành vi Next.js hiện có để đối chiếu khi chuyển từng luồng.
