# Bàn giao Seller Studio — DesignVault

## Mục tiêu

Seller dùng chính tài khoản/email thành viên hiện có. Admin duyệt yêu cầu; khi được duyệt, `profiles.role` chuyển thành `seller` và hệ thống tạo `creator_profiles` cho cùng user. Seller Studio quản lý tài nguyên số, trạng thái kiểm duyệt, hồ sơ cửa hàng và xem các dòng đơn bán.

## Quyền và luồng người dùng

1. Khách chưa đăng nhập không thấy lối vào Seller Studio.
2. Thành viên đã đăng nhập thấy “Bán cùng DesignVault”, gửi yêu cầu ở `/seller/apply` và xem trạng thái yêu cầu.
3. Admin duyệt/từ chối tại màn quản trị Seller. Duyệt dùng RPC `admin_review_seller_application`, cập nhật role và tạo hồ sơ cửa hàng.
4. Seller đăng nhập bằng tài khoản đó, vào `/seller`, tạo sản phẩm nháp, tải preview và tệp nguồn, rồi gửi Admin duyệt.
5. Admin xuất bản hoặc từ chối sản phẩm. Seller chỉnh sửa sản phẩm đã xuất bản sẽ chuyển sản phẩm về `pending` để Admin duyệt phiên bản mới.
6. Seller xem các dòng đơn ở `/seller/sales`. Đơn chờ được hiển thị riêng; chỉ đơn có `orders.status = completed` và `payment_status = paid` mới tính vào tổng giá trị đã thanh toán.

## Màn hình giao diện

| Route | Chức năng |
| --- | --- |
| `/seller/apply` | Gửi yêu cầu Seller bằng tài khoản hiện tại; xem trạng thái và góp ý nếu yêu cầu Seller bị từ chối. |
| `/seller` | Tổng quan sản phẩm, trạng thái duyệt, đơn gần đây và lượt tải. |
| `/seller/products` | Tìm kiếm/lọc sản phẩm theo trạng thái; mở trang chỉnh sửa hoặc tạo mới. |
| `/seller/products/new` | Tạo bản nháp với danh mục đang hoạt động, mô tả, thẻ, định dạng, phần mềm, giấy phép và giá. |
| `/seller/products/[id]/edit` | Chỉnh thông tin, tải preview/tệp nguồn, gửi duyệt, lưu trữ. |
| `/seller/profile` | Chỉnh tên/handle/giới thiệu/địa điểm/ảnh đại diện cửa hàng. |
| `/seller/sales` | Xem dòng đơn bán, trạng thái đơn/thanh toán và tổng giá trị dòng hàng đã thanh toán. |
| `/seller/payouts` | Bản demo giao diện số dư, tài khoản mẫu và lịch sử; yêu cầu chỉ đổi trạng thái trên trang, không lưu database và không chuyển tiền. |

Điều hướng Seller Studio dùng chung ở các màn hình. Header website hiện lối vào Seller cho tài khoản đã đăng nhập: thành viên tới `/seller/apply`, Seller tới `/seller`.

## API giao diện đang gọi

| API | Công dụng | Bảng/bucket |
| --- | --- | --- |
| `GET /api/seller/application` | Đọc trạng thái yêu cầu Seller | `seller_applications` |
| `POST /api/seller/application` | Gửi yêu cầu Seller | `seller_applications` |
| `GET /api/seller/dashboard` | Lấy số liệu tổng quan và các bản ghi gần đây | `products`, `order_items`, `orders` |
| `GET /api/seller/products` | Danh sách sản phẩm của Seller đang đăng nhập | `products`, `categories`, `creator_profiles` |
| `POST /api/seller/products` | Tạo bản nháp; yêu cầu danh mục đang hoạt động và hồ sơ Seller | `products`, `categories`, `creator_profiles` |
| `GET /api/seller/products/[id]` | Đọc chi tiết sản phẩm thuộc Seller; chỉ trả boolean có tệp nguồn, không trả đường dẫn riêng tư | `products`, bucket `product-files` |
| `PATCH /api/seller/products/[id]` | Cập nhật thông tin hoặc gửi Admin duyệt với `{ "action": "submit_review" }` | `products`, bucket `product-files` |
| `DELETE /api/seller/products/[id]` | Lưu trữ mềm bằng `status = archived` | `products` |
| `POST /api/seller/uploads` | Tải preview hoặc tệp riêng tư lên Storage, sau đó gắn với sản phẩm | `products`, `product-previews`, `product-files` |
| `GET /api/seller/profile` | Đọc hồ sơ cửa hàng | `creator_profiles` |
| `PATCH /api/seller/profile` | Cập nhật hồ sơ cửa hàng | `creator_profiles` |
| `GET /api/seller/sales` | Xem dòng đơn thuộc Seller, gồm cả đơn chờ | `order_items`, `orders` |
| `GET /api/categories` | Nạp danh mục đang hoạt động cho form tạo/sửa | `categories` |

API dùng session Supabase và publishable key qua server client; RLS hiện tại giới hạn hàng theo `auth.uid()`/role. Không dùng service-role key từ trình duyệt. Tệp nguồn không đọc `products.download_path` để hiển thị; API gửi duyệt kiểm tra sự tồn tại qua Storage, chỉ trả trạng thái có/không.

## Dữ liệu Supabase cần thiết

- `profiles`: danh tính và role (`member`, `seller`, `admin`). Một tài khoản có thể dùng cho cả mua và bán.
- `seller_applications`: chuyên môn, portfolio, nội dung giới thiệu, trạng thái và lý do duyệt/từ chối yêu cầu Seller.
- `creator_profiles`: tên, handle, giới thiệu và thông tin trang cửa hàng.
- `categories`: danh mục sản phẩm đang hoạt động.
- `products`: dữ liệu niêm yết, giá, trạng thái `draft/pending/published/rejected/archived`, lượt tải và `download_path` riêng tư.
- `order_items` + `orders`: seller_id trên dòng hàng và trạng thái đơn/thanh toán để xem đơn. API không trả email/địa chỉ người mua cho Seller.
- Storage `product-previews`: ảnh/video preview công khai.
- Storage `product-files`: tệp gốc riêng tư theo đường dẫn `<seller-user-id>/<product-id>/<file-id>.<ext>`; chỉ cấp cho người có quyền tải hoặc chính Seller sở hữu.

Schema hiện tại đã có chỉ mục theo `products.seller_id` và `order_items.seller_id`; RLS/Storage policy Seller hiện có được dùng lại. Khi rà soát upload thật, phát hiện thiếu quyền **INSERT** preview cho Seller. Đã thêm migration cộng thêm đúng policy đó: `supabase/migrations/202612120001_seller_preview_upload_policy.sql`. Migration chỉ thêm RLS policy có điều kiện ownership, không tạo/xóa/sửa dữ liệu bảng và không thay đổi cấu trúc bảng. Migration **chưa được đẩy lên Supabase hosted**.

## Giới hạn đã chốt

- Đây là marketplace tài nguyên số nên không có số lượng tồn kho vật lý. Seller theo dõi trạng thái niêm yết và `download_count`.
- Cổng thanh toán, membership và chuyển tiền/rút doanh thu đang để sau. Checkout chỉ tạo đơn chờ; tổng ở Sales không được hiểu là số dư Seller đã nhận. Trang chi trả hiện chỉ là mock UI để duyệt trải nghiệm, không gọi API/database và không chuyển tiền.
- Chế độ JSON/local không có Storage an toàn: upload và gửi duyệt sẽ báo yêu cầu cấu hình Supabase, tránh lưu tệp rồi báo thành công giả.
- Trước khi Seller upload preview trên hosted, cần áp dụng migration `202612120001_seller_preview_upload_policy.sql`; tệp nguồn vẫn dùng policy Seller riêng tư đã có.
- Schema `products` hiện chưa có cột lưu ghi chú từ chối sản phẩm; hiện Seller thấy trạng thái “Admin yêu cầu chỉnh sửa” nhưng không có nội dung góp ý. Muốn có góp ý chi tiết cần bổ sung migration và cập nhật form Admin.
- Admin duyệt sản phẩm đang thao tác đổi trạng thái ở `/api/admin/products`; đây là màn/phần quyền Admin, không thuộc quyền Seller.

## Kiểm tra trước khi bàn giao

- `npx tsc --noEmit` — đạt.
- `npm run lint` — đạt, còn 15 cảnh báo cũ nằm ở các tệp khác (chủ yếu `<img>` và một số biến bỏ dùng).
- `npm run build` — đạt sau khi chuyển Seller shell thành Client Component.
- Migration mới chỉ được soạn trong repo; chưa chạy `db push`, không sửa dữ liệu hosted, không commit/push/deploy ở thay đổi Seller này.
