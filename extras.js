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
    const field = name => text(card.querySelector(`[data-badge-field="${name}"]`));
    const rows = [...card.querySelectorAll('[data-badge-row]')]
        .sort((x, y) => Number(x.dataset.badgeRow) - Number(y.dataset.badgeRow))
        .map(r => ({ label: r.dataset.badgeLabel || '', value: r.dataset.badgeValue || '', gold: true }))
        .filter(r => r.label && r.value);
    const relHead = [...card.querySelectorAll('div')].find(d => text(d).includes('Người thân đi kèm') && d.children.length === 0);
    const img = card.querySelector('img[data-avatar-key]');   // không lấy nhầm ảnh logo
    return {
        code: card.querySelector(':scope > [data-badge-marker]')?.getAttribute('data-badge-marker') || '',
        name: text(card.querySelector('h4')),
        branch: field('branch'),
        role: field('role'),
        event: card.querySelector('[data-badge-event]')?.dataset.badgeEvent || '',
        rows,
        relatives: relHead ? text(relHead) : '',
        avatarKey: img?.getAttribute('data-avatar-key') || '',
        hasRemoteAvatar: img?.getAttribute('data-has-avatar') === '1',
        avatarSrc: img?.currentSrc || img?.src || '',
        fontFamily: getComputedStyle(card.querySelector('h4') || card).fontFamily || 'sans-serif'
    };
}

async function renderBadgeCanvas(d) {
    const W = BADGE_W;
    try { await document.fonts?.ready; } catch (_) {}

    let avatarSrc = d.avatarSrc;
    // Ảnh gốc người dùng chọn từ máy (nét hơn ảnh đã nén trên web) -> ưu tiên dùng
    if (d.localAvatarSrc) avatarSrc = d.localAvatarSrc;
    else if (d.avatarKey && typeof avatarCache !== 'undefined' && avatarCache.has(d.avatarKey)) avatarSrc = avatarCache.get(d.avatarKey);
    else if (d.hasRemoteAvatar && typeof loadAvatarByKey === 'function') {
        try { await loadAvatarByKey(d.avatarKey); if (avatarCache.has(d.avatarKey)) avatarSrc = avatarCache.get(d.avatarKey); } catch (_) {}
    }
    const [avatar, logo] = await Promise.all([badgeLoadImage(avatarSrc), badgeLoadImage('assets/logo-30-removebg-preview.png')]);

    // Bố cục khớp thẻ .dl-card trong style.css: u = 1cqw, B = độ dày viền
    const col = hex => F30Theme.color(hex);
    const COND = '"Barlow Condensed", "Be Vietnam Pro", sans-serif', TEXT = '"Be Vietnam Pro", sans-serif';
    const B = 12, u = (W - B * 2) / 100, X = B + 5 * u, inner = W - X * 2;
    const GOLD = col('#E5C158'), SUN = col('#FDE047'), MINT = col('#CCFBF1'), TEAL = col('#007276');
    // Nạp đúng bộ chữ tiếng Việt của phông trước khi vẽ (mất mạng thì dùng phông dự phòng)
    const words = String(d.name || '').toUpperCase().split(/\s+/).filter(Boolean);
    const given = words.pop() || 'FASTER', family = words.join(' ');
    const sample = `${family} ${given} ${d.branch} ${d.rows.map(r => r.value).join(' ')} FAST 30 NĂM ĐÃ ĐĂNG KÝ ĐẠI BIỂU Quảng Bình 0123456789–/·`;
    try {
        await Promise.race([
            Promise.all([document.fonts.load(`700 40px ${COND}`, sample), document.fonts.load(`italic 800 40px ${COND}`, sample)]),
            new Promise(r => setTimeout(r, 4000))
        ]);
    } catch (_) {}

    const tmp = document.createElement('canvas');
    tmp.width = W; tmp.height = 2800;
    const c = tmp.getContext('2d');
    c.textBaseline = 'alphabetic';

    // Ảnh chân dung mờ dần ở trên và dưới
    const S = W - B * 2, ph = document.createElement('canvas');
    ph.width = S; ph.height = S;
    const p = ph.getContext('2d');
    p.imageSmoothingQuality = 'high';
    if (avatar) {
        const k = Math.max(S / avatar.width, S / avatar.height);
        p.fillStyle = '#fff'; p.fillRect(0, 0, S, S);
        p.drawImage(avatar, (S - avatar.width * k) / 2, (S - avatar.height * k) / 2, avatar.width * k, avatar.height * k);
        const fade = p.createLinearGradient(0, 0, 0, S);
        [[0.03, 0], [0.2, 1], [0.58, 1], [0.98, 0]].forEach(([at, o]) => fade.addColorStop(at, `rgba(0,0,0,${o})`));
        p.globalCompositeOperation = 'destination-in';
        p.fillStyle = fade; p.fillRect(0, 0, S, S);
    } else {
        p.globalAlpha = 0.22;
        p.fillStyle = SUN; p.font = `800 420px ${TEXT}`; p.textAlign = 'center';
        p.fillText(badgeInitials(d.name), S / 2, S / 2 + 150);
    }
    c.drawImage(ph, B, B + 9 * u);

    // Đầu thẻ
    const top = B + 4 * u, LW = 146, LH = 120;
    c.fillStyle = '#fff';
    badgeRoundRect(c, X, top, LW, LH, 28); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 5; c.stroke();
    if (logo) {
        const k = Math.min((LW - 20) / logo.width, (LH - 20) / logo.height);
        c.drawImage(logo, X + (LW - logo.width * k) / 2, top + (LH - logo.height * k) / 2, logo.width * k, logo.height * k);
    }
    const shadow = (blur, dy, a) => { c.shadowColor = `rgba(0,40,42,${a})`; c.shadowBlur = blur; c.shadowOffsetY = dy; };
    c.save(); shadow(18, 5, 0.55);
    c.font = `700 ${7.2 * u}px ${COND}`; c.fillStyle = SUN;
    c.fillText('FAST 30 NĂM · 1997–2027', X + LW + 3 * u, top + LH / 2 + 2.5 * u);
    c.restore();

    // Nhãn chi nhánh hình bình hành
    let y = top + LH + 47 * u;
    if (d.branch) {
        const label = d.branch.toUpperCase(), h = 8.3 * u, sk = h * 0.21;
        c.font = `700 ${4.8 * u}px ${COND}`;
        const w = c.measureText(label).width + 6.8 * u;
        c.fillStyle = col('#CF410A');
        c.beginPath(); c.moveTo(X + sk / 2, y); c.lineTo(X + w + sk / 2, y); c.lineTo(X + w - sk / 2, y + h); c.lineTo(X - sk / 2, y + h); c.closePath(); c.fill();
        c.fillStyle = '#fff'; c.fillText(label, X + 3.4 * u, y + h * 0.7);
        y += h;
    }

    // Họ tên: họ và đệm màu trắng, tên gọi màu vàng cỡ lớn
    const stampTop = y;
    y += 1.6 * u;
    c.save(); shadow(28, 7, 0.6);
    if (family) {
        const size = badgeFitFont(c, family, 'italic 800', Math.round(9.6 * u), 48, COND, inner * 0.94);
        y += size * 1.0; c.fillStyle = '#fff'; c.fillText(family, X, y); y += size * 0.14;
    }
    const gSize = badgeFitFont(c, given, 'italic 800', Math.round(21 * u), 90, COND, inner - 29 * u);
    y += gSize * 0.98; c.fillStyle = SUN; c.fillText(given, X, y); y += gSize * 0.14;
    c.restore();
    if (d.role) {
        c.font = `600 ${3.6 * u}px ${TEXT}`; c.fillStyle = MINT;
        badgeWrap(c, d.role, inner * 0.72, 2).forEach(l => { y += 4.9 * u; c.fillText(l, X, y); });
        y += 1.2 * u;
    }
    drawBadgeStamp(c, W - B - 16.5 * u, stampTop + 27 * u, 13 * u, COND);
    y += 3.5 * u;

    // Hàng thông tin: xe · mã đại biểu · môn thể thao
    const byLabel = k => d.rows.find(r => r.label.includes(k))?.value || '';
    const cells = [
        { label: 'Xe đi resort', value: byLabel('Xe').replace(/^🚌\s*/, ''), color: SUN, max: 26 * u, long: 6 },
        { label: 'Mã đại biểu', value: d.code.replace(/^FAST30-/, ''), color: '#fff', max: 40 * u, long: 99 },
        { label: 'Môn thể thao', value: byLabel('Môn'), color: SUN, max: 0, long: 12 }
    ].filter(x => x.value);
    let x = X, rowH = 0;
    cells.forEach((cell, i) => {
        if (i) x += 4 * u;
        const size = (cell.value.length > cell.long ? 5 : 8) * u;
        c.font = `600 ${3.1 * u}px ${TEXT}`; c.fillStyle = MINT;
        c.fillText(cell.label, x, y + 3.4 * u);
        const labelW = c.measureText(cell.label).width;
        c.font = `700 ${size}px ${COND}`; c.fillStyle = cell.color;
        const lines = badgeWrap(c, cell.value, cell.max || W - X - x, 4);
        lines.forEach((l, k) => c.fillText(l, x, y + 4.4 * u + size * (0.96 + k * 1.2)));
        cell.next = x + Math.max(labelW, ...lines.map(l => c.measureText(l).width)) + 4 * u;
        rowH = Math.max(rowH, 4.4 * u + size * 1.2 * lines.length);
        x = cell.next;
    });
    c.fillStyle = 'rgba(255,255,255,0.35)';
    cells.slice(0, -1).forEach(cell => c.fillRect(cell.next, y, 2, rowH));
    y += rowH + 4 * u;
    if (d.relatives) {
        c.font = `700 ${3.3 * u}px ${TEXT}`; c.fillStyle = SUN;
        y += 1.5 * u; c.fillText(d.relatives, X, y); y += 4 * u;
    }

    // Chân thẻ vàng: thời gian, địa điểm, mã QR
    const footY = y, FOOT = 33 * u;
    const fg = c.createLinearGradient(0, footY, W, footY + FOOT);
    fg.addColorStop(0, SUN); fg.addColorStop(1, col('#FBBF24'));
    c.fillStyle = fg; c.fillRect(0, footY, W, FOOT + B);
    const [place, time] = String(d.event || '').split(' · ');
    [['Thời gian', time], ['Địa điểm', place]].forEach(([label, value], i) => {
        if (!value) return;
        const fy = footY + (7 + i * 13) * u;
        c.font = `600 ${3.1 * u}px ${TEXT}`; c.fillStyle = col('#7C2D12'); c.fillText(label, X, fy);
        badgeFitFont(c, value, 700, Math.round(6.4 * u), 36, COND, inner - 32 * u);
        c.fillStyle = col('#00282A'); c.fillText(value, X, fy + 6.6 * u);
    });
    if (d.code && typeof qrcode === 'function') {
        const Q = 27 * u, qx = W - X - Q, qy = footY + (FOOT - Q) / 2, qpad = 22;
        const qr = qrcode(0, 'M');
        qr.addData(f30xBadgeLink(d.code)); qr.make();
        const n = qr.getModuleCount(), cell = (Q - qpad * 2) / n;
        c.fillStyle = '#fff'; badgeRoundRect(c, qx, qy, Q, Q, 30); c.fill();
        c.fillStyle = '#00282A';
        for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
            if (qr.isDark(r, k)) c.fillRect(Math.floor(qx + qpad + k * cell), Math.floor(qy + qpad + r * cell), Math.ceil(cell), Math.ceil(cell));
        }
    }

    // Ghép: nền xanh, nội dung, viền vàng bo góc. 4 góc ngoài trong suốt (Paint/Zalo có thể tự tô trắng)
    const H = Math.ceil(footY + FOOT + B);
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const o = out.getContext('2d');
    o.save();
    badgeRoundRect(o, 0, 0, W, H, 64); o.clip();
    const bg = o.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, TEAL); bg.addColorStop(0.7, TEAL); bg.addColorStop(1, col('#00585B'));
    o.fillStyle = bg; o.fillRect(0, 0, W, H);
    o.drawImage(tmp, 0, 0);
    o.restore();
    o.strokeStyle = GOLD; o.lineWidth = B;
    badgeRoundRect(o, B / 2, B / 2, W - B, H - B, 58); o.stroke();
    return out;
}

// Con dấu "ĐÃ ĐĂNG KÝ" (giống buildBadgeStampHtml trong app-fixed.js)
function drawBadgeStamp(c, cx, cy, r, font) {
    const RED = '#C6281E', CREAM = '#FFF8E6', k = r / 100;
    const ring = (rad, w) => { c.beginPath(); c.arc(0, 0, rad * k, 0, Math.PI * 2); c.lineWidth = w * k; c.strokeStyle = RED; c.stroke(); };
    c.save();
    c.translate(cx, cy);
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 20; c.shadowOffsetY = 10;
    c.beginPath(); c.arc(0, 0, 97 * k, 0, Math.PI * 2); c.fillStyle = CREAM; c.fill();
    c.restore();
    ring(92, 4); ring(66, 2);
    c.fillStyle = RED; c.textAlign = 'center'; c.font = `700 ${17 * k}px ${font}`;
    const arc = (text, rad, dir) => {
        const step = [...text].map(ch => (c.measureText(ch).width + k) / (rad * k));
        let ang = -step.reduce((a, b) => a + b, 0) / 2;
        [...text].forEach((ch, i) => {
            const at = ang + step[i] / 2;
            c.save(); c.rotate(dir * at); c.fillText(ch, 0, dir > 0 ? -rad * k : rad * k); c.restore();
            ang += step[i];
        });
    };
    arc('FAST 30 NĂM', 74, 1); arc('ĐẠI BIỂU', 86, -1);
    c.beginPath(); c.moveTo(-16 * k, -47 * k); c.lineTo(-5 * k, -36 * k); c.lineTo(16 * k, -60 * k);
    c.lineWidth = 8 * k; c.strokeStyle = RED; c.stroke();
    c.rotate(-11 * Math.PI / 180);
    badgeRoundRect(c, -108 * k, -26 * k, 216 * k, 56 * k, 7 * k);
    c.fillStyle = RED; c.fill(); c.lineWidth = 4 * k; c.strokeStyle = CREAM; c.stroke();
    c.fillStyle = '#fff'; c.font = `700 ${37 * k}px ${font}`; c.fillText('ĐÃ ĐĂNG KÝ', 0, 15 * k);
    c.restore();
}

// Nút tải thẻ nằm NGOÀI thẻ (khối [data-badge-actions] đặt ngay sau thẻ)
function buildBadgeActionsHtml(item, onDark = false) {
    return `
        <div data-badge-actions class="badge-actions ${onDark ? 'on-dark' : ''}">
            <button type="button" onclick="downloadBadgeCard(this)" class="badge-act badge-act-primary">
                <span aria-hidden="true">⬇️</span><span>Tải thẻ về máy</span>
            </button>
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
            <span class="font-display font-extrabold text-fast-sun">Ảnh thẻ của bạn</span>
            <button type="button" onclick="closeBadgePreview()" class="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-2xl leading-none" aria-label="Đóng">×</button>
        </div>
        <img src="${dataUrl}" alt="Thẻ đại biểu FAST 30 Năm" class="max-w-full max-h-[62vh] w-auto rounded-2xl shadow-2xl" style="-webkit-touch-callout: default; user-select: auto;">
        <div class="w-full max-w-md px-4 py-3 rounded-2xl bg-fast-sun/15 border border-fast-sun/40 text-sm text-center leading-relaxed">
            👆 <strong>Nhấn giữ vào ảnh</strong> rồi chọn <strong>${isIOS ? '“Lưu vào Ảnh”' : '“Tải xuống ảnh” / “Lưu hình ảnh”'}</strong>
            ${inApp ? '<div class="mt-1.5 text-xs text-amber-200">Đang mở trong Zalo/Facebook: nếu không lưu được, bấm <strong>⋯</strong> → <strong>Mở bằng trình duyệt</strong> rồi thử lại.</div>' : ''}
        </div>
        <div class="w-full max-w-md grid ${canShareFile ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
            ${canShareFile ? '<button type="button" onclick="shareBadgePreview()" class="py-3 rounded-2xl bg-fast-sun text-fast-ink font-extrabold">📤 Chia sẻ / Lưu</button>' : ''}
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
    modal.innerHTML = `
        <canvas id="winners-wall-canvas" class="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true"></canvas>
        <div class="relative h-full flex flex-col">
            <div class="shrink-0 px-4 sm:px-10 pt-5 pb-3 flex items-center justify-between gap-3">
                <div class="min-w-0">
                    <div class="text-xs sm:text-sm font-extrabold uppercase tracking-[0.3em] text-amber-200/90">FAST 30 Năm · Lucky Draw</div>
                    <h2 class="font-display font-black text-2xl sm:text-5xl f30-shine leading-[1.25] pb-1">🏆 Bảng vàng trúng thưởng</h2>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <span id="winners-wall-count" class="hidden sm:inline px-4 py-1.5 rounded-full bg-white/10 border border-fast-sun/40 text-fast-sun font-bold text-sm"></span>
                    <button type="button" onclick="toggleWinnersWallFullscreen()" aria-label="Toàn màn hình" class="hidden sm:inline-flex px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-sm font-bold" title="Toàn màn hình">⛶</button>
                    <button type="button" onclick="closeWinnersWall()" class="w-10 h-10 rounded-xl bg-white/15 hover:bg-fast-orange text-xl leading-none" aria-label="Đóng">×</button>
                </div>
            </div>
            <div id="winners-wall-body" class="flex-1 min-h-0 overflow-y-auto px-4 sm:px-10 pb-10 space-y-8"></div>
        </div>`;
    document.body.appendChild(modal);
    if (window.f30MountStage) f30MountStage(modal, { logo: 'bl', num: 'none', emb: 'br' });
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
    const ring = big ? 'from-fast-sun via-fast-gold to-fast-orange f30-glow' : 'from-fast-sun via-amber-300 to-fast-orange';
    return `
        <div class="f30-enter flex flex-col items-center text-center ${big ? 'gap-3' : 'gap-2'} p-3 sm:p-4 rounded-3xl bg-fast-ink/60 border border-fast-sun/25" style="animation-delay:${Math.min(idx, 12) * 70}ms">
            <div class="${size} rounded-full p-1 bg-gradient-to-br ${ring}">
                <img src="${getDelegateAvatarSrc(person)}" ${getAvatarImgAttrs(person)} alt="${escapeHTML(person.name || '')}" class="w-full h-full rounded-full object-cover bg-white">
            </div>
            <div class="min-w-0 w-full">
                <div class="font-display font-extrabold ${big ? 'text-2xl sm:text-4xl' : 'text-sm sm:text-base'} leading-tight break-words">${escapeHTML(person.name || w.name || '')}</div>
                <div class="${big ? 'text-sm sm:text-lg' : 'text-xs sm:text-xs'} text-teal-100/90 font-semibold mt-0.5">${escapeHTML(getMemberBranch(person))} · <span class="font-mono text-amber-200">${escapeHTML(w.code || '')}</span></div>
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
                    <span class="h-px flex-1 bg-gradient-to-r from-transparent to-fast-sun/60"></span>
                    <h3 class="font-display font-black ${big ? 'text-2xl sm:text-4xl f30-shine' : 'text-lg sm:text-2xl text-fast-sun'} uppercase tracking-wider">${escapeHTML(prize)}</h3>
                    <span class="text-xs sm:text-sm font-bold text-amber-200/80">${list.length}/${prizeConfig[prize]?.max || list.length}</span>
                    <span class="h-px flex-1 bg-gradient-to-l from-transparent to-fast-sun/60"></span>
                </div>
                <div class="grid ${cols} gap-3 sm:gap-4">${list.map((w, i) => buildWinnerTileHtml(w, big, i)).join('')}</div>
            </section>`;
    }).join('');

    body.innerHTML = sections || `
        <div class="h-full flex flex-col items-center justify-center text-center gap-3 py-20">
            <div class="text-6xl">🎁</div>
            <div class="font-display font-extrabold text-2xl sm:text-3xl text-fast-sun">Chưa có giải nào được trao</div>
            <p class="text-teal-100/80">Bảng vàng sẽ tự cập nhật ngay khi có người trúng thưởng.</p>
        </div>`;

    winningHistory.forEach(w => {
        const p = findDelegateForWinner(w);
        if (delegateHasRemoteAvatar(p)) loadAvatarByKey(getDelegateAvatarKey(p));
    });
}

function openWinnersWall() {
    if (typeof isAdminLoggedIn !== 'undefined' && !isAdminLoggedIn) {   // chỉ BTC được trình chiếu bảng vàng
        if (typeof showToast === 'function') showToast('Trình chiếu bảng vàng chỉ dành cho BTC. Vui lòng đăng nhập.');
        return;
    }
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
                <div class="text-xs sm:text-sm font-extrabold uppercase tracking-[0.3em] text-amber-200/90">Kỷ niệm 30 năm thành lập · 1997 – 2027</div>
                <h2 class="font-display font-black text-5xl sm:text-7xl lg:text-8xl leading-[1.25] pt-3 f30-shine">FAST 30 NĂM</h2>
                <p class="f30-slogan"><span class="f30-slogan-line"></span><span class="f30-slogan-txt"><b>Dấu Ấn Hành Trình</b><i>–</i><b>Tỏa Sáng Tương Lai</b></span><span class="f30-slogan-line r"></span></p>
            </div>
            <div>
                <div data-reel-cd-label class="text-xs sm:text-sm font-bold uppercase tracking-[0.3em] text-amber-200 mb-2 sm:mb-3">Chương trình sẽ bắt đầu sau</div>
                <div data-reel-cd class="flex items-end justify-center gap-1.5 sm:gap-4 font-display font-black tabular-nums"></div>
            </div>
            <div class="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                <span class="px-3 sm:px-4 py-1 sm:py-1.5 rounded-2xl bg-fast-ink/70 border border-fast-sun/40 text-fast-sun font-display font-extrabold text-sm sm:text-2xl">${people} FASTer</span>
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
            ${i ? '<span class="text-3xl sm:text-6xl lg:text-7xl text-fast-sun/60 pb-5 sm:pb-8">:</span>' : ''}
            <div class="flex flex-col items-center">
                <span class="px-2 sm:px-5 py-0.5 sm:py-2 rounded-2xl sm:rounded-3xl bg-fast-ink/75 border border-fast-sun/40 text-4xl sm:text-7xl lg:text-8xl ${l === 'Giây' ? 'text-[#FF8A5B]' : 'text-white'}">${String(v).padStart(2, '0')}</span>
                <span class="mt-1 sm:mt-2 text-xs sm:text-sm uppercase tracking-widest text-teal-100 font-bold">${l}</span>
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
