// ==================== F30N EXTRAS ====================
// Nạp SAU app-fixed.js. Gồm:
//  - Mã QR trên thẻ đại biểu (mở thẻ qua link ?the=MÃ)
//  - Tải thẻ đại biểu thành ảnh PNG (html2canvas nạp khi cần)
//  - Bảng vàng trúng thưởng dạng trình chiếu
//  - Clip trình chiếu: slide bìa (màn chờ) + đồng hồ đếm ngược
//  - Hiệu ứng ảnh đang tải (shimmer + hiện dần)

// ---------- Tiện ích chung ----------
const F30X_HTML2CANVAS = {
    src: 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
    integrity: 'sha384-ZZ1pncU3bQe8y31yfZdMFdSpttDoPmOZg2wguVK9almUodir1PghgT0eY7Mrty8H'
};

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
// html2canvas vẽ lệch chữ trong ô mã (font monospace) và cắt dòng 2 của phần tử .truncate.
// Chỉ sửa trên BẢN SAO dùng để chụp: bỏ cắt chữ, thay ô mã bằng SVG (trình duyệt tự vẽ chữ chuẩn).
function fixBadgeCloneForCapture(doc) {
    const st = doc.createElement('style');
    st.textContent = '.truncate{overflow:visible!important;text-overflow:clip!important}';
    doc.head.appendChild(st);
    doc.querySelectorAll('[data-badge-marker] ~ * span.font-mono').forEach(pill => {
        const r = pill.getBoundingClientRect();
        const cs = doc.defaultView.getComputedStyle(pill);
        const w = Math.ceil(r.width), h = Math.ceil(r.height);
        if (!w || !h) return;
        const ns = 'http://www.w3.org/2000/svg';
        const svg = doc.createElementNS(ns, 'svg');
        svg.setAttribute('width', w);
        svg.setAttribute('height', h);
        svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        svg.style.flexShrink = '0';
        const rect = doc.createElementNS(ns, 'rect');
        rect.setAttribute('width', w);
        rect.setAttribute('height', h);
        rect.setAttribute('rx', h / 2);
        rect.setAttribute('fill', cs.backgroundColor);
        const text = doc.createElementNS(ns, 'text');
        [['x', '50%'], ['y', '50%'], ['dominant-baseline', 'central'], ['text-anchor', 'middle'],
         ['font-family', 'Consolas, Menlo, monospace'], ['font-weight', '800'], ['font-size', cs.fontSize], ['fill', cs.color]]
            .forEach(([k, v]) => text.setAttribute(k, v));
        text.textContent = pill.textContent.trim();
        svg.append(rect, text);
        pill.replaceWith(svg);
    });
}

async function downloadBadgeCard(btn) {
    // Thẻ = phần tử tổ tiên gần nhất có con trực tiếp [data-badge-marker]
    let card = btn?.parentElement || null;
    while (card && !card.querySelector(':scope > [data-badge-marker]')) card = card.parentElement;
    if (!card) return;
    const oldText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ Đang tạo ảnh…';
    try {
        await f30xLoadScript(F30X_HTML2CANVAS);
        // Chờ ảnh đại diện trong thẻ tải xong
        await Promise.all([...card.querySelectorAll('img')].map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));
        const canvas = await html2canvas(card, {
            backgroundColor: null,
            scale: Math.min(3, Math.max(2, window.devicePixelRatio || 1)),
            useCORS: true,
            logging: false,
            ignoreElements: el => el.hasAttribute && el.hasAttribute('data-no-capture'),
            onclone: fixBadgeCloneForCapture
        });
        const code = card.querySelector(':scope > [data-badge-marker]')?.getAttribute('data-badge-marker') || 'FAST30';
        const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
        if (!blob) throw new Error('Trình duyệt không xuất được ảnh');
        const fileName = `The-dai-bieu-${code}.png`;
        if (isMobileDevice()) {
            // Điện thoại: KHÔNG gọi share/tải ngay (trình duyệt chặn vì đã quá thời gian của lần bấm,
            // trình duyệt trong Zalo/Facebook còn chặn tải file) -> hiện ảnh để nhấn giữ lưu hoặc bấm Chia sẻ.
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
        btn.textContent = oldText;
    }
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
