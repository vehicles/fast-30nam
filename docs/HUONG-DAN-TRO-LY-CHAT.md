# Trợ lý chat F30N – hướng dẫn cài đặt & vận hành

Nút chat trên web (`chat-widget.js`) gửi câu hỏi tới hàm máy chủ `f30nChat` (`functions/index.js`). Hàm đọc key Claude từ **Secret Manager**, gửi câu hỏi kèm dữ liệu nền (`functions/knowledge.md`) sang Claude rồi trả lời. Trình duyệt **không bao giờ** thấy key.

## 1. Chuẩn bị (một lần, trên máy tính, tài khoản Owner của Firebase project)

1. Project Firebase đã ở gói **Blaze**.
2. Cài Node.js 22 LTS (nodejs.org) và Firebase CLI:
   ```
   npm install -g firebase-tools
   firebase login
   ```
3. Lấy mã nguồn nhánh có hàm chat:
   ```
   git clone https://github.com/vehicles/fast-30nam
   cd fast-30nam
   git checkout <nhánh của PR>
   cd functions && npm install && cd ..
   ```

## 2. Nhập key Claude (chọn MỘT cách)

- **Cách A – dòng lệnh (khuyến nghị):**
  ```
  firebase functions:secrets:set ANTHROPIC_API_KEY
  ```
  Dán key khi được hỏi (ký tự không hiện ra màn hình), bấm Enter.
- **Cách B – giao diện web:** console.cloud.google.com → đúng project → Security → Secret Manager → Create secret, Name `ANTHROPIC_API_KEY`, dán key, Create.

Không dán key vào chat, email, file hay repo.

## 3. Đưa hàm lên Firebase

```
firebase deploy --only functions
```

- Lệnh tự chạy `tools/build-chat-knowledge.js` để cập nhật dữ liệu nền từ `index.html` trước khi đưa lên.
- Lần đầu có thể hỏi bật một số API (Cloud Functions, Cloud Build, Artifact Registry, Cloud Run, Secret Manager) – chọn **Yes**.
- Thành công sẽ in địa chỉ hàm, dạng `https://asia-southeast1-f30n-d8bbb.cloudfunctions.net/f30nChat` (khớp `CHAT_ENDPOINT` trong `chat-widget.js` và `connect-src` trong CSP của `index.html`).

## 4. Kiểm tra

Mở web, bấm nút chat, hỏi "Lễ khai mạc mấy giờ?". Nếu báo "Trợ lý đang bận": xem log bằng `firebase functions:log --only f30nChat`.

## 5. Cấu hình & vận hành

| Việc | Ở đâu |
|---|---|
| Đổi mô hình Claude (đang dùng `claude-haiku-5-5`; mạnh hơn: `claude-sonnet-5-5`, `claude-opus-5-5`) | `CLAUDE_MODEL` trong `functions/index.js`, rồi deploy lại |
| Hạn mức: 30 câu/người/ngày, 3.000 câu/ngày toàn hệ thống | `DAILY_LIMIT`, `GLOBAL_DAILY_LIMIT` trong `functions/index.js` |
| Thêm thông tin đã chốt (hạn đăng ký, thể lệ…) | Sửa `functions/knowledge-extra.md`, deploy lại |
| Thời tiết theo mùa, du lịch Quảng Bình | Sửa `functions/knowledge-travel.md`, deploy lại |
| Chủ đề được trả lời (F30N, chào hỏi, thời tiết và du lịch Quảng Bình; chủ đề khác từ chối) | Các gạch đầu dòng cuối của `SYSTEM_PROMPT` trong `functions/index.js`, rồi deploy lại |
| Chương trình, Cẩm nang, Địa điểm, BCĐ thay đổi trên web | Chỉ cần deploy lại (dữ liệu nền tự sinh lại từ `index.html`) |
| Đổi key | `firebase functions:secrets:set ANTHROPIC_API_KEY` rồi `firebase deploy --only functions`; xóa key cũ trên platform.claude.com |
| Chuyển sang project bản thật | Đổi `.firebaserc`, `CHAT_ENDPOINT` (chat-widget.js), `connect-src` (index.html, source-fixed.html); làm lại mục 2–3 trên project mới |
| Giới hạn chi tiêu Claude | Đặt hạn mức tháng cho workspace F30N trên platform.claude.com |

Bộ đếm hạn mức lưu ở nhánh `chatQuota` của Realtime Database (Rules không mở nhánh này cho client; chỉ hàm máy chủ ghi). Có thể xóa các ngày cũ bất kỳ lúc nào.

## 6. Kiểm thử cục bộ (không cần key)

```
cd functions && npm test
```
