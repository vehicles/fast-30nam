// Sinh assets/vendor/icons.js từ thư mục icon Lucide.
// Cách dùng: git clone --depth 1 https://github.com/lucide-icons/lucide /tmp/lucide
//            node tools/build-icons.js /tmp/lucide/icons
// Script quét mã nguồn, chỉ lấy icon được dùng (data-lucide="..." hoặc chuỗi trùng tên icon).
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Thiếu đường dẫn thư mục icons của Lucide'); process.exit(1); }
const root = path.join(__dirname, '..');
const files = ['index.html', 'app-fixed.js', 'extras.js', 'hoithao-formats.js', 'referee.js', 'f30-stage.js', 'livestream.js', 'fx.js'];
const src = files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
const alias = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const a of j.aliases || []) alias[typeof a === 'string' ? a : a.name] = f.slice(0, -5);
}
const has = n => fs.existsSync(path.join(dir, n + '.svg'));
const names = new Set();
for (const m of src.matchAll(/["'`]([a-z][a-z0-9-]*)["'`]/g)) if (has(m[1]) || alias[m[1]]) names.add(m[1]);
const out = {};
for (const n of [...names].sort()) {
  const s = fs.readFileSync(path.join(dir, (has(n) ? n : alias[n]) + '.svg'), 'utf8');
  out[n] = s.replace(/^[\s\S]*?>\s*/, '').replace(/<\/svg>\s*$/, '').replace(/\s*\n\s*/g, '').replace(/ \/>/g, '/>');
}
const tpl = fs.readFileSync(path.join(root, 'assets/vendor/icons.js'), 'utf8');
fs.writeFileSync(path.join(root, 'assets/vendor/icons.js'), tpl.replace(/var I=\{[\s\S]*?\};\n/, 'var I=' + JSON.stringify(out) + ';\n'));
console.log('Đã ghi', Object.keys(out).length, 'icon');
