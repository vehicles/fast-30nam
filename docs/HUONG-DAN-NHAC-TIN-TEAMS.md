# HƯỚNG DẪN NHẮC TIN TỪNG ĐẠI BIỂU QUA TEAMS (WORKFLOWS)

> Phiên bản v0.1 · 21/12/2026 · Dành cho BTC F30N. Không cần lập trình, không mất thêm phí (dùng Excel + Teams có sẵn trong M365).
> Cách hoạt động: BTC xuất file từ web → đặt lên OneDrive → một luồng Workflows tự chạy 15 phút/lần, dòng nào đến giờ gửi thì "Flow bot" nhắn riêng cho người đó trên Teams và đánh dấu đã gửi.

## 0. Phân công

| Hạng mục | Người phụ trách | Thời hạn | Trạng thái | Ghi chú |
|---|---|---|---|---|
| Xác nhận công ty cho dùng Workflows / Power Automate (bản chuẩn) | IT | `[Cần chốt]` | Chưa bắt đầu | Chỉ dùng connector chuẩn: Excel Online (Business), Microsoft Teams |
| Bổ sung email công ty cho người đã đăng ký | BTC + đầu mối chi nhánh | `[Cần chốt]` | Chưa bắt đầu | Từ 21/12/2026 form bắt buộc email; người cũ tự sửa ở Tra cứu, hoặc ghép từ danh sách Nhân sự |
| Tạo luồng Workflows (làm 1 lần) | `[Cần chốt]` (tài khoản BTC dùng chung) | `[Cần chốt]` | Chưa bắt đầu | Tin sẽ hiện là "Flow bot", gửi thay mặt tài khoản tạo luồng |
| Soạn lịch các đợt nhắc | BTC | `[Cần chốt]` | Chưa bắt đầu | Xem mục 4 |
| Gửi thử cho 3–5 người BTC | BTC | Trước đợt thật | Chưa bắt đầu | |

## 1. Chuẩn bị file Excel (mỗi đợt nhắc 1 file)

1. Đăng nhập trang quản trị f30n.fast.com.vn → danh sách đại biểu → lọc nếu cần (ví dụ chỉ FHN, chỉ đi máy bay) → bấm **Xuất nhắc tin Teams (CSV)**.
2. Mở file CSV bằng Excel. Các cột: `Email, HoTen, ChiNhanh, Ma, SoXe, DiChuyen, TheThao, NoiDung, GuiLuc, DaGui`.
   - `NoiDung` đã soạn sẵn theo từng người (phương tiện, xe, môn thi đấu, hotline). BTC sửa tùy đợt.
   - Người **chưa có email** nằm cuối file: bổ sung email hoặc xóa dòng.
3. Điền cột `GuiLuc` = ngày giờ gửi theo giờ Việt Nam, định dạng `dd/mm/yyyy hh:mm` (ví dụ `06/07/2027 08:00`). Muốn gửi ngay: điền giờ hiện tại.
4. Để trống cột `DaGui`.
5. Chọn toàn bộ dữ liệu → **Insert → Table** (có tiêu đề) → đặt tên bảng (Table Design → Table Name) là `NhacTin`.
6. **Lưu dạng .xlsx** vào OneDrive hoặc SharePoint của BTC, ví dụ `F30N/NhacTin/Dot1-NhacChuyenBay.xlsx`.

> Bảo mật: file chứa email đại biểu, chỉ lưu ở thư mục BTC, không chia sẻ ra nhóm chat.

## 2. Tạo luồng Workflows (làm 1 lần, khoảng 20 phút)

Mở Teams → **Apps** → tìm **Workflows** (hoặc vào make.powerautomate.com, cùng tài khoản công ty) → **Create** → **Scheduled cloud flow**.

1. **Recurrence**: Interval `15`, Frequency `Minute`, Time zone `(UTC+07:00) Bangkok, Hanoi, Jakarta`.
2. **+ New step → Excel Online (Business) → List rows present in a table**
   - Location / Document Library / File: chọn file ở bước 1.6. Table: `NhacTin`.
   - Mở **Show advanced options** → *DateTime Format* = `ISO 8601`.
   - **Settings (…)** của bước này → bật **Pagination**, Threshold `2000` (mặc định chỉ đọc 256 dòng).
3. **+ New step → Apply to each** → chọn `value` của bước List rows.
   - Settings → Concurrency Control: bật, Degree of Parallelism `1` (gửi lần lượt, tránh bị Teams chặn khi gửi nhiều).
4. Trong Apply to each: **Condition**, chế độ biểu thức (Edit in advanced mode):
   ```
   @and(
     empty(items('Apply_to_each')?['DaGui']),
     not(empty(items('Apply_to_each')?['Email'])),
     not(empty(items('Apply_to_each')?['GuiLuc'])),
     lessOrEquals(items('Apply_to_each')?['GuiLuc'], convertFromUtc(utcNow(), 'SE Asia Standard Time', 'yyyy-MM-ddTHH:mm:ss'))
   )
   ```
5. Nhánh **If yes**:
   - **Microsoft Teams → Post message in a chat or channel**
     - Post as: `Flow bot` · Post in: `Chat with Flow bot` · Recipient: `Email` (từ dòng Excel)
     - Message: `NoiDung` (từ dòng Excel)
   - **Excel Online (Business) → Update a row**: cùng file, bảng `NhacTin`, Key Column `Ma`, Key Value `Ma` (từ dòng Excel), cột `DaGui` = biểu thức `convertFromUtc(utcNow(), 'SE Asia Standard Time', 'dd/MM/yyyy HH:mm')`.
6. Nhánh **If no**: để trống.
7. **Save** → **Test → Manually** để chạy thử.

> Mỗi đợt một file: tạo bản sao luồng (Save As) và đổi file ở bước 2, hoặc dùng chung một file và thêm dòng mới cho đợt sau (khi đó cần thêm cột `ID` duy nhất làm Key Column thay cho `Ma`).

## 3. Gửi thử và kiểm tra

1. Tạo file thử chỉ 3–5 dòng email BTC, `GuiLuc` = giờ hiện tại.
2. Chờ tối đa 15 phút (hoặc bấm Test). Người nhận thấy tin từ **Workflows / Flow bot** trong mục Chat của Teams.
3. Cột `DaGui` được điền giờ gửi → luồng chạy đúng.
4. Lỗi thường gặp:
   - Không nhận tin: email không phải tài khoản Teams của công ty, hoặc gõ sai.
   - Bước Condition luôn "No": `GuiLuc` không phải ngày giờ (kiểm tra ô có định dạng Date) hoặc chưa đặt DateTime Format = ISO 8601.
   - Chỉ gửi được 256 người: chưa bật Pagination ở bước List rows.

## 4. Lịch nhắc đề xuất (BTC chốt)

| Đợt | Gửi lúc | Đối tượng (lọc trên web) | Nội dung mẫu |
|---|---|---|---|
| 1. Nhắc bổ sung thông tin | `[Cần chốt]` | Tất cả | "F30N nhắc Anh/Chị {HoTen}: vui lòng kiểm tra thông tin đăng ký, người thân đi kèm và môn thể thao tại f30n.fast.com.vn (mục Tra cứu) trước `[hạn đăng ký – Cần chốt]`." |
| 2. Nhắc chuẩn bị (trước 7 ngày) | 02/07/2027 08:00 | Tất cả | Nội dung soạn sẵn trong cột `NoiDung` + "Mang CCCD/hộ chiếu cho Anh/Chị và người thân." |
| 3. Nhắc lịch bay/xe (trước 1 ngày) | 08/07/2027 08:00 | Theo phương tiện / số xe | "Giờ và điểm tập trung: `[Cần chốt – chờ đơn vị tour]`." |
| 4. Nhắc thi đấu | `[Cần chốt]` | Lọc theo môn | "Anh/Chị thi đấu {TheThao}, có mặt tại sân lúc `[Cần chốt]`." |
| 5. Nhắc Gala | 11/07/2027 `[giờ – Cần chốt]` | Tất cả | "Gala Dinner bắt đầu lúc `[Cần chốt]`. Mang thẻ đại biểu để tham gia Lucky Draw." |
| Tin khẩn | Ngay | Tùy | Thêm dòng mới, `GuiLuc` = giờ hiện tại. |

## 5. Ghi chú

- Telegram (cho người thân, người ít dùng Teams): làm song song, dùng bot riêng chạy trên Firebase; hướng dẫn riêng khi bot sẵn sàng.
- Giới hạn: Workflows gửi lần lượt, 550 tin mất khoảng 15–30 phút. Đợt nhắc quan trọng nên đặt giờ sớm hơn mốc thực tế ít nhất 30 phút.
