// Build CSS tĩnh từ assets/css/f30n.input.css (Tailwind v4, không cần CDN).
// Cách dùng: (cd tools && npm install) rồi `node tools/build-css.mjs`
// Script quét mọi chuỗi trong HTML/JS để lấy tên class (kể cả class nằm trong template JS).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'tools', 'package.json'));
const twDir = process.env.TAILWIND_DIR || path.dirname(require.resolve('tailwindcss/package.json'));
const { compile } = require(path.join(twDir, 'dist', 'lib.js'));

const SOURCES = ['index.html', 'app-fixed.js', 'extras.js', 'hoithao-formats.js', 'referee.js', 'f30-stage.js', 'livestream.js', 'fx.js'];
const input = path.join(root, 'assets/css/f30n.input.css');
const output = path.join(root, 'assets/css/f30n.css');

const compiler = await compile(fs.readFileSync(input, 'utf8'), {
  base: path.dirname(input),
  loadStylesheet: async (id, base) => {
    const file = id.startsWith('tailwindcss/') ? path.join(twDir, id.slice('tailwindcss/'.length)) : path.resolve(base, id);
    return { path: file, base: path.dirname(file), content: fs.readFileSync(file, 'utf8') };
  },
});

const candidates = new Set();
for (const f of SOURCES) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  for (const tok of src.split(/[\s"'`<>=;{}\\]+/)) {
    if (tok && tok.length < 120 && /^[!-]?[a-z@\[]/.test(tok)) candidates.add(tok.replace(/[,]+$/, ''));
  }
}

let css = compiler.build([...candidates]);
// Thu gọn: bỏ chú thích và khoảng trắng thừa
css = compat(css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*\n/g, '\n').replace(/^\s+/gm, ''));
fs.writeFileSync(output, '/* F30N — sinh tự động bởi tools/build-css.mjs, không sửa tay */\n' + css);
console.log(`Đã ghi ${path.relative(root, output)} (${(css.length / 1024).toFixed(1)} KB, ${candidates.size} token quét)`);

// Gắn biến màu cho bảng màu BTC (theme.js). Phải chạy sau mỗi lần build.
const { execFileSync } = await import('node:child_process');
execFileSync(process.execPath, [path.join(root, 'tools', 'themeize.js')], { stdio: 'inherit' });


// ---------------------------------------------------------------------
// Tương thích trình duyệt cũ (Zalo/Facebook in-app trên iOS < 16.4):
// đổi oklch → hex, color-mix(srgb) → rgba, bỏ khối @supports lồng nhau,
// bỏ "in oklab" trong gradient. Kết quả nhìn giống hệt trên máy mới.
function oklchToRgb(L, C, H) {
  const h = H * Math.PI / 180, a = C * Math.cos(h), b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  return lin.map(x => { x = Math.min(1, Math.max(0, x)); return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)); });
}
function toHex(rgb) { return '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join(''); }
function compat(css) {
  css = css.replace(/oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\)/g, (m, L, C, H, A) => {
    const rgb = oklchToRgb(parseFloat(L) / 100, parseFloat(C), parseFloat(H));
    if (A === undefined) return toHex(rgb);
    const a = A.endsWith('%') ? parseFloat(A) / 100 : parseFloat(A);
    return `rgba(${rgb.join(',')},${a})`;
  });
  css = css.replace(/color-mix\(in (?:srgb|oklab), (#[0-9a-fA-F]{3,6}) ([\d.]+)%, transparent\)/g, (m, hex, p) => {
    let h = hex.slice(1); if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const rgb = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
    return `rgba(${rgb.join(',')},${+(parseFloat(p) / 100).toFixed(3)})`;
  });
  css = css.replace(/\n@supports \(color: color-mix\(in lab, red, red\)\) \{\n[^{}]*\}/g, '');
  css = css.replace(/(--tw-gradient-position: [^;]*?) in oklab;/g, '$1;');
  return css;
}
