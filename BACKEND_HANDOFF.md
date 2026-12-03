# Bản nháp bàn giao backend

> **Trạng thái: ĐỀ XUẤT — cần bạn backend xác nhận trước khi coi là hợp đồng chính thức.** Tài liệu này đối chiếu các route đang có trong repo và đề xuất giữ Django làm backend có thẩm quyền, Next.js làm giao diện. Chưa có Django source trong repo.

## Quyết định kiến trúc đề xuất

- Django sở hữu nghiệp vụ, xác thực, quyền truy cập, database và giao tiếp với payment/storage providers.
- Next.js giữ UI. Các request từ browser tiếp tục dùng cùng-origin `/api/*`; lớp Next.js API trở thành proxy mỏng tới Django hoặc được thay bằng reverse proxy cùng-origin.
- Không duy trì hai bản nghiệp vụ/JSON store song song. Khi chuyển một luồng sang Django, Django là nguồn dữ liệu chuẩn của luồng đó.
- Ưu tiên same-origin để tránh cấu hình CORS ở browser. Django phát và kiểm tra session cookie; nếu Next.js làm proxy thì cần chuyển tiếp cookie và `Set-Cookie` chính xác. Nếu chọn gọi Django trực tiếp từ domain khác, phải thống nhất CORS, credentials, CSRF, cookie `SameSite` và domain trước khi viết auth.

Nếu bạn backend chọn Django thay hẳn mọi API route, hoặc giữ Next.js làm BFF thực sự, hãy đổi mục này và bảng contract trước khi implementation. Bản đề xuất hiện tại không tự áp dụng thay đổi đó.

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

Các response trên là ví dụ theo code hiện tại. Trước khi Django triển khai, cần chốt chuẩn tên trường, kiểu ID, pagination, decimal/tiền tệ, lỗi validation, và liệu order chờ xác nhận thanh toán có trạng thái nào.

## Quy tắc contract cần chốt

1. Chuẩn lỗi đề xuất: 400/422 cho dữ liệu sai, 401 khi chưa đăng nhập, 403 khi không đủ quyền, 404 khi không tồn tại/không thuộc người gọi, 409 cho xung đột, 5xx cho lỗi máy chủ. Một số Next.js admin route hiện trả 403 cả khi chưa đăng nhập; nên chuẩn hóa cho Django.
2. Trường dữ liệu trả về phải camelCase nếu muốn giảm sửa frontend, hoặc thống nhất snake_case và thêm chuyển đổi ở một tầng duy nhất.
3. Dùng chuỗi ID để tương thích sản phẩm/đơn hiện tại; timestamp ISO-8601 UTC. Không dùng float cho tiền.
4. Cookie hiện tại là `dv_session`, HTTP-only, SameSite=Lax, Secure trong production, sống 30 ngày. Django có thể thay cách lưu phiên, nhưng login/logout/session restore và proxy phải cùng một contract.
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

## Môi trường và bảo mật

- `.data/`, `.env.local`, `node_modules`, build output và `test-results/` không thuộc source bàn giao.
- `.env.example` chỉ là danh sách biến mẫu; thay mọi giá trị `replace-with-*` bằng secrets riêng trong file local/secret manager.
- Không gửi `database/designvault.json`, password hash, session hoặc token reset cho người khác. Dữ liệu store local hiện không được migrate tự động.
- `npm audit` trên bản dependency sau cập nhật phải không còn advisory chưa xử lý; xem build/audit result trong chat bàn giao hiện tại.

## Việc backend cần phản hồi trước khi bắt đầu

- Đồng ý/đổi đề xuất Django là nguồn backend duy nhất và cách giữ same-origin `/api/*`.
- Chốt cookie/session và error envelope.
- Chốt request/response cho order, auth, product mutation, upload và admin moderation.
- Quyết định bảng cho seller applications/violation reports và chính sách lưu articles.
- Chốt quy tắc tiền, trạng thái đơn, payment webhook, entitlement/quota, và migration dữ liệu seed (nếu cần).
