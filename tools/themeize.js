// Gắn biến CSS cho các màu thương hiệu để BTC đổi được bảng màu khi đang chạy.
//   node tools/themeize.js          -> sửa tại chỗ các file web + cập nhật danh sách màu trong theme.js
// Chạy lại an toàn (đã gắn rồi thì bỏ qua). build-css.mjs tự gọi sau khi build f30n.css.
//
// Cách làm: mỗi mã màu thuộc 3 "họ" (teal chủ đạo, cam nút chính, vàng nhấn) được đổi thành
//   #00979C            -> var(--th-00979c,#00979C)
//   rgba(0,151,156,.3) -> rgba(var(--thr-00979c,0,151,156),.3)
// Khi chưa chọn màu, biến không tồn tại nên trình duyệt dùng màu gốc (giao diện y hệt cũ).
// theme.js tính màu mới cho từng biến theo màu BTC chọn, giữ nguyên độ sáng tương đối.
//
// Chỉ đổi màu nằm trong ngữ cảnh CSS (sau ":", ",", "(" hoặc khoảng trắng).
// Màu nằm trong chuỗi '...' (canvas) hoặc thuộc tính fill="#..." (SVG) được giữ nguyên.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const FILES = [
    'index.html', 'style.css', 'assets/css/f30n.css',
    'app-fixed.js', 'extras.js', 'f30-stage.js', 'hoithao-formats.js', 'referee.js', 'livestream.js', 'fx.js',
];

function hexToRgb(hex) {
    const n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
}
// Họ màu theo sắc độ (hue). Màu xám, trắng, đỏ, xanh dương... giữ nguyên.
function family(hex) {
    const [h, s, l] = rgbToHsl(hexToRgb(hex));
    if (s < 0.25 || l < 0.04 || l > 0.97) return null;
    if (h >= 160 && h <= 195) return 'primary';
    if (h >= 8 && h < 32) return 'accent';
    if (h >= 32 && h <= 60) return 'gold';
    return null;
}

const found = new Set();
const CSS_PREV = /[:,(\s]/;

function transform(src) {
    // #RRGGBB (không phải #RRGGBBAA)
    src = src.replace(/#([0-9a-fA-F]{6})(?![0-9a-fA-F])/g, (m, hex, i, s) => {
        if (!family(hex)) return m;
        const prev = s[i - 1] || '';
        if (!CSS_PREV.test(prev)) return m;
        if (prev === '(' && /\s/.test(s[i - 2] || '')) return m;   // "(#xxx)" trong câu chữ, không phải CSS
        if (/\s/.test(prev)) {                          // "solid #xxx" được; "= '#xxx'" thì không
            let j = i - 1; while (j >= 0 && /\s/.test(s[j])) j--;
            if (s[j] === '=' || s[j] === "'" || s[j] === '"' || s[j] === '`') return m;
        }
        if (s.slice(Math.max(0, i - 15), i).match(/--th-[0-9a-f]{6},$/)) return m;   // đã gắn
        const k = hex.toLowerCase(); found.add(k);
        return `var(--th-${k},${m})`;
    });
    // rgb()/rgba() dạng dấu phẩy
    src = src.replace(/\b(rgba?)\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?=[,)])/g, (m, fn, r, g, b, i, s) => {
        const hex = [r, g, b].map(v => (+v).toString(16).padStart(2, '0')).join('');
        if (!family(hex)) return m;
        const prev = s[i - 1] || '';
        if (prev === "'" || prev === '"' || prev === '`') return m;           // chuỗi canvas
        found.add(hex);
        return `${fn}(var(--thr-${hex},${r},${g},${b})`;
    });
    // Tìm lại màu đã gắn từ lần chạy trước để danh sách luôn đủ
    for (const m of src.matchAll(/--thr?-([0-9a-f]{6}),/g)) found.add(m[1]);
    return src;
}

const only = process.argv.slice(2);
for (const f of only.length ? only : FILES) {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) continue;
    const before = fs.readFileSync(p, 'utf8');
    const after = transform(before);
    if (after !== before) fs.writeFileSync(p, after);
}

// Ghi danh sách màu vào theme.js (giữa hai dấu mốc), gộp với danh sách cũ
const themePath = path.join(ROOT, 'theme.js');
let theme = fs.readFileSync(themePath, 'utf8');
const old = (theme.match(/\/\*COLORS\*\/\[([^\]]*)\]/) || [, ''])[1].match(/[0-9a-f]{6}/g) || [];
old.forEach(h => found.add(h));
const list = [...found].sort();
theme = theme.replace(/\/\*COLORS\*\/\[[^\]]*\]/, `/*COLORS*/[${list.map(h => `'${h}'`).join(',')}]`);
fs.writeFileSync(themePath, theme);
console.log(`themeize: ${list.length} màu thương hiệu đã gắn biến`);
