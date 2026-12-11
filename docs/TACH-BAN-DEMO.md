# Tách bản DEMO và bản THẬT

Mục tiêu: dữ liệu thử nghiệm không lẫn vào dữ liệu đăng ký thật. Hai môi trường dùng **hai Firebase project** và hai địa chỉ web khác nhau, cùng một mã nguồn.

| | DEMO | THẬT (prod) |
|---|---|---|
| Firebase project | `fast-30nam-demo` | `f30n-d8bbb` (project hiện tại, đang chứa dữ liệu thử — dọn sạch trước khi mở đăng ký thật) |
| Địa chỉ | ví dụ `f30n-demo.web.app` | `f30n.fast.com.vn` |
| Dữ liệu | chỉ dữ liệu giả | dữ liệu thật |
| Công cụ tìm kiếm | chặn (`noindex`, `robots.txt`) | cho phép |
| Dải "BẢN DEMO" | có | không |

## A1. Tách môi trường

1. **Tạo project thật:** Firebase Console → Add project (ví dụ `f30n-prod`) → Build → Realtime Database → Create (region `asia-southeast1`) → Authentication → bật Email/Password (cho BTC, Trọng tài). Chưa bật Anonymous nếu chưa dùng tính năng tự sửa.
2. **Lấy cấu hình web:** Project settings → Your apps → Web (`</>`) → copy `firebaseConfig`, dán vào khối `prod` của `FIREBASE_CONFIGS` trong `app-fixed.js`.
3. **Chép Rules:** dán nội dung `database.rules.delegates.json` vào Realtime Database → Rules của project mới, rồi Publish.
4. **Cấp quyền:** `node tools/set-admin-claim.js admin <email BTC>` (cần `tools/service-account.json` của project mới, xem hướng dẫn đầu file).
5. **Đóng gói:**
   - `node tools/build-env.js demo` → thư mục `dist/demo/`
   - `node tools/build-env.js prod` → thư mục `dist/prod/` (tự dừng nếu chưa điền cấu hình prod)
6. **Triển khai:** mỗi thư mục lên một nơi hosting riêng. Hai cách miễn phí:
   - **Firebase Hosting** (khuyến nghị): trong mỗi project chạy `firebase init hosting`, chọn thư mục `dist/demo` hoặc `dist/prod`, rồi `firebase deploy --only hosting`.
   - **GitHub Pages:** mỗi môi trường một repo (ví dụ `fast-30nam` cho thật, `fast-30nam-demo` cho demo); đẩy nội dung thư mục `dist/<env>` lên nhánh được publish.
7. **Domain:** trỏ `f30n.fast.com.vn` sang bản THẬT khi mở đăng ký. Thêm domain đó vào Authentication → Settings → Authorized domains của project thật.

Mã nguồn trong repo đặt `APP_ENV = 'prod'` (dùng `f30n-d8bbb`, như site hiện tại). Bản demo được sinh bằng `node tools/build-env.js demo`, tự đổi sang `demo` (project `fast-30nam-demo`, có dải "BẢN DEMO").

**Project demo cần bật trong Console:** Realtime Database (region `asia-southeast1`, nếu chọn region khác thì sửa `databaseURL` ở khối `demo`), Authentication > Email/Password, và Authentication > Anonymous nếu muốn thử tính năng tự sửa. Dán `database.rules.delegates.json` vào Rules rồi Publish.

**Công cụ trong `tools/`:** mặc định trỏ vào `f30n-d8bbb`. Chạy với project demo bằng `F30N_DB_URL=https://fast-30nam-demo-default-rtdb.asia-southeast1.firebasedatabase.app node tools/<script>.js` cùng `service-account.json` của project demo.

## A2. Giới hạn API key theo domain (mỗi project làm riêng)

Google Cloud Console → chọn đúng project → APIs & Services → Credentials → mở **Browser key**:

1. Application restrictions → **Websites** → thêm:
   - `https://<domain web của môi trường>/*`
   - `https://<project-id>.web.app/*`
   - `https://<project-id>.firebaseapp.com/*`
2. API restrictions → **Restrict key** → chọn: Identity Toolkit API, Token Service API, Firebase Installations API (và Firebase Realtime Database nếu có trong danh sách).
3. Lưu, chờ vài phút, thử đăng nhập BTC và đăng ký để chắc không bị chặn nhầm. Không thêm `localhost` vào key của bản thật.

## A3. Cảnh báo ngân sách

Google Cloud Console → Billing → Budgets & alerts → Create budget cho tài khoản thanh toán của từng project: ngưỡng cảnh báo 5 USD và 20 USD (50%, 90%, 100%), gửi email cho ít nhất 2 người BTC. Với gói Spark chưa có thẻ thanh toán thì bước này làm khi nâng Blaze.

## A4. Quy ước dữ liệu demo

- Bản demo chỉ nhập dữ liệu giả; dải "BẢN DEMO" nhắc điều này trên mọi trang.
- Link demo chỉ gửi nhóm nhỏ (BTC, lãnh đạo).
- Trước khi mở bản thật, đảm bảo dữ liệu demo nằm ở project demo, không cần xóa trên project thật.
- Muốn xóa dữ liệu demo: `node tools/delete-mock-data.js` (chạy với `service-account.json` của project demo).

## A5. Thu phản hồi demo

1. Tạo biểu mẫu Google Form hoặc MS Forms gồm: chức năng bạn thấy thiếu; chỗ khó dùng (kèm ảnh chụp nếu có); thiết bị và trình duyệt (iPhone/Android, Safari/Chrome/Zalo); mức độ ưu tiên.
2. Dán link vào hằng `FEEDBACK_FORM_URL` đầu `app-fixed.js`. Nút "Góp ý →" sẽ hiện trong dải demo.
3. Mỗi tuần gom phản hồi vào danh sách, xếp ưu tiên (chặn đăng ký, sai nội dung, cải thiện) rồi đưa vào kế hoạch.
