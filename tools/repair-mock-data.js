// Cập nhật DỮ LIỆU MẪU (demo) cho khớp cấu trúc mới, KHÔNG xóa:
//  - Tạo delegates_private/{id} còn thiếu: code, phone (lấy từ phoneIndex), email/người thân giả lập, isMock: true
//  - Bổ sung relativesCount, hasAvatar; chuẩn hóa activity & môn thể thao (chỉ Pickleball / Bóng đá / Cầu lông)
// Ngẫu nhiên có "hạt giống" theo key -> chạy lại cho cùng kết quả.
//
//   node repair-mock-data.js            -> chạy thử, chỉ in thống kê
//   node repair-mock-data.js --apply    -> sao lưu ra tools/backup-*.json rồi ghi (1 lệnh atomic)
//
// Khi chạy thật cần xóa dữ liệu mẫu: node delete-mock-data.js (xóa các bản có delegates_private/{id}/isMock = true)

const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
admin.initializeApp({
    credential: admin.credential.cert(require(path.join(__dirname, 'service-account.json'))),
    databaseURL: process.env.F30N_DB_URL || 'https://f30n-d8bbb-default-rtdb.asia-southeast1.firebasedatabase.app'
});
const db = admin.database();
const APPLY = process.argv.includes('--apply');

const VALID_SPORTS = ['Pickleball', 'Bóng đá', 'Cầu lông'];
const ACTIVITY_MAP = { 'Tham dự trọn gói': 'Tham dự trọn gói (Gala, Hội thao & Tham quan Phong Nha)' };
const FIRST = ['Lan', 'Hương', 'Minh', 'Hoa', 'Tuấn', 'Hà', 'Nam', 'Linh', 'Mai', 'Phong', 'Thảo', 'Khang', 'An', 'Bảo', 'Ngọc'];
const LAST = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô'];
const MID = ['Thị', 'Văn', 'Minh', 'Ngọc', 'Hữu', 'Thu', 'Gia'];

// PRNG có hạt giống theo key (mulberry32)
function rng(seedStr) {
    let h = 2166136261;
    for (const ch of seedStr) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    let a = h >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const ascii = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

function makeRelatives(r, ownerName) {
    if (r() >= 0.25) return null;                     // ~25% có người thân đi kèm
    const lastName = String(ownerName || '').split(' ')[0] || pick(r, LAST);
    const out = [];
    if (r() < 0.8) out.push({ name: `${pick(r, LAST)} ${pick(r, MID)} ${pick(r, FIRST)}`, relation: 'Vợ/Chồng', type: 'Người lớn (Từ 12 tuổi)', dob: null });
    if (r() < 0.5) {
        const y = 2015 + Math.floor(r() * 10), m = 1 + Math.floor(r() * 12), d = 1 + Math.floor(r() * 28);
        out.push({
            name: `${lastName} ${pick(r, MID)} ${pick(r, FIRST)}`, relation: 'Con cái',
            type: y >= 2025 ? 'Trẻ em (Dưới 2 tuổi)' : 'Trẻ em (2 - 12 tuổi)',
            dob: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
        });
    }
    return out.length ? out : null;
}

function makeEmail(r, name, key) {
    if (r() >= 0.5) return null;                      // ~50% có email; dùng example.com để không trùng email thật
    const parts = ascii(String(name || '')).toLowerCase().split(/\s+/).filter(Boolean);
    if (!parts.length) return null;
    const local = parts[parts.length - 1] + parts.slice(0, -1).map(p => p[0]).join('');
    return `${local}.${key.slice(-4).toLowerCase().replace(/[^a-z0-9]/g, 'x')}@example.com`;
}

function fixSports(r, sports) {
    if (!Array.isArray(sports) || !sports.length) return null;
    const valid = Array.from(new Set(sports.filter(s => VALID_SPORTS.includes(s))));
    if (valid.length) return valid;
    return [pick(r, VALID_SPORTS)];                   // có môn cũ (Chạy bộ, Bơi lội) -> đổi sang 1 môn hợp lệ
}

(async () => {
    const [pubS, privS, idxS] = await Promise.all(['delegates', 'delegates_private', 'phoneIndex'].map(p => db.ref(p).get()));
    const pub = pubS.val() || {}, priv = privS.val() || {}, idx = idxS.val() || {};
    const phoneOf = {};
    for (const [ph, k] of Object.entries(idx)) phoneOf[k] = ph;

    const upd = {};
    const stats = { mock: 0, noPhone: 0, withRelatives: 0, relativesTotal: 0, withEmail: 0, sportsFixed: 0, activityFixed: 0 };
    for (const [key, d] of Object.entries(pub)) {
        if (priv[key]) continue;                      // bản thật / đã có private -> bỏ qua
        const phone = phoneOf[key];
        if (!phone) { stats.noPhone++; continue; }
        stats.mock++;
        const r = rng(key);
        const relatives = makeRelatives(r, d.name);
        const email = makeEmail(r, d.name, key);
        const sports = fixSports(r, d.sports);
        const activity = ACTIVITY_MAP[d.activity] || d.activity;

        upd[`delegates_private/${key}`] = {
            code: d.code, phone, createdAt: d.createdAt || admin.database.ServerValue.TIMESTAMP, isMock: true,
            ...(email ? { email } : {}), ...(relatives ? { relatives } : {})
        };
        upd[`delegates/${key}/relativesCount`] = relatives ? relatives.length : 0;
        upd[`delegates/${key}/hasAvatar`] = false;
        if (JSON.stringify(sports) !== JSON.stringify(d.sports || null)) { upd[`delegates/${key}/sports`] = sports; stats.sportsFixed++; }
        if (activity !== d.activity) { upd[`delegates/${key}/activity`] = activity; stats.activityFixed++; }
        if (relatives) { stats.withRelatives++; stats.relativesTotal += relatives.length; }
        if (email) stats.withEmail++;
    }

    console.log('Thống kê:', stats, '| số thao tác ghi:', Object.keys(upd).length);
    const sampleKey = Object.keys(upd).find(p => p.startsWith('delegates_private/'));
    if (sampleKey) console.log('Ví dụ', sampleKey, '=', JSON.stringify({ ...upd[sampleKey], phone: '***' + upd[sampleKey].phone.slice(-3) }));

    if (!APPLY) { console.log('\nChạy thử xong (chưa ghi). Thêm --apply để ghi thật.'); process.exit(0); }

    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(__dirname, `backup-${stamp}.json`);
    fs.writeFileSync(backupFile, JSON.stringify({ delegates: pub, delegates_private: priv, phoneIndex: idx }, null, 1));
    console.log('Đã sao lưu:', backupFile);
    await db.ref().update(upd);
    console.log('Đã ghi xong.');
    process.exit(0);
})().catch(e => { console.error('LỖI:', e.message); process.exit(1); });
