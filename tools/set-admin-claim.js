// Cấp / gỡ quyền BTC (custom claim) cho tài khoản Firebase Auth. Chạy trên máy BTC, dùng được với gói Spark.
//
// Chuẩn bị (1 lần):
//   1. Firebase Console > Project settings > Service accounts > "Generate new private key"
//      -> lưu file thành tools/service-account.json  (TUYỆT ĐỐI không commit / không gửi cho ai)
//   2. cd tools && npm install firebase-admin@11
//
// Dùng:
//   node set-admin-claim.js list  email1@... email2@...          -> xem claim hiện tại
//   node set-admin-claim.js admin email1@... email2@...          -> cấp quyền BTC
//   node set-admin-claim.js referee email@...                    -> cấp quyền Trọng tài
//   node set-admin-claim.js revoke email@...                     -> gỡ mọi quyền
//
// Sau khi cấp: trên web bấm Đăng xuất rồi Đăng nhập lại để token nhận claim mới.

const path = require('path');
const admin = require('firebase-admin');

const serviceAccount = require(path.join(__dirname, 'service-account.json'));
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });

const CLAIMS = {
    admin: { admin: true },
    referee: { referee: true },
    revoke: null
};

async function main() {
    const [action, ...emails] = process.argv.slice(2);
    if (!['list', 'admin', 'referee', 'revoke'].includes(action) || emails.length === 0) {
        console.log('Cú pháp: node set-admin-claim.js <list|admin|referee|revoke> <email> [email...]');
        process.exit(1);
    }

    for (const email of emails) {
        try {
            const user = await admin.auth().getUserByEmail(email);
            if (action !== 'list') {
                await admin.auth().setCustomUserClaims(user.uid, CLAIMS[action]);
            }
            const fresh = await admin.auth().getUser(user.uid);
            console.log(`${email} (uid ${user.uid}) -> claims:`, fresh.customClaims || {});
        } catch (e) {
            console.error(`${email}: LỖI -`, e.code || e.message);
        }
    }
}

main().then(() => process.exit(0));
