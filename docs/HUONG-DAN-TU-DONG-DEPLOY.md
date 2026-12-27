# Tự động deploy chatbot khi merge

Sau khi thiết lập một lần, mỗi lần merge vào `main` có thay đổi ở chatbot (`functions/`, `index.html`…), GitHub tự deploy hàm `f30nChat` lên Firebase `f30n-d8bbb`. Không cần tải ZIP hay chạy lệnh trên máy nữa.

## Thiết lập một lần (khoảng 10 phút, làm trên máy tính)

### 1. Tạo service account
1. Vào https://console.cloud.google.com/iam-admin/serviceaccounts?project=f30n-d8bbb (đăng nhập email Owner).
2. **+ Create service account** → Name: `github-deploy` → **Create and continue**.
3. Gán các vai trò (bấm **+ Add another role** cho từng dòng):
   - Cloud Functions Admin
   - Service Account User
   - Secret Manager Admin
   - Artifact Registry Administrator
   - Cloud Build Editor
   - Firebase Admin
4. **Continue** → **Done**.

### 2. Tạo khóa JSON
1. Bấm vào `github-deploy@…` vừa tạo → tab **Keys** → **Add key** → **Create new key** → **JSON** → **Create**.
2. Một file `.json` được tải về. **Không gửi file này qua chat/email.**

### 3. Lưu khóa vào GitHub
1. Vào https://github.com/vehicles/fast-30nam/settings/secrets/actions → **New repository secret**.
2. Name: `FIREBASE_SERVICE_ACCOUNT`
3. Secret: mở file `.json` bằng Notepad, chọn tất cả (Ctrl+A), copy, dán vào.
4. **Add secret**. Sau đó **xóa file `.json`** khỏi máy.

### 4. Chạy thử
1. Vào https://github.com/vehicles/fast-30nam/actions → **Deploy chatbot (Cloud Functions)** → **Run workflow** → **Run workflow**.
2. Dấu tích xanh sau vài phút = thành công. Dấu X đỏ: bấm vào, chụp bước bị lỗi gửi kỹ thuật.

## Ghi chú
- Key Claude (`ANTHROPIC_API_KEY`) vẫn nằm trong Secret Manager, không cần đưa vào GitHub.
- Chưa có secret `FIREBASE_SERVICE_ACCOUNT` thì workflow tự bỏ qua, không báo lỗi.
- Đổi sang Firebase bản thật: sửa `.firebaserc`, `--project` trong `.github/workflows/deploy-functions.yml`, và tạo service account trên project mới.
