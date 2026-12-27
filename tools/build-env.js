// Đóng gói web tĩnh theo môi trường: bản DEMO (dữ liệu thử) hoặc bản THẬT (prod).
//   node tools/build-env.js demo            -> dist/demo/   (noindex, có dải "BẢN DEMO")
//   node tools/build-env.js prod            -> dist/prod/   (chặn nếu chưa điền cấu hình Firebase prod)
//   node tools/build-env.js demo ../out     -> chọn thư mục đích
// Chỉ chép file web cần cho người xem; KHÔNG chép tools/, docs/, .git, rules, khóa service account.
// Sau đó triển khai thư mục dist/<env>/ lên hosting tương ứng (xem docs/TACH-BAN-DEMO.md).

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const env = process.argv[2];
if (!['demo', 'prod'].includes(env)) {
    console.error('Cú pháp: node tools/build-env.js <demo|prod> [thư mục đích]');
    process.exit(1);
}
const OUT = path.resolve(process.argv[3] || path.join(ROOT, 'dist', env));
const FILES = ['index.html', 'theme.js', 'app-fixed.js', 'extras.js', 'fx.js', 'f30-stage.js', 'hoithao-formats.js', 'livestream.js', 'referee.js', 'style.css', 'chat-widget.js', 'zns-admin.js', 'zalo-groups.js', 'bang-ti-so.html', 'scoreboard-overlay.js'];
const DIRS = ['assets'];

const appSrc = fs.readFileSync(path.join(ROOT, 'app-fixed.js'), 'utf8');
if (env === 'prod') {
    const m = appSrc.match(/prod:\s*\{[\s\S]*?\n    \}/);
    if (!m || /REPLACE/.test(m[0])) {
        console.error('Chưa điền cấu hình Firebase "prod" trong FIREBASE_CONFIGS (app-fixed.js). Dừng build.');
        process.exit(1);
    }
}
if (!/const APP_ENV = '(demo|prod)';/.test(appSrc)) {
    console.error('Không tìm thấy dòng "const APP_ENV = ..." trong app-fixed.js.');
    process.exit(1);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

function copyDir(src, dst) {
    fs.mkdirSync(dst, { recursive: true });
    for (const e of fs.readdirSync(src, { withFileTypes: true })) {
        const s = path.join(src, e.name), d = path.join(dst, e.name);
        if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
    }
}
for (const f of FILES) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
for (const d of DIRS) if (fs.existsSync(path.join(ROOT, d))) copyDir(path.join(ROOT, d), path.join(OUT, d));

// Đặt môi trường
const appOut = path.join(OUT, 'app-fixed.js');
fs.writeFileSync(appOut, fs.readFileSync(appOut, 'utf8').replace(/const APP_ENV = '(demo|prod)';/, `const APP_ENV = '${env}';`));
// Bảng tỉ số OBS đọc cùng Firebase project với web
const sbOut = path.join(OUT, 'scoreboard-overlay.js');
fs.writeFileSync(sbOut, fs.readFileSync(sbOut, 'utf8').replace(/const OVERLAY_ENV = '(demo|prod)';/, `const OVERLAY_ENV = '${env}';`));

if (env === 'demo') {
    // Không cho công cụ tìm kiếm lập chỉ mục bản demo
    const idx = path.join(OUT, 'index.html');
    let html = fs.readFileSync(idx, 'utf8');
    html = html.replace('<head>', '<head>\n    <meta name="robots" content="noindex, nofollow">');
    fs.writeFileSync(idx, html);
    fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
} else if (fs.existsSync(path.join(ROOT, 'CNAME'))) {
    fs.copyFileSync(path.join(ROOT, 'CNAME'), path.join(OUT, 'CNAME'));
}
console.log(`Đã tạo bản ${env.toUpperCase()} tại ${OUT}`);
