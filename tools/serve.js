// Server tĩnh để chạy thử web trên máy (Firebase/App Check không chạy với file://).
//   node tools/serve.js            -> http://localhost:5500/
//   node tools/serve.js 8080       -> đổi cổng
// Trang chủ "/" trả về source-fixed.html. Chỉ phục vụ file trong thư mục dự án, chặn tools/ và assets-original/.

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.argv[2]) || 5500;
const BLOCKED = ['tools', 'assets-original', '.git'];
const TYPES = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg'
};

http.createServer((req, res) => {
    let urlPath = decodeURIComponent(req.url.split('?')[0]);
    if (urlPath === '/') urlPath = '/source-fixed.html';
    const file = path.resolve(ROOT, '.' + urlPath);
    const rel = path.relative(ROOT, file);
    if (rel.startsWith('..') || path.isAbsolute(rel) || BLOCKED.includes(rel.split(path.sep)[0])) {
        res.writeHead(403); return res.end('Forbidden');
    }
    fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); return res.end('Not found'); }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        res.end(data);
    });
}).listen(PORT, '127.0.0.1', () => {
    console.log(`F30N đang chạy tại: http://localhost:${PORT}/   (Ctrl+C để dừng)`);
});
