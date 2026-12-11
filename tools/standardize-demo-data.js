// CHUẨN HÓA TOÀN BỘ DỮ LIỆU DEMO (chưa có đăng ký thật):
//  1. Bỏ các bản trùng SĐT: giữ bản đang được phoneIndex trỏ tới, xóa các bản còn lại (+ dữ liệu đi kèm)
//  2. Cấp lại mã đăng ký theo chuẩn mới FAST30-XXXXXX (crypto, bỏ ký tự dễ nhầm), đồng bộ sang
//     delegates_private, codeIndex, luckyDrawWinners
//  3. Dựng lại phoneIndex & codeIndex từ dữ liệu, xóa ảnh mồ côi
//  4. Đồng bộ relativesCount / hasAvatar, đánh dấu isMock: true cho TẤT CẢ (để delete-mock-data.js xóa khi chạy thật)
//  5. Kiểm tra từng bản ghi theo Rules (tên, chi nhánh, môn thể thao, chương trình...) và báo lỗi nếu còn
//
//   node standardize-demo-data.js            -> chạy thử, in báo cáo
//   node standardize-demo-data.js --apply    -> sao lưu tools/backup-*.json rồi ghi (1 lệnh atomic)

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const admin = require('firebase-admin');
admin.initializeApp({
    credential: admin.credential.cert(require(path.join(__dirname, 'service-account.json'))),
    databaseURL: process.env.F30N_DB_URL || 'https://f30n-d8bbb-default-rtdb.asia-southeast1.firebasedatabase.app'
});
const db = admin.database();
const APPLY = process.argv.includes('--apply');

const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // giống REG_CODE_ALPHABET trong app-fixed.js
const NEW_CODE_RE = /^FAST30-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;
const SPORTS = ['Pickleball', 'Bóng đá', 'Cầu lông'];
const BRANCHES = ['FHN', 'FDN', 'FSG'];
const TRAVEL = ['Máy bay', 'Tàu hỏa', 'Tự túc'];
const ACTIVITIES = [
    'Tham dự trọn gói (Gala, Hội thao & Tham quan Phong Nha)',
    'Gala Dinner & Tham quan Phong Nha – Kẻ Bàng',
    'Gala Dinner & Hội thao 30 Năm',
    'Gala Dinner & Team Building Bãi Biển'
];

function newCode(used) {
    const limit = 256 - (256 % CODE_ALPHABET.length);
    for (;;) {
        let out = '';
        while (out.length < 6) {
            for (const b of crypto.randomBytes(12)) {
                if (b < limit && out.length < 6) out += CODE_ALPHABET[b % CODE_ALPHABET.length];
            }
        }
        const code = 'FAST30-' + out;
        if (!used.has(code)) { used.add(code); return code; }
    }
}

(async () => {
    const NODES = ['delegates', 'delegates_private', 'phoneIndex', 'codeIndex', 'avatars', 'luckyDrawWinners', 'delegates_history', 'editClaims'];
    const S = Object.fromEntries(await Promise.all(NODES.map(async n => [n, (await db.ref(n).get()).val() || {}])));
    const pub = S.delegates, priv = S.delegates_private;
    const upd = {};
    const report = { removedDuplicates: [], recoded: 0, problems: [] };

    // 1. Bỏ bản trùng SĐT
    const byPhone = {};
    for (const [k, p] of Object.entries(priv)) if (pub[k] && p?.phone) (byPhone[p.phone] = byPhone[p.phone] || []).push(k);
    const removed = new Set();
    for (const [phone, keys] of Object.entries(byPhone)) {
        if (keys.length < 2) continue;
        const keep = keys.includes(S.phoneIndex[phone]) ? S.phoneIndex[phone]
            : keys.sort((a, b) => (pub[b].createdAt || 0) - (pub[a].createdAt || 0))[0];
        for (const k of keys) if (k !== keep) {
            removed.add(k);
            report.removedDuplicates.push(`${pub[k].name} (${pub[k].code}) – giữ lại "${pub[keep].name}"`);
            for (const n of ['delegates', 'delegates_private', 'avatars', 'delegates_history', 'editClaims']) upd[`${n}/${k}`] = null;
        }
    }
    // Bản thiếu private hoặc thiếu SĐT cũng không hợp lệ -> xóa
    for (const k of Object.keys(pub)) {
        if (removed.has(k)) continue;
        if (!priv[k]?.phone) {
            removed.add(k);
            report.removedDuplicates.push(`${pub[k].name} (${pub[k].code}) – thiếu SĐT/private`);
            for (const n of ['delegates', 'delegates_private', 'avatars', 'delegates_history', 'editClaims']) upd[`${n}/${k}`] = null;
        }
    }
    const keys = Object.keys(pub).filter(k => !removed.has(k));

    // 2 + 3. Mã mới, dựng lại chỉ mục
    const used = new Set();
    const codeOf = {};
    for (const k of keys) {
        const cur = String(pub[k].code || '').toUpperCase();
        if (NEW_CODE_RE.test(cur) && !used.has(cur)) { used.add(cur); codeOf[k] = cur; }
    }
    for (const k of keys) if (!codeOf[k]) { codeOf[k] = newCode(used); report.recoded++; }

    const phoneIndex = {}, codeIndex = {};
    for (const k of keys) {
        phoneIndex[priv[k].phone] = k;
        codeIndex[codeOf[k]] = k;
        if (pub[k].code !== codeOf[k]) {
            upd[`delegates/${k}/code`] = codeOf[k];
        }
        if (priv[k].code !== codeOf[k]) upd[`delegates_private/${k}/code`] = codeOf[k];
    }
    upd.phoneIndex = phoneIndex;      // thay toàn bộ node
    upd.codeIndex = codeIndex;

    // Ảnh mồ côi + đồng bộ hasAvatar
    for (const k of Object.keys(S.avatars)) if (!keys.includes(k)) upd[`avatars/${k}`] = null;

    // Kết quả quay số: cập nhật mã, xóa kết quả của người đã bị xóa
    for (const [w, rec] of Object.entries(S.luckyDrawWinners)) {
        const dk = rec?.delegateKey || rec?.firebaseKey;
        if (!dk || removed.has(dk) || !pub[dk]) upd[`luckyDrawWinners/${w}`] = null;
        else if (rec.code !== codeOf[dk]) upd[`luckyDrawWinners/${w}/code`] = codeOf[dk];
    }

    // 4 + 5. Đồng bộ & kiểm tra từng bản ghi
    for (const k of keys) {
        const d = pub[k], p = priv[k];
        const rels = Array.isArray(p.relatives) ? p.relatives.filter(r => r && r.name) : [];
        if (d.relativesCount !== rels.length) upd[`delegates/${k}/relativesCount`] = rels.length;
        const hasAv = Boolean(S.avatars[k]);
        if (Boolean(d.hasAvatar) !== hasAv || d.hasAvatar === undefined) upd[`delegates/${k}/hasAvatar`] = hasAv;
        if (p.isMock !== true) upd[`delegates_private/${k}/isMock`] = true;

        const bad = [];
        if (typeof d.name !== 'string' || d.name.length < 2 || d.name.length > 80) bad.push('tên');
        if (!BRANCHES.includes(d.branch)) bad.push('chi nhánh');
        if (!TRAVEL.includes(d.travel)) bad.push('phương tiện=' + d.travel);
        if (!ACTIVITIES.includes(d.activity)) bad.push('chương trình=' + d.activity);
        if (d.sports && (!Array.isArray(d.sports) || d.sports.some(s => !SPORTS.includes(s)))) bad.push('môn=' + d.sports);
        if (!/^0[0-9]{9,10}$/.test(p.phone)) bad.push('SĐT');
        if (bad.length) report.problems.push(`${d.name} (${codeOf[k]}): ${bad.join(', ')}`);
    }

    console.log(`Đại biểu: ${Object.keys(pub).length} -> ${keys.length} | cấp lại mã: ${report.recoded} | thao tác ghi: ${Object.keys(upd).length}`);
    console.log('Xóa:', report.removedDuplicates.length ? report.removedDuplicates : 'không');
    console.log('Lỗi dữ liệu còn lại:', report.problems.length ? report.problems.slice(0, 20) : 'không');
    console.log('Kết quả quay số sau chuẩn hóa:', Object.entries(S.luckyDrawWinners)
        .filter(([w]) => upd[`luckyDrawWinners/${w}`] !== null)
        .map(([w, r]) => `${r.name} ${upd[`luckyDrawWinners/${w}/code`] || r.code}`));

    if (!APPLY) { console.log('\nChạy thử xong (chưa ghi). Thêm --apply để ghi thật.'); process.exit(0); }
    const backupFile = path.join(__dirname, `backup-before-standardize-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(backupFile, JSON.stringify(S, null, 1));
    console.log('Đã sao lưu:', backupFile);
    await db.ref().update(upd);
    console.log('Đã ghi xong.');
    process.exit(0);
})().catch(e => { console.error('LỖI:', e.message); process.exit(1); });
