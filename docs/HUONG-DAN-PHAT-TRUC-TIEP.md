# Hướng dẫn phát trực tiếp các trận đấu F30N

Dành cho: Ban Tổ chức (BTC) và người phụ trách quay phim tại các sân thi đấu.

## Cách hoạt động

```
Điện thoại / máy quay ──► YouTube Live (Không công khai) ──► Web F30N nhúng trình phát
                                                            nút "▶ Xem trực tiếp" trên từng trận
```

- Video phát lên **YouTube**. Web F30N chỉ lưu **đường link** nên không tốn thêm chi phí Firebase.
- Ai có link web F30N đều xem được ngay trong trang. Tỷ số trọng tài nhập vẫn cập nhật song song, kể cả trong cửa sổ xem video.
- Trận đã kết thúc vẫn còn nút **▶ Xem lại**, vì YouTube tự lưu bản ghi sau khi kết thúc phát.
- Có thể dùng Facebook Live thay cho YouTube (xem [mục 7](#7-dùng-facebook-live-thay-cho-youtube)), nhưng YouTube ổn định hơn khi nhúng vào web.

---

## 1. Việc cần làm MỘT LẦN, trước sự kiện ít nhất 2 ngày

### 1.1. (Nên làm, không bắt buộc) Cập nhật Firebase Rules
1. Mở [Firebase Console](https://console.firebase.google.com) → project **f30n-d8bbb** → **Realtime Database** → tab **Rules**.
2. Xóa toàn bộ nội dung cũ, dán nội dung file [`database.rules.delegates.json`](../database.rules.delegates.json) trong repo.
3. Bấm **Publish**.

> Không cập nhật thì tính năng vẫn chạy bình thường. Rules mới chỉ siết thêm: chỉ BTC được gắn link (trọng tài không sửa được), link phải là https và tối đa 300 ký tự.

### 1.2. Chuẩn bị kênh YouTube
1. Dùng một tài khoản Google của công ty, tạo hoặc chọn kênh YouTube (ví dụ "FAST 30 năm").
2. Vào [youtube.com/features](https://www.youtube.com/features) → **xác minh kênh bằng số điện thoại**.
3. Mở **YouTube Studio** → **Tạo** → **Phát trực tiếp** để **bật tính năng phát trực tiếp**.
   ⚠️ YouTube có thể mất **tới 24 giờ** mới kích hoạt, nên phải làm sớm.
4. Lưu ý: phát thẳng bằng **ứng dụng YouTube trên điện thoại** thường yêu cầu kênh có **từ 50 người đăng ký** (quy định có thể thay đổi). Kênh chưa đủ thì dùng **Cách B** hoặc **Cách C** ở mục 3, hai cách này không cần điều kiện đó.

### 1.3. Tạo sẵn buổi phát cho từng sân
Khuyên dùng: **mỗi sân, mỗi buổi tạo 1 buổi phát**. Ví dụ "Pickleball · Sân 1 · Sáng 10/07". Mọi trận diễn ra trên sân đó dùng chung một link, người quay không phải tắt/mở lại giữa các trận.

Trong YouTube Studio → **Tạo** → **Phát trực tiếp** → **Lên lịch phát trực tiếp**:

| Mục | Chọn |
|---|---|
| Tiêu đề | `F30N · Pickleball · Sân 1 · Sáng 10/07` |
| Chế độ hiển thị | **Không công khai** (Unlisted): chỉ người có link mới xem được |
| Nội dung dành cho trẻ em | **Không, nội dung này không dành cho trẻ em** |
| Cài đặt → **Cho phép nhúng** | **BẬT** (bắt buộc, nếu tắt thì web không phát được) |
| Độ trễ | **Độ trễ thấp** hoặc **Độ trễ cực thấp** (để hình khớp với tỷ số) |
| DVR | Bật (người xem tua lại được vài phút) |

Sau khi tạo, ghi lại 2 thứ cho mỗi sân:
- **Link chia sẻ**: bấm **Chia sẻ**, có dạng `https://youtube.com/live/xxxxxxxxxxx` hoặc `https://youtu.be/xxxxxxxxxxx`. Link này dán vào web F30N.
- **Khóa sự kiện trực tiếp (Stream key)**: dùng cho Cách B và C. ⚠️ **Không gửi khóa này vào nhóm chat chung**, ai có khóa đều phát lên kênh được.

---

## 2. Thiết bị cho mỗi sân

| Thiết bị | Ghi chú |
|---|---|
| 1 điện thoại quay (đời 2020 trở lên) | Bật chế độ máy bay + chỉ bật dữ liệu di động/Wi-Fi để không bị cuộc gọi chen ngang |
| Chân máy / gậy cao 1,8–2,5 m | Đặt chéo góc sân, thấy cả 2 bên |
| Sạc dự phòng 20.000 mAh + cáp | Phát liên tục ~1 giờ tốn khoảng 30–40% pin |
| SIM 4G/5G riêng (gói data lớn) | Wi-Fi resort thường yếu và đông người dùng. Cần **tải lên ổn định ≥ 5 Mbps** cho 720p |
| (Tùy chọn) Mic cài áo hoặc mic rời | Âm thanh sân ồn, mic điện thoại vẫn dùng được |

Kiểm tra tốc độ mạng tại sân trước 1 ngày bằng [fast.com](https://fast.com) hoặc Speedtest. Xem chỉ số **Upload**.

---

## 3. Ba cách phát (chọn 1)

### Cách A: Ứng dụng YouTube trên điện thoại (đơn giản nhất, cần kênh ≥ 50 người đăng ký)
1. Mở app **YouTube** → nút **＋** → **Phát trực tiếp**.
2. Chọn buổi phát đã lên lịch ở mục 1.3 (hoặc tạo mới với cài đặt như bảng trên).
3. Xoay ngang điện thoại → **Phát trực tiếp**.

### Cách B: Ứng dụng Larix Broadcaster (miễn phí, khuyên dùng)
1. Cài **Larix Broadcaster** (Android / iOS).
2. **Settings → Connections → New connection**:
   - Name: `Sân 1`
   - URL: `rtmp://a.rtmp.youtube.com/live2/<KHÓA-SỰ-KIỆN-CỦA-SÂN-1>`
3. **Settings → Video**: Resolution **1280×720**, Bitrate **3000 kbps**, FPS **30**.
4. Về màn hình chính, xoay ngang, bấm nút đỏ để phát.
5. Mở YouTube Studio trên máy khác để thấy trạng thái **"Đang phát"**.
   Nếu buổi phát không tự chuyển sang "Đang phát", bấm **Phát trực tiếp** trong Studio.

### Cách C: Máy quay + laptop chạy OBS Studio (đẹp nhất, có thể chèn tỷ số lên hình)
1. Cài [OBS Studio](https://obsproject.com). Cắm máy quay qua card capture HDMI→USB.
2. **Settings → Stream**: Service **YouTube - RTMPS**, dán **Stream key**.
3. **Settings → Output**: Bitrate 3000–4500 kbps; **Video**: 1280×720, 30 fps.
4. (Nên làm) Thêm **bảng tỉ số** lên hình theo [mục 3.1](#31-chèn-bảng-tỉ-số-lên-video-obs).
5. Bấm **Start Streaming**.

### 3.1. Chèn bảng tỉ số lên video (OBS)

Bảng hiện **tên 2 đội, tỉ số và VĐV đang thi đấu** ở góc dưới bên trái hình. Trọng tài bấm điểm trên web F30N là bảng đổi theo ngay, người xem YouTube/Facebook ở đâu cũng thấy. Chỉ làm được khi sân đó phát bằng **OBS (Cách C)**. Sân quay bằng điện thoại thì người xem vẫn thấy tỉ số dưới khung video trên web F30N.

**Lấy link bảng tỉ số (BTC):** đăng nhập BTC → trang giải của môn → tab **🏆 Điều hành giải** → trên một trận bất kỳ của sân đó bấm **📺 Bảng tỉ số OBS**. Link được chép sẵn, gửi cho người phụ trách OBS của sân.

Link theo **sân**, không theo trận, ví dụ:
`https://f30n.fast.com.vn/bang-ti-so.html?mon=pickleball&san=Sân 1`
Đặt một lần cho cả buổi. Bảng tự hiện trận đang **LIVE** trên sân đó; hết trận giữ tỉ số chung cuộc 3 phút rồi chuyển sang trận kế tiếp (nhãn **SẮP DIỄN RA**).

**Gắn vào OBS (người quay):**
1. Ô **Sources** → **＋** → **Browser** → đặt tên `Bảng tỉ số`.
2. **URL**: dán link trên. **Width** `1920`, **Height** `1080` (khớp khung hình đang phát).
3. Bấm **OK**. Bảng nằm góc dưới bên trái, nền trong suốt. Kéo nguồn `Bảng tỉ số` lên trên nguồn máy quay trong danh sách.
4. Bảng không hiện hoặc hiện dòng chữ đỏ: chuột phải nguồn → **Refresh**, rồi kiểm tra lại link.

**Tùy chỉnh thêm bằng cách nối vào cuối link:**

| Thêm | Tác dụng |
|---|---|
| `&vitri=bc` | Đổi vị trí: `bl` dưới trái (mặc định), `bc` giữa dưới, `br` dưới phải, `tl` trên trái, `tr` trên phải, `tc` giữa trên |
| `&co=0.8` | Thu nhỏ/phóng to (0.5 đến 3) |
| `&tran=PB-M2` | Ghim cố định một trận (thay cho `san`) |

> **VĐV đang thi đấu:** Pickleball thể thức MLP cuộn sóng hiện cặp VĐV đang trên sân của mỗi đội, tự đổi cặp sau mỗi lần đổi sóng (giống mục "Cặp sân" trên web). Thể thức khác web chưa phân VĐV theo từng trận nên bảng chỉ hiện tên đội.
>
> Bóng đá: bảng chuyển sang **LIVE** khi có bàn thắng đầu tiên. Trước đó (0–0) bảng hiện **SẮP DIỄN RA**.

---

## 4. Gắn link vào web F30N (BTC)

1. Vào web F30N → bấm biểu tượng khiên 🛡 **Quản trị BTC** (góc trên bên phải; trên điện thoại nằm trong menu) → đăng nhập tài khoản BTC.
2. Mở menu **🏅 Hội thao** → vào trang giải của môn (🏓 Pickleball / ⚽ Bóng đá / 🏸 Cầu lông) → tab **🏆 Điều hành giải**.
3. Trên thẻ trận cần gắn, bấm **🎥 Gắn link live**.
4. Dán **link chia sẻ** ở mục 1.3 → **OK**.
5. Thẻ trận hiện nút đỏ **▶ Xem trực tiếp**. Bấm thử để kiểm tra.

Lặp lại cho các trận khác trên cùng sân: dán **cùng một link**.

**Đổi link:** bấm **🎥 Đổi link** → dán link mới → OK.
**Gỡ link:** bấm **🎥 Đổi link** → xóa trống ô → OK.

Link được chấp nhận:

| Đúng ✅ | Sai ❌ |
|---|---|
| `https://youtube.com/live/AbCdEfGhIjK` | `https://youtube.com/@kenhfast/live` (link kênh, không phải link video) |
| `https://youtu.be/AbCdEfGhIjK` | `http://…` (không có **s**) |
| `https://www.youtube.com/watch?v=AbCdEfGhIjK` | Link Studio `studio.youtube.com/…` |
| `https://www.facebook.com/<trang>/videos/<số>/` | `fb.watch/…` (link rút gọn) |

> Chỉ tài khoản **BTC** gắn được link. Trọng tài chỉ nhập điểm, như trước.

---

## 5. Trong lúc thi đấu

**Người quay**
- Bắt đầu phát **10 phút trước trận đầu**, phát liên tục đến hết buổi.
- Giữa các trận **không cần dừng phát**.
- Cứ 30 phút kiểm tra pin, nhiệt độ máy (để trong bóng râm) và chất lượng mạng.

**BTC / Trọng tài**
- Trọng tài nhập điểm như thường lệ. Người xem thấy tỷ số ngay dưới video.
- Hình trên YouTube trễ khoảng 3–15 giây so với thực tế nên tỷ số có thể hiện **trước** hình. Đây là bình thường.

**Người xem**
- Mở web F30N → **🏅 Hội thao** → trang giải của môn → tab **🏆 Điều hành giải** → bấm **▶ Xem trực tiếp** trên trận đang có nhãn **LIVE** nhấp nháy.
- Muốn xem toàn màn hình: bấm biểu tượng ⛶ trong trình phát.
- Mạng yếu: bấm **Mở bằng ứng dụng YouTube ↗** ở góc dưới cửa sổ.

---

## 6. Sau khi kết thúc

1. Người quay dừng phát (Larix: bấm nút đỏ; OBS: **Stop Streaming**; YouTube Studio: **Kết thúc phát trực tiếp**).
2. Bản ghi được YouTube tự lưu vào kênh. Nút trên web tự đổi thành **▶ Xem lại**, không cần làm gì thêm.
3. (Tùy chọn) Sau sự kiện, cắt highlight trong YouTube Studio → **Trình chỉnh sửa**.

---

## 7. Dùng Facebook Live thay cho YouTube

1. Phát từ **Trang (Fanpage)** của công ty: **Tạo → Video trực tiếp**. Có thể dùng **Stream key** với Larix/OBS như mục 3.
2. Đối tượng xem: **Công khai**. Video cá nhân hoặc giới hạn bạn bè thì **không nhúng được** vào web.
3. Sau khi phát, mở video → **⋯ → Sao chép liên kết**, dạng `https://www.facebook.com/<trang>/videos/<số>/`, rồi dán vào web như mục 4.

---

## 8. Xử lý sự cố

| Hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|
| Web báo *"Link không hợp lệ"* | Dán link kênh, link Studio hoặc link rút gọn | Dùng link **Chia sẻ** của buổi phát (mục 1.3) |
| Web báo *"Không lưu được link"* | Chưa đăng nhập tài khoản BTC, phiên đăng nhập hết hạn, hoặc mất mạng | Đăng nhập lại tài khoản BTC, kiểm tra mạng rồi thử lại |
| Trình phát báo *"Video không khả dụng / không cho phép phát trên trang khác"* | Buổi phát tắt **Cho phép nhúng** | YouTube Studio → chi tiết buổi phát → bật **Cho phép nhúng** |
| Trình phát báo *"Video riêng tư"* | Chế độ hiển thị đang là **Riêng tư** | Đổi sang **Không công khai** |
| Màn hình đen, chữ *"Buổi phát trực tiếp sẽ bắt đầu sau…"* | Người quay chưa bắt đầu phát | Liên hệ người quay sân đó |
| Hình giật, liên tục tải | Mạng tải lên tại sân yếu | Giảm bitrate xuống 1500–2000 kbps hoặc 480p, đổi sang SIM khác |
| Điện thoại nóng, tự tắt phát | Quá nhiệt dưới nắng | Che nắng, tháo ốp lưng, cắm sạc dự phòng |
| Nhập điểm xong nhưng video chưa thấy | Độ trễ YouTube 3–15 giây | Bình thường, chờ vài giây |

---

## 9. Checklist nhanh

**Trước sự kiện (D-2)**
- [ ] (Nên làm) Đã dán Rules mới lên Firebase (mục 1.1)
- [ ] Kênh YouTube đã bật phát trực tiếp (mục 1.2)
- [ ] Đã lên lịch buổi phát cho từng sân/buổi, đã bật **Cho phép nhúng**, chế độ **Không công khai** (mục 1.3)
- [ ] Đã gửi riêng Stream key cho từng người quay

**Ngày D-1**
- [ ] Đo tốc độ upload tại từng sân
- [ ] Phát thử 5 phút từ mỗi sân, kiểm tra nút **▶ Xem trực tiếp** trên web
- [ ] Sân dùng OBS: gắn bảng tỉ số (mục 3.1), nhờ trọng tài bấm thử +1 rồi −1 để thấy bảng đổi theo
- [ ] Sạc đầy điện thoại và sạc dự phòng

**Ngày thi đấu**
- [ ] BTC gắn link cho các trận (mục 4)
- [ ] Bắt đầu phát trước trận đầu 10 phút
- [ ] Kết thúc phát sau trận cuối
