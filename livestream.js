// ==================== PHÁT TRỰC TIẾP TRẬN ĐẤU (YouTube / Facebook) ====================
// Video KHÔNG đi qua Firebase: BTC phát lên YouTube Live (khuyên dùng chế độ "Không công khai")
// hoặc Facebook Live, rồi dán link vào trận -> web nhúng trình phát.
// Dữ liệu: f30nSportTournaments/{môn}/matches/{chỉ số}/streamUrl (chỉ BTC ghi được - xem Rules).
// Hướng dẫn vận hành: docs/HUONG-DAN-PHAT-TRUC-TIEP.md

const STREAM_URL_MAX = 300;

// Trả về { kind, embed, open } nếu link hợp lệ, ngược lại null.
// Chỉ nhận YouTube và Facebook để không nhúng trang lạ vào web.
function parseStreamUrl(raw) {
    let url;
    try { url = new URL(String(raw || '').trim()); } catch (_) { return null; }
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.replace(/^(www\.|m\.)/, '');

    if (host === 'youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') {
        let id = '';
        if (host === 'youtu.be') {
            id = url.pathname.slice(1).split('/')[0];
        } else if (url.pathname === '/watch') {
            id = url.searchParams.get('v') || '';
        } else {
            const m = url.pathname.match(/^\/(?:live|embed|shorts)\/([^/?#]+)/);
            if (m) id = m[1];
        }
        if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
        return {
            kind: 'YouTube',
            embed: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`,
            open: `https://www.youtube.com/watch?v=${id}`
        };
    }

    if (host === 'facebook.com') {
        if (!/\/videos?\/|\/watch|\/live/.test(url.pathname + url.search)) return null;
        const href = 'https://www.facebook.com' + url.pathname + (url.searchParams.get('v') ? `?v=${encodeURIComponent(url.searchParams.get('v'))}` : '');
        return {
            kind: 'Facebook',
            embed: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(href)}&show_text=false&autoplay=true&allowfullscreen=true`,
            open: href
        };
    }
    return null;
}

function findSportMatchIndex(matchId) {
    const st = sportTournamentsData[activeSportTourney];
    return st ? st.matches.findIndex(x => x.id === matchId) : -1;
}

// Nút hiển thị trong thẻ trận (gọi từ renderSportTournamentView)
function buildStreamButtonsHtml(m, finished) {
    const hasStream = Boolean(parseStreamUrl(m.streamUrl));
    const watchBtn = hasStream
        ? `<button type="button" onclick="openStreamViewer(${jsArg(m.id)})" class="stream-watch-btn ${finished ? 'is-replay' : ''}">
                <span class="stream-watch-icon" aria-hidden="true"></span>${finished ? 'Xem lại' : 'Xem trực tiếp'}
           </button>`
        : '';
    const adminBtn = isAdminLoggedIn
        ? `<button type="button" onclick="editMatchStreamUrl(${jsArg(m.id)})" title="Gắn / đổi link phát trực tiếp"
                   class="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold">🎥 ${hasStream ? 'Đổi link' : 'Gắn link live'}</button>
           <button type="button" onclick="copyScoreboardOverlayLink(${jsArg(m.id)})" title="Chép link bảng tỉ số để chèn lên video (OBS)"
                   class="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold">📺 Bảng tỉ số OBS</button>`
        : '';
    if (!watchBtn && !adminBtn) return '';
    return `<div class="flex flex-wrap items-center justify-center gap-2">${watchBtn}${adminBtn}</div>`;
}

// BTC gắn / đổi / gỡ link (chỉ ghi đúng trường streamUrl để không đè điểm trọng tài đang nhập)
async function editMatchStreamUrl(matchId) {
    if (!isAdminLoggedIn) {
        requireAdminAuth('gắn link phát trực tiếp');
        return;
    }
    const idx = findSportMatchIndex(matchId);
    if (idx < 0) return;
    const m = sportTournamentsData[activeSportTourney].matches[idx];
    const input = prompt(
        `Dán link YouTube Live hoặc Facebook Live cho trận ${m.id}.\n` +
        'Ví dụ: https://youtube.com/live/xxxxxxxxxxx\n' +
        'Để trống rồi bấm OK để GỠ link.',
        m.streamUrl || ''
    );
    if (input === null) return;
    const clean = input.trim();
    if (clean && (clean.length > STREAM_URL_MAX || !parseStreamUrl(clean))) {
        alert('Link không hợp lệ. Chỉ nhận link https của YouTube (youtube.com/live/…, youtube.com/watch?v=…, youtu.be/…) hoặc video Facebook (facebook.com/…/videos/…).');
        return;
    }
    try {
        const ref = db.ref(`f30nSportTournaments/${activeSportTourney}/matches/${idx}/streamUrl`);
        await withDbOnline(() => (clean ? ref.set(clean) : ref.remove()));
        m.streamUrl = clean || undefined;
        renderSportTournamentView();
        showToast(clean ? `Đã gắn link phát trực tiếp cho ${m.id}.` : `Đã gỡ link phát trực tiếp của ${m.id}.`);
    } catch (e) {
        console.warn('[Live] Không lưu được link:', e?.code || e);
        showToast('⚠️ Không lưu được link. Hãy đăng nhập lại tài khoản BTC và kiểm tra mạng.');
    }
}

// ---------- Bảng tỉ số chèn lên video (bang-ti-so.html, dùng trong OBS) ----------
// Link theo SÂN (không theo trận): người quay đặt 1 lần, bảng tự chuyển sang trận đang LIVE trên sân đó.
function buildScoreboardOverlayUrl(matchId) {
    const idx = findSportMatchIndex(matchId);
    if (idx < 0) return '';
    const m = sportTournamentsData[activeSportTourney].matches[idx];
    const parts = String(m.round || '').split(' · ');
    // Lượt BTC thêm tay ('Lượt 9') không ghi sân -> ghim theo mã trận
    const court = parts.length < 2 ? '' : parts[parts.length - 1].replace(/\s*\(\d{1,2}:\d{2}\)\s*$/, '').trim();
    const slug = { 'Pickleball': 'pickleball', 'Bóng đá': 'bong-da', 'Cầu lông': 'cau-long' }[activeSportTourney] || activeSportTourney;
    const url = new URL('bang-ti-so.html', location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('mon', slug);
    if (court) url.searchParams.set('san', court);
    else url.searchParams.set('tran', m.id);
    return url.toString();
}

async function copyScoreboardOverlayLink(matchId) {
    const link = buildScoreboardOverlayUrl(matchId);
    if (!link) return;
    try {
        await navigator.clipboard.writeText(link);
        showToast('Đã chép link bảng tỉ số. Dán vào OBS: Nguồn ➜ Browser ➜ URL.');
    } catch (_) {
        prompt('Chép link bảng tỉ số (dán vào OBS ➜ Browser ➜ URL):', link);
    }
}

// ---------- Cửa sổ xem video ----------
let streamViewerMatchId = null;

function ensureStreamViewer() {
    let modal = document.getElementById('stream-viewer-modal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'stream-viewer-modal';
    modal.className = 'stream-modal hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'stream-viewer-title');
    modal.innerHTML = `
        <div class="stream-modal-backdrop" onclick="closeStreamViewer()"></div>
        <div class="stream-modal-panel">
            <div class="stream-modal-head">
                <div class="min-w-0">
                    <div id="stream-viewer-badge"></div>
                    <h3 id="stream-viewer-title" class="font-display font-extrabold text-white text-base sm:text-lg truncate"></h3>
                </div>
                <button type="button" onclick="closeStreamViewer()" class="stream-modal-close" aria-label="Đóng">✕</button>
            </div>
            <div class="stream-frame-wrap" id="stream-viewer-frame"></div>
            <div class="stream-modal-foot">
                <span id="stream-viewer-score" class="font-mono font-black text-white text-lg"></span>
                <a id="stream-viewer-open" href="#" target="_blank" rel="noopener noreferrer" class="text-xs font-bold text-amber-200 underline underline-offset-4">Mở bằng ứng dụng ↗</a>
            </div>
        </div>`;
    document.body.appendChild(modal);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeStreamViewer();
    });
    return modal;
}

function openStreamViewer(matchId) {
    const idx = findSportMatchIndex(matchId);
    if (idx < 0) return;
    const m = sportTournamentsData[activeSportTourney].matches[idx];
    const info = parseStreamUrl(m.streamUrl);
    if (!info) { showToast('Trận này chưa có link phát trực tiếp.'); return; }

    const modal = ensureStreamViewer();
    streamViewerMatchId = matchId;
    const frameWrap = document.getElementById('stream-viewer-frame');
    frameWrap.innerHTML = '';
    const iframe = document.createElement('iframe');
    iframe.src = info.embed;
    iframe.title = `Phát trực tiếp ${m.id}`;
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    frameWrap.appendChild(iframe);
    document.getElementById('stream-viewer-open').href = info.open;
    document.getElementById('stream-viewer-open').textContent = `Mở bằng ứng dụng ${info.kind} ↗`;
    refreshStreamViewerInfo();
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

// Cập nhật tỷ số/trạng thái trên cửa sổ xem (gọi lại mỗi khi dữ liệu giải thay đổi)
function refreshStreamViewerInfo() {
    if (!streamViewerMatchId) return;
    const st = sportTournamentsData[activeSportTourney];
    const m = st?.matches.find(x => x.id === streamViewerMatchId);
    if (!m) return;
    const cfg = getSportCfg(activeSportTourney);
    const finished = isSportMatchFinished(cfg, m);
    const tA = st.teams[m.teamA]?.name || m.teamA;
    const tB = st.teams[m.teamB]?.name || m.teamB;
    document.getElementById('stream-viewer-title').textContent = `${activeSportTourney} · ${m.id} · ${m.round || ''}`;
    document.getElementById('stream-viewer-score').textContent = `${tA}  ${Number(m.scoreA) || 0} – ${Number(m.scoreB) || 0}  ${tB}`;
    document.getElementById('stream-viewer-badge').innerHTML = finished
        ? '<span class="inline-block mb-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-black">✓ ĐÃ KẾT THÚC · XEM LẠI</span>'
        : '<span class="live-blink inline-flex items-center gap-1.5 mb-1 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-xs font-black"><span class="live-dot"></span>LIVE</span>';
}

function closeStreamViewer() {
    const modal = document.getElementById('stream-viewer-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    // Gỡ iframe để dừng hẳn video và âm thanh
    const frameWrap = document.getElementById('stream-viewer-frame');
    if (frameWrap) frameWrap.innerHTML = '';
    streamViewerMatchId = null;
    document.body.style.overflow = '';
}
