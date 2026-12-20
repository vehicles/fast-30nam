// Sinh functions/knowledge.md (dữ liệu nền cho trợ lý chat F30N) từ nội dung công khai trên index.html.
// Cách dùng: node tools/build-chat-knowledge.js   (chạy lại mỗi khi sửa Chương trình / Cẩm nang / Địa điểm / BCĐ, rồi deploy lại functions)
// Phần "Thông tin bổ sung" lấy từ functions/knowledge-extra.md (BTC tự sửa tay).
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(ROOT, 'app-fixed.js'), 'utf8');

const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&rarr;': '→', '&ndash;': '–', '&mdash;': '—' };
function toText(fragment) {
    let t = fragment
        .replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '')
        .replace(/<br\s*\/?>/g, '\n')
        .replace(/<\/(p|li|h\d|div|summary|details|tr)>/g, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&[a-z#0-9]+;/gi, m => ENT[m] ?? (m.startsWith('&#') ? String.fromCodePoint(parseInt(m.slice(2).replace(/^x/, '0x'))) : m));
    return t.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
        .filter(l => !/↗$|^Xem ảnh|^Về trang chủ$|^Trang chủ$|^\/$|^Lưu chương trình vào lịch$/.test(l))
        .join('\n');
}
function section(id) {
    const a = html.indexOf(`<section id="${id}"`);
    if (a < 0) throw new Error('Không tìm thấy section #' + id);
    return toText(html.slice(a, html.indexOf('</section>', a)));
}

// Ban Chỉ đạo: lấy từ bcdData trong app-fixed.js (tên, vai trò, SĐT đã công khai trên trang BCĐ)
function bcd() {
    const a = app.indexOf('const bcdData = {');
    const b = app.indexOf('\n};', a);
    const src = app.slice(a, b);
    const rows = [];
    for (const m of src.matchAll(/(?:badge|role):\s*"([^"]+)"[^}]*?name:\s*"([^"]+)"[^}]*?(?:sub|desc):\s*"([^"]+)"[^}]*?formatPhone\("(\d+)"\)/g)) rows.push(`- ${m[2]} – ${m[1]} (${m[3]}): ${m[4]}`);
    for (const m of src.matchAll(/\{\s*name:\s*"([^"]+)",\s*tag:\s*"([^"]+)"[^}]*?desc:\s*"([^"]+)"[^}]*?formatPhone\("(\d+)"\)/g)) rows.push(`- ${m[1]} – Thành viên BCĐ (${m[2]}): ${m[3]} SĐT: ${m[4]}`);
    if (!rows.length) throw new Error('Không đọc được bcdData');
    return rows.join('\n');
}

const extraPath = path.join(ROOT, 'functions', 'knowledge-extra.md');
const extra = fs.existsSync(extraPath) ? fs.readFileSync(extraPath, "utf8").replace(/<!--[\s\S]*?-->/g, "").trim() : '';

const out = [
    '# DỮ LIỆU NỀN TRỢ LÝ F30N',
    `(Sinh tự động bằng tools/build-chat-knowledge.js từ nội dung công khai trên f30n.fast.com.vn – không sửa tay file này.)`,
    '',
    '## Chương trình chi tiết (nguồn chính thức cho giờ giấc)',
    section('program-view'),
    '',
    '## Cẩm nang tham dự & Hỏi đáp nhanh',
    section('cam-nang-faq'),
    '',
    '## Địa điểm',
    section('dia-diem'),
    '',
    '## Ban Chỉ đạo F30N (liên hệ)',
    bcd(),
    '',
    '## Thông tin bổ sung do BTC duyệt',
    extra,
    '',
].join('\n');

fs.writeFileSync(path.join(ROOT, 'functions', 'knowledge.md'), out);
console.log('Đã ghi functions/knowledge.md:', out.length, 'ký tự');
