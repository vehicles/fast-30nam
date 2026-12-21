// ==================== BẢNG TỈ SỐ CHÈN LÊN VIDEO PHÁT TRỰC TIẾP (OBS) ====================
// Trang bang-ti-so.html: nền trong suốt, chỉ ĐỌC f30nSportTournaments/{môn} (Rules cho đọc công khai),
// tự đổi tỉ số ngay khi trọng tài bấm điểm trên web F30N. Không cần đăng nhập, không ghi gì.
//
// Tham số trên link:
//   mon   = pickleball | bong-da | cau-long (hoặc đúng tên môn: Pickleball, Bóng đá, Cầu lông)   [bắt buộc]
//   san   = tên sân như trên lịch, ví dụ "Sân 1", "Sân Cầu lông 1", "Sân bóng FLC"
//           -> tự hiện trận đang LIVE trên sân đó; hết trận giữ tỉ số chung cuộc 3 phút rồi chuyển trận kế tiếp
//   tran  = mã trận cố định, ví dụ PB-M1 (bỏ qua san)
//   vitri = tl (trên trái, mặc định) | tr | tc | bl | br | bc
//   co    = phóng to/thu nhỏ, 0.5 – 3 (mặc định 1)
// Hướng dẫn: docs/HUONG-DAN-PHAT-TRUC-TIEP.md, mục 3.1.

// Đổi bằng tools/build-env.js (giống APP_ENV trong app-fixed.js)
const OVERLAY_ENV = 'prod';
const OVERLAY_FIREBASE = {
    demo: {
        apiKey: "AIzaSyBIQh4ICQhR2UMwdl3JzEQ0ufjUt9zvr-E",
        projectId: "fast-30nam-demo",
        databaseURL: "https://fast-30nam-demo-default-rtdb.asia-southeast1.firebasedatabase.app"
    },
    prod: {
        apiKey: "AIzaSyDUXz9T2XINIr6qOjByydHybTa6beAp6VQ",
        projectId: "f30n-d8bbb",
        databaseURL: "https://f30n-d8bbb-default-rtdb.asia-southeast1.firebasedatabase.app"
    }
};

const SB_SPORTS = {
    'pickleball': 'Pickleball',
    'bong-da': 'Bóng đá', 'bongda': 'Bóng đá', 'bóng đá': 'Bóng đá',
    'cau-long': 'Cầu lông', 'caulong': 'Cầu lông', 'cầu lông': 'Cầu lông'
};

// Tên đội mặc định (giống createDefaultSportState trong app-fixed.js), dùng khi BTC chưa đổi tên
const SB_TEAM_NAMES = { FHN: 'FAST Hà Nội', FDN: 'FAST Đà Nẵng', FSG: 'FAST Sài Gòn' };

// Lịch mặc định (giống SPORT_DISCIPLINE_CONFIG.defaultMatches): khi trọng tài mới chỉ ghi điểm theo chỉ số trận
const SB_DEFAULT_MATCHES = {
    'Pickleball': [
        ['PB-M1', 'Lượt 1 · Sân 1 (08:00)', 'FHN', 'FDN'],
        ['PB-M2', 'Lượt 2 · Sân 1 (09:05)', 'FDN', 'FSG'],
        ['PB-M3', 'Lượt 3 · Sân 1 (10:15)', 'FSG', 'FHN']
    ],
    'Bóng đá': [
        ['BD-M1', 'Trận 1 · Sân bóng FLC (07:30)', 'FHN', 'FDN'],
        ['BD-M2', 'Trận 2 · Sân bóng FLC (08:45)', 'FDN', 'FSG'],
        ['BD-M3', 'Trận 3 · Sân bóng FLC (10:00)', 'FSG', 'FHN']
    ],
    'Cầu lông': [
        ['CL-M1', 'Lượt 1 · Sân Cầu lông 1 (08:00)', 'FHN', 'FDN'],
        ['CL-M2', 'Lượt 2 · Sân Cầu lông 1 (08:40)', 'FDN', 'FSG'],
        ['CL-M3', 'Lượt 3 · Sân Cầu lông 1 (09:20)', 'FSG', 'FHN']
    ]
};

const SB_KEEP_FINISHED_MS = 3 * 60 * 1000;

const sbParams = new URLSearchParams(location.search);
const sbNorm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
const sbSport = SB_SPORTS[sbNorm(sbParams.get('mon'))] || null;
const sbCourt = sbNorm(sbParams.get('san'));
const sbFixedId = String(sbParams.get('tran') || '').trim().toUpperCase();

const sbEl = (id) => document.getElementById(id);
const sbRoot = sbEl('sb');

(function applyLayout() {
    const pos = ['tl', 'tr', 'tc', 'bl', 'br', 'bc'].includes(sbParams.get('vitri')) ? sbParams.get('vitri') : 'tl';
    sbRoot.classList.remove('pos-tl');
    sbRoot.classList.add('pos-' + pos);
    const scale = parseFloat(sbParams.get('co'));
    if (scale >= 0.5 && scale <= 3) document.documentElement.style.setProperty('--sb-scale', String(scale));
})();

function sbShowHint(html) {
    sbRoot.classList.remove('is-empty');
    sbRoot.classList.add('is-hint');
    sbEl('sb-hint').innerHTML = html;
}

// "Lượt 1 · Đôi nam · Sân 2 (08:40)" -> "sân 2"
function sbCourtOf(round) {
    const parts = String(round || '').split(' · ');
    return sbNorm(parts[parts.length - 1].replace(/\s*\(\d{1,2}:\d{2}\)\s*$/, ''));
}

// Bỏ giờ dự kiến cho gọn: "Lượt 1 · Sân 1 (08:00)" -> "Lượt 1 · Sân 1"
const sbRoundLabel = (round) => String(round || '').replace(/\s*\(\d{1,2}:\d{2}\)\s*$/, '');

// Giống quy ước trên web: trọng tài bấm điểm -> isLive; chạm điểm kết thúc -> isLive=false (bóng đá dùng finished)
function sbIsDone(m) {
    const total = (Number(m.scoreA) || 0) + (Number(m.scoreB) || 0);
    return m.finished === true || (!m.isLive && total > 0);
}

function sbMatchList(node) {
    const raw = node && node.matches;
    const arr = [];
    if (Array.isArray(raw)) raw.forEach((m, i) => { if (m) arr[i] = m; });
    else if (raw && typeof raw === 'object') Object.keys(raw).forEach(k => { const i = parseInt(k, 10); if (!isNaN(i) && raw[k]) arr[i] = raw[k]; });
    // Đã có thể thức BTC tạo -> không trộn lịch mặc định (giống mergeRemoteMatches)
    const defs = node && node.fmt ? [] : (SB_DEFAULT_MATCHES[sbSport] || []).map(d => ({ id: d[0], round: d[1], teamA: d[2], teamB: d[3] }));
    const out = [];
    for (let i = 0; i < Math.max(defs.length, arr.length); i++) {
        const m = { ...(defs[i] || {}), ...(arr[i] || {}) };
        if (m.id && m.teamA && m.teamB) out.push(m);
    }
    return out;
}

const sbDoneSeenAt = {};   // mã trận -> lúc trang này thấy trận kết thúc
let sbShownId = null;

function sbPick(list) {
    if (sbFixedId) return list.find(m => String(m.id).toUpperCase() === sbFixedId) || null;
    const pool = sbCourt ? list.filter(m => sbCourtOf(m.round) === sbCourt) : list;
    if (!pool.length) return null;
    const now = Date.now();
    pool.forEach(m => { if (sbIsDone(m)) { if (!sbDoneSeenAt[m.id]) sbDoneSeenAt[m.id] = now; } else delete sbDoneSeenAt[m.id]; });

    const live = pool.find(m => m.isLive && !sbIsDone(m));
    if (live) return live;
    const prev = pool.find(m => m.id === sbShownId);
    if (prev && sbIsDone(prev) && now - sbDoneSeenAt[prev.id] < SB_KEEP_FINISHED_MS) return prev;
    return pool.find(m => !sbIsDone(m)) || pool[pool.length - 1];
}

function sbTeamName(node, code) {
    const name = String(node?.teams?.[code]?.name || '');
    const short = name.includes(' · ') ? name.split(' · ').slice(1).join(' · ') : name.replace(/^Đội\s+/i, '');
    return short || SB_TEAM_NAMES[code] || '';
}

function sbSetScore(id, val) {
    const el = sbEl(id);
    const txt = String(Number(val) || 0);
    if (el.textContent === txt) return;
    const changed = el.dataset.ready === '1';
    el.textContent = txt;
    el.dataset.ready = '1';
    if (changed) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
}

let sbLastNode = null;
let sbLoaded = false;

function sbRender() {
    const node = sbLastNode;
    const m = sbPick(sbMatchList(node));
    if (!m) {
        const where = sbFixedId ? `trận <code>${sbFixedId.replace(/[<>&"]/g, '')}</code>` : (sbCourt ? `sân <code>${sbParams.get('san').replace(/[<>&"]/g, '')}</code>` : 'môn này');
        sbShowHint(`Bảng tỉ số F30N: chưa tìm thấy ${where} trong lịch ${sbSport}. Kiểm tra lại tham số trên link (xem hướng dẫn mục 3.1).`);
        return;
    }
    if (m.id !== sbShownId) {
        // Đổi trận: không nháy hiệu ứng tăng điểm
        sbEl('sb-score-a').dataset.ready = '0';
        sbEl('sb-score-b').dataset.ready = '0';
        sbShownId = m.id;
    }
    sbRoot.classList.remove('is-empty', 'is-hint');
    sbEl('sb-round').textContent = `${sbSport} · ${sbRoundLabel(m.round)}`;
    sbEl('sb-code-a').textContent = m.teamA;
    sbEl('sb-code-b').textContent = m.teamB;
    sbEl('sb-full-a').textContent = sbTeamName(node, m.teamA);
    sbEl('sb-full-b').textContent = sbTeamName(node, m.teamB);
    sbSetScore('sb-score-a', m.scoreA);
    sbSetScore('sb-score-b', m.scoreB);
    const tag = sbEl('sb-tag');
    const done = sbIsDone(m);
    const live = !done && m.isLive;
    tag.className = 'sb-tag ' + (live ? 'live' : (done ? 'done' : 'next'));
    tag.textContent = live ? 'LIVE' : (done ? 'KẾT THÚC' : 'SẮP DIỄN RA');
}

(function start() {
    if (!sbSport) {
        sbShowHint('Bảng tỉ số F30N: thiếu tham số <code>mon</code>. Ví dụ: <code>bang-ti-so.html?mon=pickleball&amp;san=Sân 1</code>');
        return;
    }
    if (typeof firebase === 'undefined') {
        sbShowHint('Bảng tỉ số F30N: không tải được thư viện Firebase. Kiểm tra mạng của máy phát.');
        return;
    }
    const cfg = OVERLAY_FIREBASE[OVERLAY_ENV];
    const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg);
    app.database().ref('f30nSportTournaments/' + sbSport).on('value', (snap) => {
        sbLastNode = snap.val();
        sbLoaded = true;
        sbRender();
    }, (err) => {
        console.warn('[Bảng tỉ số] Không đọc được dữ liệu:', err?.code || err);
        sbShowHint('Bảng tỉ số F30N: không đọc được dữ liệu giải. Kiểm tra mạng của máy phát.');
    });
    // Tự chuyển sang trận kế tiếp khi hết 3 phút giữ tỉ số chung cuộc
    setInterval(() => { if (sbLoaded) sbRender(); }, 15000);
})();
