// GÁN THÂM NIÊN DEMO cho đại biểu mẫu (isMock) để xem trước slide "Dấu chân gắn bó".
//   node seed-demo-tenure.js            -> chạy thử, in phân bố
//   node seed-demo-tenure.js --apply    -> ghi delegates/{id}/tenure (xóa tenure cũ của bản mẫu trước)
// Khi chạy thật: delete-mock-data.js xóa bản mẫu => tenure demo mất theo.

const path = require('path');
const crypto = require('crypto');
const admin = require('firebase-admin');
admin.initializeApp({
    credential: admin.credential.cert(require(path.join(__dirname, 'service-account.json'))),
    databaseURL: process.env.F30N_DB_URL || 'https://f30n-d8bbb-default-rtdb.asia-southeast1.firebasedatabase.app'
});
const db = admin.database();
const APPLY = process.argv.includes('--apply');
const PLAN = [['30 năm', 3], ['25 năm', 5], ['20 năm', 8], ['15 năm', 12], ['10 năm', 15], ['5 năm', 20]];

(async () => {
    const [pubS, privS] = await Promise.all([db.ref('delegates').get(), db.ref('delegates_private').get()]);
    const pub = pubS.val() || {}, priv = privS.val() || {};
    const keys = Object.keys(pub).filter(k => priv[k]?.isMock && !/^ZXC/i.test(pub[k].name || ''));
    // xáo trộn bằng crypto, ưu tiên người có dự Gala
    const shuffled = keys.map(k => [crypto.randomInt(1e9), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const gala = shuffled.filter(k => !/không tham gia gala/i.test(pub[k].activity || ''));
    const updates = {};
    Object.keys(pub).forEach(k => { if (priv[k]?.isMock && pub[k].tenure) updates[`${k}/tenure`] = null; });
    let i = 0;
    for (const [m, n] of PLAN) {
        const names = [];
        for (let j = 0; j < n && i < gala.length; j++, i++) {
            updates[`${gala[i]}/tenure`] = m;
            names.push(`${pub[gala[i]].name} (${pub[gala[i]].branch})`);
        }
        console.log(m.padEnd(7), n, '→', names.slice(0, 4).join(', '), names.length > 4 ? '…' : '');
    }
    if (!APPLY) { console.log('\nChạy thử. Thêm --apply để ghi.'); process.exit(0); }
    await db.ref('delegates').update(updates);
    console.log('\nĐã ghi', Object.values(updates).filter(Boolean).length, 'thâm niên.');
    process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
