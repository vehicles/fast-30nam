// ==================== F30N EXTRAS ====================
// Nạp SAU app-fixed.js. Gồm:
//  - Mã QR trên thẻ đại biểu (mở thẻ qua link ?the=MÃ)
//  - Tải thẻ đại biểu thành ảnh PNG (vẽ trực tiếp bằng Canvas, chạy tốt trên điện thoại)
//  - Bảng vàng trúng thưởng dạng trình chiếu
//  - Clip trình chiếu: slide bìa (màn chờ) + đồng hồ đếm ngược
//  - Hiệu ứng ảnh đang tải (shimmer + hiện dần)

// ---------- Tiện ích chung ----------
function f30xLoadScript({ src, integrity }) {
    return new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) return resolve();
        const s = document.createElement('script');
        s.src = src;
        if (integrity) { s.integrity = integrity; s.crossOrigin = 'anonymous'; }
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('Không tải được ' + src));
        document.head.appendChild(s);
    });
}

function f30xIsOpen(id) {
    const el = document.getElementById(id);
    return Boolean(el && !el.classList.contains('hidden'));
}

function f30xBadgeLink(code) {
    const base = location.protocol === 'file:' ? 'https://f30n.fast.com.vn/' : `${location.origin}${location.pathname}`;
    return `${base}?the=${encodeURIComponent(code)}`;
}

// ---------- 1. Mã QR trên thẻ ----------
function buildBadgeQrHtml(item) {
    const code = String(item?.code || '');
    if (!code || typeof qrcode !== 'function') return '';
    try {
        const qr = qrcode(0, 'M');
        qr.addData(f30xBadgeLink(code));
        qr.make();
        const n = qr.getModuleCount();
        let path = '';
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (qr.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`;
            }
        }
        return `
            <div class="shrink-0 p-1.5 rounded-xl bg-white shadow-md" title="Quét để mở thẻ ${escapeHTML(code)}">
                <svg viewBox="-1 -1 ${n + 2} ${n + 2}" class="w-20 h-20 sm:w-24 sm:h-24 block" shape-rendering="crispEdges" role="img" aria-label="Mã QR thẻ ${escapeHTML(code)}">
                    <rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/>
                    <path d="${path}" fill="#00282A"/>
                </svg>
            </div>`;
    } catch (err) {
        console.warn('[QR] Không tạo được mã:', err);
        return '';
    }
}

// Mở thẻ khi vào bằng link ?the=FAST30-XXXXXX (quét QR)
(function openBadgeFromUrl() {
    const code = new URLSearchParams(location.search).get('the');
    if (!code) return;
    const startedAt = Date.now();
    const timer = setInterval(() => {
        const found = (allDelegatesData || []).find(d => d.code === code);
        if (found) {
            clearInterval(timer);
            openDelegateCardModal(found.code);
        } else if (Date.now() - startedAt > 30000) {
            clearInterval(timer);
            showToast(`Không tìm thấy thẻ ${code}. Hãy thử Tra cứu đăng ký.`);
        }
    }, 500);
})();

// ---------- 2. Tải thẻ thành ảnh PNG ----------
// Vẽ thẻ TRỰC TIẾP bằng Canvas 2D (không dùng html2canvas). html2canvas phải sao chép cả trang
// (hàng trăm ảnh đại diện) nên trên điện thoại rất chậm / treo / lỗi bộ nhớ.
const BADGE_W = 1080;

function badgeRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

// Cắt chữ thành nhiều dòng theo độ rộng
function badgeWrap(ctx, text, maxW, maxLines) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (const w of words) {
        const test = cur ? cur + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW || !cur) cur = test;
        else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
        const kept = lines.slice(0, maxLines);
        let last = kept[maxLines - 1] + '…';
        while (ctx.measureText(last).width > maxW && last.length > 2) last = last.slice(0, -2) + '…';
        kept[maxLines - 1] = last;
        return kept;
    }
    return lines;
}

// Thu nhỏ cỡ chữ cho vừa độ rộng
function badgeFitFont(ctx, text, weight, size, minSize, family, maxW) {
    let s = size;
    ctx.font = `${weight} ${s}px ${family}`;
    while (s > minSize && ctx.measureText(text).width > maxW) {
        s -= 2;
        ctx.font = `${weight} ${s}px ${family}`;
    }
    return s;
}

function badgeLoadImage(src) {
    return new Promise(resolve => {
        if (!src || /^data:image\/svg/i.test(src)) return resolve(null);   // ảnh chữ cái đầu -> tự vẽ
        const img = new Image();
        if (!/^data:/i.test(src)) img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

function badgeInitials(name) {
    const words = String(name || 'FAST 30').trim().split(/\s+/).filter(Boolean);
    return (words.length >= 2 ? words[words.length - 2][0] + words[words.length - 1][0] : (words[0] || 'F').slice(0, 2)).toUpperCase();
}

// Đọc dữ liệu từ thẻ đang hiển thị (đúng những gì người dùng thấy)
function readBadgeDataFromCard(card) {
    const text = el => (el?.textContent || '').replace(/\s+/g, ' ').trim();
    const rows = [...card.querySelectorAll('.grid > div')].map(r => {
        return { label: text(r.querySelector('span')), value: text(r.querySelector('strong')), gold: r.querySelector('strong')?.className.includes('FDE047') };
    }).filter(r => r.label && r.value && !r.label.includes('\n'));
    const relHead = [...card.querySelectorAll('div')].find(d => text(d).includes('Người thân đi kèm') && d.children.length === 0);
    const img = card.querySelector('img');
    return {
        code: card.querySelector(':scope > [data-badge-marker]')?.getAttribute('data-badge-marker') || '',
        name: text(card.querySelector('h4')),
        branch: text(card.querySelector('h4')?.closest('.space-y-1\\.5')?.querySelector('span')),
        role: text(card.querySelector('h4')?.closest('.space-y-1\\.5')?.querySelectorAll('p')[0]),
        event: text(card.querySelector('h4')?.closest('.space-y-1\\.5')?.querySelectorAll('p')[1]),
        rows,
        relatives: relHead ? text(relHead) : '',
        avatarKey: img?.getAttribute('data-avatar-key') || '',
        hasRemoteAvatar: img?.getAttribute('data-has-avatar') === '1',
        avatarSrc: img?.currentSrc || img?.src || '',
        fontFamily: getComputedStyle(card.querySelector('h4') || card).fontFamily || 'sans-serif'
    };
}

async function renderBadgeCanvas(d) {
    const W = BADGE_W, PAD = 64, inner = W - PAD * 2;
    const FF = d.fontFamily;
    try { await document.fonts?.ready; } catch (_) {}

    let avatarSrc = d.avatarSrc;
    // Ảnh gốc người dùng chọn từ máy (nét hơn ảnh đã nén trên web) -> ưu tiên dùng
    if (d.localAvatarSrc) avatarSrc = d.localAvatarSrc;
    else if (d.avatarKey && typeof avatarCache !== 'undefined' && avatarCache.has(d.avatarKey)) avatarSrc = avatarCache.get(d.avatarKey);
    else if (d.hasRemoteAvatar && typeof loadAvatarByKey === 'function') {
        try { await loadAvatarByKey(d.avatarKey); if (avatarCache.has(d.avatarKey)) avatarSrc = avatarCache.get(d.avatarKey); } catch (_) {}
    }
    const avatar = await badgeLoadImage(avatarSrc);

    // Vẽ nội dung lên canvas tạm (chưa biết chiều cao), sau đó ghép nền
    const tmp = document.createElement('canvas');
    tmp.width = W; tmp.height = 2600;
    const c = tmp.getContext('2d');
    c.textBaseline = 'alphabetic';

    // Thanh tiêu đề
    c.fillStyle = 'rgba(0,40,42,0.82)';
    c.fillRect(0, 0, W, 150);
    c.fillStyle = 'rgba(229,193,88,0.45)';
    c.fillRect(0, 148, W, 3);
    c.fillStyle = '#FDE047';
    c.font = `800 38px ${FF}`;
    c.fillText('FAST 30 NĂM', PAD, 68);
    c.font = `700 32px ${FF}`;
    c.fillStyle = 'rgba(253,224,71,0.85)';
    c.fillText('1997 – 2027', PAD, 112);
    if (d.code) {
        c.font = `800 40px Consolas, Menlo, "Courier New", monospace`;
        const tw = c.measureText(d.code).width;
        const pw = tw + 56, ph = 76, px = W - PAD - pw, py = 37;
        c.fillStyle = '#FF6B35';
        badgeRoundRect(c, px, py, pw, ph, ph / 2); c.fill();
        c.fillStyle = '#fff';
        c.textAlign = 'center';
        c.fillText(d.code, px + pw / 2, py + 52);
        c.textAlign = 'left';
    }

    let y = 210;
    // Ảnh đại diện: khung viền gradient vàng → cam
    const AV = 320, ax = (W - AV) / 2;
    const g = c.createLinearGradient(ax, y, ax + AV, y + AV);
    g.addColorStop(0, '#FDE047'); g.addColorStop(0.5, '#FCD34D'); g.addColorStop(1, '#FF6B35');
    c.fillStyle = g;
    badgeRoundRect(c, ax, y, AV, AV, 72); c.fill();
    const IN = 16, iw = AV - IN * 2;
    c.save();
    badgeRoundRect(c, ax + IN, y + IN, iw, iw, 56); c.clip();
    if (avatar) {
        const s = Math.max(iw / avatar.width, iw / avatar.height);
        const dw = avatar.width * s, dh = avatar.height * s;
        c.fillStyle = '#fff'; c.fillRect(ax + IN, y + IN, iw, iw);
        c.drawImage(avatar, ax + IN + (iw - dw) / 2, y + IN + (iw - dh) / 2, dw, dh);
    } else {
        const ig = c.createLinearGradient(ax, y, ax + AV, y + AV);
        ig.addColorStop(0, '#00898E'); ig.addColorStop(1, '#004A4D');
        c.fillStyle = ig; c.fillRect(ax + IN, y + IN, iw, iw);
        c.fillStyle = '#FDE047'; c.font = `800 120px ${FF}`; c.textAlign = 'center';
        c.fillText(badgeInitials(d.name), W / 2, y + AV / 2 + 42);
        c.textAlign = 'left';
    }
    c.restore();
    y += AV + 50;

    c.textAlign = 'center';
    // Chi nhánh
    if (d.branch) {
        c.font = `800 30px ${FF}`;
        const bw = c.measureText(d.branch).width + 48, bh = 56;
        c.fillStyle = 'rgba(255,255,255,0.15)';
        badgeRoundRect(c, (W - bw) / 2, y, bw, bh, 18); c.fill();
        c.strokeStyle = 'rgba(253,224,71,0.45)'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#FDE047';
        c.fillText(d.branch.toUpperCase(), W / 2, y + 39);
        y += bh + 30;
    }
    // Tên
    c.font = `800 76px ${FF}`;
    const nameLines = badgeWrap(c, d.name, inner, 2);
    nameLines.forEach(line => { y += 86; c.fillStyle = '#fff'; c.fillText(line, W / 2, y); });
    y += 22;
    if (d.role) {
        badgeFitFont(c, d.role, 600, 40, 28, FF, inner);
        y += 48; c.fillStyle = '#CCFBF1'; c.fillText(d.role, W / 2, y);
    }
    if (d.event) {
        badgeFitFont(c, d.event, 500, 34, 24, FF, inner);
        y += 50; c.fillStyle = 'rgba(253,230,138,0.95)'; c.fillText(d.event, W / 2, y);
    }
    c.textAlign = 'left';
    y += 44;

    // Đường kẻ
    const hr = () => { c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(PAD, y, inner, 2); };
    hr(); y += 34;

    // Các dòng thông tin
    d.rows.forEach(r => {
        const rh = 96;
        c.fillStyle = 'rgba(0,0,0,0.2)';
        badgeRoundRect(c, PAD, y, inner, rh, 28); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.1)'; c.lineWidth = 2; c.stroke();
        c.font = `500 32px ${FF}`;
        c.fillStyle = 'rgba(204,251,241,0.8)';
        c.fillText(r.label, PAD + 34, y + 59);
        const labelW = c.measureText(r.label).width;
        const maxV = inner - 34 * 2 - labelW - 30;
        badgeFitFont(c, r.value, 800, 34, 22, FF, maxV);
        c.fillStyle = r.gold ? '#FDE047' : '#fff';
        c.textAlign = 'right';
        let v = r.value;
        while (c.measureText(v).width > maxV && v.length > 2) v = v.slice(0, -2) + '…';
        c.fillText(v, PAD + inner - 34, y + 59);
        c.textAlign = 'left';
        y += rh + 20;
    });
    if (d.relatives) {
        c.font = `700 32px ${FF}`; c.fillStyle = '#FDE047';
        y += 30; c.fillText(d.relatives, PAD, y); y += 20;
    }
    y += 20; hr(); y += 40;

    // Mã QR + khẩu hiệu
    if (d.code && typeof qrcode === 'function') {
        const qr = qrcode(0, 'M');
        qr.addData(f30xBadgeLink(d.code)); qr.make();
        const n = qr.getModuleCount(), QS = 250, qpad = 18;
        c.fillStyle = '#fff';
        badgeRoundRect(c, PAD, y, QS + qpad * 2, QS + qpad * 2, 26); c.fill();
        const cell = QS / n;
        c.fillStyle = '#00282A';
        for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) {
            if (qr.isDark(r, col)) c.fillRect(Math.floor(PAD + qpad + col * cell), Math.floor(y + qpad + r * cell), Math.ceil(cell), Math.ceil(cell));
        }
        const tx = PAD + QS + qpad * 2 + 40, tw = W - PAD - tx;
        c.font = `italic 500 34px ${FF}`; c.fillStyle = 'rgba(254,243,199,0.95)';
        const quote = badgeWrap(c, '“Am hiểu nghiệp vụ, Tận tâm đồng hành”', tw, 3);
        let ty = y + 70;
        quote.forEach(l => { c.fillText(l, tx, ty); ty += 46; });
        c.font = `500 28px ${FF}`; c.fillStyle = 'rgba(204,251,241,0.8)';
        badgeWrap(c, 'Quét mã QR để mở thẻ trên điện thoại', tw, 2).forEach(l => { ty += 10; c.fillText(l, tx, ty + 24); ty += 34; });
        y += QS + qpad * 2;
    }
    y += PAD;

    // Ghép: nền gradient + viền vàng bo góc, rồi nội dung
    const H = Math.ceil(y);
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const o = out.getContext('2d');
    o.save();
    badgeRoundRect(o, 0, 0, W, H, 64); o.clip();
    const bg = o.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#003E41'); bg.addColorStop(0.55, '#00686B'); bg.addColorStop(1, '#00898E');
    o.fillStyle = bg; o.fillRect(0, 0, W, H);
    const r1 = o.createRadialGradient(W * 0.9, H * 0.12, 0, W * 0.9, H * 0.12, W * 0.6);
    r1.addColorStop(0, 'rgba(253,224,71,0.24)'); r1.addColorStop(1, 'rgba(253,224,71,0)');
    o.fillStyle = r1; o.fillRect(0, 0, W, H);
    const r2 = o.createRadialGradient(W * 0.12, H * 0.88, 0, W * 0.12, H * 0.88, W * 0.65);
    r2.addColorStop(0, 'rgba(255,107,53,0.22)'); r2.addColorStop(1, 'rgba(255,107,53,0)');
    o.fillStyle = r2; o.fillRect(0, 0, W, H);
    o.drawImage(tmp, 0, 0);
    o.restore();
    o.strokeStyle = '#E5C158'; o.lineWidth = 6;
    badgeRoundRect(o, 3, 3, W - 6, H - 6, 62); o.stroke();
    return out;
}

// Nút tải thẻ nằm NGOÀI thẻ (khối [data-badge-actions] đặt ngay sau thẻ)
function buildBadgeActionsHtml(item, onDark = false) {
    const code = String(item?.code || '');
    return `
        <div data-badge-actions class="badge-actions ${onDark ? 'on-dark' : ''}">
            <button type="button" onclick="downloadBadgeCard(this)" class="badge-act badge-act-primary">
                <span aria-hidden="true">⬇️</span><span>Tải thẻ về máy</span>
            </button>
            ${code ? `<button type="button" onclick="copyBadgeLink(${jsArg(code)}, this)" class="badge-act badge-act-light">
                <span aria-hidden="true">🔗</span><span>Sao chép link thẻ</span>
            </button>` : ''}
            <button type="button" onclick="downloadBadgeCardWithLocalPhoto(this)" class="badge-act badge-act-dark">
                <span aria-hidden="true">📷</span><span>Chọn ảnh nét từ máy để tải thẻ</span>
            </button>
            <p class="badge-act-note">Ảnh đại diện lưu trên web nhỏ nên thẻ có thể mờ. Chọn ảnh gốc trong máy để thẻ đăng Facebook/Zalo nét hơn (ảnh chỉ dùng để tạo thẻ, không tải lên web).</p>
        </div>`;
}

function findBadgeCardForButton(btn) {
    // 1. Nút nằm trong thẻ: tổ tiên gần nhất có con trực tiếp [data-badge-marker]
    let card = btn?.parentElement || null;
    while (card && !card.querySelector(':scope > [data-badge-marker]')) card = card.parentElement;
    if (card) return card;
    // 2. Nút nằm ngoài thẻ: thẻ là phần tử ngay trước khối [data-badge-actions]
    const prev = btn?.closest('[data-badge-actions]')?.previousElementSibling;
    return prev && prev.querySelector(':scope > [data-badge-marker]') ? prev : null;
}

async function copyBadgeLink(code, btn) {
    const link = f30xBadgeLink(code);
    let ok = false;
    try { await navigator.clipboard.writeText(link); ok = true; } catch (_) {}
    if (!ok) {
        // Trình duyệt trong Zalo/Facebook có thể chặn clipboard -> cho người dùng tự sao chép
        prompt('Sao chép link thẻ:', link);
        return;
    }
    showToast('Đã sao chép link thẻ!');
    const label = btn?.querySelector('span:last-child');
    if (label) {
        const old = label.textContent;
        label.textContent = 'Đã sao chép ✓';
        setTimeout(() => { label.textContent = old; }, 1800);
    }
}

async function downloadBadgeCard(btn, overrides = null) {
    const card = findBadgeCardForButton(btn);
    if (!card) return;
    const oldHtml = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = '⏳ Đang tạo ảnh…';
    try {
        const data = { ...readBadgeDataFromCard(card), ...(overrides || {}) };
        const canvas = await renderBadgeCanvas(data);
        const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
        if (!blob) throw new Error('Trình duyệt không xuất được ảnh');
        const fileName = `The-dai-bieu-${data.code || 'FAST30'}.png`;
        if (isMobileDevice()) {
            // Điện thoại: hiện ảnh để nhấn giữ lưu hoặc bấm Chia sẻ/Tải về (một lần bấm mới -> trình duyệt cho phép)
            showBadgePreview(canvas.toDataURL('image/png'), blob, fileName);
        } else {
            triggerBlobDownload(blob, fileName);
            showToast('Đã tải thẻ đại biểu về máy!');
        }
    } catch (err) {
        console.error('[Tải thẻ] Lỗi:', err);
        showToast('Không tạo được ảnh thẻ. Bạn có thể chụp màn hình thay thế.');
    } finally {
        btn.disabled = false;
        btn.innerHTML = oldHtml;
    }
}

// Tải thẻ với ẢNH GỐC chọn từ máy: ảnh chỉ đọc trong trình duyệt để vẽ thẻ, KHÔNG tải lên web/Firebase
function downloadBadgeCardWithLocalPhoto(btn) {
    let input = document.getElementById('badge-local-photo-input');
    if (!input) {
        input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.id = 'badge-local-photo-input';
        input.className = 'hidden';
        input.setAttribute('aria-hidden', 'true');
        document.body.appendChild(input);   // iOS cần input nằm trong trang mới mở được bộ chọn ảnh
    }
    input.value = '';
    input.onchange = async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        if (!/^image\//i.test(file.type || 'image/')) { showToast('Vui lòng chọn một tệp ảnh.'); return; }
        if (file.size > 25 * 1024 * 1024) { showToast('Ảnh quá lớn (tối đa 25MB). Hãy chọn ảnh khác.'); return; }
        const url = URL.createObjectURL(file);
        try {
            const ok = await badgeLoadImage(url);
            if (!ok) {
                showToast('Máy không đọc được ảnh này (có thể là HEIC). Hãy chọn ảnh JPG/PNG hoặc chụp màn hình ảnh rồi chọn lại.');
                return;
            }
            await downloadBadgeCard(btn, { localAvatarSrc: url });
        } finally {
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
    };
    input.click();
}

function isMobileDevice() {
    return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
        || (navigator.maxTouchPoints > 1 && /Macintosh/i.test(navigator.userAgent));   // iPad đời mới báo là Mac
}

function isInAppBrowser() {
    return /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|Messenger/i.test(navigator.userAgent);
}

function triggerBlobDownload(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}

let badgePreviewData = null;
function showBadgePreview(dataUrl, blob, fileName) {
    closeBadgePreview();
    badgePreviewData = { blob, fileName };
    const file = new File([blob], fileName, { type: 'image/png' });
    const canShareFile = Boolean(navigator.canShare && navigator.canShare({ files: [file] }));
    const inApp = isInAppBrowser();
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/i.test(navigator.userAgent));

    const wrap = document.createElement('div');
    wrap.id = 'badge-preview-overlay';
    wrap.className = 'fixed inset-0 z-[96] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 gap-3 text-white';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.innerHTML = `
        <div class="w-full max-w-md flex items-center justify-between gap-2">
            <span class="font-display font-extrabold text-[#FDE047]">Ảnh thẻ của bạn</span>
            <button type="button" onclick="closeBadgePreview()" class="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-2xl leading-none" aria-label="Đóng">×</button>
        </div>
        <img src="${dataUrl}" alt="Thẻ đại biểu FAST 30 Năm" class="max-w-full max-h-[62vh] w-auto rounded-2xl shadow-2xl" style="-webkit-touch-callout: default; user-select: auto;">
        <div class="w-full max-w-md px-4 py-3 rounded-2xl bg-[#FDE047]/15 border border-[#FDE047]/40 text-sm text-center leading-relaxed">
            👆 <strong>Nhấn giữ vào ảnh</strong> rồi chọn <strong>${isIOS ? '“Lưu vào Ảnh”' : '“Tải xuống ảnh” / “Lưu hình ảnh”'}</strong>
            ${inApp ? '<div class="mt-1.5 text-xs text-amber-200">Đang mở trong Zalo/Facebook: nếu không lưu được, bấm <strong>⋯</strong> → <strong>Mở bằng trình duyệt</strong> rồi thử lại.</div>' : ''}
        </div>
        <div class="w-full max-w-md grid ${canShareFile ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
            ${canShareFile ? '<button type="button" onclick="shareBadgePreview()" class="py-3 rounded-2xl bg-[#FDE047] text-[#00282A] font-extrabold">📤 Chia sẻ / Lưu</button>' : ''}
            <button type="button" onclick="downloadBadgePreview()" class="py-3 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 font-bold">⬇️ Tải về</button>
        </div>`;
    wrap.addEventListener('click', e => { if (e.target === wrap) closeBadgePreview(); });
    document.body.appendChild(wrap);
}

// Gọi trực tiếp trong lần bấm của người dùng -> trình duyệt cho phép mở bảng chia sẻ
function shareBadgePreview() {
    if (!badgePreviewData) return;
    const { blob, fileName } = badgePreviewData;
    const file = new File([blob], fileName, { type: 'image/png' });
    navigator.share({ files: [file], title: 'Thẻ đại biểu FAST 30 Năm' }).catch(err => {
        if (err?.name !== 'AbortError') showToast('Không mở được chia sẻ. Hãy nhấn giữ vào ảnh để lưu.');
    });
}

function downloadBadgePreview() {
    if (!badgePreviewData) return;
    triggerBlobDownload(badgePreviewData.blob, badgePreviewData.fileName);
    showToast(isInAppBrowser() ? 'Nếu không thấy file, hãy nhấn giữ vào ảnh để lưu.' : 'Đang tải ảnh về máy…');
}

function closeBadgePreview() {
    document.getElementById('badge-preview-overlay')?.remove();
    badgePreviewData = null;
}

// ---------- 3. Bảng vàng trúng thưởng (trình chiếu) ----------
const F30X_PRIZE_ORDER = ['Giải Nhất', 'Giải Nhì', 'Giải Ba', 'Giải Tư', 'Giải Năm', 'Giải Sáu', 'Giải Bảy'];
let winnersWallFx = null;

function ensureWinnersWallModal() {
    let modal = document.getElementById('winners-wall-modal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'winners-wall-modal';
    modal.className = 'fixed inset-0 z-[70] hidden text-white overflow-hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.style.background = 'radial-gradient(circle at 50% 0%, rgba(253,224,71,0.22), transparent 55%), linear-gradient(160deg, #001F20 0%, #00484B 55%, #00686B 100%)';
    modal.innerHTML = `
        <canvas id="winners-wall-canvas" class="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true"></canvas>
        <div class="relative h-full flex flex-col">
            <div class="shrink-0 px-4 sm:px-10 pt-5 pb-3 flex items-center justify-between gap-3">
                <div class="min-w-0">
                    <div class="text-[11px] sm:text-sm font-extrabold uppercase tracking-[0.3em] text-amber-200/90">FAST 30 Năm · Lucky Draw</div>
                    <h2 class="font-display font-black text-2xl sm:text-5xl f30-shine leading-[1.25] pb-1">🏆 Bảng vàng trúng thưởng</h2>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <span id="winners-wall-count" class="hidden sm:inline px-4 py-1.5 rounded-full bg-white/10 border border-[#FDE047]/40 text-[#FDE047] font-bold text-sm"></span>
                    <button type="button" onclick="toggleWinnersWallFullscreen()" class="hidden sm:inline-flex px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-sm font-bold" title="Toàn màn hình">⛶</button>
                    <button type="button" onclick="closeWinnersWall()" class="w-10 h-10 rounded-xl bg-white/15 hover:bg-[#FF6B35] text-xl leading-none" aria-label="Đóng">×</button>
                </div>
            </div>
            <div id="winners-wall-body" class="flex-1 min-h-0 overflow-y-auto px-4 sm:px-10 pb-10 space-y-8"></div>
        </div>`;
    document.body.appendChild(modal);
    return modal;
}

function findDelegateForWinner(w) {
    return allDelegatesData.find(d => (d.firebaseKey || d.id) === w.delegateKey)
        || allDelegatesData.find(d => d.code && d.code === w.code)
        || w;
}

function buildWinnerTileHtml(w, big, idx) {
    const person = findDelegateForWinner(w);
    const size = big ? 'w-40 h-40 sm:w-56 sm:h-56' : 'w-20 h-20 sm:w-24 sm:h-24';
    const ring = big ? 'from-[#FDE047] via-[#D4AF37] to-[#FF6B35] f30-glow' : 'from-[#FDE047] via-amber-300 to-[#FF6B35]';
    return `
        <div class="f30-enter flex flex-col items-center text-center ${big ? 'gap-3' : 'gap-2'} p-3 sm:p-4 rounded-3xl bg-[#00282A]/60 border border-[#FDE047]/25" style="animation-delay:${Math.min(idx, 12) * 70}ms">
            <div class="${size} rounded-full p-1 bg-gradient-to-br ${ring}">
                <img src="${getDelegateAvatarSrc(person)}" ${getAvatarImgAttrs(person)} alt="${escapeHTML(person.name || '')}" class="w-full h-full rounded-full object-cover bg-white">
            </div>
            <div class="min-w-0 w-full">
                <div class="font-display font-extrabold ${big ? 'text-2xl sm:text-4xl' : 'text-sm sm:text-base'} leading-tight break-words">${escapeHTML(person.name || w.name || '')}</div>
                <div class="${big ? 'text-sm sm:text-lg' : 'text-[11px] sm:text-xs'} text-teal-100/90 font-semibold mt-0.5">${escapeHTML(getMemberBranch(person))} · <span class="font-mono text-amber-200">${escapeHTML(w.code || '')}</span></div>
            </div>
        </div>`;
}

function renderWinnersWall(onlyIfOpen = false) {
    if (onlyIfOpen && !f30xIsOpen('winners-wall-modal')) return;
    const body = document.getElementById('winners-wall-body');
    if (!body) return;
    const total = Object.values(prizeConfig).reduce((s, p) => s + p.max, 0);
    const countEl = document.getElementById('winners-wall-count');
    if (countEl) countEl.textContent = `Đã trao ${winningHistory.length} / ${total} giải`;

    const sections = F30X_PRIZE_ORDER.map(prize => {
        const list = winningHistory.filter(w => w.prizeWon === prize).sort((a, b) => (a.slotNumber || 0) - (b.slotNumber || 0));
        if (!list.length) return '';
        const big = prize === 'Giải Nhất';
        const cols = big ? 'grid-cols-1 max-w-md mx-auto' : (list.length <= 3 ? 'grid-cols-2 sm:grid-cols-3 max-w-3xl mx-auto' : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7');
        return `
            <section class="space-y-3">
                <div class="flex items-center gap-3">
                    <span class="h-px flex-1 bg-gradient-to-r from-transparent to-[#FDE047]/60"></span>
                    <h3 class="font-display font-black ${big ? 'text-2xl sm:text-4xl f30-shine' : 'text-lg sm:text-2xl text-[#FDE047]'} uppercase tracking-wider">${escapeHTML(prize)}</h3>
                    <span class="text-xs sm:text-sm font-bold text-amber-200/80">${list.length}/${prizeConfig[prize]?.max || list.length}</span>
                    <span class="h-px flex-1 bg-gradient-to-l from-transparent to-[#FDE047]/60"></span>
                </div>
                <div class="grid ${cols} gap-3 sm:gap-4">${list.map((w, i) => buildWinnerTileHtml(w, big, i)).join('')}</div>
            </section>`;
    }).join('');

    body.innerHTML = sections || `
        <div class="h-full flex flex-col items-center justify-center text-center gap-3 py-20">
            <div class="text-6xl">🎁</div>
            <div class="font-display font-extrabold text-2xl sm:text-3xl text-[#FDE047]">Chưa có giải nào được trao</div>
            <p class="text-teal-100/80">Bảng vàng sẽ tự cập nhật ngay khi có người trúng thưởng.</p>
        </div>`;

    winningHistory.forEach(w => {
        const p = findDelegateForWinner(w);
        if (delegateHasRemoteAvatar(p)) loadAvatarByKey(getDelegateAvatarKey(p));
    });
}

function openWinnersWall() {
    const modal = ensureWinnersWallModal();
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    if (!winnersWallFx && window.F30Fx) winnersWallFx = F30Fx.ambient('winners-wall-canvas', { palette: 'gold', every: [1800, 3800] });
    winnersWallFx?.start();
    renderWinnersWall();
}

function closeWinnersWall() {
    winnersWallFx?.stop();
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    document.getElementById('winners-wall-modal')?.classList.add('hidden');
    document.body.style.overflow = '';
}

function toggleWinnersWallFullscreen() {
    const el = document.getElementById('winners-wall-modal');
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else el.requestFullscreen?.().catch(() => {});
}

// ---------- 4. Clip trình chiếu: slide bìa (màn chờ) + đồng hồ đếm ngược ----------
// Giờ bắt đầu mặc định = giờ khai mạc (eventTargetDate); BTC chỉnh được trên thanh điều khiển của clip
// (chỉ lưu trên máy đang chiếu).
const PRESHOW_TARGET_KEY = 'f30-preshow-target';
let reelCountdownTimer = null;
let reelCountdownCelebrated = false;

function getPreshowTarget() {
    try {
        const v = localStorage.getItem(PRESHOW_TARGET_KEY);
        if (v) { const d = new Date(v); if (!isNaN(d)) return d; }
    } catch (_) {}
    return eventTargetDate;
}

function toLocalInputValue(d) {
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function setPreshowTarget(value) {
    const d = new Date(value);
    if (isNaN(d)) return;
    try { localStorage.setItem(PRESHOW_TARGET_KEY, d.toISOString()); } catch (_) {}
    reelCountdownCelebrated = d.getTime() <= Date.now();
    updateReelCountdowns();
    showToast('Đã đặt giờ bắt đầu: ' + d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }));
}

function resetPreshowTarget() {
    try { localStorage.removeItem(PRESHOW_TARGET_KEY); } catch (_) {}
    const input = document.getElementById('reel-target-input');
    if (input) input.value = toLocalInputValue(eventTargetDate);
    reelCountdownCelebrated = eventTargetDate.getTime() <= Date.now();
    updateReelCountdowns();
}

function getCountdownParts() {
    const diff = getPreshowTarget().getTime() - Date.now();
    if (diff <= 0) return null;
    const s = Math.floor(diff / 1000);
    const parts = [];
    const days = Math.floor(s / 86400);
    if (days > 0) parts.push([days, 'Ngày']);
    parts.push([Math.floor((s % 86400) / 3600), 'Giờ'], [Math.floor((s % 3600) / 60), 'Phút'], [s % 60, 'Giây']);
    return parts;
}

function buildReelCoverSlideHtml() {
    const people = allDelegatesData.length;
    const rel = allDelegatesData.reduce((s, d) => s + (getRelativesCount(d) || 0), 0);
    return `
        <div class="f30-enter text-center space-y-2 sm:space-y-4 px-2">
            <div>
                <div class="text-[10px] sm:text-sm font-extrabold uppercase tracking-[0.3em] text-amber-200/90">Kỷ niệm 30 năm thành lập · 1997 – 2027</div>
                <h2 class="font-display font-black text-5xl sm:text-7xl lg:text-8xl leading-[1.25] pt-3 f30-shine">FAST 30 NĂM</h2>
                <p class="text-sm sm:text-2xl text-teal-100 font-semibold">Dấu Ấn Hành Trình – Tỏa Sáng Tương Lai</p>
            </div>
            <div>
                <div data-reel-cd-label class="text-[10px] sm:text-sm font-bold uppercase tracking-[0.3em] text-amber-200 mb-2 sm:mb-3">Chương trình sẽ bắt đầu sau</div>
                <div data-reel-cd class="flex items-end justify-center gap-1.5 sm:gap-4 font-display font-black tabular-nums"></div>
            </div>
            <div class="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                <span class="px-3 sm:px-4 py-1 sm:py-1.5 rounded-2xl bg-[#00282A]/70 border border-[#FDE047]/40 text-[#FDE047] font-display font-extrabold text-sm sm:text-2xl">${people} FASTer</span>
                ${rel ? `<span class="px-3 sm:px-4 py-1 sm:py-1.5 rounded-2xl bg-white/10 border border-white/20 font-semibold text-xs sm:text-xl">cùng ${rel} người thân</span>` : ''}
                <span class="px-3 sm:px-4 py-1 sm:py-1.5 rounded-2xl bg-white/10 border border-white/20 font-semibold text-xs sm:text-xl">3 miền · FHN · FDN · FSG</span>
            </div>
        </div>`;
}

// Cập nhật mỗi giây: đồng hồ lớn trên slide bìa + ô đếm ngược nhỏ ở góc
function updateReelCountdowns() {
    const parts = getCountdownParts();
    document.querySelectorAll('[data-reel-cd]').forEach(el => {
        const label = el.parentElement?.querySelector('[data-reel-cd-label]');
        if (!parts) {
            if (label) label.textContent = 'Xin mời quý vị ổn định chỗ ngồi';
            el.innerHTML = '<span class="text-3xl sm:text-7xl f30-shine f30-pulse">🎉 Chương trình bắt đầu!</span>';
            return;
        }
        if (label) label.textContent = 'Chương trình sẽ bắt đầu sau';
        el.innerHTML = parts.map(([v, l], i) => `
            ${i ? '<span class="text-3xl sm:text-6xl lg:text-7xl text-[#FDE047]/60 pb-5 sm:pb-8">:</span>' : ''}
            <div class="flex flex-col items-center">
                <span class="px-2 sm:px-5 py-0.5 sm:py-2 rounded-2xl sm:rounded-3xl bg-[#00282A]/75 border border-[#FDE047]/40 text-4xl sm:text-7xl lg:text-8xl ${l === 'Giây' ? 'text-[#FF8A5B]' : 'text-white'}">${String(v).padStart(2, '0')}</span>
                <span class="mt-1 sm:mt-2 text-[10px] sm:text-sm uppercase tracking-widest text-teal-100 font-bold">${l}</span>
            </div>`).join('');
    });

    const pill = document.getElementById('reel-cd-pill');
    const coverShowing = Boolean(document.querySelector('#welcome-reel-slide [data-reel-cd]'));
    if (pill && coverShowing) pill.classList.add('hidden');
    else if (pill) {
        if (parts) {
            const txt = parts.map(([v, l]) => l === 'Ngày' ? `${v} ngày ` : String(v).padStart(2, '0')).join(':').replace(' :', ' ');
            pill.textContent = `⏳ Bắt đầu sau ${txt}`;
            pill.classList.remove('hidden');
        } else {
            pill.textContent = '🎉 Chương trình đang diễn ra';
            pill.classList.remove('hidden');
        }
    }

    // Vừa chạm giờ khi đang trình chiếu -> pháo hoa lớn (1 lần)
    if (!parts && !reelCountdownCelebrated && f30xIsOpen('welcome-reel-modal')) {
        reelCountdownCelebrated = true;
        window.F30Fx?.celebrate('grand');
    }
}

// Bật/tắt bộ đếm theo trạng thái mở của clip (không sửa hàm mở/đóng gốc)
(function watchReelModal() {
    const modal = document.getElementById('welcome-reel-modal');
    if (!modal) return;
    const sync = () => {
        const open = !modal.classList.contains('hidden');
        if (open && !reelCountdownTimer) {
            const input = document.getElementById('reel-target-input');
            if (input) input.value = toLocalInputValue(getPreshowTarget());
            reelCountdownCelebrated = getPreshowTarget().getTime() <= Date.now();
            updateReelCountdowns();
            reelCountdownTimer = setInterval(updateReelCountdowns, 1000);
        } else if (!open && reelCountdownTimer) {
            clearInterval(reelCountdownTimer);
            reelCountdownTimer = null;
        }
    };
    new MutationObserver(sync).observe(modal, { attributes: true, attributeFilter: ['class'] });
    sync();
})();

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (document.getElementById('badge-preview-overlay')) closeBadgePreview();
    else if (f30xIsOpen('winners-wall-modal')) closeWinnersWall();
});

// ---------- 5. Ảnh đang tải: shimmer + hiện dần ----------
(function injectImageLoadingStyles() {
    const css = `
        @keyframes f30Shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
        @keyframes f30ImgIn{from{opacity:.25;filter:blur(6px)}to{opacity:1;filter:none}}
        img[data-avatar-key]:not(.f30-loaded){background-image:linear-gradient(100deg,rgba(148,163,184,.25) 30%,rgba(255,255,255,.55) 50%,rgba(148,163,184,.25) 70%);
            background-size:200% 100%;animation:f30Shimmer 1.3s linear infinite}
        img[data-avatar-key].f30-loaded:not(.f30-ken){animation:f30ImgIn .45s ease-out both}
        @media (prefers-reduced-motion: reduce){img[data-avatar-key]{animation:none!important}}
    `;
    const style = document.createElement('style');
    style.id = 'f30-img-loading-style';
    style.textContent = css;
    document.head.appendChild(style);
    // Sự kiện load không nổi bọt -> bắt ở pha capture
    document.addEventListener('load', (e) => {
        const img = e.target;
        if (img && img.tagName === 'IMG' && img.hasAttribute('data-avatar-key')) img.classList.add('f30-loaded');
    }, true);
    document.addEventListener('error', (e) => {
        const img = e.target;
        if (img && img.tagName === 'IMG' && img.hasAttribute('data-avatar-key')) img.classList.add('f30-loaded');
    }, true);
})();
