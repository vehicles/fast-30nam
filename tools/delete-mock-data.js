// XÓA DỮ LIỆU MẪU trước khi chạy thật: mọi đại biểu có delegates_private/{id}/isMock === true
// cùng phoneIndex, codeIndex, avatars, delegates_history, editClaims, luckyDrawWinners liên quan.
//   node delete-mock-data.js            -> chạy thử, chỉ in danh sách sẽ xóa
//   node delete-mock-data.js --apply    -> sao lưu ra tools/backup-*.json rồi xóa (1 lệnh atomic)

const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
admin.initializeApp({
    credential: admin.credential.cert(require(path.join(__dirname, 'service-account.json'))),
    databaseURL: process.env.F30N_DB_URL || 'https://f30n-d8bbb-default-rtdb.asia-southeast1.firebasedatabase.app'
});
const db = admin.database();
const APPLY = process.argv.includes('--apply');

(async () => {
    const nodes = ['delegates', 'delegates_private', 'phoneIndex', 'codeIndex', 'luckyDrawWinners'];
    const snap = Object.fromEntries(await Promise.all(nodes.map(async n => [n, (await db.ref(n).get()).val() || {}])));
    const mockKeys = Object.keys(snap.delegates_private).filter(k => snap.delegates_private[k]?.isMock === true);
    const mockSet = new Set(mockKeys);

    const upd = {};
    for (const k of mockKeys) {
        for (const n of ['delegates', 'delegates_private', 'avatars', 'delegates_history', 'editClaims']) upd[`${n}/${k}`] = null;
    }
    for (const [ph, k] of Object.entries(snap.phoneIndex)) if (mockSet.has(k)) upd[`phoneIndex/${ph}`] = null;
    for (const [c, k] of Object.entries(snap.codeIndex)) if (mockSet.has(k)) upd[`codeIndex/${c}`] = null;
    for (const [w, rec] of Object.entries(snap.luckyDrawWinners)) {
        if (mockSet.has(rec?.delegateKey) || mockSet.has(rec?.firebaseKey) || mockSet.has(rec?.id)) upd[`luckyDrawWinners/${w}`] = null;
    }

    const remain = Object.keys(snap.delegates).length - mockKeys.length;
    console.log(`Sẽ xóa ${mockKeys.length} đại biểu mẫu (còn lại ${remain} đại biểu thật) | ${Object.keys(upd).length} thao tác`);
    if (!APPLY) { console.log('Chạy thử xong (chưa xóa). Thêm --apply để xóa thật.'); process.exit(0); }

    const backupFile = path.join(__dirname, `backup-before-delete-mock-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(backupFile, JSON.stringify(snap, null, 1));
    console.log('Đã sao lưu:', backupFile);
    await db.ref().update(upd);
    console.log('Đã xóa xong dữ liệu mẫu.');
    process.exit(0);
})().catch(e => { console.error('LỖI:', e.message); process.exit(1); });
