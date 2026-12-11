// Chẩn đoán vì sao người dùng xác minh SĐT để tự sửa không được. CHỈ ĐỌC, không ghi gì.
//   node diagnose-self-edit.js <SĐT>
const path = require('path');
const admin = require('firebase-admin');
admin.initializeApp({
    credential: admin.credential.cert(require(path.join(__dirname, 'service-account.json'))),
    databaseURL: process.env.F30N_DB_URL || 'https://f30n-d8bbb-default-rtdb.asia-southeast1.firebasedatabase.app'
});
const db = admin.database();

(async () => {
    const phone = String(process.argv[2] || '').replace(/\D/g, '');
    const rules = JSON.parse((await db.getRules()).replace(/^\s*\/\/.*$/gm, ''));
    const r = rules.rules || {};
    console.log('Rules đang chạy có editClaims:', Boolean(r.editClaims), '| delegates_history:', Boolean(r.delegates_history));
    console.log('Rules delegates_private/$id có .read cho chủ đăng ký:', Boolean(r.delegates_private?.$id?.['.read']));
    console.log('config/registrationOpen =', (await db.ref('config/registrationOpen').get()).val());

    const idxVal = (await db.ref('phoneIndex/' + phone).get()).val();
    console.log(`phoneIndex/${phone} =`, idxVal);

    const priv = (await db.ref('delegates_private').get()).val() || {};
    const owners = Object.entries(priv).filter(([, p]) => String(p?.phone || '').replace(/\D/g, '').endsWith(phone.slice(1)));
    for (const [key, p] of owners) {
        const pub = (await db.ref('delegates/' + key).get()).val() || {};
        console.log(`delegates_private có SĐT này: key=${key} | phone lưu="${p.phone}" | tên="${pub.name}" | mã=${pub.code}`);
    }
    if (!owners.length) console.log('Không có bản ghi delegates_private nào mang SĐT này.');

    const idxKeys = Object.keys((await db.ref('phoneIndex').get()).val() || {});
    const hashed = idxKeys.filter(k => !/^0\d{9,10}$/.test(k)).length;
    console.log(`phoneIndex: ${idxKeys.length} khóa, trong đó ${hashed} khóa dạng băm cũ (chưa migration nếu > 0)`);
    process.exit(0);
})().catch(e => { console.error('LỖI:', e.message); process.exit(1); });
