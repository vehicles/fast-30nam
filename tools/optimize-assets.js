// Nén ảnh/nhạc trong assets/ để giảm băng thông Hosting (Spark: 360 MB/ngày).
// Bản gốc được chuyển sang assets-original/ (KHÔNG deploy thư mục này).
// Chạy lại an toàn: nếu bản gốc đã ở assets-original/ thì đọc từ đó.
//   cd tools && node optimize-assets.js

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const sharp = require('sharp');
const ffmpeg = require('ffmpeg-static');

const ROOT = path.join(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'assets-original');
const OUT_DIR = path.join(ROOT, 'assets');

// [file gốc, file đích, chiều rộng tối đa, chất lượng]
const IMAGES = [
    ['polo-30.png', 'polo-30.webp', 1600, 80],
    ['badge-30.png', 'badge-30.webp', 1600, 80],
    ['stage-30.png', 'stage-30.webp', 1600, 80],
    ['flag-30.png', 'flag-30.webp', 1600, 80],
    ['FAST_001.jpg', 'FAST_001.webp', 1000, 78],
    ['phongnd.jpg', 'phongnd.webp', 1000, 78],
    ['kinh doanh 1.jpg', 'kinh-doanh-1.webp', 1000, 78],
    ['lt3.jpg', 'lt3.webp', 1000, 78],
    ['fsd.jpg', 'fsd.webp', 1000, 78],
    ['tv1.jpg', 'tv1.webp', 1000, 78],
    ['tv2.jpg', 'tv2.webp', 1000, 78],
    ['tv3.jpg', 'tv3.webp', 1000, 78],
    ['bh1.jpg', 'bh1.webp', 1000, 78],
    ['bh2.jpg', 'bh2.webp', 1000, 78]
];
// File không còn dùng trong code: chỉ chuyển sang assets-original/
const UNUSED = ['logo-30.png', 'F30NN222.png', 'Nguyet - BH1.png'];
const FAVICON = 'logo-30-removebg-preview.png';   // giữ PNG (favicon + logo thẻ), thu nhỏ
const MUSIC = 'welcome-music.mp3';

function kb(p) { return (fs.statSync(p).size / 1024).toFixed(0) + ' KB'; }

// Đưa file gốc sang assets-original/ (nếu chưa), trả về đường dẫn bản gốc
function original(name) {
    const src = path.join(SRC_DIR, name);
    const cur = path.join(OUT_DIR, name);
    if (!fs.existsSync(src)) {
        if (!fs.existsSync(cur)) throw new Error('Không tìm thấy ' + name);
        fs.renameSync(cur, src);
    }
    return src;
}

async function main() {
    fs.mkdirSync(SRC_DIR, { recursive: true });

    for (const [from, to, width, quality] of IMAGES) {
        const src = original(from);
        const dst = path.join(OUT_DIR, to);
        await sharp(src).rotate().resize({ width, withoutEnlargement: true })
            .webp({ quality, effort: 6 }).toFile(dst);
        console.log(`${from.padEnd(30)} ${kb(src).padStart(9)} -> ${to} ${kb(dst)}`);
    }

    {
        const src = original(FAVICON);
        const dst = path.join(OUT_DIR, FAVICON);
        await sharp(src).resize({ width: 256, withoutEnlargement: true })
            .png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(dst);
        console.log(`${FAVICON.padEnd(30)} ${kb(src).padStart(9)} -> ${FAVICON} ${kb(dst)}`);
    }

    {
        const src = original(MUSIC);
        const dst = path.join(OUT_DIR, MUSIC);
        execFileSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', src,
            '-map_metadata', '-1', '-vn', '-c:a', 'libmp3lame', '-b:a', '128k', dst]);
        console.log(`${MUSIC.padEnd(30)} ${kb(src).padStart(9)} -> ${MUSIC} ${kb(dst)}`);
    }

    for (const name of UNUSED) {
        if (fs.existsSync(path.join(OUT_DIR, name))) {
            original(name);
            console.log(`${name.padEnd(30)} (không dùng) -> assets-original/`);
        }
    }
}

main().catch(e => { console.error(e); process.exit(1); });
