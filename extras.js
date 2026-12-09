// ==================== F30N EXTRAS ====================
// Nạp SAU app-fixed.js. Gồm:
//  - Mã QR trên thẻ đại biểu (mở thẻ qua link ?the=MÃ)
//  - Tải thẻ đại biểu thành ảnh PNG (html2canvas nạp khi cần)
//  - Bảng vàng trúng thưởng dạng trình chiếu
//  - Màn chờ trước giờ khai mạc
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
        const file = new File([blob], fileName, { type: 'image/png' });
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        if (isMobile && navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: 'Thẻ đại biểu FAST 30 Năm' }).catch(() => {});
        } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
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

// ---------- 4. Màn chờ trước giờ khai mạc ----------
const PRESHOW_TARGET_KEY = 'f30-preshow-target';
let preshowFx = null;
let preshowTimer = null;
let preshowTickerTimer = null;
let preshowTickerIndex = 0;
let preshowCelebrated = false;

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

function isPreshowOpen() { return f30xIsOpen('preshow-modal'); }

function ensurePreshowModal() {
    let modal = document.getElementById('preshow-modal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'preshow-modal';
    modal.className = 'fixed inset-0 z-[70] hidden text-white overflow-hidden select-none';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.style.background = 'radial-gradient(circle at 18% 15%, rgba(253,224,71,0.18), transparent 42%), radial-gradient(circle at 85% 80%, rgba(255,107,53,0.2), transparent 45%), linear-gradient(135deg, #002B2D 0%, #00585B 52%, #003638 100%)';
    modal.innerHTML = `
        <canvas id="preshow-canvas" class="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true"></canvas>

        <div class="group fixed top-0 inset-x-0 z-30 pt-2 px-3 pb-6">
            <div class="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 bg-[#00282A]/90 border border-[#E5C158]/35 rounded-2xl px-3 py-2 backdrop-blur-md shadow-xl transition-all duration-300 opacity-0 -translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-within:opacity-100 focus-within:translate-y-0">
                <label class="flex items-center gap-2 text-xs font-bold text-amber-200">
                    Giờ bắt đầu
                    <input id="preshow-target-input" type="datetime-local" onchange="setPreshowTarget(this.value)" class="px-2 py-1 rounded-lg bg-white/10 border border-white/25 text-white text-xs [color-scheme:dark]">
                </label>
                <div class="flex items-center gap-1.5">
                    <button type="button" onclick="resetPreshowTarget()" class="px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold">Mặc định</button>
                    <button type="button" onclick="togglePreshowFullscreen()" class="px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold">⛶ Toàn màn hình</button>
                    <button type="button" onclick="closePreshow()" class="w-8 h-8 rounded-xl bg-white/15 hover:bg-[#FF6B35] text-lg leading-none" aria-label="Đóng">×</button>
                </div>
            </div>
        </div>

        <button type="button" onclick="toggleReelMusic()" class="slide-sound-btn fixed right-4 bottom-5 z-40 inline-flex items-center gap-2 pl-3 pr-4 py-2.5 rounded-full bg-[#00282A]/85 border border-[#FDE047]/50 text-[#FDE047] shadow-xl backdrop-blur-md hover:bg-[#00282A] transition" title="Bật/tắt âm thanh (phím M)" aria-label="Bật/tắt âm thanh" aria-pressed="true">
            <span class="snd-on inline-flex text-lg leading-none">🔊</span>
            <span class="snd-off hidden inline-flex text-lg leading-none">🔇</span>
            <span class="snd-hint text-xs font-bold">Âm thanh: Bật</span>
        </button>

        <div class="relative h-full flex flex-col items-center justify-center text-center px-4 gap-5 sm:gap-8">
            <div class="f30-enter">
                <div class="text-xs sm:text-base font-extrabold uppercase tracking-[0.35em] text-amber-200/90">Kỷ niệm 30 năm thành lập · 1997 – 2027</div>
                <h1 class="font-display font-black text-5xl sm:text-8xl lg:text-9xl leading-[1.15] pt-2 mt-1 f30-shine">FAST 30 NĂM</h1>
                <p class="mt-3 text-base sm:text-2xl text-teal-100 font-semibold">Dấu Ấn Hành Trình – Tỏa Sáng Tương Lai</p>
            </div>

            <div id="preshow-countdown" class="f30-enter" style="animation-delay:.25s">
                <div id="preshow-cd-label" class="text-xs sm:text-sm font-bold uppercase tracking-[0.3em] text-amber-200 mb-3">Chương trình sẽ bắt đầu sau</div>
                <div id="preshow-cd" class="flex items-end justify-center gap-2 sm:gap-4 font-display font-black tabular-nums"></div>
            </div>

            <div class="f30-enter flex flex-wrap items-center justify-center gap-2 sm:gap-3" style="animation-delay:.45s">
                <span id="preshow-stat-people" class="px-4 py-1.5 rounded-2xl bg-[#00282A]/70 border border-[#FDE047]/40 text-[#FDE047] font-display font-extrabold text-base sm:text-2xl"></span>
                <span id="preshow-stat-rel" class="px-4 py-1.5 rounded-2xl bg-white/10 border border-white/20 font-semibold text-sm sm:text-xl"></span>
                <span class="px-4 py-1.5 rounded-2xl bg-white/10 border border-white/20 font-semibold text-sm sm:text-xl">3 miền · FHN · FDN · FSG</span>
            </div>

            <div class="h-16 sm:h-20 flex items-center justify-center">
                <div id="preshow-ticker" class="text-lg sm:text-3xl font-semibold text-white/95"></div>
            </div>
        </div>`;
    document.body.appendChild(modal);
    return modal;
}

function renderPreshowTick() {
    const cdEl = document.getElementById('preshow-cd');
    const labelEl = document.getElementById('preshow-cd-label');
    if (!cdEl) return;
    const diff = getPreshowTarget().getTime() - Date.now();
    if (diff <= 0) {
        if (labelEl) labelEl.textContent = 'Xin mời quý vị ổn định chỗ ngồi';
        cdEl.innerHTML = `<span class="text-4xl sm:text-7xl f30-shine f30-pulse">🎉 Chương trình bắt đầu!</span>`;
        if (!preshowCelebrated) { preshowCelebrated = true; window.F30Fx?.celebrate('grand'); }
        return;
    }
    preshowCelebrated = false;
    if (labelEl) labelEl.textContent = 'Chương trình sẽ bắt đầu sau';
    const s = Math.floor(diff / 1000);
    const parts = [];
    const days = Math.floor(s / 86400);
    if (days > 0) parts.push([days, 'Ngày']);
    parts.push([Math.floor((s % 86400) / 3600), 'Giờ'], [Math.floor((s % 3600) / 60), 'Phút'], [s % 60, 'Giây']);
    cdEl.innerHTML = parts.map(([v, l], i) => `
        ${i ? '<span class="text-4xl sm:text-7xl lg:text-8xl text-[#FDE047]/60 pb-6 sm:pb-9">:</span>' : ''}
        <div class="flex flex-col items-center">
            <span class="min-w-[2ch] px-3 sm:px-5 py-1 sm:py-2 rounded-2xl sm:rounded-3xl bg-[#00282A]/75 border border-[#FDE047]/40 text-5xl sm:text-8xl lg:text-9xl ${l === 'Giây' ? 'text-[#FF8A5B]' : 'text-white'}">${String(v).padStart(2, '0')}</span>
            <span class="mt-2 text-[11px] sm:text-sm uppercase tracking-widest text-teal-100 font-bold">${l}</span>
        </div>`).join('');
}

function renderPreshowStats() {
    const people = allDelegatesData.length;
    const rel = allDelegatesData.reduce((s, d) => s + (getRelativesCount(d) || 0), 0);
    const a = document.getElementById('preshow-stat-people');
    const b = document.getElementById('preshow-stat-rel');
    if (a) a.textContent = `${people} FASTer`;
    if (b) { b.textContent = rel ? `cùng ${rel} người thân` : ''; b.classList.toggle('hidden', !rel); }
}

function nextPreshowTicker() {
    const el = document.getElementById('preshow-ticker');
    if (!el || !allDelegatesData.length) return;
    preshowTickerIndex = (preshowTickerIndex + 1 + Math.floor(Math.random() * 7)) % allDelegatesData.length;
    const d = allDelegatesData[preshowTickerIndex];
    el.innerHTML = `<span class="f30-enter inline-block">✨ Chào mừng <strong class="text-[#FDE047]">${escapeHTML(d.name || '')}</strong> <span class="text-teal-100/90">· ${escapeHTML(getMemberBranch(d))}</span></span>`;
}

function setPreshowTarget(value) {
    const d = new Date(value);
    if (isNaN(d)) return;
    try { localStorage.setItem(PRESHOW_TARGET_KEY, d.toISOString()); } catch (_) {}
    preshowCelebrated = false;
    renderPreshowTick();
}

function resetPreshowTarget() {
    try { localStorage.removeItem(PRESHOW_TARGET_KEY); } catch (_) {}
    const input = document.getElementById('preshow-target-input');
    if (input) input.value = toLocalInputValue(eventTargetDate);
    preshowCelebrated = false;
    renderPreshowTick();
}

function openPreshow() {
    const modal = ensurePreshowModal();
    const input = document.getElementById('preshow-target-input');
    if (input) input.value = toLocalInputValue(getPreshowTarget());
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    if (!preshowFx && window.F30Fx) preshowFx = F30Fx.ambient('preshow-canvas', { palette: 'gala', every: [1600, 3400] });
    preshowFx?.start();
    preshowCelebrated = getPreshowTarget().getTime() <= Date.now();   // không bắn pháo nếu mở khi đã qua giờ
    renderPreshowTick();
    renderPreshowStats();
    nextPreshowTicker();
    clearInterval(preshowTimer);
    clearInterval(preshowTickerTimer);
    preshowTimer = setInterval(renderPreshowTick, 1000);
    preshowTickerTimer = setInterval(() => { nextPreshowTicker(); renderPreshowStats(); }, 3500);
    if (typeof startHonorMusic === 'function') startHonorMusic();
    if (typeof updateSlideSoundButtons === 'function') updateSlideSoundButtons();
}

function closePreshow() {
    clearInterval(preshowTimer);
    clearInterval(preshowTickerTimer);
    preshowFx?.stop();
    if (typeof stopReelMusic === 'function') stopReelMusic();
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    document.getElementById('preshow-modal')?.classList.add('hidden');
    document.body.style.overflow = '';
}

function togglePreshowFullscreen() {
    const el = document.getElementById('preshow-modal');
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else el.requestFullscreen?.().catch(() => {});
}

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (isPreshowOpen()) closePreshow();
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
