if (typeof lucide !== 'undefined') {
    lucide.createIcons();
}

// ==================== 1. CẤU HÌNH FIREBASE & AUTH (GÓI FREE - KHÔNG DÙNG STORAGE) ====================
// MÔI TRƯỜNG: 'demo' = bản thử nghiệm (dữ liệu giả, project fast-30nam-demo) · 'prod' = bản chạy thật (project f30n-d8bbb).
// Đổi bằng tools/build-env.js (node tools/build-env.js demo|prod) hoặc sửa tay dòng dưới.
// Hai môi trường dùng HAI Firebase project khác nhau để dữ liệu demo không lẫn vào dữ liệu thật.
const APP_ENV = 'prod';
const FIREBASE_CONFIGS = {
    // Bản DEMO (dữ liệu giả): project riêng fast-30nam-demo
    demo: {
        apiKey: "AIzaSyBIQh4ICQhR2UMwdl3JzEQ0ufjUt9zvr-E",
        authDomain: "fast-30nam-demo.firebaseapp.com",
        projectId: "fast-30nam-demo",
        // Realtime Database của project demo (tạo ở Console > Build > Realtime Database).
        // Nếu khác region, chép đúng URL hiển thị trên trang Data của Console.
        databaseURL: "https://fast-30nam-demo-default-rtdb.asia-southeast1.firebasedatabase.app",
        storageBucket: "fast-30nam-demo.firebasestorage.app",
        messagingSenderId: "109321306378",
        appId: "1:109321306378:web:2457478b81d426ccb73af3",
        measurementId: "G-G1C80V8YLX"
    },
    // Bản THẬT: project f30n-d8bbb (hiện đang chứa dữ liệu thử, cần dọn sạch trước khi mở đăng ký thật)
    prod: {
        apiKey: "AIzaSyDUXz9T2XINIr6qOjByydHybTa6beAp6VQ",
        authDomain: "f30n-d8bbb.firebaseapp.com",
        projectId: "f30n-d8bbb",
        databaseURL: "https://f30n-d8bbb-default-rtdb.asia-southeast1.firebasedatabase.app",
        storageBucket: "f30n-d8bbb.firebasestorage.app",
        messagingSenderId: "621913206924",
        appId: "1:621913206924:web:2693c873d3c41607988ba9",
        measurementId: "G-2MMY8X3CPX"
    }
};
// Link biểu mẫu góp ý hiển thị trên bản demo (Google Form / MS Forms). Để trống = ẩn nút "Góp ý".
const FEEDBACK_FORM_URL = '';

const firebaseConfig = FIREBASE_CONFIGS[APP_ENV];
const IS_DEMO_ENV = APP_ENV === 'demo';
const FIREBASE_CONFIG_READY = !Object.values(firebaseConfig).some(v => String(v).includes('REPLACE'));
if (!FIREBASE_CONFIG_READY) {
    console.error('[F30N] Chưa điền cấu hình Firebase cho môi trường "' + APP_ENV + '" (FIREBASE_CONFIGS). Web sẽ không kết nối được dữ liệu.');
}

// Dải nhắc "BẢN DEMO" để không ai nhập thông tin thật vào bản thử nghiệm
(function showEnvBanner() {
    const mount = () => {
        if (!document.body || document.getElementById('f30n-env-banner')) return;
        const bar = document.createElement('div');
        bar.id = 'f30n-env-banner';
        bar.setAttribute('role', 'status');
        bar.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:45;max-width:calc(100vw - 16px);display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 10px;border-radius:12px;font:600 12px/1.3 system-ui,sans-serif;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.25);';
        if (!FIREBASE_CONFIG_READY) {
            bar.style.background = '#be123c';
            bar.textContent = '⚠️ Chưa cấu hình Firebase cho môi trường "' + APP_ENV + '".';
        } else if (IS_DEMO_ENV) {
            bar.style.background = '#b45309';
            const msg = document.createElement('span');
            msg.textContent = '🧪 BẢN DEMO – dữ liệu thử nghiệm, vui lòng KHÔNG nhập thông tin thật.';
            bar.appendChild(msg);
            if (FEEDBACK_FORM_URL) {
                const a = document.createElement('a');
                a.href = FEEDBACK_FORM_URL; a.target = '_blank'; a.rel = 'noopener noreferrer';
                a.textContent = 'Góp ý →';
                a.style.cssText = 'color:var(--th-fde047,#fde047);text-decoration:underline;';
                bar.appendChild(a);
            }
        } else { return; }
        document.body.appendChild(bar);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// ==================== 1b. FIREBASE APP CHECK (reCAPTCHA v3) ====================
// Hiện CHƯA Enforce: App Check chạy ngầm trên web thật để thống kê. Khi bị spam -> bật Enforce trên Console.
// Trên localhost / file:// App Check được TẮT để chạy thử không cần debug token.
// Nếu sau này đã Enforce mà vẫn muốn chạy thử ở localhost: mở http://localhost:5500/?appcheck=1
// (console in ra "App Check debug token" -> thêm vào Console > App Check > Apps > Manage debug tokens).
// Site key lấy tại: Firebase Console > App Check > Apps > (Web app) > reCAPTCHA v3
// (tạo key tại https://www.google.com/recaptcha/admin, loại "Score based (v3)",
//  khai báo đúng các domain chạy web). Site key là khóa CÔNG KHAI, được phép để ở client;
//  tuyệt đối KHÔNG đặt "secret key" vào file này.
const RECAPTCHA_V3_SITE_KEY = '6LeM_EIuAAAAADCMahEfdekoawXGzX8LjhZb1pvz';
// ĐANG TẮT (sự kiện nội bộ, cấu hình Console chưa khớp -> lỗi 400). Muốn bật lại: đặt true
// và thêm lại thẻ <script firebase-app-check-compat.js> trong index.html / source-fixed.html.
const APP_CHECK_ENABLED = false;

const IS_LOCAL_DEV = ['localhost', '127.0.0.1'].includes(location.hostname);
const FORCE_APPCHECK_LOCAL = /[?&]appcheck=1\b/.test(location.search);
if (location.protocol === 'file:') {
    console.error('[F30N] Đang mở trang bằng file:// — Firebase, reCAPTCHA và App Check KHÔNG chạy được. ' +
        'Hãy chạy "node tools/serve.js" trong thư mục dự án rồi mở http://localhost:5500/');
}
if (IS_LOCAL_DEV && FORCE_APPCHECK_LOCAL) {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}

try {
    if (!APP_CHECK_ENABLED) {
        // Tắt App Check: không làm gì
    } else if ((IS_LOCAL_DEV && !FORCE_APPCHECK_LOCAL) || location.protocol === 'file:') {
        console.info('[App Check] Bỏ qua khi chạy thử trên máy (thêm ?appcheck=1 để bật với debug token).');
    } else if (!RECAPTCHA_V3_SITE_KEY || RECAPTCHA_V3_SITE_KEY.startsWith('REPLACE_')) {
        console.error('[App Check] Chưa cấu hình RECAPTCHA_V3_SITE_KEY. Khi App Check đang Enforce, mọi truy cập Realtime Database sẽ bị từ chối.');
    } else if (typeof firebase.appCheck !== 'function') {
        console.error('[App Check] Chưa nạp firebase-app-check-compat.js trong HTML.');
    } else {
        const appCheck = firebase.appCheck();
        // true = tự động làm mới token trước khi hết hạn
        appCheck.activate(new firebase.appCheck.ReCaptchaV3Provider(RECAPTCHA_V3_SITE_KEY), true);
        appCheck.onTokenChanged(
            () => {},
            // Chưa Enforce thì lỗi token không ảnh hưởng người dùng -> chỉ ghi console, không hiện toast
            (err) => { console.warn('[App Check] Không lấy được token:', err?.code || err); }
        );
    }
} catch (e) {
    console.error('[App Check] Lỗi khởi tạo:', e);
}

const db = firebase.database();
const auth = firebase.auth();

// Tối ưu cho quy mô 500-600 người trên Firebase Spark (Free) không dùng Storage
const MAX_AVATAR_RAW_BYTES = 5 * 1024 * 1024;  // File ảnh gốc tối đa 5MB
const AVATAR_TARGET_SIZE = 480;                // Nén vuông tối đa 480x480px cho thẻ đại biểu tràn khung (ảnh cũ 240px vẫn dùng được)
const AVATAR_TARGET_QUALITY = 0.68;            // Chất lượng nén ban đầu
const AVATAR_BUDGET_CHARS = 60000;             // Mức mong muốn ~45KB/ảnh để đỡ tốn băng thông Firebase
const MAX_AVATAR_DATAURL_CHARS = 120000;       // Giới hạn an toàn ~88KB sau nén
const ENABLE_DEV_TOOLS = false;                // Tắt nút Tạo mẫu & Xóa toàn bộ khi chạy thật
// Mã đăng ký: FAST30- + 6 ký tự ngẫu nhiên (crypto), bỏ ký tự dễ nhầm 0/O, 1/I/L
const REG_CODE_PREFIX = 'FAST30-';
const REG_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const REG_CODE_LENGTH = 6;
const SAFE_AVATAR_DATAURL_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;

// Cây phòng ban theo từng chi nhánh (có thể cập nhật lại danh sách chuẩn sau)
const BRANCH_DEPARTMENTS = {
    FHN: [
        'Ban Giám đốc / Điều hành',
        'Kinh doanh',
        'Triển khai & Hỗ trợ nghiệp vụ',
        'Lập trình FHN',
        'Kế toán – Hành chính – Nhân sự',        
        'Marketing & Truyền thông',
        'Khác'
    ],
    FDN: [
        'Ban Giám đốc / Điều hành',
        'Kinh doanh',
        'Triển khai & Hỗ trợ nghiệp vụ',
        'Lập trình FDN',
        'Kế toán – Hành chính – Nhân sự',        
        'Khác'
    ],
    FSG: [
        'Ban Giám đốc / Điều hành',
        'Kinh doanh',
        'Triển khai & Hỗ trợ nghiệp vụ',        
        'Nghiên cứu & Phát triển (R&D)',
        'Kế toán – Hành chính – Nhân sự',        
        'Phòng giải pháp hệ thống',
        'Phòng giải pháp mạng',        
        'Lập trình FSG',        
        'Khác'
    ]
};

// Cấu hình phân xe 45 chỗ tự động theo chi nhánh & phòng ban (di chuyển tại resort)
const BUS_CAPACITY = 45;
const BRANCH_BUS_START = {
    FHN: 1,   // Bắt đầu từ Xe 01
    FDN: 20,  // Bắt đầu từ Xe 20
    FSG: 30   // Bắt đầu từ Xe 30
};

// ==================== 2. BIẾN TRẠNG THÁI TOÀN CỤC ====================
let allDelegatesData = [];
let privateDelegatesMap = {};      // Chỉ tải từ delegates_private khi BTC đã đăng nhập
let privateDbRefAttached = false;
const avatarCache = new Map();     // Cache tải lười: firebaseKey -> dataUrl | null
const avatarPendingFetches = new Map();
let lazyAvatarObserver = null;
let currentFilter = 'all';
let onlyWithRelatives = false;
let currentDepartmentFilter = 'ALL';
let currentTravelFilter = 'ALL';
let currentBusFilter = 'ALL';
let currentSearchQuery = '';
let isAdminLoggedIn = false;   // custom claim admin === true
let isRefereeLoggedIn = false; // custom claim referee === true
let currentAdminUser = null;
let currentPageView = 'home';
let currentDetailedDay = 1;
let lastCreatedCode = '';
let pendingAvatarData = {
    'p-reg': '',
    'edit': ''
};

// Trạng thái Tab Khám phá (Danh sách + Thể thao) & Tab Vinh danh
let currentExploreSubTab = 'delegates';
const HONOR_MILESTONES = ['5 năm', '10 năm', '15 năm', '20 năm', '25 năm', '30 năm'];
let currentHonorTab = '5 năm';
let currentHonorBranch = 'ALL';
let currentHonorSearch = '';
let manualHonorEntries = [];
const sessionDeletedHonorKeys = new Set();
const sessionDeletedHonorMilestones = new Set();
let honorSlideList = [];
let honorSlideIndex = 0;
let honorSlidePlaying = false;
let honorSlideTimer = null;

// Trạng thái Tab Thể thao
// Unicode chưa có emoji pickleball (🏓 là bóng bàn) nên dùng hình riêng
const PICKLEBALL_ICON = '<img src="assets/pickleball.svg" alt="" class="pb-ic">';
const SPORTS_LIST = ['Pickleball', 'Bóng đá', 'Cầu lông'];
let currentSportTab = 'Pickleball';
let currentSportBranch = 'ALL';
let currentSportSearch = '';
const SPORTS_PAGE_SIZE = 20;
let currentSportPage = 1;

// Trạng thái Lucky Draw
let currentDrawGroup = 'all';
let isDrawing = false;
let winningHistory = [];
const prizeConfig = {
    'Giải Bảy': { max: 7 },
    'Giải Sáu': { max: 6 },
    'Giải Năm': { max: 5 },
    'Giải Tư': { max: 4 },
    'Giải Ba': { max: 3 },
    'Giải Nhì': { max: 2 },
    'Giải Nhất': { max: 1 }
};
let currentPrize = 'Giải Bảy';
let prizeCounts = {
    'Giải Bảy': 0,
    'Giải Sáu': 0,
    'Giải Năm': 0,
    'Giải Tư': 0,
    'Giải Ba': 0,
    'Giải Nhì': 0,
    'Giải Nhất': 0
};

// Trạng thái Clip Chào Mừng
let reelBranchFilter = 'ALL';
let reelList = [];
let reelIndex = 0;
let reelPlaying = false;
let reelIntervalId = null;
let reelProgressRafId = null;
let reelSlideStartTime = 0;
const SLIDE_INTERVAL_MS = 5000;    // mọi slide (clip chào mừng, vinh danh) chuyển đều 5 giây
let reelDurationMs = SLIDE_INTERVAL_MS;

// ==================== 2b. QUẢN LÝ KẾT NỐI REALTIME DATABASE (gói Spark: tối đa 100 kết nối đồng thời) ====================
// - BTC / Trọng tài: luôn giữ kết nối (dữ liệu trực tiếp).
// - Khách xem: tải dữ liệu xong thì NGẮT kết nối; các listener vẫn giữ dữ liệu đã tải.
//   Ở trang trực tiếp (Quay số, Thi đấu) tự đồng bộ lại mỗi LIVE_REFRESH_MS; khi quay lại tab cũng đồng bộ lại.
// - Mọi thao tác cần server (đăng ký, tải ảnh đại diện) phải bọc trong withDbOnline().
const LIVE_REFRESH_MS = 30000;      // chu kỳ đồng bộ ở trang trực tiếp
const IDLE_DISCONNECT_MS = 8000;    // ngắt sau bao lâu khi không còn việc
const SYNC_SETTLE_MS = 2500;        // chờ dữ liệu mới về sau khi kết nối lại
const LIVE_PAGE_VIEWS = ['luckydraw', 'sportTourney', 'tournament'];

let dbWantOnline = true;            // SDK mặc định đang online
let dbConnected = false;
let dbHoldCount = 0;
let dbIdleTimer = null;
let dbLiveTimer = null;
let dbSyncing = false;
let dbLastSyncAt = 0;
let markInitialDelegatesLoaded = () => {};
const initialDelegatesLoaded = new Promise(r => { markInitialDelegatesLoaded = r; });

function needsPersistentDbConnection() {
    return isAdminLoggedIn || isRefereeLoggedIn;
}

function setDbOnline(on) {
    if (on === dbWantOnline) return;
    dbWantOnline = on;
    if (on) db.goOnline(); else db.goOffline();
    updateSyncIndicator();
}

function waitDbConnected(timeoutMs = 10000) {
    if (dbConnected) return Promise.resolve(true);
    return new Promise(resolve => {
        const ref = db.ref('.info/connected');
        const handler = (snap) => {
            if (snap.val() === true) { clearTimeout(timer); ref.off('value', handler); resolve(true); }
        };
        const timer = setTimeout(() => { ref.off('value', handler); resolve(false); }, timeoutMs);
        ref.on('value', handler);
    });
}

function scheduleDbIdleDisconnect(delay = IDLE_DISCONNECT_MS) {
    clearTimeout(dbIdleTimer);
    if (needsPersistentDbConnection()) { setDbOnline(true); return; }
    if (dbHoldCount > 0 || dbSyncing) return;
    dbIdleTimer = setTimeout(() => {
        if (!needsPersistentDbConnection() && dbHoldCount === 0 && !dbSyncing) setDbOnline(false);
    }, delay);
}

// Giữ kết nối trong lúc chạy fn (ghi dữ liệu / đọc dữ liệu chưa có trong cache)
async function withDbOnline(fn) {
    dbHoldCount++;
    clearTimeout(dbIdleTimer);
    setDbOnline(true);
    try {
        await waitDbConnected();
        return await fn();
    } finally {
        dbHoldCount--;
        scheduleDbIdleDisconnect();
    }
}

// Kết nối lại, chờ dữ liệu mới đổ về các listener, rồi hẹn ngắt
async function syncDbNow() {
    if (dbSyncing) return;
    dbSyncing = true;
    clearTimeout(dbIdleTimer);
    setDbOnline(true);
    try {
        const ok = await waitDbConnected();
        if (ok) {
            // Lần đầu: chờ danh sách đại biểu về hẳn (mạng chậm) rồi mới tính thời gian chờ
            await Promise.race([initialDelegatesLoaded, new Promise(r => setTimeout(r, 15000))]);
            await new Promise(r => setTimeout(r, SYNC_SETTLE_MS));
            dbLastSyncAt = Date.now();
        }
    } finally {
        dbSyncing = false;
        updateSyncIndicator();
        scheduleDbIdleDisconnect(LIVE_PAGE_VIEWS.includes(currentPageView) ? 0 : IDLE_DISCONNECT_MS);
    }
}

function refreshLiveSyncLoop() {
    clearInterval(dbLiveTimer);
    dbLiveTimer = null;
    if (needsPersistentDbConnection()) return;
    if (LIVE_PAGE_VIEWS.includes(currentPageView) && document.visibilityState === 'visible') {
        dbLiveTimer = setInterval(syncDbNow, LIVE_REFRESH_MS);
    }
}

function onPageViewChangedForDb() {
    if (needsPersistentDbConnection()) return;
    if (LIVE_PAGE_VIEWS.includes(currentPageView) && Date.now() - dbLastSyncAt > 5000) syncDbNow();
    refreshLiveSyncLoop();
}

function onAuthRoleChangedForDb() {
    if (needsPersistentDbConnection()) {
        clearTimeout(dbIdleTimer);
        setDbOnline(true);
    } else {
        scheduleDbIdleDisconnect();
    }
    refreshLiveSyncLoop();
    updateSyncIndicator();
}

function updateSyncIndicator() {
    const box = document.getElementById('db-sync-indicator');
    const label = document.getElementById('db-sync-label');
    if (!box || !label) return;
    if (needsPersistentDbConnection()) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    if (dbSyncing) { label.textContent = 'Đang cập nhật…'; box.title = 'Đang cập nhật dữ liệu…'; return; }
    const t = dbLastSyncAt ? new Date(dbLastSyncAt) : null;
    const hhmm = t ? `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}` : '--:--';
    label.textContent = LIVE_PAGE_VIEWS.includes(currentPageView)
        ? `Tự cập nhật mỗi ${LIVE_REFRESH_MS / 1000}s · ${hhmm}`
        : `Cập nhật lúc ${hhmm}`;
    box.title = label.textContent + ' · Bấm để cập nhật';
}

db.ref('.info/connected').on('value', (snap) => { dbConnected = snap.val() === true; });

document.addEventListener('visibilitychange', () => {
    if (needsPersistentDbConnection()) return;
    if (document.visibilityState === 'visible') {
        if (Date.now() - dbLastSyncAt > 15000) syncDbNow();
    } else {
        scheduleDbIdleDisconnect(0);
    }
    refreshLiveSyncLoop();
});

// Lần tải đầu tiên
setTimeout(() => { syncDbNow(); }, 0);

// ==================== 2c. CÔNG TẮC MỞ / ĐÓNG ĐĂNG KÝ (config/registrationOpen) ====================
// Mặc định MỞ khi chưa có cấu hình. Rules cũng chặn tạo mới khi registrationOpen === false.
let registrationOpen = true;

function applyRegistrationOpenUI() {
    const form = document.getElementById('page-registration-form');
    const notice = document.getElementById('registration-closed-notice');
    if (form) form.classList.toggle('hidden', !registrationOpen);
    if (notice) notice.classList.toggle('hidden', registrationOpen);

    const label = document.getElementById('reg-status-label');
    const btn = document.getElementById('btn-toggle-registration');
    if (label) {
        label.textContent = registrationOpen ? 'Đang MỞ' : 'Đang ĐÓNG';
        label.className = registrationOpen ? 'text-xs font-bold text-emerald-600' : 'text-xs font-bold text-rose-600';
    }
    if (btn) {
        btn.textContent = registrationOpen ? 'Đóng đăng ký' : 'Mở đăng ký';
        btn.className = registrationOpen
            ? 'px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold shrink-0'
            : 'px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold shrink-0';
    }
}

db.ref('config/registrationOpen').on('value', (snap) => {
    registrationOpen = snap.val() !== false;
    applyRegistrationOpenUI();
}, () => {});

async function toggleRegistrationOpen() {
    if (!requireAdminAuth('mở/đóng đăng ký')) return;
    const next = !registrationOpen;
    const msg = next
        ? 'MỞ lại đăng ký tham dự cho mọi người?'
        : 'ĐÓNG đăng ký? Người dùng sẽ không gửi được đăng ký mới (BTC vẫn sửa/xóa được).';
    if (!confirm(msg)) return;
    try {
        await db.ref('config/registrationOpen').set(next);
        showToast(next ? 'Đã MỞ đăng ký.' : 'Đã ĐÓNG đăng ký.');
    } catch (e) {
        console.error(e);
        alert('Không đổi được trạng thái đăng ký. Kiểm tra Rules node "config".');
    }
}

// ==================== 2c'. MÀU GIAO DIỆN (config/theme) ====================
// BTC chọn 3 màu (chủ đạo, nút chính, màu nhấn). Lưu ở Firebase để mọi người cùng thấy.
// Tính toán màu nằm trong theme.js (window.F30Theme).
let savedTheme = {};

function fillThemeInputs(theme) {
    const t = Object.assign({}, F30Theme.DEFAULTS, theme);
    ['primary', 'accent', 'gold'].forEach(k => {
        const el = document.getElementById('theme-' + k);
        if (el) el.value = t[k].toLowerCase();
    });
}

function updateThemeStatusLabel() {
    const label = document.getElementById('theme-status-label');
    if (!label) return;
    const same = JSON.stringify(F30Theme.normalize(F30Theme.get())) === JSON.stringify(F30Theme.normalize(Object.assign({}, F30Theme.DEFAULTS, savedTheme)));
    label.textContent = !same ? 'Đang xem thử (chưa lưu)' : (F30Theme.isCustom() ? 'Màu tùy chỉnh' : 'Mặc định');
    label.className = !same ? 'text-xs font-semibold text-amber-600' : 'text-xs font-semibold text-fast-textMuted';
}

function renderThemePresets() {
    const box = document.getElementById('theme-presets');
    if (!box || box.childElementCount) return;
    F30Theme.PRESETS.forEach(p => {
        const b = document.createElement('button');
        b.type = 'button';
        b.title = p.name;
        b.setAttribute('aria-label', 'Bảng màu ' + p.name);
        b.className = 'flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-fast-border hover:border-fast-primary text-xs font-semibold text-fast-textMain';
        b.innerHTML = [p.primary, p.accent, p.gold].map(c => `<span style="display:inline-block;width:12px;height:12px;border-radius:999px;background:${c}"></span>`).join('');
        b.appendChild(document.createTextNode(p.name));
        b.onclick = () => { fillThemeInputs(p); previewThemeFromInputs(); };
        box.appendChild(b);
    });
}

function previewThemeFromInputs() {
    const t = {};
    ['primary', 'accent', 'gold'].forEach(k => { t[k] = document.getElementById('theme-' + k)?.value || F30Theme.DEFAULTS[k]; });
    F30Theme.apply(t);
    updateThemeStatusLabel();
}

function cancelThemePreview() {
    F30Theme.apply(savedTheme);
    fillThemeInputs(savedTheme);
    updateThemeStatusLabel();
}

function resetThemeToDefault() {
    fillThemeInputs(F30Theme.DEFAULTS);
    previewThemeFromInputs();
}

let themeSaving = false;
async function saveTheme() {
    if (themeSaving) return;   // chống bấm trùng
    if (!requireAdminAuth('đổi màu giao diện')) return;
    const t = F30Theme.normalize(F30Theme.get());
    const isDefault = Object.keys(F30Theme.DEFAULTS).every(k => t[k] === F30Theme.DEFAULTS[k]);
    const btn = document.getElementById('btn-save-theme');
    themeSaving = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu...'; }
    try {
        await withDbOnline(() => db.ref('config/theme').set(isDefault ? null : t));
        showToast(isDefault ? 'Đã trả về màu mặc định cho mọi người.' : 'Đã lưu màu giao diện cho mọi người.');
    } catch (e) {
        console.error(e);
        alert('Không lưu được màu giao diện. Kiểm tra kết nối mạng hoặc Rules node "config".');
    } finally {
        themeSaving = false;
        if (btn) { btn.disabled = false; btn.textContent = 'Lưu'; }
    }
}

db.ref('config/theme').on('value', (snap) => {
    savedTheme = F30Theme.normalize(snap.val());
    F30Theme.apply(savedTheme);
    fillThemeInputs(savedTheme);
    renderThemePresets();
    updateThemeStatusLabel();
}, () => {});
document.addEventListener('DOMContentLoaded', () => { renderThemePresets(); fillThemeInputs(F30Theme.get()); });

// ==================== 2d. SAO LƯU DỮ LIỆU (BTC) ====================
// Gói Spark không có backup tự động -> BTC tải file JSON định kỳ.
// Khôi phục: Firebase Console > Realtime Database > (chọn node) > ⋮ > Import JSON (ghi đè node đó!).
const BACKUP_NODES = [
    'delegates', 'delegates_private', 'phoneIndex', 'codeIndex', 'avatars',
    'honorList', 'luckyDrawWinners', 'f30nSportTournaments', 'config', 'delegates_history', 'editClaims'
];

async function downloadDatabaseBackup() {
    if (!requireAdminAuth('sao lưu dữ liệu')) return;
    const btn = document.getElementById('btn-db-backup');
    const oldText = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Đang tải dữ liệu…'; }
    try {
        const backup = {
            _meta: {
                project: firebaseConfig.projectId,
                exportedAt: new Date().toISOString(),
                exportedBy: auth.currentUser?.email || '',
                nodes: BACKUP_NODES
            }
        };
        const errors = {};
        await withDbOnline(async () => {
            for (const node of BACKUP_NODES) {
                try {
                    backup[node] = (await db.ref(node).once('value')).val();
                } catch (e) {
                    errors[node] = e?.code || String(e);
                }
            }
        });
        if (Object.keys(errors).length) backup._meta.errors = errors;

        const json = JSON.stringify(backup, null, 1);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const d = new Date();
        const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
        const a = document.createElement('a');
        a.href = url;
        a.download = `f30n-backup-${stamp}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);

        const count = backup.delegates ? Object.keys(backup.delegates).length : 0;
        const sizeKb = Math.round(json.length / 1024);
        if (Object.keys(errors).length) {
            console.warn('[Backup] Một số node không đọc được:', errors);
            alert(`Đã tải bản sao lưu (${count} đại biểu, ${sizeKb} KB) nhưng THIẾU: ${Object.keys(errors).join(', ')}. Kiểm tra quyền đọc của BTC trong Rules.`);
        } else {
            showToast(`Đã tải bản sao lưu: ${count} đại biểu · ${sizeKb} KB`);
        }
    } catch (e) {
        console.error('[Backup] Lỗi:', e);
        alert('Không tạo được bản sao lưu. Xem Console để biết chi tiết.');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = oldText; }
    }
}

// ==================== 3. LẮNG NGHE FIREBASE AUTH & DATABASE ====================
function attachPrivateDelegatesListener() {
    if (privateDbRefAttached) return;
    privateDbRefAttached = true;
    db.ref('delegates_private').on('value', (snapshot) => {
        privateDelegatesMap = snapshot.val() || {};
        updateDelegatesUI();
    }, (error) => {
        console.warn("Không có quyền đọc delegates_private:", error?.code || error);
        privateDelegatesMap = {};
    });
}

function detachPrivateDelegatesListener() {
    if (privateDbRefAttached) {
        db.ref('delegates_private').off();
        privateDbRefAttached = false;
    }
    privateDelegatesMap = {};
}

function getDelegatePrivateData(item) {
    if (!item) return {};
    const key = item.firebaseKey || item.id;
    const priv = (key && privateDelegatesMap[key]) ? privateDelegatesMap[key] : {};
    return {
        phone: priv.phone || item.phone || '',
        email: priv.email || item.email || '',
        relatives: Array.isArray(priv.relatives) ? priv.relatives : (Array.isArray(item.relatives) ? item.relatives : [])
    };
}

auth.onAuthStateChanged(async (user) => {
    currentAdminUser = user || null;
    isAdminLoggedIn = false;
    isRefereeLoggedIn = false;
    if (user) {
        try {
            const tokenResult = await user.getIdTokenResult(true);
            isAdminLoggedIn = tokenResult.claims.admin === true;
            isRefereeLoggedIn = tokenResult.claims.referee === true;
        } catch (e) {
            console.warn('Không đọc được custom claims:', e);
        }
        // Phiên ẩn danh = người dùng tự sửa đăng ký của mình (xem mục SELF-EDIT) -> coi như khách, không đăng xuất
        if (!isAdminLoggedIn && !isRefereeLoggedIn && !user.isAnonymous) {
            showToast('Tài khoản này chưa được cấp quyền BTC hoặc Trọng tài.');
            auth.signOut();
            return;
        }
    }
    if (!isAdminLoggedIn && !isRefereeLoggedIn) sportRefereeMode = false;
    onAuthRoleChangedForDb();
    if (currentPageView === 'sportTourney') renderSportTournamentView();   // hiện/ẩn bảng thể thức BTC
    document.getElementById('admin-tools-panel')?.classList.toggle('hidden', !isAdminLoggedIn);
    document.getElementById('btn-winners-wall')?.classList.toggle('hidden', !isAdminLoggedIn);   // Trình chiếu bảng vàng: chỉ BTC
    applyRefereeButtonsVisibility();
    applyRegistrationOpenUI();

    const statusBadge = document.getElementById('ld-auth-status-badge');
    const authIndicator = document.getElementById('admin-auth-indicator');
    const loggedInBox = document.getElementById('admin-logged-in-actions');
    const currentEmailEl = document.getElementById('admin-current-email');
    const headerAdminBtn = document.getElementById('header-admin-btn');

    if (isAdminLoggedIn || isRefereeLoggedIn) {
        if (isAdminLoggedIn) attachPrivateDelegatesListener();
        else detachPrivateDelegatesListener();
        if (statusBadge) {
            statusBadge.textContent = `🔓 ${isAdminLoggedIn ? 'BTC' : 'Trọng tài'}: ${user.email || 'Đã xác thực'}`;
            statusBadge.className = 'px-3.5 py-1 rounded-full bg-emerald-500/25 border border-emerald-300/60 text-xs font-bold text-emerald-100';
        }
        if (authIndicator) {
            authIndicator.textContent = 'Đã xác thực';
            authIndicator.className = 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700';
        }
        if (loggedInBox) loggedInBox.classList.remove('hidden');
        if (currentEmailEl) currentEmailEl.textContent = user.email || '';
        if (headerAdminBtn) {
            headerAdminBtn.classList.remove('text-fast-textMuted', 'hidden');
            headerAdminBtn.classList.add('text-emerald-600', 'bg-emerald-50');
            headerAdminBtn.title = `BTC đã đăng nhập (${user.email})`;
        }
    } else {
        detachPrivateDelegatesListener();
        if (statusBadge) {
            statusBadge.textContent = '🔒 Chế độ xem (Đăng nhập BTC để quay số)';
            statusBadge.className = 'px-3.5 py-1 rounded-full bg-fast-deeper/70 border border-fast-gold/60 text-xs font-bold text-amber-200';
        }
        if (authIndicator) {
            authIndicator.textContent = 'Chưa đăng nhập';
            authIndicator.className = 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500';
        }
        if (loggedInBox) loggedInBox.classList.add('hidden');
        if (currentEmailEl) currentEmailEl.textContent = '';
        if (headerAdminBtn) {
            headerAdminBtn.classList.add('text-fast-textMuted');   // luôn hiện icon đăng nhập BTC trên máy tính
            headerAdminBtn.classList.remove('text-emerald-600', 'bg-emerald-50');
            headerAdminBtn.title = 'Quản trị BTC';
        }
    }

    updateDelegatesUI();
    updateWinnerHistoryUI();
    syncHonorAdminControls();
    renderHonorView();
    if (currentPageView === 'sports') {
        renderSportsView();
    }
});

db.ref('delegates').on('value', (snapshot) => {
    const data = snapshot.val();
    allDelegatesData = [];

    if (data) {
        Object.keys(data).forEach(key => {
            allDelegatesData.push({ id: key, firebaseKey: key, ...data[key] });
        });
        allDelegatesData.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }
    markInitialDelegatesLoaded();
    pruneAvatarDisk();

    updateDelegatesUI();
    syncHonorAdminControls();
    renderHonorView();
    if (currentPageView === 'sports') {
        renderSportsView();
    }
    if (reelPlaying) {
        renderCurrentReelSlide(false);
    }
}, (error) => {
    console.error("Lỗi đọc dữ liệu từ Firebase:", error);
});

db.ref('honorList').on('value', (snapshot) => {
    const val = snapshot.val();
    if (Array.isArray(val)) {
        manualHonorEntries = val.filter(e => e && e.name && e.tenure);
    } else if (val && typeof val === 'object') {
        manualHonorEntries = Object.values(val).filter(e => e && e.name && e.tenure);
    } else {
        manualHonorEntries = [];
    }
    renderHonorView();
}, () => {});

db.ref('luckyDrawWinners').on('value', (snapshot) => {
    const val = snapshot.val();
    const list = [];
    const counts = {
        'Giải Bảy': 0,
        'Giải Sáu': 0,
        'Giải Năm': 0,
        'Giải Tư': 0,
        'Giải Ba': 0,
        'Giải Nhì': 0,
        'Giải Nhất': 0
    };

    if (val) {
        Object.keys(val).forEach(k => {
            const item = { firebaseKey: k, ...val[k] };
            list.push(item);
            if (item.prizeWon && Object.prototype.hasOwnProperty.call(counts, item.prizeWon)) {
                counts[item.prizeWon]++;
            }
        });
        list.sort((a, b) => (b.drawnAt || 0) - (a.drawnAt || 0));
    }

    winningHistory = list;
    prizeCounts = counts;
    updatePrizeCardsUI();
    updateWinnerHistoryUI();
    celebrateRemoteLuckyWinners(list);
}, () => {});

// Người xem (không phải máy BTC đang quay) cũng thấy thẻ trúng giải + pháo hoa khi có kết quả mới
let luckyWinnersInitialized = false;
let seenLuckyWinnerKeys = new Set();
function celebrateRemoteLuckyWinners(list) {
    const fresh = luckyWinnersInitialized ? list.filter(w => !seenLuckyWinnerKeys.has(w.firebaseKey)) : [];
    seenLuckyWinnerKeys = new Set(list.map(w => w.firebaseKey));
    luckyWinnersInitialized = true;
    if (currentPageView !== 'luckydraw' || isDrawing) return;
    const w = fresh.find(x => !localDrawCelebratedKeys.has(x.code) && Math.abs(Date.now() - (Number(x.drawnAt) || 0)) < 180000);
    if (!w) return;
    localDrawCelebratedKeys.add(w.code);
    const person = allDelegatesData.find(d => (d.firebaseKey || d.id) === w.delegateKey) || w;
    renderLuckyDrawCardInSlot(person, w.prizeWon, `Suất ${w.slotNumber || 1}/${w.quota || prizeConfig[w.prizeWon]?.max || 1}`, true);
    celebrateLuckyWinner(person, w.prizeWon);
}

// ==================== 4. CÂY PHÒNG BAN, CHUẨN HÓA & KIỂM TRA DỮ LIỆU ĐẦU VÀO ====================
const ALLOWED_BRANCH_CODES = new Set(['FHN', 'FDN', 'FSG']);
const ALLOWED_GROUPS = new Set([
    'CBNV FAST Hà Nội (FHN)',
    'CBNV FAST Đà Nẵng (FDN)',
    'CBNV FAST TP.HCM (FSG)'
]);

function populateDepartmentDropdownForForm(prefix, branchCode, selectedValue = '') {
    const deptSelect = document.getElementById(`${prefix}-role`);
    if (!deptSelect) return;

    const cleanBranch = extractBranchCode(branchCode);
    const list = BRANCH_DEPARTMENTS[cleanBranch] || [];

    if (!cleanBranch || list.length === 0) {
        deptSelect.innerHTML = `<option value="">-- Chọn chi nhánh trước --</option>`;
        return;
    }

    const cleanSelected = String(selectedValue || '').trim();
    const options = [...list];
    if (cleanSelected && !options.includes(cleanSelected)) {
        options.unshift(cleanSelected);
    }

    deptSelect.innerHTML = `<option value="">-- Chọn phòng ban (${cleanBranch}) --</option>` +
        options.map(d => `<option value="${escapeHTML(d)}" ${d === cleanSelected ? 'selected' : ''}>${escapeHTML(d)}</option>`).join('');
}

function handleBranchSelectionChange(prefix) {
    const groupSelect = document.getElementById(`${prefix}-group`);
    const deptSelect = document.getElementById(`${prefix}-role`);
    if (!groupSelect || !deptSelect) return;

    const currentDept = deptSelect.value;
    populateDepartmentDropdownForForm(prefix, groupSelect.value, currentDept);
}

function normalizePersonName(rawName) {
    return String(rawName || '')
        .normalize('NFC')
        .replace(/[\u0000-\u001F\u007F<>]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .split(' ')
        .filter(Boolean)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

function isValidPersonName(name) {
    if (!name || name.length < 2 || name.length > 80) return false;
    return /^[\p{L}\s'.-]+$/u.test(name);
}

function normalizeVietnamPhone(rawPhone) {
    let digits = String(rawPhone || '').replace(/[^\d+]/g, '').trim();
    if (digits.startsWith('+84')) {
        digits = '0' + digits.slice(3);
    } else if (digits.startsWith('84') && digits.length === 11) {
        digits = '0' + digits.slice(2);
    }
    return digits.replace(/\D/g, '');
}

function isValidVietnamPhone(phone) {
    return /^0(2\d{8,9}|[35789]\d{8})$/.test(phone);
}

function normalizeEmailAddress(rawEmail) {
    return String(rawEmail || '')
        .normalize('NFC')
        .trim()
        .toLowerCase();
}

function isValidEmailAddress(email) {
    if (!email || email.length > 120) return false;
    return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email);
}

function normalizeShortText(rawText, maxLen = 100) {
    return String(rawText || '')
        .normalize('NFC')
        .replace(/[\u0000-\u001F\u007F<>]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLen);
}

function extractBranchCode(groupOrCompany) {
    const text = String(groupOrCompany || '').normalize('NFC').toUpperCase();
    if (text.includes('FHN') || text.includes('HÀ NỘI') || text.includes('HA NOI')) return 'FHN';
    if (text.includes('FDN') || text.includes('FĐN') || text.includes('ĐÀ NẴNG') || text.includes('DA NANG')) return 'FDN';
    if (text.includes('FSG') || text.includes('TP.HCM') || text.includes('HỒ CHÍ MINH') || text.includes('HO CHI MINH') || text.includes('SÀI GÒN')) return 'FSG';
    return '';
}

function normalizeTravelMethod(rawTravel) {
    const t = String(rawTravel || '').normalize('NFC').toLowerCase().trim();
    if (t.includes('máy bay') || t.includes('bay') || t.includes('vdh')) return 'Máy bay';
    if (t.includes('tàu') || t.includes('tau')) return 'Tàu hỏa';
    if (t.includes('tự túc') || t.includes('tu tuc')) return 'Tự túc';
    return 'Máy bay';
}

function normalizeBusLabel(rawBus) {
    const text = normalizeShortText(rawBus, 40);
    if (!text) return '';
    const m = text.match(/^(?:xe\s*)?0*(\d+)$/i);
    if (m) {
        return `Xe ${String(parseInt(m[1], 10)).padStart(2, '0')}`;
    }
    return text;
}

function normalizeAndValidateDelegateInput(rawInput) {
    const name = normalizePersonName(rawInput.name);
    if (!isValidPersonName(name)) {
        return { error: "Họ và tên không hợp lệ (2–80 ký tự, chỉ gồm chữ cái và khoảng trắng)." };
    }

    const group = normalizeShortText(rawInput.group, 100);
    const branch = extractBranchCode(`${rawInput.branch || ''} ${group} ${rawInput.company || ''}`);
    if (!ALLOWED_GROUPS.has(group) || !ALLOWED_BRANCH_CODES.has(branch)) {
        return { error: "Vui lòng chọn đúng Chi nhánh hợp lệ (FHN, FDN hoặc FSG)." };
    }

    const role = normalizeShortText(rawInput.role, 80);
    if (!role) {
        return { error: "Vui lòng chọn Phòng ban / Bộ phận thuộc chi nhánh." };
    }

    const phone = normalizeVietnamPhone(rawInput.phone);
    if (!isValidVietnamPhone(phone)) {
        return { error: "Số điện thoại không hợp lệ (cần đúng định dạng SĐT Việt Nam 10–11 số, bắt đầu bằng 0 hoặc +84)." };
    }

    const email = normalizeEmailAddress(rawInput.email);
    // Đại biểu tự đăng ký / tự sửa: bắt buộc email đăng nhập Teams (không giới hạn đuôi, có người dùng hotmail) để nhận nhắc lịch. BTC sửa hộ: vẫn cho để trống.
    if (!email && rawInput.requireEmail) {
        return { error: "Vui lòng nhập Email Anh/Chị dùng để đăng nhập Teams, để nhận nhắc lịch F30N." };
    }
    if (email && !isValidEmailAddress(email)) {
        return { error: "Địa chỉ Email không hợp lệ (ví dụ: tenban@fast.com.vn)." };
    }

    const company = normalizeShortText(rawInput.company, 100) || group;
    const travel = normalizeTravelMethod(rawInput.travel);
    const activity = normalizeShortText(rawInput.activity, 100) || 'Tham dự trọn gói';
    const bus = normalizeBusLabel(rawInput.bus);

    const validSports = Array.isArray(rawInput.sports)
        ? Array.from(new Set(rawInput.sports.filter(s => SPORTS_LIST.includes(s))))
        : [];

    const allowedRelations = new Set(['Vợ/Chồng', 'Con cái', 'Bố/Mẹ']);
    const allowedRelTypes = new Set([
        'Người lớn (Từ 12 tuổi)',
        'Người cao tuổi (Từ 60 tuổi)',
        'Trẻ em (2 - 12 tuổi)',
        'Trẻ em (Dưới 2 tuổi)',
        'Người lớn',
        'Trẻ em (> 6 tuổi)',
        'Trẻ em (< 6 tuổi)'
    ]);
    const validRelatives = [];

    if (Array.isArray(rawInput.relatives)) {
        for (const rel of rawInput.relatives) {
            const rawRelName = String(rel?.name || '').trim();
            if (!rawRelName) continue;
            const cleanRelName = normalizePersonName(rawRelName);
            if (!isValidPersonName(cleanRelName)) {
                return { error: `Tên người thân "${rawRelName}" không hợp lệ (2–80 ký tự chữ).` };
            }
            const relation = allowedRelations.has(rel.relation) ? rel.relation : 'Vợ/Chồng';
            const type = allowedRelTypes.has(rel.type) ? rel.type : 'Người lớn (Từ 12 tuổi)';
            const isChild = type.startsWith('Trẻ em');
            const rawDob = normalizeShortText(rel.dob, 20);
            if (isChild) {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDob)) {
                    return { error: `Vui lòng nhập đầy đủ ngày tháng năm sinh cho trẻ em "${cleanRelName}".` };
                }
            }
            validRelatives.push({
                name: cleanRelName,
                relation,
                type,
                dob: isChild ? rawDob : null
            });
        }
    }

    return {
        data: {
            name,
            group,
            branch,
            company,
            role,
            phone,
            email,
            travel,
            activity,
            bus,
            sports: validSports,
            relatives: validRelatives.length > 0 ? validRelatives : null
        }
    };
}

// ==================== 5. PHÂN XE 45 CHỖ TỰ ĐỘNG THEO CHI NHÁNH & PHÒNG BAN ====================
function getDelegateSeatCount(item) {
    return 1 + getRelativesCount(item);
}

function getBranchStartBusNumber(branchCode) {
    const clean = extractBranchCode(branchCode);
    return BRANCH_BUS_START[clean] || 1;
}

function allocateNextBusNumberForBranch(branchCode, existingBusNumbersSet) {
    const startNum = getBranchStartBusNumber(branchCode);
    let candidate = startNum;
    while (existingBusNumbersSet.has(candidate)) {
        candidate++;
    }
    existingBusNumbersSet.add(candidate);
    return candidate;
}

function suggestBusForNewRegistration(branchCode, deptName, newSeats = 1) {
    const cleanBranch = extractBranchCode(branchCode);
    const cleanDept = String(deptName || '').trim();
    const seatsNeeded = Math.max(1, Number(newSeats) || 1);

    const busMap = new Map();
    const usedBusNumbers = new Set();

    allDelegatesData.forEach(d => {
        const rawBus = normalizeBusLabel(d.bus);
        const match = rawBus.match(/(\d+)/);
        if (match) {
            usedBusNumbers.add(parseInt(match[1], 10));
        }

        if (!rawBus) return;
        const dBranch = getMemberBranch(d);
        if (dBranch !== cleanBranch) return;

        const dDept = String(d.role || d.department || '').trim();
        const dSeats = getDelegateSeatCount(d);

        if (!busMap.has(rawBus)) {
            busMap.set(rawBus, {
                label: rawBus,
                branch: dBranch,
                usedSeats: 0,
                hasSameDept: false
            });
        }
        const b = busMap.get(rawBus);
        b.usedSeats += dSeats;
        if (cleanDept && dDept === cleanDept) {
            b.hasSameDept = true;
        }
    });

    const candidates = Array.from(busMap.values()).filter(
        b => b.usedSeats + seatsNeeded <= BUS_CAPACITY
    );

    const sameDeptCandidates = candidates
        .filter(b => b.hasSameDept)
        .sort((a, b) => b.usedSeats - a.usedSeats);
    if (sameDeptCandidates.length > 0) {
        return sameDeptCandidates[0].label;
    }

    const otherDeptCandidates = candidates
        .sort((a, b) => b.usedSeats - a.usedSeats);
    if (otherDeptCandidates.length > 0) {
        return otherDeptCandidates[0].label;
    }

    const nextNum = allocateNextBusNumberForBranch(cleanBranch, usedBusNumbers);
    return `Xe ${String(nextNum).padStart(2, '0')}`;
}

function computeAutoBusPlan(delegates) {
    const branchOrder = ['FHN', 'FDN', 'FSG'];
    const assignments = new Map();
    const buses = [];
    const usedBusNumbers = new Set();

    branchOrder.forEach(branchCode => {
        const branchMembers = delegates.filter(d => getMemberBranch(d) === branchCode);
        if (branchMembers.length === 0) return;

        const deptGroupsMap = new Map();
        branchMembers.forEach(m => {
            const dept = String(m.role || m.department || 'Chưa phân phòng ban').trim();
            if (!deptGroupsMap.has(dept)) deptGroupsMap.set(dept, []);
            deptGroupsMap.get(dept).push(m);
        });

        const sortedDepts = Array.from(deptGroupsMap.entries()).sort((a, b) => b[1].length - a[1].length);
        const remainingUnits = [];
        sortedDepts.forEach(([dept, members]) => {
            const sortedMembers = [...members].sort((a, b) => getDelegateSeatCount(b) - getDelegateSeatCount(a));
            sortedMembers.forEach(m => {
                remainingUnits.push({
                    item: m,
                    dept,
                    seats: getDelegateSeatCount(m)
                });
            });
        });

        while (remainingUnits.length > 0) {
            const busNumber = allocateNextBusNumberForBranch(branchCode, usedBusNumbers);
            const busLabel = `Xe ${String(busNumber).padStart(2, '0')}`;
            const currentBus = {
                busNumber,
                busLabel,
                branch: branchCode,
                usedSeats: 0,
                members: []
            };

            const first = remainingUnits.shift();
            currentBus.usedSeats += first.seats;
            currentBus.members.push(first);

            while (currentBus.usedSeats < BUS_CAPACITY && remainingUnits.length > 0) {
                const freeSeats = BUS_CAPACITY - currentBus.usedSeats;
                const lastDept = currentBus.members[currentBus.members.length - 1].dept;

                let nextIdx = remainingUnits.findIndex(u => u.dept === lastDept && u.seats <= freeSeats);

                if (nextIdx === -1) {
                    let bestSeats = -1;
                    remainingUnits.forEach((u, idx) => {
                        if (u.seats <= freeSeats && u.seats > bestSeats) {
                            bestSeats = u.seats;
                            nextIdx = idx;
                        }
                    });
                }

                if (nextIdx === -1) break;

                const picked = remainingUnits.splice(nextIdx, 1)[0];
                currentBus.usedSeats += picked.seats;
                currentBus.members.push(picked);
            }

            currentBus.members.forEach(u => {
                const key = u.item.firebaseKey || u.item.id;
                assignments.set(key, {
                    busLabel: currentBus.busLabel,
                    branch: branchCode,
                    seats: u.seats
                });
            });
            buses.push(currentBus);
        }
    });

    return { assignments, buses };
}

async function runAutoBusAssignment() {
    if (!requireAdminAuth('đề xuất chia xe 45 chỗ tự động')) return;
    if (!allDelegatesData.length) {
        showToast("Chưa có dữ liệu đại biểu để chia xe.");
        return;
    }

    const { assignments, buses } = computeAutoBusPlan(allDelegatesData);
    if (buses.length === 0) {
        alert("Không có dữ liệu hợp lệ để phân xe.");
        return;
    }

    const previewLines = buses.slice(0, 10).map(
        b => `• ${b.busLabel} (${b.branch}): ${b.usedSeats}/${BUS_CAPACITY} ghế`
    );
    if (buses.length > 10) {
        previewLines.push(`... và ${buses.length - 10} xe tiếp theo (tổng ${buses.length} xe).`);
    }

    const ok = confirm(
        `ĐỀ XUẤT PHÂN XE 45 CHỖ TỰ ĐỘNG (FHN từ 01 · FDN từ 20 · FSG từ 30):\n\n` +
        previewLines.join('\n') +
        `\n\nBấm OK để cập nhật nhãn xe cho toàn bộ danh sách (nhập/chọn "Xe 01" để xem full danh sách và xuất CSV).`
    );
    if (!ok) return;

    try {
        const updates = {};
        allDelegatesData.forEach(item => {
            const key = item.firebaseKey || item.id;
            if (!key) return;
            const assigned = assignments.get(key);
            if (assigned) {
                updates[`${key}/bus`] = assigned.busLabel;
            }
        });

        await db.ref('delegates').update(updates);
        showToast(`Đã cập nhật phân xe tự động (${buses.length} xe 45 chỗ)!`);
    } catch (err) {
        console.error("Lỗi lưu phân xe tự động:", err);
        alert("Không thể lưu phân xe. Vui lòng kiểm tra quyền BTC.");
    }
}

// ==================== 6. ĐIỀU HƯỚNG VIEW & MENU ====================
function switchExploreSubTab(subTab) {
    const validTabs = ['delegates', 'sports', 'stories'];
    currentExploreSubTab = validTabs.includes(subTab) ? subTab : 'delegates';

    const boxes = {
        delegates: document.getElementById('explore-sub-delegates'),
        sports: document.getElementById('explore-sub-sports'),
        stories: document.getElementById('explore-sub-stories')
    };
    const btns = {
        delegates: document.getElementById('explore-subtab-delegates'),
        sports: document.getElementById('explore-subtab-sports'),
        stories: document.getElementById('explore-subtab-stories')
    };

    validTabs.forEach(tab => {
        const isActive = tab === currentExploreSubTab;
        if (boxes[tab]) {
            if (isActive) boxes[tab].classList.remove('hidden');
            else boxes[tab].classList.add('hidden');
        }
        if (btns[tab]) {
            btns[tab].className = isActive
                ? 'px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-fast-dark text-white shadow-2xs transition'
                : 'px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold text-slate-600 hover:bg-slate-100 transition';
        }
    });

    if (currentExploreSubTab === 'sports') {
        selectSportTab(currentSportTab);
    } else if (currentExploreSubTab === 'stories') {
        renderStoriesList();
    } else {
        updateDelegatesUI();
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function openSportDisciplinePage(sportName) {
    openSportTournamentPage(sportName || 'Pickleball');
}

function renderTournamentView() {
    let totalRegs = 0;
    const branchCounts = { FHN: 0, FDN: 0, FSG: 0 };
    allDelegatesData.forEach(d => {
        const sp = Array.isArray(d.sports) ? d.sports.filter(s => SPORTS_LIST.includes(s)) : [];
        if (sp.length > 0) {
            totalRegs += sp.length;
            const br = getMemberBranch(d);
            if (branchCounts[br] !== undefined) branchCounts[br] += sp.length;
        }
    });

    const totEl = document.getElementById('tourney-total-registrations');
    if (totEl) totEl.textContent = totalRegs;
    const maxBr = Math.max(1, branchCounts.FHN, branchCounts.FDN, branchCounts.FSG);
    ['FHN', 'FDN', 'FSG'].forEach(br => {
        const c = document.getElementById('tourney-count-' + br.toLowerCase());
        if (c) c.textContent = branchCounts[br];
        const bar = document.getElementById('tourney-bar-' + br.toLowerCase());
        if (bar) bar.style.width = Math.round(branchCounts[br] / maxBr * 100) + '%';
    });

    const cardsBox = document.getElementById('tournament-sports-cards');
    if (!cardsBox) return;

    const sportMeta = {
        'Pickleball': { icon: PICKLEBALL_ICON, theme: 'pb', date: 'Sáng 10/07', place: 'Sân Pickleball FLC', fmt: 'MLP cuộn sóng · chạm 45 điểm' },
        'Bóng đá':   { icon: '⚽', theme: 'fb', date: '10–11/07',   place: 'Sân bóng FLC Quảng Bình', fmt: 'Vòng tròn 3 miền' },
        'Cầu lông':  { icon: '🏸', theme: 'bm', date: 'Sáng 10/07', place: 'Sân Cầu lông FLC', fmt: 'Đồng đội 3 miền' }
    };

    cardsBox.innerHTML = SPORTS_LIST.map(sport => {
        const meta = sportMeta[sport] || { icon: '🏅', theme: 'pb', date: '10–11/07', place: '', fmt: '' };
        const athletes = allDelegatesData.filter(d => Array.isArray(d.sports) && d.sports.includes(sport));
        const cnt = { FHN: 0, FDN: 0, FSG: 0 };
        athletes.forEach(d => { const b = getMemberBranch(d); if (cnt[b] !== undefined) cnt[b]++; });
        const tot = Math.max(1, athletes.length);
        const st = (typeof sportTournamentsData !== 'undefined' && sportTournamentsData[sport]) || null;
        const ms = (st && Array.isArray(st.matches)) ? st.matches : [];
        const done = ms.filter(m => (Number(m.scoreA) || 0) + (Number(m.scoreB) || 0) > 0 && !m.isLive).length;
        const live = ms.some(m => m.isLive);
        const status = live ? '<span class="ht-sc-live">● LIVE</span>'
            : (ms.length ? `<span class="ht-sc-chip">${done}/${ms.length} trận</span>` : '<span class="ht-sc-chip">Sắp diễn ra</span>');
        const seg = (b, c) => cnt[b] ? `<i style="width:${cnt[b] / tot * 100}%;background:${c}" title="${b}: ${cnt[b]}"></i>` : '';
        return `
            <article onclick="openSportDisciplinePage(${jsArg(sport)}, false)" class="ht-sc ht-sc-${meta.theme}">
                <div class="ht-sc-top">
                    <div class="ht-sc-ic">${meta.icon}</div>
                    ${status}
                    <h3>${escapeHTML(sport)}</h3>
                    <div class="ht-sc-fmt">${escapeHTML(meta.fmt)}</div>
                </div>
                <div class="ht-sc-body">
                    <div class="ht-sc-meta">
                        <span><i data-lucide="calendar-days" class="w-4 h-4"></i>${escapeHTML(meta.date)}</span>
                        <span><i data-lucide="map-pin" class="w-4 h-4"></i>${escapeHTML(meta.place)}</span>
                    </div>
                    <div class="ht-sc-count"><b>${athletes.length}</b><span>vận động viên</span></div>
                    <div class="ht-sc-stack">${seg('FHN', '#14B8A6')}${seg('FDN', '#FF6B35')}${seg('FSG', '#E5B92E')}</div>
                    <div class="ht-sc-legend">
                        <span><i style="background:var(--th-14b8a6,#14B8A6)"></i>FHN <b>${cnt.FHN}</b></span>
                        <span><i style="background:var(--th-ff6b35,#FF6B35)"></i>FDN <b>${cnt.FDN}</b></span>
                        <span><i style="background:var(--th-e5b92e,#E5B92E)"></i>FSG <b>${cnt.FSG}</b></span>
                    </div>
                    <button type="button" onclick="event.stopPropagation(); openSportDisciplinePage(${jsArg(sport)}, false);" class="ht-sc-btn">
                        Vào trang ${escapeHTML(sport)} <span aria-hidden="true">→</span>
                    </button>
                </div>
            </article>
        `;
    }).join('');
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function switchPageView(view, subTab = null) {
    if (view === 'honor') {
        navigateToHomeSection('vinh-danh');
        return;
    }
    if (view === 'sports') {
        openSportTournamentPage(currentSportTab || 'Pickleball', 'teams');
        return;
    }
    const targetView = view === 'explore' ? (subTab || 'delegates') : view;
    currentPageView = targetView;
    if (targetView === 'home') {
        setActiveDesktopNav(null);
    }

    const views = {
        home: document.getElementById('home-view'),
        program: document.getElementById('program-view'),
        register: document.getElementById('register-view'),
        tournament: document.getElementById('tournament-view'),
        sportTourney: document.getElementById('sport-tourney-view'),
        delegates: document.getElementById('delegates-view'),
        stories: document.getElementById('stories-view'),
        about: document.getElementById('about-view'),
        luckydraw: document.getElementById('luckydraw-view')
    };

    Object.keys(views).forEach(key => {
        if (!views[key]) return;
        if (key === targetView) {
            views[key].classList.remove('hidden');
        } else {
            views[key].classList.add('hidden');
        }
    });

    if (targetView === 'home') {
        setActiveDesktopNav(null);
    } else {
        setActiveDesktopNav(`nav-link-${targetView}`);
    }
    if (targetView === 'about') {
        renderHonorView();   // Con người FAST (vinh danh) nằm ở trang Về F30N
    }

    if (targetView === 'register') {
        resetPageRegisterForm();
    } else if (targetView === 'tournament') {
        renderTournamentView();
    } else if (targetView === 'sportTourney') {
        renderSportTournamentView();
    } else if (targetView === 'delegates') {
        updateDelegatesUI();
    } else if (targetView === 'stories') {
        renderStoriesList();
    } else if (targetView === 'luckydraw') {
        selectPrizeCard(currentPrize);
        updatePrizeCardsUI();
        updateWinnerHistoryUI();
    }

    onPageViewChangedForDb();
    syncHomeHeroFx();
    updateSyncIndicator();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

const DESKTOP_NAV_IDS = [
    'nav-link-program',
    'nav-link-dia-diem',
    'nav-link-an-pham',
    'nav-link-vinh-danh',
    'nav-link-about',
    'nav-link-tournament',
    'nav-link-delegates',
    'nav-link-stories',
    'nav-link-luckydraw'
];

function setActiveDesktopNav(activeId = null) {
    DESKTOP_NAV_IDS.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        if (activeId && id === activeId) {
            el.classList.add('nav-link-active');
        } else {
            el.classList.remove('nav-link-active');
        }
    });
    // Đang ở mục con thì nhóm "Sự kiện" cũng sáng lên
    const inGroup = !!(activeId && document.getElementById(activeId)?.closest('#desktop-explore-menu'));
    document.getElementById('nav-link-explore')?.classList.toggle('nav-link-active', inGroup);
}

let isManualNavScrolling = false;
let manualNavScrollTimer = null;

function navigateToHomeSection(sectionId) {
    // Khối có thể nằm ở trang khác (vd. Ban chỉ đạo đã chuyển sang trang "Về F30N")
    const owner = document.getElementById(sectionId)?.closest('[data-view]')?.dataset.view || 'home';
    if (currentPageView !== owner) {
        switchPageView(owner);
    }
    isManualNavScrolling = true;
    clearTimeout(manualNavScrollTimer);
    manualNavScrollTimer = setTimeout(() => {
        isManualNavScrolling = false;
    }, 900);

    setActiveDesktopNav(`nav-link-${sectionId}`);
    setTimeout(() => {
        const targetElement = document.getElementById(sectionId);
        if (targetElement) {
            targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, 60);
}

const HOME_SCROLL_SECTIONS = ['dia-diem', 'an-pham'];
let scrollSpyTicking = false;

function updateDesktopNavOnScroll() {
    if (currentPageView !== 'home' || isManualNavScrolling) return;

    const triggerLine = window.scrollY + 180;
    let activeSection = null;

    for (const secId of HOME_SCROLL_SECTIONS) {
        const el = document.getElementById(secId);
        if (!el) continue;
        const top = el.offsetTop;
        const bottom = top + el.offsetHeight;
        if (triggerLine >= top && triggerLine < bottom) {
            activeSection = secId;
            break;
        }
    }

    if (!activeSection) {
        const firstEl = document.getElementById(HOME_SCROLL_SECTIONS[0]);
        if (firstEl && triggerLine < firstEl.offsetTop) {
            setActiveDesktopNav(null);
            return;
        }
        const lastId = HOME_SCROLL_SECTIONS[HOME_SCROLL_SECTIONS.length - 1];
        const lastEl = document.getElementById(lastId);
        if (lastEl && triggerLine >= lastEl.offsetTop + lastEl.offsetHeight) {
            activeSection = lastId;
        }
    }

    setActiveDesktopNav(activeSection ? `nav-link-${activeSection}` : null);
}

window.addEventListener('scroll', () => {
    if (scrollSpyTicking) return;
    scrollSpyTicking = true;
    requestAnimationFrame(() => {
        updateDesktopNavOnScroll();
        scrollSpyTicking = false;
    });
}, { passive: true });

let isMobileMenuOpen = false;
function setMobileMenuIconState(isOpen) {
    const wrapper = document.getElementById('menu-toggle-wrapper');
    if (wrapper) {
        wrapper.innerHTML = isOpen
            ? '<i id="menu-toggle-icon" data-lucide="x" class="w-6 h-6 transition-transform duration-300"></i>'
            : '<i id="menu-toggle-icon" data-lucide="menu" class="w-6 h-6 transition-transform duration-300"></i>';
    } else {
        const menuIcon = document.getElementById('menu-toggle-icon');
        if (menuIcon) {
            menuIcon.setAttribute('data-lucide', isOpen ? 'x' : 'menu');
        }
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function toggleMobileMenu() {
    isMobileMenuOpen = !isMobileMenuOpen;
    const mobileMenu = document.getElementById('mobile-menu');

    if (isMobileMenuOpen) {
        if (mobileMenu) mobileMenu.classList.remove('hidden');
        setMobileMenuIconState(true);
    } else {
        closeMobileMenu();
    }
}

function collapseMobileExploreSubmenu() {
    const sub = document.getElementById('mobile-explore-submenu');
    const chev = document.getElementById('mobile-explore-chevron');
    if (sub) sub.classList.add('hidden');
    if (chev) chev.classList.remove('rotate-180');
    document.getElementById('mobile-explore-btn')?.setAttribute('aria-expanded', 'false');
}

function toggleMobileExploreSubmenu() {
    const sub = document.getElementById('mobile-explore-submenu');
    const chev = document.getElementById('mobile-explore-chevron');
    if (!sub) return;
    const willOpen = sub.classList.contains('hidden');
    sub.classList.toggle('hidden', !willOpen);
    if (chev) chev.classList.toggle('rotate-180', willOpen);
    document.getElementById('mobile-explore-btn')?.setAttribute('aria-expanded', String(willOpen));
}

function toggleDesktopExploreMenu(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('desktop-explore-menu');
    const chev = document.getElementById('desktop-explore-chevron');
    if (!menu) return;
    const willOpen = menu.classList.contains('hidden');
    menu.classList.toggle('hidden', !willOpen);
    if (chev) chev.classList.toggle('rotate-180', willOpen);
    document.getElementById('nav-link-explore')?.setAttribute('aria-expanded', String(willOpen));
}

function closeDesktopExploreMenu() {
    const menu = document.getElementById('desktop-explore-menu');
    const chev = document.getElementById('desktop-explore-chevron');
    if (menu) menu.classList.add('hidden');
    if (chev) chev.classList.remove('rotate-180');
    document.getElementById('nav-link-explore')?.setAttribute('aria-expanded', 'false');
}

function switchConNguoiFastSection(sec) {
    const honorBtn = document.getElementById('cnfast-subtab-honor');
    const emagBtn = document.getElementById('cnfast-subtab-emag');
    const honorBlock = document.getElementById('cnfast-honor-block');
    const emagBlock = document.getElementById('cnfast-emag-block');
    const isEmag = sec === 'emag';

    if (honorBlock) honorBlock.classList.toggle('hidden', isEmag);
    if (emagBlock) emagBlock.classList.toggle('hidden', !isEmag);

    if (honorBtn) {
        honorBtn.className = !isEmag
            ? 'px-4 py-2 rounded-xl text-xs font-extrabold bg-fast-dark text-white transition'
            : 'px-4 py-2 rounded-xl text-xs font-extrabold text-fast-textMain hover:bg-fast-body transition';
    }
    if (emagBtn) {
        emagBtn.className = isEmag
            ? 'px-4 py-2 rounded-xl text-xs font-extrabold bg-fast-dark text-white transition'
            : 'px-4 py-2 rounded-xl text-xs font-extrabold text-fast-textMain hover:bg-fast-body transition';
    }
}

document.addEventListener('click', (e) => {
    const dd = document.getElementById('desktop-explore-dropdown');
    if (dd && !dd.contains(e.target)) {
        closeDesktopExploreMenu();
    }
});

function closeMobileMenu() {
    isMobileMenuOpen = false;
    collapseMobileExploreSubmenu();
    const mobileMenu = document.getElementById('mobile-menu');
    if (mobileMenu) mobileMenu.classList.add('hidden');
    setMobileMenuIconState(false);
}

// ==================== 7. NÉN ẢNH NHỎ GỌN CHO REALTIME DATABASE (GÓI FREE) ====================
function compressAvatarToSquareDataUrl(file, maxSize = AVATAR_TARGET_SIZE, quality = AVATAR_TARGET_QUALITY) {
    return new Promise((resolve, reject) => {
        const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
        if (!file || !allowedMimes.has(file.type)) {
            reject(new Error("Chỉ chấp nhận ảnh định dạng JPG, PNG hoặc WEBP."));
            return;
        }
        if (file.size > MAX_AVATAR_RAW_BYTES) {
            reject(new Error("Dung lượng ảnh vượt quá 5MB. Vui lòng chọn ảnh nhẹ hơn."));
            return;
        }

        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                const side = Math.min(img.width, img.height);
                const sx = Math.floor((img.width - side) / 2);
                const sy = Math.floor((img.height - side) / 2);

                // Không phóng to ảnh nhỏ hơn maxSize
                const render = (size, q) => {
                    const canvas = document.createElement('canvas');
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext('2d');
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';
                    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
                    // WebP nhẹ hơn JPEG; trình duyệt không xuất được WebP (Safari) trả về PNG -> dùng JPEG
                    const webp = canvas.toDataURL('image/webp', q);
                    return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', q);
                };
                const target = Math.max(1, Math.min(maxSize, side));

                // Ảnh nhiều chi tiết: giảm dần chất lượng rồi tới kích thước cho vừa mức mong muốn
                let compressed = '';
                for (const [size, q] of [[target, quality], [target, 0.52], [Math.min(target, 360), 0.6], [Math.min(target, 240), 0.68], [Math.min(target, 240), 0.52]]) {
                    compressed = render(size, q);
                    if (compressed.length <= AVATAR_BUDGET_CHARS) break;
                }
                if (compressed.length > MAX_AVATAR_DATAURL_CHARS) {
                    reject(new Error("Ảnh sau nén vẫn vượt ngưỡng dung lượng cho phép. Vui lòng chọn ảnh khác."));
                    return;
                }
                resolve(compressed);
            };
            img.onerror = () => reject(new Error("Không thể đọc ảnh đã chọn."));
            img.src = ev.target.result;
        };
        reader.onerror = () => reject(new Error("Lỗi khi tải file ảnh."));
        reader.readAsDataURL(file);
    });
}

// Sinh mã đăng ký bằng crypto.getRandomValues (không dùng Math.random).
// Loại bỏ sai lệch modulo bằng rejection sampling. Tính duy nhất được Rules đảm bảo qua codeIndex/{code}.
function generateRegCode(usedCodes = new Set()) {
    const n = REG_CODE_ALPHABET.length;
    const limit = 256 - (256 % n);
    for (let attempt = 0; attempt < 50; attempt++) {
        let out = '';
        while (out.length < REG_CODE_LENGTH) {
            const buf = new Uint8Array(REG_CODE_LENGTH * 2);
            window.crypto.getRandomValues(buf);
            for (const b of buf) {
                if (b < limit && out.length < REG_CODE_LENGTH) out += REG_CODE_ALPHABET[b % n];
            }
        }
        const code = REG_CODE_PREFIX + out;
        if (!usedCodes.has(code)) return code;
    }
    throw new Error('Không sinh được mã đăng ký duy nhất.');
}

// Khóa phoneIndex = SĐT đã chuẩn hóa (0xxxxxxxxx). Nhánh phoneIndex KHÔNG ai đọc được ngoài BTC,
// nên không cần băm (băm với salt nằm ở client không bảo vệ được gì vì không gian SĐT rất nhỏ).
function phoneIndexKey(rawPhone) {
    const clean = normalizeVietnamPhone(rawPhone);
    return isValidVietnamPhone(clean) ? clean : '';
}

function isSafeAvatarDataUrl(val) {
    return typeof val === 'string'
        && val.length <= MAX_AVATAR_DATAURL_CHARS
        && SAFE_AVATAR_DATAURL_REGEX.test(val);
}

function resolveAvatarForDatabase(avatarValue) {
    if (!isSafeAvatarDataUrl(avatarValue)) return null;
    return avatarValue;
}

function setAvatarPreviewUI(prefix, dataUrl) {
    pendingAvatarData[prefix] = dataUrl || '';
    const imgEl = document.getElementById(`${prefix}-avatar-preview`);
    const phEl = document.getElementById(`${prefix}-avatar-placeholder`);
    const clearBtn = document.getElementById(`${prefix}-avatar-clear`);

    if (dataUrl) {
        if (imgEl) {
            imgEl.src = dataUrl;
            imgEl.classList.remove('hidden');
        }
        if (phEl) phEl.classList.add('hidden');
        if (clearBtn) clearBtn.classList.remove('hidden');
    } else {
        if (imgEl) {
            imgEl.src = '';
            imgEl.classList.add('hidden');
        }
        if (phEl) phEl.classList.remove('hidden');
        if (clearBtn) clearBtn.classList.add('hidden');
    }
}

function handleAvatarFileChange(event, prefix) {
    const file = event.target?.files?.[0];
    if (!file) return;

    compressAvatarToSquareDataUrl(file, AVATAR_TARGET_SIZE, AVATAR_TARGET_QUALITY)
        .then((dataUrl) => {
            const approxKb = Math.round((dataUrl.length * 3) / 4 / 1024);
            setAvatarPreviewUI(prefix, dataUrl);
            showToast(`Đã nén ảnh chân dung (~${approxKb} KB) cho thẻ đại biểu!`);
        })
        .catch((err) => {
            alert(err.message || "Không thể xử lý ảnh.");
            event.target.value = '';
        });
}

function clearAvatarSelection(prefix) {
    const fileInput = document.getElementById(`${prefix}-avatar-file`);
    if (fileInput) fileInput.value = '';
    setAvatarPreviewUI(prefix, '');
}

function getDelegateAvatarKey(item) {
    return String(item?.delegateKey || item?.firebaseKey || item?.id || '').trim();
}

function delegateHasRemoteAvatar(item) {
    if (!item) return false;
    const key = getDelegateAvatarKey(item);
    if (key && avatarCache.has(key)) return false; // Đã tải xong (có hoặc không có ảnh)
    if (isSafeAvatarDataUrl(item.avatar)) return false;
    return Boolean(item.hasAvatar && key);
}

function getDelegateAvatarSrc(item) {
    const key = getDelegateAvatarKey(item);
    if (key && avatarCache.has(key)) {
        const cached = avatarCache.get(key);
        if (isSafeAvatarDataUrl(cached)) return cached;
    }
    if (item && isSafeAvatarDataUrl(item.avatar)) {
        if (key) avatarCache.set(key, item.avatar);
        return item.avatar;
    }
    return buildInitialsAvatarDataUrl(item?.name);
}

const initialsAvatarCache = new Map();
function buildInitialsAvatarDataUrl(rawName) {
    const words = String(rawName || 'FAST 30').trim().split(/\s+/).filter(Boolean);
    const initials = (words.length >= 2 ? words[words.length - 2][0] + words[words.length - 1][0] : (words[0] || 'F').slice(0, 2)).toUpperCase();
    if (initialsAvatarCache.has(initials)) return initialsAvatarCache.get(initials);
    const safe = initials.replace(/[&<>"']/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00898E"/><stop offset="1" stop-color="#004A4D"/></linearGradient></defs><rect width="256" height="256" fill="url(#g)"/><text x="128" y="140" text-anchor="middle" dominant-baseline="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="104" fill="#FDE047">${safe}</text></svg>`;
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    initialsAvatarCache.set(initials, url);
    return url;
}

function getAvatarImgAttrs(item) {
    const key = getDelegateAvatarKey(item);
    const needLazy = delegateHasRemoteAvatar(item);
    return `loading="lazy" decoding="async" data-avatar-key="${escapeHTML(key)}" data-has-avatar="${needLazy ? '1' : '0'}"`;
}

// ----- Lưu ảnh đại diện trên máy người xem (IndexedDB) để lần mở trang sau không tải lại từ Firebase -----
// Phiên bản ảnh = updatedAt (hoặc createdAt) của đại biểu: sửa thông tin/đổi ảnh thì tự tải lại.
// Mọi lỗi (chế độ ẩn danh, hết chỗ, trình duyệt cũ) đều bỏ qua và tải từ Firebase như trước.
const AVATAR_DISK_MAX_AGE_MS = 30 * 24 * 3600 * 1000;
const AVATAR_DISK_SETTLE_MS = 60 * 1000;   // vừa sửa xong: ảnh có thể chưa ghi kịp, chưa lưu xuống máy
const AVATAR_DISK_TIMEOUT_MS = 1500;       // IndexedDB bị treo thì không chờ
let avatarDiskPromise = null;

function openAvatarDisk() {
    if (!avatarDiskPromise) {
        avatarDiskPromise = new Promise(resolve => {
            try {
                const req = indexedDB.open('f30n-avatars', 1);
                req.onupgradeneeded = () => req.result.createObjectStore('avatars');
                req.onsuccess = () => {
                    req.result.onversionchange = () => req.result.close();
                    resolve(req.result);
                };
                req.onerror = req.onblocked = () => resolve(null);
            } catch (_) { resolve(null); }
        });
    }
    return avatarDiskPromise;
}

function getAvatarVersion(key) {
    const d = allDelegatesData.find(x => (x.firebaseKey || x.id) === key);
    return Number(d?.updatedAt || d?.createdAt) || 0;
}

function readAvatarDisk(key, version) {
    if (!version) return Promise.resolve(null);
    const read = openAvatarDisk().then(disk => disk && new Promise(resolve => {
        const req = disk.transaction('avatars').objectStore('avatars').get(key);
        req.onsuccess = () => {
            const row = req.result;
            const ok = row && row.version === version && Date.now() - row.savedAt < AVATAR_DISK_MAX_AGE_MS && isSafeAvatarDataUrl(row.url);
            resolve(ok ? row.url : null);
        };
        req.onerror = () => resolve(null);
    })).catch(() => null);
    return Promise.race([read, new Promise(resolve => setTimeout(resolve, AVATAR_DISK_TIMEOUT_MS, null))]);
}

function writeAvatarDisk(key, version, url) {
    if (!version || !url || Date.now() - version < AVATAR_DISK_SETTLE_MS) return;
    openAvatarDisk().then(disk => {
        disk?.transaction('avatars', 'readwrite').objectStore('avatars').put({ version, url, savedAt: Date.now() }, key);
    }).catch(() => {});
}

// Xóa khỏi máy ảnh của đại biểu đã bị xóa hoặc đã gỡ ảnh
function pruneAvatarDisk() {
    if (!allDelegatesData.length) return;
    const keep = new Set(allDelegatesData.filter(d => d.hasAvatar).map(d => d.firebaseKey || d.id));
    openAvatarDisk().then(disk => {
        if (!disk) return;
        const store = disk.transaction('avatars', 'readwrite').objectStore('avatars');
        const req = store.getAllKeys();
        req.onsuccess = () => req.result.forEach(k => { if (!keep.has(k)) store.delete(k); });
    }).catch(() => {});
}

// Tải sẵn đúng 1 ảnh của slide kế tiếp để chuyển slide không bị nháy
function preloadSlideAvatar(item) {
    if (item && delegateHasRemoteAvatar(item)) loadAvatarByKey(getDelegateAvatarKey(item));
}

function loadAvatarByKey(key) {
    const cleanKey = String(key || '').trim();
    if (!cleanKey) return Promise.resolve(null);
    if (avatarCache.has(cleanKey)) {
        return Promise.resolve(avatarCache.get(cleanKey));
    }
    if (avatarPendingFetches.has(cleanKey)) {
        return avatarPendingFetches.get(cleanKey);
    }

    // Ảnh chưa có trong bộ nhớ -> đọc bản lưu trên máy, không có mới cần kết nối (khách xem có thể đang ngắt kết nối để tiết kiệm)
    const version = getAvatarVersion(cleanKey);
    const req = readAvatarDisk(cleanKey, version)
        .then(saved => saved || withDbOnline(() => db.ref('avatars/' + cleanKey).once('value')).then(snap => {
            writeAvatarDisk(cleanKey, version, isSafeAvatarDataUrl(snap.val()) ? snap.val() : null);
            return snap.val();
        }))
        .then((raw) => {
            const safeUrl = isSafeAvatarDataUrl(raw) ? raw : null;
            avatarCache.set(cleanKey, safeUrl);
            if (safeUrl) {
                document.querySelectorAll(`img[data-avatar-key="${cleanKey}"]`).forEach(img => {
                    img.src = safeUrl;
                    img.setAttribute('data-has-avatar', '0');
                });
            }
            return safeUrl;
        })
        .catch(() => {
            avatarCache.set(cleanKey, null);
            return null;
        })
        .finally(() => {
            avatarPendingFetches.delete(cleanKey);
        });

    avatarPendingFetches.set(cleanKey, req);
    return req;
}

function ensureLazyAvatarObserver() {
    if (lazyAvatarObserver || typeof IntersectionObserver === 'undefined') return lazyAvatarObserver;
    lazyAvatarObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const img = entry.target;
            const key = img.getAttribute('data-avatar-key');
            observer.unobserve(img);
            if (key) {
                loadAvatarByKey(key);
            }
        });
    }, { rootMargin: '180px 0px' });
    return lazyAvatarObserver;
}

function hydrateLazyAvatars(rootEl = document) {
    const imgs = rootEl.querySelectorAll('img[data-has-avatar="1"][data-avatar-key]');
    if (!imgs.length) return;
    const observer = ensureLazyAvatarObserver();
    imgs.forEach(img => {
        const key = img.getAttribute('data-avatar-key');
        if (!key) return;
        if (avatarCache.has(key)) {
            const cached = avatarCache.get(key);
            if (isSafeAvatarDataUrl(cached)) img.src = cached;
            img.setAttribute('data-has-avatar', '0');
            return;
        }
        if (observer) {
            observer.observe(img);
        } else {
            loadAvatarByKey(key);
        }
    });
}

function buildDelegateBadgeCardHtml(item) {
    const avatarSrc = getDelegateAvatarSrc(item);
    const branch = getMemberBranch(item);
    const sportsList = Array.isArray(item.sports) && item.sports.length ? item.sports.join(', ') : 'Chưa chọn';
    const busLabel = normalizeBusLabel(item.bus);
    const rels = isAdminLoggedIn ? getRelativesArray(item) : [];
    const relCount = getRelativesCount(item);

    const relativesBlock = relCount > 0
        ? `
            <div class="pt-3.5 border-t border-white/15 text-xs sm:text-sm">
                <div class="font-bold text-fast-sun mb-2">👨‍👩‍👧 Người thân đi kèm (${relCount})</div>
                ${rels.length > 0 ? `
                    <div class="flex flex-wrap gap-2">
                        ${rels.map(r => `
                            <span class="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs text-white/95 font-medium">
                                ${escapeHTML(r.name || 'Người đi kèm')}${r.relation ? ` · ${escapeHTML(r.relation)}` : ''}${r.dob ? ` · NS ${escapeHTML(formatDobDisplay(r.dob))}` : ''}
                            </span>
                        `).join('')}
                    </div>
                ` : `<div class="text-xs text-teal-100/90">Đã đăng ký kèm ${relCount} người thân (thông tin chi tiết được bảo mật).</div>`}
            </div>
        `
        : '';

    const roleText = item.role || item.group || 'CBNV FAST';

    // extras.js (tải thẻ PNG) đọc dữ liệu qua các thuộc tính data-badge-*: đổi giao diện thì giữ nguyên các thuộc tính này
    // Tên gọi (chữ cuối) phóng to, họ và đệm ở dòng trên
    const nameWords = String(item.name || '').trim().split(/\s+/).filter(Boolean);
    const givenName = nameWords.pop() || 'FASTer';
    const familyName = nameWords.join(' ');
    return `
        <div class="dl-card">
            <span hidden data-badge-marker="${escapeHTML(item.code || '')}"></span>
            <div class="dl-photo"><img src="${avatarSrc}" ${getAvatarImgAttrs(item)} alt="${escapeHTML(item.name || 'CBNV')}"></div>
            <div class="dl-top">
                ${buildFast30CardLogoHtml()}
                <p class="dl-top-title">FAST 30 NĂM · 1997–2027</p>
            </div>

            <div class="dl-body">
                <span class="dl-branch"><span data-badge-field="branch">CHI NHÁNH ${escapeHTML(branch)}</span></span>
                <h4 class="dl-name" aria-label="${escapeHTML(item.name || '')}">
                    ${familyName ? `<span class="dl-family${familyName.length > 16 ? ' is-long' : ''}">${escapeHTML(familyName)}</span> ` : ''}<span class="dl-given${givenName.length > 6 ? ' is-long' : ''}">${escapeHTML(givenName)}</span>
                </h4>
                <p class="dl-role" data-badge-field="role">${escapeHTML(roleText)}</p>
                ${buildBadgeStampHtml()}

                <div class="dl-stats">
                    ${busLabel ? `
                    <div data-badge-row="3" data-badge-label="Xe di chuyển resort" data-badge-value="🚌 ${escapeHTML(busLabel)}">
                        <span class="dl-label">Xe đi resort</span>
                        <strong class="dl-gold${busLabel.length > 6 ? ' is-long' : ''}">${escapeHTML(busLabel)}</strong>
                    </div>` : ''}
                    <div>
                        <span class="dl-label">Mã đại biểu</span>
                        <strong>${escapeHTML(String(item.code || 'FAST30-XXXX').replace(/^FAST30-/, ''))}</strong>
                    </div>
                    <div data-badge-row="2" data-badge-label="Môn thể thao" data-badge-value="${escapeHTML(sportsList)}">
                        <span class="dl-label">Môn thể thao</span>
                        <strong class="dl-gold${sportsList.length > 12 ? ' is-long' : ''}">${escapeHTML(sportsList)}</strong>
                    </div>
                </div>
                ${relativesBlock}
            </div>

            <div class="dl-foot" data-badge-event="FLC Quảng Bình · 09–12/07/2027">
                <div class="dl-foot-info">
                    <div><span class="dl-label">Thời gian</span><strong>09–12/07/2027</strong></div>
                    <div><span class="dl-label">Địa điểm</span><strong>FLC Quảng Bình</strong></div>
                </div>
                ${buildBadgeQrHtml(item)}
            </div>
        </div>
    `;
}

// Tên trên slide: họ và đệm màu trắng, tên gọi màu vàng cỡ lớn, chữ chạy vào lần lượt
function buildSlideNameHtml(rawName, animate = true) {
    const words = String(rawName || '').trim().split(/\s+/).filter(Boolean);
    const given = words.pop() || 'FASTer';
    const family = words.join(' ');
    const html = (t, delay) => animate ? F30Fx.lettersHtml(t.toUpperCase(), escapeHTML, delay, 32) : escapeHTML(t.toUpperCase());
    return `${family ? `<span class="sl-family">${html(family, 250)}</span> ` : ''}<span class="sl-given">${html(given, 250 + family.length * 32)}</span>`;
}

// Con dấu trang trí: ai có thẻ là đã đăng ký
function buildBadgeStampHtml() {
    return `
        <svg class="dl-stamp" viewBox="0 0 200 200" aria-hidden="true">
            <defs><path id="dl-st-a" d="M100 100m-76 0a76 76 0 0 1 152 0"/><path id="dl-st-b" d="M100 100m-87 0a87 87 0 0 0 174 0"/></defs>
            <circle cx="100" cy="100" r="97" fill="#FFF8E6"/><circle cx="100" cy="100" r="92" fill="none" stroke="#C6281E" stroke-width="4"/><circle cx="100" cy="100" r="66" fill="none" stroke="#C6281E" stroke-width="2"/>
            <g fill="#C6281E" font-size="17" font-weight="700" text-anchor="middle" letter-spacing="1"><text><textPath href="#dl-st-a" startOffset="50%">FAST 30 NĂM</textPath></text><text><textPath href="#dl-st-b" startOffset="50%">ĐẠI BIỂU</textPath></text></g>
            <path d="M84 53l11 11 21-24" fill="none" stroke="#C6281E" stroke-width="8"/>
            <g transform="rotate(-11 100 104)"><rect x="-8" y="76" width="216" height="56" rx="7" fill="#C6281E" stroke="#FFF8E6" stroke-width="4"/><text x="100" y="117" fill="#fff" font-size="37" font-weight="700" text-anchor="middle">ĐÃ ĐĂNG KÝ</text></g>
        </svg>`;
}

function openDelegateCardModal(codeOrId) {
    const found = allDelegatesData.find(d => d.code === codeOrId || d.id === codeOrId || d.firebaseKey === codeOrId)
        || winningHistory.find(w => w.code === codeOrId || w.id === codeOrId);
    if (!found) return;
    const bodyEl = document.getElementById('delegate-card-modal-body');
    if (bodyEl) bodyEl.innerHTML = buildDelegateBadgeCardHtml(found) + buildBadgeActionsHtml(found, true) + buildSelfEditButtonHtml(found);
    document.getElementById('delegate-card-modal')?.classList.remove('hidden');
    if (delegateHasRemoteAvatar(found)) loadAvatarByKey(getDelegateAvatarKey(found));
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeDelegateCardModal() {
    document.getElementById('delegate-card-modal')?.classList.add('hidden');
}

// ==================== 8. ĐĂNG KÝ (TRANG RIÊNG & MODAL) ====================
function toggleRelativeDobField(selectEl, dobWrapperClass) {
    const row = selectEl?.closest('div[id]');
    if (!row) return;
    const dobBox = row.querySelector(`.${dobWrapperClass}`);
    if (!dobBox) return;
    const isChild = String(selectEl.value || '').startsWith('Trẻ em');
    if (isChild) {
        dobBox.classList.remove('hidden');
    } else {
        dobBox.classList.add('hidden');
        const inp = dobBox.querySelector('input[type="date"]');
        if (inp) inp.value = '';
    }
}

function formatDobDisplay(rawDob) {
    const clean = String(rawDob || '').trim();
    if (!clean) return '';
    const m = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
    return clean;
}

function buildRelativeAgeOptionsHtml(selectedType) {
    const val = String(selectedType || 'Người lớn (Từ 12 tuổi)');
    const isAdult = val === 'Người lớn (Từ 12 tuổi)' || val === 'Người lớn';
    const isSenior = val === 'Người cao tuổi (Từ 60 tuổi)';
    const isChild2to12 = val === 'Trẻ em (2 - 12 tuổi)' || val === 'Trẻ em (> 6 tuổi)';
    const isInfantUnder2 = val === 'Trẻ em (Dưới 2 tuổi)' || val === 'Trẻ em (< 6 tuổi)';
    return `
        <option value="Người lớn (Từ 12 tuổi)" ${isAdult ? 'selected' : ''}>Người lớn (Từ 12 tuổi)</option>
        <option value="Người cao tuổi (Từ 60 tuổi)" ${isSenior ? 'selected' : ''}>Người cao tuổi (Từ 60 tuổi)</option>
        <option value="Trẻ em (2 - 12 tuổi)" ${isChild2to12 ? 'selected' : ''}>Trẻ em (2 - 12 tuổi)</option>
        <option value="Trẻ em (Dưới 2 tuổi)" ${isInfantUnder2 ? 'selected' : ''}>Trẻ em (Dưới 2 tuổi)</option>
    `;
}

function addPageRelativeRow(name = '', relation = 'Vợ/Chồng', type = 'Người lớn (Từ 12 tuổi)', dob = '') {
    const container = document.getElementById('p-relatives-container');
    if (!container) return;

    const rowId = 'p-rel-row-' + Date.now() + Math.floor(Math.random() * 1000);
    const isChild = String(type || '').startsWith('Trẻ em');
    container.insertAdjacentHTML('beforeend', `
        <div id="${rowId}" class="p-3.5 rounded-2xl bg-fast-body border border-fast-border space-y-2.5 text-xs">
            <div class="flex items-center justify-between">
                <span class="font-extrabold text-fast-dark">Người thân đi kèm</span>
                <button type="button" onclick="document.getElementById('${rowId}').remove()" class="text-red-500 hover:text-red-600 font-bold">Xóa dòng</button>
            </div>
            <input type="text" value="${escapeHTML(name)}" maxlength="80" placeholder="Họ và tên người thân..." class="p-rel-name-input w-full px-3 py-2 rounded-xl border border-fast-border bg-white outline-none">
            <div class="grid grid-cols-2 gap-2">
                <select class="p-rel-relation-input px-3 py-2 rounded-xl border border-fast-border bg-white outline-none">
                    <option value="Vợ/Chồng" ${relation === 'Vợ/Chồng' ? 'selected' : ''}>Vợ / Chồng</option>
                    <option value="Con cái" ${relation === 'Con cái' ? 'selected' : ''}>Con cái</option>
                    <option value="Bố/Mẹ" ${relation === 'Bố/Mẹ' ? 'selected' : ''}>Bố / Mẹ</option>
                </select>
                <select onchange="toggleRelativeDobField(this, 'p-rel-dob-wrap')" class="p-rel-type-input px-3 py-2 rounded-xl border border-fast-border bg-white outline-none">
                    ${buildRelativeAgeOptionsHtml(type)}
                </select>
            </div>
            <div class="p-rel-dob-wrap ${isChild ? '' : 'hidden'} pt-1">
                <label class="block text-xs font-bold text-fast-dark mb-1">Ngày tháng năm sinh của trẻ *</label>
                <input type="date" value="${escapeHTML(dob)}" max="2027-07-12" class="p-rel-dob-input w-full px-3 py-2 rounded-xl border border-fast-border bg-white outline-none">
            </div>
        </div>
    `);
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

async function handlePageRegistrationSubmit(event) {
    event.preventDefault();

    if (!registrationOpen && !isAdminLoggedIn) {
        alert('Cổng đăng ký hiện đang đóng. Vui lòng liên hệ đầu mối chi nhánh / Ban Chỉ Đạo F30N.');
        return;
    }

    if (!document.getElementById('p-reg-consent')?.checked) {
        alert('Vui lòng tick ô đồng ý về việc sử dụng thông tin cá nhân và hình ảnh trước khi đăng ký.');
        return;
    }

    const selectedSports = Array.from(
        document.querySelectorAll('input[name="p-reg-sports"]:checked')
    ).map(cb => cb.value);

    const rawRelatives = [];
    document.querySelectorAll('#p-relatives-container > div').forEach(row => {
        const relNameInput = row.querySelector('.p-rel-name-input');
        rawRelatives.push({
            name: relNameInput ? relNameInput.value : '',
            relation: row.querySelector('.p-rel-relation-input')?.value,
            type: row.querySelector('.p-rel-type-input')?.value,
            dob: row.querySelector('.p-rel-dob-input')?.value || ''
        });
    });

    const validation = normalizeAndValidateDelegateInput({
        name: document.getElementById('p-reg-name').value,
        group: document.getElementById('p-reg-group').value,
        role: document.getElementById('p-reg-role').value,
        phone: document.getElementById('p-reg-phone').value,
        email: document.getElementById('p-reg-email').value,
        travel: document.getElementById('p-reg-travel').value,
        activity: document.getElementById('p-reg-activity').value,
        sports: selectedSports,
        relatives: rawRelatives
    });

    if (validation.error) {
        alert(validation.error);
        return;
    }

    const note = normalizeShortText(document.getElementById('p-reg-note')?.value || '', 300);
    const clean = validation.data;

    // Chống trùng SĐT do Firebase Rules đảm nhiệm (phoneIndex/{sđt} chỉ tạo mới được, chỉ BTC đọc được)
    const phoneKey = phoneIndexKey(clean.phone);
    if (!phoneKey) {
        alert('Số điện thoại không hợp lệ.');
        return;
    }
    // BTC có quyền ghi đè phoneIndex nên Rules KHÔNG chặn trùng khi BTC đăng ký hộ -> tự kiểm tra trước
    if (isAdminLoggedIn) {
        try {
            const owner = (await withDbOnline(() => db.ref('phoneIndex/' + phoneKey).once('value'))).val();
            if (owner) {
                const who = allDelegatesData.find(d => (d.firebaseKey || d.id) === owner);
                alert(`Số điện thoại này đã được đăng ký${who ? ` cho "${who.name}" (${who.code})` : ''}. Hãy sửa đăng ký đó thay vì tạo mới.`);
                return;
            }
        } catch (e) {
            console.warn('Không kiểm tra được trùng SĐT:', e?.code || e);
            alert('Không kiểm tra được trùng số điện thoại. Vui lòng thử lại.');
            return;
        }
    }

    const submitBtn = document.getElementById('btn-p-reg-submit');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Đang lưu đăng ký...';
    }

    try {
        const usedCodes = new Set(allDelegatesData.map(d => String(d.code || '').toUpperCase()));
        const regCode = generateRegCode(usedCodes);
        const resolvedAvatar = resolveAvatarForDatabase(pendingAvatarData['p-reg']);

        const relCount = Array.isArray(clean.relatives) ? clean.relatives.length : 0;
        const newSeatsCount = 1 + relCount;
        const suggestedBus = suggestBusForNewRegistration(clean.branch, clean.role, newSeatsCount);
        const newKey = db.ref('delegates').push().key;

        // 1. Nhánh công khai (KHÔNG chứa SĐT, Email, Ngày sinh trẻ em, hay chuỗi base64 ảnh)
        const publicRecord = {
            code: regCode,
            name: clean.name,
            company: clean.company,
            group: clean.group,
            branch: clean.branch,
            role: clean.role,
            travel: clean.travel,
            activity: clean.activity,
            bus: suggestedBus,
            hasAvatar: Boolean(resolvedAvatar),
            sports: clean.sports.length > 0 ? clean.sports : null,
            relativesCount: relCount,
            createdAt: firebase.database.ServerValue.TIMESTAMP
        };

        // 2. Nhánh bảo mật PII (chỉ BTC có quyền đọc)
        const privateRecord = {
            code: regCode,
            phone: phoneKey,   // phải trùng khóa phoneIndex (Rules kiểm tra)
            email: clean.email || null,
            note: note || null,
            relatives: clean.relatives,
            // Đồng ý xử lý dữ liệu cá nhân & hình ảnh (NĐ 13/2023) – lưu làm bằng chứng, chỉ BTC đọc được
            consent: true,
            consentAt: firebase.database.ServerValue.TIMESTAMP,
            createdAt: firebase.database.ServerValue.TIMESTAMP
        };

        // Ghi ATOMIC một lệnh: nếu phoneIndex/{sđt} hoặc codeIndex/{mã} đã tồn tại thì CẢ lệnh bị Rules từ chối
        const multiUpdate = {
            ['delegates/' + newKey]: publicRecord,
            ['delegates_private/' + newKey]: privateRecord,
            ['phoneIndex/' + phoneKey]: newKey,
            ['codeIndex/' + regCode]: newKey
        };
        if (resolvedAvatar) multiUpdate['avatars/' + newKey] = resolvedAvatar;
        // Khách có thể đang ngắt kết nối: bật lại trong lúc ghi, nếu không lệnh ghi sẽ treo trong hàng đợi
        try {
            await withDbOnline(() => db.ref().update(multiUpdate));
        } catch (err) {
            // Rules cũ trên Firebase chưa có trường consent: ghi lại không kèm 2 trường này để đăng ký không bị chặn
            if (!(err && err.code === 'PERMISSION_DENIED')) throw err;
            const fallback = { ...multiUpdate, ['delegates_private/' + newKey]: { ...privateRecord } };
            delete fallback['delegates_private/' + newKey].consent;
            delete fallback['delegates_private/' + newKey].consentAt;
            await withDbOnline(() => db.ref().update(fallback));
        }
        lastCreatedCode = regCode;
        if (resolvedAvatar) avatarCache.set(newKey, resolvedAvatar);

        document.getElementById('p-succ-name').textContent = clean.name;
        document.getElementById('p-succ-code').textContent = regCode;
        const badgeEl = document.getElementById('p-succ-badge-card');
        if (badgeEl) { const succItem = { ...publicRecord, id: newKey, firebaseKey: newKey, avatar: resolvedAvatar }; badgeEl.innerHTML = buildDelegateBadgeCardHtml(succItem) + buildBadgeActionsHtml(succItem, false); }
        document.getElementById('page-register-form-view').classList.add('hidden');
        document.getElementById('page-register-success-view').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
        showToast(`Đăng ký thành công! Mã: ${regCode} · Dự kiến: ${suggestedBus}`);
    } catch (error) {
        console.error("Lỗi lưu đăng ký trang riêng:", error);
        if (error && error.code === 'PERMISSION_DENIED') {
            alert("Số điện thoại này đã được đăng ký (hoặc yêu cầu bị từ chối). Nếu bạn chưa đăng ký, vui lòng liên hệ đầu mối chi nhánh / Ban Chỉ Đạo F30N.");
        } else {
            alert("Có lỗi xảy ra khi lưu thông tin lên Firebase, vui lòng kiểm tra lại.");
        }
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Xác nhận đăng ký';
        }
    }
}

function resetPageRegisterForm() {
    const form = document.getElementById('page-registration-form');
    if (form) form.reset();
    populateDepartmentDropdownForForm('p-reg', '');
    clearAvatarSelection('p-reg');
    const relContainer = document.getElementById('p-relatives-container');
    if (relContainer) relContainer.innerHTML = '';
    const succView = document.getElementById('page-register-success-view');
    const formView = document.getElementById('page-register-form-view');
    if (succView) succView.classList.add('hidden');
    if (formView) formView.classList.remove('hidden');
}

function openRegisterModal() {
    const formView = document.getElementById('register-form-view');
    const succView = document.getElementById('register-success-view');
    const modal = document.getElementById('register-modal');
    if (formView) formView.classList.remove('hidden');
    if (succView) succView.classList.add('hidden');
    if (modal) modal.classList.remove('hidden');
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeRegisterModal() {
    document.getElementById('register-modal')?.classList.add('hidden');
}

function copyRegCode() {
    if (lastCreatedCode) {
        copyTextFallback(lastCreatedCode);
        showToast(`Đã sao chép mã: ${lastCreatedCode}`);
    }
}

function switchToLookupFromSuccess() {
    closeRegisterModal();
    openLookupModal();
    if (lastCreatedCode) {
        document.getElementById('lookup-query').value = lastCreatedCode;
        performLookup(lastCreatedCode);
    }
}

// ==================== 9. TAB THỂ THAO THEO MÔN & CHI NHÁNH ====================
function getMemberBranch(item) {
    const code = extractBranchCode(`${item.branch || ''} ${item.group || ''} ${item.company || ''}`);
    return code || 'KHÁC';
}

function selectSportTab(sportName) {
    currentSportTab = sportName;
    currentSportPage = 1;
    SPORTS_LIST.forEach(s => {
        const btn = document.getElementById(`sport-tab-${s}`);
        if (!btn) return;
        if (s === sportName) {
            btn.className = 'sport-tab-btn px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold bg-fast-dark text-white shadow transition';
        } else {
            btn.className = 'sport-tab-btn px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold bg-fast-card text-fast-textMain border border-fast-border hover:border-fast-primary transition';
        }
    });
    renderSportsView();
}

function setSportBranchFilter(branch) {
    currentSportBranch = branch;
    currentSportPage = 1;
    ['ALL', 'FHN', 'FDN', 'FSG'].forEach(b => {
        const btn = document.getElementById(`sport-branch-${b}`);
        if (!btn) return;
        btn.className = (b === branch)
            ? 'px-3.5 py-2 rounded-xl text-xs font-bold bg-fast-primary text-white'
            : 'px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200';
    });
    renderSportsView();
}

function handleSportSearchInput(event) {
    currentSportSearch = String(event.target.value || '').trim();
    currentSportPage = 1;
    renderSportsView();
}

function goToSportPage(pageNum) {
    currentSportPage = pageNum;
    renderSportsView();
    const sec = document.getElementById('explore-sub-sports');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderSportsPagination(totalItems) {
    const paginationBox = document.getElementById('sports-pagination');
    const infoEl = document.getElementById('sports-page-info');
    const buttonsEl = document.getElementById('sports-page-buttons');
    if (!paginationBox || !infoEl || !buttonsEl) return;

    if (totalItems <= SPORTS_PAGE_SIZE) {
        paginationBox.classList.add('hidden');
        buttonsEl.innerHTML = '';
        infoEl.textContent = '';
        return;
    }

    const totalPages = Math.ceil(totalItems / SPORTS_PAGE_SIZE);
    if (currentSportPage > totalPages) currentSportPage = totalPages;
    if (currentSportPage < 1) currentSportPage = 1;

    const startIdx = (currentSportPage - 1) * SPORTS_PAGE_SIZE + 1;
    const endIdx = Math.min(currentSportPage * SPORTS_PAGE_SIZE, totalItems);

    paginationBox.classList.remove('hidden');
    infoEl.innerHTML = `Hiển thị <b>${startIdx}–${endIdx}</b> / <b>${totalItems}</b> bản ghi (Trang ${currentSportPage}/${totalPages})`;

    let btnsHtml = `
        <button type="button" onclick="goToSportPage(${currentSportPage - 1})" ${currentSportPage === 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-xl border border-fast-border font-bold text-xs ${currentSportPage === 1 ? 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-400' : 'bg-white hover:bg-slate-50 text-fast-dark cursor-pointer'}">
            ← Trước
        </button>
    `;

    for (let p = 1; p <= totalPages; p++) {
        const isActive = p === currentSportPage;
        btnsHtml += `
            <button type="button" onclick="goToSportPage(${p})" aria-label="Trang ${p}" class="w-8 h-8 rounded-xl font-bold text-xs transition cursor-pointer ${isActive ? 'bg-fast-dark text-white shadow-xs' : 'bg-white border border-fast-border text-slate-600 hover:bg-slate-50'}">
                ${p}
            </button>
        `;
    }

    btnsHtml += `
        <button type="button" onclick="goToSportPage(${currentSportPage + 1})" ${currentSportPage === totalPages ? 'disabled' : ''} class="px-3 py-1.5 rounded-xl border border-fast-border font-bold text-xs ${currentSportPage === totalPages ? 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-400' : 'bg-white hover:bg-slate-50 text-fast-dark cursor-pointer'}">
            Sau →
        </button>
    `;

    buttonsEl.innerHTML = btnsHtml;
}

function buildPortraitMemberCardHtml(item, badgeLabel, badgeClass = 'bg-fast-dark text-white') {
    const avatarSrc = getDelegateAvatarSrc(item);
    const branch = getMemberBranch(item);
    const deptOrSub = item.role || item.group || branch || 'CBNV FAST';
    const busLabel = normalizeBusLabel(item.bus);
    const adminBtns = (isAdminLoggedIn && currentPageView === 'delegates') ? `
        <div class="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-1 text-xs">
            <button type="button" onclick="event.stopPropagation(); openEditModal(${jsArg(item.firebaseKey || item.id)})" class="px-2 py-1 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold">Sửa</button>
            <button type="button" onclick="event.stopPropagation(); deleteDelegateRecord(${jsArg(item.firebaseKey || item.id)})" class="px-2 py-1 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 font-bold">Xóa</button>
        </div>
    ` : '';

    return `
        <div onclick="openDelegateCardModal(${jsArg(item.code || item.id)})" class="cursor-pointer bg-fast-card rounded-2xl overflow-hidden border border-fast-border hover:border-fast-primary shadow-xs hover:shadow-md transition-all flex flex-col justify-between group">
            <div>
                <div class="aspect-square w-full bg-slate-100 relative overflow-hidden">
                    <img src="${avatarSrc}" ${getAvatarImgAttrs(item)} alt="${escapeHTML(item.name || '')}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
                    <span class="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-full text-xs font-extrabold shadow-xs ${badgeClass}">
                        ${escapeHTML(badgeLabel)}
                    </span>
                    ${busLabel ? `<span class="absolute top-2 right-2 px-2 py-0.5 rounded-xl bg-fast-ink/85 text-fast-sun font-mono text-xs font-bold">${escapeHTML(busLabel)}</span>` : ''}
                </div>
                <div class="p-3 space-y-0.5">
                    <h3 class="font-display font-extrabold text-sm text-fast-dark leading-snug line-clamp-2">${escapeHTML(item.name || '')}</h3>
                    <p class="text-xs text-fast-textMuted line-clamp-1">${escapeHTML(deptOrSub)}</p>
                </div>
            </div>
            ${adminBtns ? `<div class="px-3 pb-2.5">${adminBtns}</div>` : ''}
        </div>
    `;
}

function renderSportsView() {
    SPORTS_LIST.forEach(sport => {
        const countEl = document.getElementById(`sport-count-${sport}`);
        if (!countEl) return;
        const count = allDelegatesData.filter(d => Array.isArray(d.sports) && d.sports.includes(sport)).length;
        countEl.textContent = count;
    });

    const exportSportBtn = document.getElementById('admin-export-sport-btn');
    if (exportSportBtn) {
        if (isAdminLoggedIn) exportSportBtn.classList.remove('hidden');
        else exportSportBtn.classList.add('hidden');
    }

    const allSportAthletes = allDelegatesData.filter(d => Array.isArray(d.sports) && d.sports.includes(currentSportTab));
    const fhnSportCount = allSportAthletes.filter(d => getMemberBranch(d) === 'FHN').length;
    const fdnSportCount = allSportAthletes.filter(d => getMemberBranch(d) === 'FDN').length;
    const fsgSportCount = allSportAthletes.filter(d => getMemberBranch(d) === 'FSG').length;

    const eyebrowEl = document.getElementById('sport-hero-eyebrow');
    if (eyebrowEl) eyebrowEl.textContent = `● ${currentSportTab.toUpperCase()} · HỘI THAO FAST 30 NĂM`;
    const heroTotEl = document.getElementById('sport-hero-total');
    if (heroTotEl) heroTotEl.textContent = allSportAthletes.length;

    const heroStatsEl = document.getElementById('sport-hero-group-stats');
    if (heroStatsEl) {
        heroStatsEl.innerHTML = `
            <div class="p-2.5 rounded-2xl bg-white/10">
                <span class="block text-xs font-bold text-amber-200">Hà Nội (FHN)</span>
                <span class="text-lg font-black text-white">${fhnSportCount}</span>
            </div>
            <div class="p-2.5 rounded-2xl bg-white/10">
                <span class="block text-xs font-bold text-amber-200">Đà Nẵng (FDN)</span>
                <span class="text-lg font-black text-white">${fdnSportCount}</span>
            </div>
            <div class="p-2.5 rounded-2xl bg-white/10">
                <span class="block text-xs font-bold text-amber-200">Sài Gòn (FSG)</span>
                <span class="text-lg font-black text-white">${fsgSportCount}</span>
            </div>
        `;
    }

    const cFhn = document.getElementById('sport-branch-count-FHN');
    if (cFhn) cFhn.textContent = fhnSportCount;
    const cFdn = document.getElementById('sport-branch-count-FDN');
    if (cFdn) cFdn.textContent = fdnSportCount;
    const cFsg = document.getElementById('sport-branch-count-FSG');
    if (cFsg) cFsg.textContent = fsgSportCount;

    let list = allSportAthletes;
    if (currentSportBranch !== 'ALL') {
        list = list.filter(d => getMemberBranch(d) === currentSportBranch);
    }
    if (currentSportSearch) {
        list = list.filter(d => {
            const searchable = [d.name, d.code, getMemberBranch(d), d.group, d.role, d.company].join(' ');
            return matchesSearch(searchable, currentSportSearch);
        });
    }

    const totalEl = document.getElementById('sport-filtered-total');
    if (totalEl) totalEl.textContent = list.length;

    const groupedBox = document.getElementById('sports-grouped-cards');
    if (!groupedBox) return;

    if (list.length === 0) {
        groupedBox.innerHTML = `<div class="p-10 text-center text-slate-400 italic text-sm bg-fast-card rounded-3xl border border-fast-border">Chưa có vận động viên nào phù hợp ở môn ${escapeHTML(currentSportTab)}.</div>`;
        renderSportsPagination(0);
        return;
    }

    const totalFiltered = list.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / SPORTS_PAGE_SIZE));
    if (currentSportPage > totalPages) currentSportPage = totalPages;
    const startOffset = (currentSportPage - 1) * SPORTS_PAGE_SIZE;
    const pagedList = list.slice(startOffset, startOffset + SPORTS_PAGE_SIZE);

    const branchGroups = [
        { code: 'FHN', label: 'Đoàn Hà Nội (FHN)' },
        { code: 'FDN', label: 'Đoàn Đà Nẵng (FDN)' },
        { code: 'FSG', label: 'Đoàn Sài Gòn (FSG)' },
        { code: 'KHÁC', label: 'Đơn vị khác' }
    ];

    const sectionsHtml = branchGroups
        .map(bg => {
            const items = pagedList.filter(d => getMemberBranch(d) === bg.code);
            if (!items.length) return '';
            return `
                <div class="space-y-4">
                    <div class="flex items-center justify-between gap-2">
                        <h2 class="font-display font-extrabold text-xl sm:text-2xl text-fast-dark flex items-center gap-2">
                            <span class="w-2.5 h-2.5 rounded-full bg-fast-primary"></span>
                            <span>${escapeHTML(bg.label)}</span>
                        </h2>
                        <span class="px-3 py-1 rounded-full bg-fast-card border border-fast-border text-xs font-extrabold text-fast-dark">${items.length} VĐV</span>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                        ${items.map(it => buildPortraitMemberCardHtml(it, bg.code)).join('')}
                    </div>
                </div>
            `;
        })
        .filter(Boolean)
        .join('');

    groupedBox.innerHTML = sectionsHtml;
    renderSportDisciplinePanel(currentSportTab, allSportAthletes);
    renderSportsPagination(totalFiltered);
    hydrateLazyAvatars(groupedBox);
}

let badmintonSeedOffset = 0;

function buildStandingsTableHtml(sportTitle, athletes) {
    const branches = [
        { code: 'FHN', name: 'Đoàn Hà Nội (FHN)' },
        { code: 'FDN', name: 'Đoàn Đà Nẵng (FDN)' },
        { code: 'FSG', name: 'Đoàn Sài Gòn (FSG)' }
    ].map(b => {
        const count = athletes.filter(a => getMemberBranch(a) === b.code).length;
        return { ...b, count };
    }).sort((a, b) => b.count - a.count);

    return `
        <div class="bg-fast-card rounded-3xl p-5 sm:p-6 border border-fast-border shadow-xs space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <span class="text-xs font-extrabold uppercase tracking-wider text-fast-primary">BẢNG XẾP HẠNG · ${escapeHTML(sportTitle.toUpperCase())}</span>
                    <h3 class="font-display font-extrabold text-lg sm:text-xl text-fast-dark">Xếp Hạng Theo Đoàn & VĐV</h3>
                </div>
                <span class="text-xs font-bold text-fast-textMuted">Tổng: ${athletes.length} VĐV</span>
            </div>
            <div class="grid sm:grid-cols-3 gap-3 text-xs">
                ${branches.map((br, i) => `
                    <div class="p-3.5 rounded-2xl bg-fast-body border border-fast-border flex items-center justify-between">
                        <div>
                            <span class="text-xs font-extrabold uppercase text-fast-primary">#${i + 1}</span>
                            <div class="font-bold text-fast-dark">${escapeHTML(br.name)}</div>
                        </div>
                        <span class="px-2.5 py-1 rounded-xl bg-fast-dark text-white font-mono font-extrabold">${br.count} VĐV</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function buildBadmintonBracketAndScheduleHtml(athletes) {
    if (!athletes.length) {
        return `
            <div class="bg-fast-card rounded-3xl p-6 border border-fast-border text-xs text-fast-textMuted">
                Chưa có VĐV Cầu lông để bắt cặp và sinh lịch thi đấu tự động.
            </div>
        `;
    }

    const pool = [...athletes];
    const n = pool.length;
    const shift = n > 0 ? (badmintonSeedOffset % n) : 0;
    const ordered = pool.slice(shift).concat(pool.slice(0, shift));

    const pairs = [];
    for (let i = 0; i < ordered.length; i += 2) {
        if (i + 1 < ordered.length) {
            pairs.push({ type: 'Đôi', p1: ordered[i], p2: ordered[i + 1] });
        } else {
            pairs.push({ type: 'Đơn / Dự bị', p1: ordered[i], p2: null });
        }
    }

    const startTimeMinutes = 8 * 60; // 08:00
    const slotDuration = 20; // 20 phút / trận
    const matches = [];
    for (let m = 0; m < pairs.length; m += 2) {
        const matchIdx = Math.floor(m / 2) + 1;
        const mins = startTimeMinutes + (matchIdx - 1) * slotDuration;
        const hh = String(Math.floor(mins / 60)).padStart(2, '0');
        const mm = String(mins % 60).padStart(2, '0');
        const a = pairs[m];
        const b = pairs[m + 1] || null;
        matches.push({
            matchNo: matchIdx,
            timeSlot: `${hh}:${mm}`,
            court: `Sân ${(matchIdx % 2) + 1}`,
            sideA: a.p2 ? `${a.p1.name} (${getMemberBranch(a.p1)}) & ${a.p2.name} (${getMemberBranch(a.p2)})` : `${a.p1.name} (${getMemberBranch(a.p1)})`,
            sideB: b ? (b.p2 ? `${b.p1.name} (${getMemberBranch(b.p1)}) & ${b.p2.name} (${getMemberBranch(b.p2)})` : `${b.p1.name} (${getMemberBranch(b.p1)})`) : 'Miễn đấu / Chờ vòng sau'
        });
    }

    return `
        <div class="bg-fast-card rounded-3xl p-5 sm:p-6 border border-fast-border shadow-xs space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                    <span class="text-xs font-extrabold uppercase tracking-wider text-fast-orange">CẦU LÔNG · TỰ ĐỘNG BẮT CẶP & SINH LỊCH</span>
                    <h3 class="font-display font-extrabold text-lg sm:text-xl text-fast-dark">Danh Sách Cặp Đấu & Lịch Thi Đấu Dự Kiến</h3>
                </div>
                <button type="button" onclick="regenerateBadmintonSchedule()" class="px-4 py-2 rounded-xl btn-fast-orange text-xs font-extrabold shadow-xs">
                    🔄 Bắt cặp & Sinh lịch lại
                </button>
            </div>

            <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                ${pairs.map((pr, idx) => `
                    <div class="p-3.5 rounded-2xl bg-fast-body border border-fast-border space-y-1">
                        <div class="flex items-center justify-between font-extrabold text-fast-dark">
                            <span>Cặp #${idx + 1}</span>
                            <span class="px-2 py-0.5 rounded-xl bg-fast-primary/10 text-fast-primary text-xs">${escapeHTML(pr.type)}</span>
                        </div>
                        <div class="font-semibold text-fast-textMain">${escapeHTML(pr.p1.name)} <span class="text-xs text-fast-textMuted">(${getMemberBranch(pr.p1)})</span></div>
                        ${pr.p2 ? `<div class="font-semibold text-fast-textMain">${escapeHTML(pr.p2.name)} <span class="text-xs text-fast-textMuted">(${getMemberBranch(pr.p2)})</span></div>` : `<div class="italic text-slate-400">Chờ ghép / Dự bị</div>`}
                    </div>
                `).join('')}
            </div>

            <div class="overflow-x-auto rounded-2xl border border-slate-200">
                <table class="w-full text-left border-collapse text-xs">
                    <thead>
                        <tr class="bg-slate-50 text-slate-500 uppercase text-xs font-bold border-b border-slate-200">
                            <th class="p-3">Trận</th>
                            <th class="p-3">Giờ</th>
                            <th class="p-3">Sân</th>
                            <th class="p-3">Bên A</th>
                            <th class="p-3">Bên B</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${matches.map(mt => `
                            <tr class="border-b border-slate-100 last:border-none">
                                <td class="p-3 font-mono font-bold text-fast-dark">#${mt.matchNo}</td>
                                <td class="p-3 font-mono font-bold text-fast-primary">${escapeHTML(mt.timeSlot)}</td>
                                <td class="p-3 font-semibold">${escapeHTML(mt.court)}</td>
                                <td class="p-3 font-medium text-fast-textMain">${escapeHTML(mt.sideA)}</td>
                                <td class="p-3 font-medium text-fast-textMain">${escapeHTML(mt.sideB)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function regenerateBadmintonSchedule() {
    badmintonSeedOffset += 1;
    renderSportsView();
    showToast("Đã bắt cặp và sinh lịch thi đấu Cầu lông mới!");
}

function renderSportDisciplinePanel(sportName, athletes) {
    const panel = document.getElementById('sport-discipline-panel');
    if (!panel) return;

    if (sportName === 'Pickleball') {
        panel.innerHTML = `
            <div class="rounded-3xl p-5 sm:p-6 bg-gradient-to-r from-fast-deeper to-fast-primary text-white border border-fast-gold/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                <div class="space-y-1">
                    <span class="text-xs font-extrabold uppercase tracking-wider text-fast-sun">GIẢI PICKLEBALL FAST 30</span>
                    <h3 class="font-display font-extrabold text-lg sm:text-xl">Cổng Giải Đấu Pickleball FAST 30</h3>
                    <p class="text-xs text-teal-50/90">Xem chi tiết giải đấu, thể thức & bảng đấu Pickleball tại trang riêng của môn.</p>
                </div>
                <button type="button" onclick="openSportTournamentPage('Pickleball')" class="px-5 py-3 rounded-2xl btn-fast-orange text-xs sm:text-sm font-extrabold shadow-md shrink-0 text-center">
                    Mở trang giải Pickleball FAST 30 →
                </button>
            </div>
            ${buildStandingsTableHtml('Pickleball', athletes)}
        `;
        return;
    }

    if (sportName === 'Bóng đá') {
        panel.innerHTML = buildStandingsTableHtml('Bóng đá', athletes);
        return;
    }

    if (sportName === 'Cầu lông') {
        panel.innerHTML = buildBadmintonBracketAndScheduleHtml(athletes);
        return;
    }

    panel.innerHTML = '';
}

// ==================== 10. DANH SÁCH ĐẠI BIỂU, LỌC XE / NGƯỜI THÂN / PHÒNG BAN & PHÂN TRANG ====================
const DELEGATES_PAGE_SIZE = 20;
let currentDelegatePage = 1;

function getRelativesArray(item) {
    const key = item?.firebaseKey || item?.id;
    const priv = (isAdminLoggedIn && key && privateDelegatesMap[key]) ? privateDelegatesMap[key] : null;
    if (priv && Array.isArray(priv.relatives)) {
        return priv.relatives.filter(r => r && (r.name || r.relation || r.type));
    }
    if (Array.isArray(item?.relatives)) {
        return item.relatives.filter(r => r && (r.name || r.relation || r.type));
    }
    if (item?.relative && typeof item.relative === 'object' && (item.relative.name || item.relative.relation || item.relative.type)) {
        return [item.relative];
    }
    return [];
}

function getRelativesCount(item) {
    const detailed = getRelativesArray(item);
    if (detailed.length > 0) return detailed.length;
    if (typeof item?.relativesCount === 'number' && item.relativesCount > 0) {
        return item.relativesCount;
    }
    if (Array.isArray(item?.relativesPublic)) {
        return item.relativesPublic.length;
    }
    return 0;
}

function renderRelativesDetailHtml(item) {
    const count = getRelativesCount(item);
    if (count === 0) return '';

    const rels = isAdminLoggedIn ? getRelativesArray(item) : [];
    if (isAdminLoggedIn && rels.length > 0) {
        const itemsHtml = rels.map(r => {
            const relName = escapeHTML(r.name || 'Người đi kèm');
            const dobText = r.dob ? `NS: ${formatDobDisplay(r.dob)}` : '';
            const metaParts = [r.relation, r.type, dobText].filter(Boolean).map(escapeHTML);
            const metaText = metaParts.length > 0 ? ` (${metaParts.join(' · ')})` : '';
            return `<li>• <strong class="text-slate-700">${relName}</strong>${metaText}</li>`;
        }).join('');

        return `
            <div class="mt-2 pt-2 border-t border-slate-100 text-xs">
                <span class="font-bold text-amber-800 inline-flex items-center gap-1">
                    <span>👨‍👩‍👧 Người thân đi kèm (${rels.length}):</span>
                </span>
                <ul class="mt-1 space-y-0.5 text-slate-600">${itemsHtml}</ul>
            </div>
        `;
    }

    // Chế độ khách: chỉ hiển thị số lượng người thân (ẩn họ tên & ngày sinh trẻ em để bảo mật PII)
    return `
        <div class="mt-2 pt-2 border-t border-slate-100 text-xs">
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                👨‍👩‍👧 Đi cùng ${count} người thân
            </span>
        </div>
    `;
}

function setFilter(filterType) {
    currentFilter = filterType;
    currentDelegatePage = 1;
    const buttons = ['all', 'khach', 'fhn', 'fdn', 'fsg'];
    buttons.forEach(btn => {
        const el = document.getElementById(`btn-${btn}`);
        if (el) {
            el.className = (btn === filterType)
                ? "px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition bg-fast-dark text-white shadow-2xs"
                : "px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition bg-transparent text-slate-600 hover:bg-slate-100";
        }
    });
    updateDelegatesUI();
}

function toggleRelativesFilter() {
    onlyWithRelatives = !onlyWithRelatives;
    currentDelegatePage = 1;
    const btn = document.getElementById('btn-relatives');
    if (btn) {
        btn.className = onlyWithRelatives
            ? "px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition bg-amber-500 text-white border border-amber-500 shadow-2xs inline-flex items-center justify-center gap-1.5 shrink-0"
            : "px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 inline-flex items-center justify-center gap-1.5 shrink-0";
    }
    updateDelegatesUI();
}

function handleDepartmentFilterChange(event) {
    currentDepartmentFilter = event.target?.value || 'ALL';
    currentDelegatePage = 1;
    updateDelegatesUI();
}

function handleTravelFilterChange(event) {
    currentTravelFilter = event.target?.value || 'ALL';
    currentDelegatePage = 1;
    updateDelegatesUI();
}

function handleBusFilterChange(event) {
    currentBusFilter = event.target?.value || 'ALL';
    currentDelegatePage = 1;
    updateDelegatesUI();
}

function populateTravelFilterOptions() {
    const selectEl = document.getElementById('travel-filter-select');
    if (!selectEl) return;

    const travelCounts = new Map([
        ['Máy bay', 0],
        ['Tàu hỏa', 0],
        ['Tự túc', 0]
    ]);

    allDelegatesData.forEach(item => {
        const t = normalizeTravelMethod(item.travel);
        const seats = getDelegateSeatCount(item);
        travelCounts.set(t, (travelCounts.get(t) || 0) + seats);
    });

    const prev = currentTravelFilter;
    const icons = { 'Máy bay': '✈️', 'Tàu hỏa': '🚆', 'Tự túc': '🚗' };
    const optionsHtml = Array.from(travelCounts.entries())
        .map(([label, count]) => `<option value="${escapeHTML(label)}">${icons[label] || ''} ${escapeHTML(label)} (${count} người)</option>`)
        .join('');

    selectEl.innerHTML = `<option value="ALL">Tất cả phương tiện di chuyển</option>${optionsHtml}`;

    if (prev !== 'ALL' && travelCounts.has(prev)) {
        selectEl.value = prev;
    } else {
        currentTravelFilter = 'ALL';
        selectEl.value = 'ALL';
    }
}

function populateDepartmentOptions() {
    const selectEl = document.getElementById('department-filter-select');
    if (!selectEl) return;

    const deptSet = new Set();
    allDelegatesData.forEach(item => {
        const dept = String(item.role || item.department || '').trim();
        if (dept) deptSet.add(dept);
    });

    const sortedDepts = Array.from(deptSet).sort((a, b) => a.localeCompare(b, 'vi'));
    const prevValue = currentDepartmentFilter;

    selectEl.innerHTML = `<option value="ALL">Tất cả phòng ban / đơn vị (${deptSet.size})</option>` +
        sortedDepts.map(d => `<option value="${escapeHTML(d)}">${escapeHTML(d)}</option>`).join('');

    if (prevValue !== 'ALL' && deptSet.has(prevValue)) {
        selectEl.value = prevValue;
    } else {
        currentDepartmentFilter = 'ALL';
        selectEl.value = 'ALL';
    }
}

function populateBusFilterOptions() {
    const selectEl = document.getElementById('bus-filter-select');
    if (!selectEl) return;

    const busCounts = new Map();
    allDelegatesData.forEach(item => {
        const busName = normalizeBusLabel(item.bus);
        if (!busName) return;
        const seats = getDelegateSeatCount(item);
        busCounts.set(busName, (busCounts.get(busName) || 0) + seats);
    });

    const sortedBuses = Array.from(busCounts.keys()).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
    const prev = currentBusFilter;

    selectEl.innerHTML = `<option value="ALL">Tất cả xe 45 chỗ (${sortedBuses.length})</option>` +
        sortedBuses.map(b => `<option value="${escapeHTML(b)}">${escapeHTML(b)} (${busCounts.get(b)}/${BUS_CAPACITY} ghế)</option>`).join('');

    if (prev !== 'ALL' && busCounts.has(prev)) {
        selectEl.value = prev;
    } else {
        currentBusFilter = 'ALL';
        selectEl.value = 'ALL';
    }
}

function toggleLogisticsSummary() {
    const panel = document.getElementById('logistics-summary-panel');
    const label = document.getElementById('logistics-toggle-label');
    if (!panel) return;
    panel.classList.toggle('hidden');
    const isOpen = !panel.classList.contains('hidden');
    if (label) label.textContent = isOpen ? 'Ẩn thống kê phân xe' : 'Thống kê chi nhánh & phòng ban';
    if (isOpen) renderLogisticsSummary();
}

function renderLogisticsSummary() {
    const branchCardsEl = document.getElementById('logistics-branch-cards');
    const deptBodyEl = document.getElementById('logistics-dept-table-body');
    const grandTotalEl = document.getElementById('logistics-grand-total');
    if (!branchCardsEl || !deptBodyEl) return;

    const branchStats = {
        FHN: { cbnv: 0, rels: 0, buses: new Set(), plane: 0, train: 0, selfTravel: 0 },
        FDN: { cbnv: 0, rels: 0, buses: new Set(), plane: 0, train: 0, selfTravel: 0 },
        FSG: { cbnv: 0, rels: 0, buses: new Set(), plane: 0, train: 0, selfTravel: 0 }
    };

    const deptMap = new Map();

    allDelegatesData.forEach(item => {
        const branch = getMemberBranch(item);
        const rels = getRelativesCount(item);
        const dept = String(item.role || item.department || 'Chưa phân phòng ban').trim();
        const busLabel = normalizeBusLabel(item.bus);

        if (branchStats[branch]) {
            const seats = 1 + rels;
            const method = normalizeTravelMethod(item.travel);
            branchStats[branch].cbnv += 1;
            branchStats[branch].rels += rels;
            if (busLabel) branchStats[branch].buses.add(busLabel);
            if (method === 'Máy bay') {
                branchStats[branch].plane += seats;
            } else if (method === 'Tàu hỏa') {
                branchStats[branch].train += seats;
            } else {
                branchStats[branch].selfTravel += seats;
            }
        }

        if (!deptMap.has(dept)) {
            deptMap.set(dept, { dept, FHN: 0, FDN: 0, FSG: 0, rels: 0, total: 0 });
        }
        const row = deptMap.get(dept);
        if (branch === 'FHN' || branch === 'FDN' || branch === 'FSG') {
            row[branch] += 1;
        }
        row.rels += rels;
        row.total += 1 + rels;
    });

    const totalCbnv = branchStats.FHN.cbnv + branchStats.FDN.cbnv + branchStats.FSG.cbnv;
    const totalRels = branchStats.FHN.rels + branchStats.FDN.rels + branchStats.FSG.rels;
    if (grandTotalEl) {
        grandTotalEl.textContent = `Tổng: ${totalCbnv + totalRels} người (${totalCbnv} CBNV + ${totalRels} người thân)`;
    }

    const branchLabels = [
        { code: 'FHN', title: 'Chi nhánh Hà Nội (FHN)', startHint: 'Đầu số từ Xe 01' },
        { code: 'FDN', title: 'Chi nhánh Đà Nẵng (FDN)', startHint: 'Đầu số từ Xe 20' },
        { code: 'FSG', title: 'Chi nhánh Sài Gòn (FSG)', startHint: 'Đầu số từ Xe 30' }
    ];

    branchCardsEl.innerHTML = branchLabels.map(b => {
        const st = branchStats[b.code];
        const sum = st.cbnv + st.rels;
        const estBuses = st.buses.size || Math.ceil(sum / BUS_CAPACITY);
        return `
            <div class="p-3.5 rounded-2xl bg-fast-body border border-fast-border space-y-1">
                <div class="flex items-center justify-between gap-1">
                    <span class="text-xs font-extrabold text-fast-dark">${b.title}</span>
                    <span class="text-xs font-bold px-2 py-0.5 rounded-xl bg-sky-100 text-sky-800">${estBuses} xe 45 chỗ</span>
                </div>
                <div class="text-lg font-black text-fast-primary">${sum} người</div>
                <div class="text-xs text-slate-600">${st.cbnv} CBNV · ${st.rels} người thân · ${b.startHint}</div>
                <div class="text-xs text-emerald-700 font-semibold">✈️ Máy bay: ${st.plane} · 🚆 Tàu hỏa: ${st.train} · 🚗 Tự túc: ${st.selfTravel}</div>
            </div>
        `;
    }).join('');

    const rows = Array.from(deptMap.values()).sort((a, b) => b.total - a.total);
    deptBodyEl.innerHTML = rows.length === 0
        ? `<tr><td colspan="6" class="p-5 text-center text-slate-400 italic">Chưa có dữ liệu phòng ban.</td></tr>`
        : rows.map(r => `
            <tr class="border-b border-slate-100 last:border-none hover:bg-fast-body/70">
                <td class="p-3 pl-4 font-bold text-fast-textMain">${escapeHTML(r.dept)}</td>
                <td class="p-3 text-center font-mono">${r.FHN}</td>
                <td class="p-3 text-center font-mono">${r.FDN}</td>
                <td class="p-3 text-center font-mono">${r.FSG}</td>
                <td class="p-3 text-center font-mono text-amber-700 font-bold">${r.rels}</td>
                <td class="p-3 pr-4 text-right font-mono font-extrabold text-fast-dark">${r.total}</td>
            </tr>
        `).join('');
}

function handleSearchInput(event) {
    currentSearchQuery = String(event.target.value || '').trim();
    currentDelegatePage = 1;
    updateDelegatesUI();
}

function goToDelegatePage(pageNum) {
    currentDelegatePage = pageNum;
    updateDelegatesUI();
    const sec = document.getElementById('explore-sub-delegates');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderDelegatesPagination(totalItems) {
    const paginationBox = document.getElementById('delegates-pagination');
    const infoEl = document.getElementById('delegates-page-info');
    const buttonsEl = document.getElementById('delegates-page-buttons');
    if (!paginationBox || !infoEl || !buttonsEl) return;

    if (totalItems <= DELEGATES_PAGE_SIZE) {
        paginationBox.classList.add('hidden');
        buttonsEl.innerHTML = '';
        infoEl.textContent = '';
        return;
    }

    const totalPages = Math.ceil(totalItems / DELEGATES_PAGE_SIZE);
    if (currentDelegatePage > totalPages) currentDelegatePage = totalPages;
    if (currentDelegatePage < 1) currentDelegatePage = 1;

    const startIdx = (currentDelegatePage - 1) * DELEGATES_PAGE_SIZE + 1;
    const endIdx = Math.min(currentDelegatePage * DELEGATES_PAGE_SIZE, totalItems);

    paginationBox.classList.remove('hidden');
    infoEl.innerHTML = `Hiển thị <b>${startIdx}–${endIdx}</b> / <b>${totalItems}</b> bản ghi (Trang ${currentDelegatePage}/${totalPages})`;

    let btnsHtml = `
        <button type="button" onclick="goToDelegatePage(${currentDelegatePage - 1})" ${currentDelegatePage === 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-xl border border-fast-border font-bold text-xs ${currentDelegatePage === 1 ? 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-400' : 'bg-white hover:bg-slate-50 text-fast-dark cursor-pointer'}">
            ← Trước
        </button>
    `;

    for (let p = 1; p <= totalPages; p++) {
        const isActive = p === currentDelegatePage;
        btnsHtml += `
            <button type="button" onclick="goToDelegatePage(${p})" aria-label="Trang ${p}" class="w-8 h-8 rounded-xl font-bold text-xs transition cursor-pointer ${isActive ? 'bg-fast-dark text-white shadow-xs' : 'bg-white border border-fast-border text-slate-600 hover:bg-slate-50'}">
                ${p}
            </button>
        `;
    }

    btnsHtml += `
        <button type="button" onclick="goToDelegatePage(${currentDelegatePage + 1})" ${currentDelegatePage === totalPages ? 'disabled' : ''} class="px-3 py-1.5 rounded-xl border border-fast-border font-bold text-xs ${currentDelegatePage === totalPages ? 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-400' : 'bg-white hover:bg-slate-50 text-fast-dark cursor-pointer'}">
            Sau →
        </button>
    `;

    buttonsEl.innerHTML = btnsHtml;
}

function updateDelegatesUI() {
    const khachList = allDelegatesData.filter(item => item.group && (item.group.toLowerCase().includes('khách') || item.group.toLowerCase().includes('đối tác')));
    const fhnList = allDelegatesData.filter(item => getMemberBranch(item) === 'FHN');
    const fdnList = allDelegatesData.filter(item => getMemberBranch(item) === 'FDN');
    const fsgList = allDelegatesData.filter(item => getMemberBranch(item) === 'FSG');
    const withRelativesList = allDelegatesData.filter(item => getRelativesCount(item) > 0);

    const countAll = document.getElementById('count-all');
    const countKhach = document.getElementById('count-khach');
    const countFhn = document.getElementById('count-fhn');
    const countFdn = document.getElementById('count-fdn');
    const countFsg = document.getElementById('count-fsg');
    const countRelatives = document.getElementById('count-relatives');

    const exportDelBar = document.getElementById('admin-export-delegates-bar');
    if (exportDelBar) {
        if (isAdminLoggedIn) exportDelBar.classList.remove('hidden');
        else exportDelBar.classList.add('hidden');
    }
    const devMockBtn = document.getElementById('btn-gen-mock-delegates');
    const devClearBtn = document.getElementById('btn-clear-all-delegates');
    if (devMockBtn) devMockBtn.classList.toggle('hidden', !(isAdminLoggedIn && ENABLE_DEV_TOOLS));
    if (devClearBtn) devClearBtn.classList.toggle('hidden', !(isAdminLoggedIn && ENABLE_DEV_TOOLS));

    if (countAll) countAll.textContent = allDelegatesData.length;
    if (countKhach) countKhach.textContent = khachList.length;
    if (countFhn) countFhn.textContent = fhnList.length;
    if (countFdn) countFdn.textContent = fdnList.length;
    if (countFsg) countFsg.textContent = fsgList.length;
    if (countRelatives) countRelatives.textContent = withRelativesList.length;
    if (window.f30SyncBars) f30SyncBars(document.getElementById('delegates-hero'));

    populateDepartmentOptions();
    populateTravelFilterOptions();
    populateBusFilterOptions();

    const displayList = getFilteredDelegatesList();

    let totalRelativesCount = 0;
    allDelegatesData.forEach(item => {
        totalRelativesCount += getRelativesCount(item);
    });

    const statsTextEl = document.getElementById('stats-text');
    const statsDetailEl = document.getElementById('stats-detail');
    if (statsTextEl) statsTextEl.innerHTML = `Tổng số lượng tham dự thực tế: <b>${allDelegatesData.length + totalRelativesCount} người</b>`;
    if (statsDetailEl) statsDetailEl.innerHTML = `(Gồm <b>${allDelegatesData.length}</b> đại biểu chính thức và <b>${totalRelativesCount}</b> người thân đi kèm)`;

    const summaryPanel = document.getElementById('logistics-summary-panel');
    if (summaryPanel && !summaryPanel.classList.contains('hidden')) {
        renderLogisticsSummary();
    }

    const totalFiltered = displayList.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / DELEGATES_PAGE_SIZE));
    if (currentDelegatePage > totalPages) currentDelegatePage = totalPages;
    if (currentDelegatePage < 1) currentDelegatePage = 1;
    const startOffset = (currentDelegatePage - 1) * DELEGATES_PAGE_SIZE;
    const pagedList = displayList.slice(startOffset, startOffset + DELEGATES_PAGE_SIZE);

    const groupedCardsEl = document.getElementById('delegates-grouped-cards');
    const summaryEl = document.getElementById('delegates-filter-summary');
    if (summaryEl) {
        const branchName = currentFilter === 'fhn' ? 'Hà Nội (FHN)' : (currentFilter === 'fdn' ? 'Đà Nẵng (FDN)' : (currentFilter === 'fsg' ? 'Sài Gòn (FSG)' : 'Tất cả 3 miền'));
        summaryEl.textContent = `Đang xem ${pagedList.length} / ${totalFiltered} CBNV · ${branchName}`;
    }

    if (groupedCardsEl) {
        const branchGroups = [
            { code: 'FHN', label: 'Chi nhánh Hà Nội (FHN)' },
            { code: 'FDN', label: 'Chi nhánh Đà Nẵng (FDN)' },
            { code: 'FSG', label: 'Chi nhánh Sài Gòn (FSG)' },
            { code: 'KHÁC', label: 'Đơn vị khác' }
        ];
        groupedCardsEl.innerHTML = branchGroups
            .map(bg => {
                const items = pagedList.filter(d => getMemberBranch(d) === bg.code);
                if (!items.length) return '';
                return `
                    <div class="space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <h2 class="font-display font-extrabold text-xl sm:text-2xl text-fast-dark flex items-center gap-2">
                                <span class="w-2.5 h-2.5 rounded-full bg-fast-primary"></span>
                                <span>${escapeHTML(bg.label)}</span>
                            </h2>
                            <span class="px-3 py-1 rounded-full bg-fast-card border border-fast-border text-xs font-extrabold text-fast-dark">${items.length} CBNV</span>
                        </div>
                        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                            ${items.map(it => buildPortraitMemberCardHtml(it, bg.code)).join('')}
                        </div>
                    </div>
                `;
            })
            .filter(Boolean)
            .join('');
    }

    renderDelegatesPagination(totalFiltered);
    hydrateLazyAvatars();
}

// ==================== 11. TRA CỨU, FIREBASE AUTH ADMIN & CHỈNH SỬA ====================
function openLookupModal() {
    document.getElementById('lookup-modal').classList.remove('hidden');
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeLookupModal() {
    document.getElementById('lookup-modal').classList.add('hidden');
}

function handleLookupSubmit(event) {
    event.preventDefault();
    performLookup(document.getElementById('lookup-query').value.trim());
}

async function performLookup(query) {
    const resultDiv = document.getElementById('lookup-result');
    const cleanQuery = String(query || '').trim().toUpperCase();
    // Tra bằng SĐT chỉ dành cho BTC (SĐT nằm ở nhánh riêng tư)
    const digitsQuery = isAdminLoggedIn ? normalizeVietnamPhone(query) : '';
    resultDiv.classList.remove('hidden');

    // 1. Khớp chính xác mã (hoặc SĐT nếu là BTC) -> hiện thẻ ngay
    const found = allDelegatesData.find(item => {
        const code = (item.code || '').trim().toUpperCase();
        if (code && code === cleanQuery) return true;
        if (digitsQuery.length >= 4) {
            const phone = normalizeVietnamPhone(getDelegatePrivateData(item).phone);
            return Boolean(phone && phone.includes(digitsQuery));
        }
        return false;
    });
    if (found) {
        showLookupCard(found);
        return;
    }

    // 2. Tìm theo tên: không phân biệt dấu / hoa thường; mỗi từ gõ vào phải khớp ĐẦU một từ trong tên
    //    ("tuan" -> "Nguyễn Văn Tuấn"; "ha" -> "Thu Hà", "Hải" nhưng không khớp "Thanh")
    const tokens = normalizeSearchText(query).split(' ').filter(Boolean);
    const nameMatches = normalizeSearchText(query).length >= 2
        ? allDelegatesData.filter(item => {
            const words = normalizeSearchText(item.name).split(' ').filter(Boolean);
            return words.length > 0 && tokens.every(t => words.some(w => w.startsWith(t)));
        })
        : [];

    if (nameMatches.length === 1) {
        showLookupCard(nameMatches[0]);
    } else if (nameMatches.length > 1) {
        const MAX_ROWS = 30;
        const rows = nameMatches.slice(0, MAX_ROWS).map(item => `
            <button type="button" onclick="showLookupCardById(${jsArg(item.firebaseKey || item.id)})"
                    class="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-fast-body hover:bg-fast-primary/10 border border-fast-border text-left transition">
                <span class="min-w-0">
                    <span class="block font-bold text-sm text-fast-dark truncate">${escapeHTML(item.name || '')}</span>
                    <span class="block text-xs text-fast-textMuted truncate">${escapeHTML(getMemberBranch(item))} · ${escapeHTML(item.role || item.group || '')}</span>
                </span>
                <span class="font-mono text-xs font-bold text-fast-primary shrink-0">${escapeHTML(item.code || '')}</span>
            </button>
        `).join('');
        const more = nameMatches.length > MAX_ROWS
            ? `<p class="text-xs text-center text-fast-textMuted pt-1">Còn ${nameMatches.length - MAX_ROWS} kết quả khác, hãy nhập đầy đủ họ tên hơn.</p>`
            : '';
        resultDiv.innerHTML = `
            <p class="text-xs text-fast-textMuted mb-2">Tìm thấy <strong>${nameMatches.length}</strong> người. Chọn để xem thẻ:</p>
            <div class="space-y-2 max-h-[55vh] overflow-y-auto pr-1">${rows}</div>${more}`;
    } else {
        resultDiv.innerHTML = `<div class="p-4 rounded-2xl bg-fast-body border border-fast-border text-center text-xs text-slate-600">Không tìm thấy thông tin đăng ký. Hãy thử nhập họ tên (có hoặc không dấu) hoặc mã FAST30-… bạn đã nhận khi đăng ký. Nếu vẫn không thấy, liên hệ đầu mối chi nhánh hoặc Ban Chỉ Đạo F30N.</div>`;
    }
}

function showLookupCard(item) {
    const resultDiv = document.getElementById('lookup-result');
    if (!resultDiv || !item) return;
    resultDiv.classList.remove('hidden');
    resultDiv.innerHTML = buildDelegateBadgeCardHtml(item) + buildBadgeActionsHtml(item, false)
        + (typeof window.buildZaloGroupButtonHtml === 'function' ? window.buildZaloGroupButtonHtml(item) : '')
        + buildSelfEditButtonHtml(item);
    if (delegateHasRemoteAvatar(item)) loadAvatarByKey(getDelegateAvatarKey(item));
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function showLookupCardById(key) {
    showLookupCard(allDelegatesData.find(d => (d.firebaseKey || d.id) === key));
}

// ==================== SELF-EDIT: NGƯỜI ĐĂNG KÝ TỰ SỬA THÔNG TIN (xác minh bằng SĐT) ====================
// Luồng: bấm "Sửa thông tin của tôi" -> nhập SĐT đã đăng ký -> đăng nhập ẩn danh (Firebase Anonymous Auth)
//        -> ghi editClaims/{id}/{uid} = SĐT (Rules chỉ cho ghi nếu phoneIndex/{SĐT} === id)
//        -> được đọc delegates_private/{id} của mình và sửa các trường cho phép.
// KHÔNG được tự sửa: SĐT, chi nhánh, mã, xe (liên hệ BTC). Bị khóa khi BTC đóng cổng đăng ký.
// Mỗi lần sửa lưu bản cũ vào delegates_history/{id} để BTC khôi phục nếu cần.
let selfEditSession = null;   // { key, uid, phone, priv: { email, relatives, note } }

function buildSelfEditButtonHtml(item) {
    const key = item?.firebaseKey || item?.id;
    if (!key || !allDelegatesData.some(d => (d.firebaseKey || d.id) === key)) return '';
    if (!registrationOpen && !isAdminLoggedIn) return '';
    const action = isAdminLoggedIn
        ? `closeLookupModal(); closeDelegateCardModal(); openEditModal(${jsArg(key)})`
        : `openSelfEditVerify(${jsArg(key)})`;
    return `
        <div class="pt-3 text-center">
            <button type="button" onclick="${action}"
                    class="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-fast-primary/10 hover:bg-fast-primary/20 text-fast-dark text-xs font-bold transition">
                ✏️ ${isAdminLoggedIn ? 'Sửa (BTC)' : 'Đây là tôi – Sửa thông tin đăng ký'}
            </button>
        </div>`;
}

function openSelfEditVerify(key) {
    const delegate = allDelegatesData.find(d => (d.firebaseKey || d.id) === key);
    if (!delegate) return;
    document.getElementById('self-edit-key').value = key;
    document.getElementById('self-edit-name').textContent = delegate.name || '';
    document.getElementById('self-edit-phone').value = '';
    document.getElementById('self-edit-error').classList.add('hidden');
    document.getElementById('self-edit-verify-modal').classList.remove('hidden');
    setTimeout(() => document.getElementById('self-edit-phone')?.focus(), 50);
}

function closeSelfEditVerify() {
    document.getElementById('self-edit-verify-modal')?.classList.add('hidden');
}

function showSelfEditError(msg) {
    const el = document.getElementById('self-edit-error');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
}

async function handleSelfEditVerifySubmit(event) {
    event.preventDefault();
    const key = document.getElementById('self-edit-key').value;
    const phoneKey = phoneIndexKey(document.getElementById('self-edit-phone').value);
    if (!phoneKey) { showSelfEditError('Số điện thoại không hợp lệ.'); return; }
    if (!registrationOpen) { showSelfEditError('Cổng đăng ký đang đóng nên không tự sửa được. Vui lòng liên hệ BTC.'); return; }

    const btn = document.getElementById('btn-self-edit-verify');
    if (btn) { btn.disabled = true; btn.textContent = 'Đang xác minh…'; }
    try {
        // Tài khoản BTC/Trọng tài đang đăng nhập không được thay bằng phiên ẩn danh
        if (auth.currentUser && !auth.currentUser.isAnonymous) {
            if (isAdminLoggedIn) { closeSelfEditVerify(); openEditModal(key); return; }
            showSelfEditError('Bạn đang đăng nhập tài khoản Trọng tài. Vui lòng đăng xuất trước khi tự sửa đăng ký.');
            return;
        }
        if (!auth.currentUser) await auth.signInAnonymously();
        const uid = auth.currentUser.uid;

        const priv = await withDbOnline(async () => {
            await db.ref(`editClaims/${key}/${uid}`).set(phoneKey);   // Rules: chỉ thành công nếu SĐT khớp
            return (await db.ref('delegates_private/' + key).once('value')).val() || {};
        });

        selfEditSession = { key, uid, phone: phoneKey, priv };
        closeSelfEditVerify();
        closeLookupModal();
        closeDelegateCardModal();
        openEditModal(key, 'self');
    } catch (e) {
        console.warn('[Self-edit] Xác minh thất bại:', e?.code || e);
        if (e?.code === 'auth/operation-not-allowed' || e?.code === 'auth/admin-restricted-operation') {
            showSelfEditError('Chức năng tự sửa chưa được bật (BTC cần bật Anonymous sign-in). Vui lòng liên hệ BTC.');
        } else if (String(e?.code || e).toUpperCase().includes('PERMISSION_DENIED')) {
            showSelfEditError('Số điện thoại không khớp với đăng ký này. Nếu bạn đã đổi số, vui lòng liên hệ BTC.');
        } else {
            showSelfEditError('Không xác minh được. Vui lòng kiểm tra mạng và thử lại.');
        }
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Xác minh & sửa'; }
    }
}

// Bật/tắt các trường không được tự sửa + đổi tiêu đề modal
function applyEditModalMode(mode) {
    const isSelf = mode === 'self';
    ['edit-group', 'edit-company', 'edit-phone', 'edit-bus'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.disabled = isSelf;
        el.classList.toggle('bg-slate-100', isSelf);
        el.classList.toggle('cursor-not-allowed', isSelf);
    });
    const title = document.getElementById('edit-modal-title');
    const sub = document.getElementById('edit-modal-subtitle');
    if (title) title.textContent = isSelf ? 'Sửa Thông Tin Đăng Ký Của Bạn' : 'Cập Nhật Thông Tin Đại Biểu';
    if (sub) sub.textContent = isSelf
        ? 'Số điện thoại, chi nhánh và số xe không tự sửa được. Cần thay đổi các mục này, vui lòng liên hệ đầu mối chi nhánh / BTC.'
        : 'Chỉnh sửa thông tin đăng ký, phòng ban, số xe hoặc danh sách người thân đi kèm.';
}

// BTC: xem lịch sử tự sửa của một đại biểu và khôi phục bản trước
async function renderSelfEditHistory(key) {
    const box = document.getElementById('edit-history-box');
    const list = document.getElementById('edit-history-list');
    if (!box || !list) return;
    box.classList.add('hidden');
    list.innerHTML = '';
    if (!key || !isAdminLoggedIn) return;
    try {
        const snap = await db.ref('delegates_history/' + key).once('value');
        const entries = Object.entries(snap.val() || {}).sort((a, b) => (b[1]?.at || 0) - (a[1]?.at || 0));
        if (!entries.length || document.getElementById('edit-firebase-key')?.value !== key) return;
        list.innerHTML = entries.map(([hid, h]) => {
            const t = h?.at ? new Date(h.at).toLocaleString('vi-VN') : '?';
            const b = h?.before?.public || {};
            const summary = [b.name, b.role, b.travel].filter(Boolean).join(' · ');
            return `
                <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-amber-100">
                    <span class="min-w-0"><strong>${escapeHTML(t)}</strong> · bản trước: <span class="text-fast-textMuted">${escapeHTML(summary)}</span>${h?.before?.avatarChanged ? ' · <em>có đổi ảnh</em>' : ''}</span>
                    <button type="button" onclick="restoreSelfEditVersion(${jsArg(key)}, ${jsArg(hid)})" class="shrink-0 px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold">Khôi phục</button>
                </div>`;
        }).join('');
        box.classList.remove('hidden');
    } catch (e) {
        console.warn('Không đọc được lịch sử tự sửa:', e?.code || e);
    }
}

async function restoreSelfEditVersion(key, hid) {
    if (!requireAdminAuth('khôi phục thông tin')) return;
    try {
        const h = (await db.ref(`delegates_history/${key}/${hid}`).once('value')).val();
        if (!h || !h.before) return;
        const pub = h.before.public || {};
        const priv = h.before.private || {};
        if (!confirm(`Khôi phục thông tin về bản lúc ${new Date(h.at).toLocaleString('vi-VN')}?\n(Ảnh đại diện không khôi phục được, cần BTC tự tải lại nếu đã bị đổi.)`)) return;
        const TS = firebase.database.ServerValue.TIMESTAMP;
        const by = auth.currentUser?.email || 'admin';
        const upd = {};
        ['name', 'role', 'travel', 'activity', 'sports', 'relativesCount'].forEach(f => {
            upd[`delegates/${key}/${f}`] = pub[f] ?? null;
        });
        upd[`delegates/${key}/updatedAt`] = TS;
        upd[`delegates/${key}/updatedBy`] = by;
        upd[`delegates_private/${key}/email`] = priv.email ?? null;
        upd[`delegates_private/${key}/relatives`] = priv.relatives ?? null;
        upd[`delegates_private/${key}/updatedAt`] = TS;
        upd[`delegates_private/${key}/updatedBy`] = by;
        await db.ref().update(upd);
        showToast('Đã khôi phục bản trước.');
        closeEditModal();
    } catch (e) {
        console.error(e);
        alert('Không khôi phục được. Xem Console để biết chi tiết.');
    }
}

async function handleSelfEditSubmit() {
    const key = document.getElementById('edit-firebase-key').value;
    if (!selfEditSession || selfEditSession.key !== key) {
        alert('Phiên sửa đã hết hạn. Vui lòng xác minh lại bằng số điện thoại.');
        closeEditModal();
        return;
    }
    const existing = allDelegatesData.find(d => (d.firebaseKey || d.id) === key);
    if (!existing) return;

    const selectedSports = Array.from(document.querySelectorAll('input[name="edit-sports"]:checked')).map(cb => cb.value);
    const rawRelatives = [];
    document.querySelectorAll('#edit-relatives-container > div').forEach(row => {
        rawRelatives.push({
            name: row.querySelector('.edit-rel-name')?.value || '',
            relation: row.querySelector('.edit-rel-relation')?.value,
            type: row.querySelector('.edit-rel-type')?.value,
            dob: row.querySelector('.edit-rel-dob')?.value || ''
        });
    });

    // Các trường khóa lấy từ dữ liệu hiện có, không lấy từ form
    const validation = normalizeAndValidateDelegateInput({
        name: document.getElementById('edit-name').value,
        group: existing.group,
        company: existing.company || existing.group,
        role: document.getElementById('edit-role').value,
        phone: selfEditSession.phone,
        email: document.getElementById('edit-email').value,
        travel: document.getElementById('edit-travel').value,
        activity: document.getElementById('edit-activity').value,
        bus: existing.bus,
        sports: selectedSports,
        relatives: rawRelatives
    });
    if (validation.error) { alert(validation.error); return; }
    const clean = validation.data;

    const submitBtn = document.getElementById('btn-edit-submit');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Đang lưu...'; }
    try {
        const TS = firebase.database.ServerValue.TIMESTAMP;
        const P = `delegates/${key}/`;
        const Q = `delegates_private/${key}/`;
        const relCount = Array.isArray(clean.relatives) ? clean.relatives.length : 0;
        // Ảnh cũ có thể chưa tải xong lúc bấm Lưu: chờ tải xong (openEditModal sẽ đổ vào preview) rồi mới so sánh,
        // tránh hiểu nhầm là người dùng đã xóa ảnh
        if (existing.hasAvatar && !avatarCache.has(key)) await loadAvatarByKey(key);
        const oldAvatar = avatarCache.get(key) || null;
        const newAvatar = resolveAvatarForDatabase(pendingAvatarData['edit']);
        const avatarChanged = (newAvatar || null) !== (oldAvatar || null);

        const historyKey = db.ref('delegates_history/' + key).push().key;
        const upd = {
            [P + 'name']: clean.name,
            [P + 'role']: clean.role,
            [P + 'travel']: clean.travel,
            [P + 'activity']: clean.activity,
            [P + 'sports']: clean.sports.length > 0 ? clean.sports : null,
            [P + 'relativesCount']: relCount,
            [P + 'hasAvatar']: Boolean(newAvatar),
            [P + 'updatedAt']: TS,
            [P + 'updatedBy']: 'self',
            [Q + 'email']: clean.email || null,
            [Q + 'relatives']: clean.relatives,
            [Q + 'updatedAt']: TS,
            [Q + 'updatedBy']: 'self',
            // Bản cũ để BTC khôi phục khi bị sửa nhầm / sửa nghịch
            [`delegates_history/${key}/${historyKey}`]: {
                at: TS,
                by: 'self',
                uid: selfEditSession.uid,
                before: JSON.parse(JSON.stringify({
                    public: {
                        name: existing.name || null, role: existing.role || null, travel: existing.travel || null,
                        activity: existing.activity || null, sports: existing.sports || null,
                        relativesCount: existing.relativesCount ?? null, hasAvatar: Boolean(existing.hasAvatar)
                    },
                    private: {
                        email: selfEditSession.priv.email || null,
                        relatives: selfEditSession.priv.relatives || null
                    },
                    avatarChanged
                }))
            }
        };
        if (avatarChanged) upd['avatars/' + key] = newAvatar;

        await withDbOnline(() => db.ref().update(upd));
        avatarCache.set(key, newAvatar);
        selfEditSession.priv = { ...selfEditSession.priv, email: clean.email || null, relatives: clean.relatives };
        closeEditModal();
        showToast('Đã lưu thông tin của bạn. Cảm ơn!');
    } catch (e) {
        console.error('[Self-edit] Lỗi lưu:', e);
        if (String(e?.code || e).toUpperCase().includes('PERMISSION_DENIED')) {
            alert('Không lưu được: cổng đăng ký có thể vừa đóng hoặc phiên xác minh không còn hợp lệ. Vui lòng xác minh lại hoặc liên hệ BTC.');
        } else {
            alert('Không lưu được thay đổi. Vui lòng kiểm tra mạng và thử lại.');
        }
    } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Lưu thay đổi'; }
    }
}

function requireAdminAuth(actionLabel = 'thực hiện thao tác này') {
    if (isAdminLoggedIn && auth.currentUser) return true;
    showToast(`Vui lòng đăng nhập tài khoản BTC để ${actionLabel}.`);
    openAdminModal();
    return false;
}

// Đăng nhập 2 vai trò: Trọng tài dùng CHUNG 1 tài khoản (chỉ nhập mật khẩu), BTC dùng email + mật khẩu riêng.
// Tài khoản trọng tài tạo trong Firebase Authentication rồi cấp quyền: node tools/set-admin-claim.js referee trongtai@f30n.vn
const REFEREE_ACCOUNT_EMAIL = 'trongtai@f30n.vn';
let adminLoginRole = 'btc';

function setAdminLoginRole(role) {
    adminLoginRole = role === 'referee' ? 'referee' : 'btc';
    const isRef = adminLoginRole === 'referee';
    const on = 'py-2.5 rounded-2xl border-2 border-fast-primary bg-fast-primary/10 text-fast-dark text-sm font-extrabold transition';
    const off = 'py-2.5 rounded-2xl border border-fast-border bg-white text-fast-textMuted text-sm font-bold hover:bg-fast-body transition';
    const refBtn = document.getElementById('login-role-referee');
    const btcBtn = document.getElementById('login-role-btc');
    if (refBtn) refBtn.className = isRef ? on : off;
    if (btcBtn) btcBtn.className = isRef ? off : on;
    const hint = document.getElementById('login-role-hint');
    if (hint) hint.innerHTML = isRef
        ? 'Nhập <strong>mật khẩu Trọng tài</strong> do BTC cấp để chấm điểm giải đấu.'
        : 'Nhập <strong>email và mật khẩu BTC</strong> để quản trị toàn bộ hệ thống.';
    const emailInput = document.getElementById('admin-email-input');
    if (emailInput) emailInput.hidden = isRef;   // thuộc tính hidden để space-y không chừa khoảng trống
    const passInput = document.getElementById('admin-password-input');
    if (passInput) passInput.placeholder = isRef ? 'Mật khẩu Trọng tài...' : 'Mật khẩu BTC...';
    (isRef || (emailInput && emailInput.value) ? passInput : emailInput)?.focus();
}

function openAdminModal(role) {
    const modal = document.getElementById('admin-login-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    const passInput = document.getElementById('admin-password-input');
    if (passInput) passInput.value = '';
    setAdminLoginRole(role || (isRefereeLoggedIn && !isAdminLoggedIn ? 'referee' : adminLoginRole));
}

function closeAdminModal() {
    const modal = document.getElementById('admin-login-modal');
    if (modal) modal.classList.add('hidden');
}

function handleAdminAuthLogin(event) {
    event.preventDefault();
    const isRef = adminLoginRole === 'referee';
    const email = isRef ? REFEREE_ACCOUNT_EMAIL : normalizeEmailAddress(document.getElementById('admin-email-input')?.value);
    const password = document.getElementById('admin-password-input')?.value || '';
    const submitBtn = document.getElementById('btn-admin-auth-submit');

    if (!isValidEmailAddress(email) || !password) {
        alert(isRef ? 'Vui lòng nhập mật khẩu Trọng tài.' : 'Vui lòng nhập đúng định dạng Email và Mật khẩu BTC.');
        return;
    }

    if (submitBtn) submitBtn.disabled = true;
    auth.signInWithEmailAndPassword(email, password)
        .then(() => {
            closeAdminModal();
            showToast(isRef ? '⚖️ Đăng nhập Trọng tài thành công!' : 'Đăng nhập BTC thành công!');
        })
        .catch((err) => {
            console.error("Firebase Auth signIn error:", err);
            alert(isRef ? 'Sai mật khẩu Trọng tài. Vui lòng liên hệ BTC.' : 'Đăng nhập thất bại: vui lòng kiểm tra lại Email và Mật khẩu BTC.');
        })
        .finally(() => {
            if (submitBtn) submitBtn.disabled = false;
        });
}

function handleAdminAuthLogout() {
    auth.signOut()
        .then(() => {
            closeAdminModal();
            showToast("Đã đăng xuất quyền BTC.");
        })
        .catch((err) => {
            console.error("Firebase Auth signOut error:", err);
        });
}

// Xóa phoneIndex/{sđt} và codeIndex/{mã} của đại biểu (chỉ xóa nếu đúng là đang trỏ về key này)
async function removeIndexesForDelegate(key) {
    const item = allDelegatesData.find(d => (d.firebaseKey || d.id) === key);
    const phKey = phoneIndexKey(getDelegatePrivateData(item).phone);
    const code = String(item?.code || '').trim().toUpperCase();
    const tasks = [];
    if (phKey) tasks.push(removeIndexEntryIfOwned('phoneIndex/' + phKey, key));
    if (code) tasks.push(removeIndexEntryIfOwned('codeIndex/' + code, key));
    await Promise.all(tasks);
}

async function removeIndexEntryIfOwned(path, key) {
    try {
        const snap = await db.ref(path).once('value');
        if (snap.val() === key) await db.ref(path).remove();
    } catch (e) {
        console.warn('Không xóa được ' + path + ':', e?.code || e);
    }
}

function deleteDelegateRecord(firebaseKey) {
    if (!requireAdminAuth('xóa đại biểu')) return;
    if (confirm("Bạn có chắc chắn muốn xóa đại biểu này không?")) {
        Promise.all([
            removeIndexesForDelegate(firebaseKey),
            db.ref('delegates/' + firebaseKey).remove(),
            db.ref('delegates_private/' + firebaseKey).remove().catch(() => {}),
            db.ref('avatars/' + firebaseKey).remove().catch(() => {}),
            db.ref('delegates_history/' + firebaseKey).remove().catch(() => {}),
            db.ref('editClaims/' + firebaseKey).remove().catch(() => {})
        ])
            .then(() => {
                avatarCache.delete(firebaseKey);
                showToast("Đã xóa đại biểu thành công!");
            })
            .catch(err => {
                console.error(err);
                alert("Không thể xóa bản ghi. Vui lòng kiểm tra quyền BTC.");
            });
    }
}

// mode: 'admin' (BTC sửa mọi trường) | 'self' (người đăng ký tự sửa, đã xác minh SĐT - xem mục SELF-EDIT)
let editModalMode = 'admin';

function openEditModal(firebaseKey, mode = 'admin') {
    if (mode === 'self') {
        if (!selfEditSession || selfEditSession.key !== firebaseKey) return;
    } else if (!requireAdminAuth('chỉnh sửa thông tin đại biểu')) {
        return;
    }
    const delegate = allDelegatesData.find(item => (item.firebaseKey === firebaseKey || item.id === firebaseKey));
    if (!delegate) return;
    editModalMode = mode;

    const groupVal = delegate.group || 'CBNV FAST Hà Nội (FHN)';
    document.getElementById('edit-firebase-key').value = firebaseKey;
    document.getElementById('edit-name').value = delegate.name || '';
    const editCompEl = document.getElementById('edit-company');
    if (editCompEl) editCompEl.value = delegate.company || '';
    document.getElementById('edit-group').value = groupVal;
    populateDepartmentDropdownForForm('edit', groupVal, delegate.role || '');
    const privData = mode === 'self'
        ? { phone: selfEditSession.phone, email: selfEditSession.priv.email || '', relatives: selfEditSession.priv.relatives || [] }
        : getDelegatePrivateData(delegate);
    document.getElementById('edit-phone').value = privData.phone || '';
    document.getElementById('edit-email').value = privData.email || '';
    document.getElementById('edit-travel').value = normalizeTravelMethod(delegate.travel);
    const editActEl = document.getElementById('edit-activity');
    if (editActEl) {
        const actVal = delegate.activity || 'Tham dự trọn gói (Gala, Hội thao & Tham quan Phong Nha)';
        if (!Array.from(editActEl.options).some(o => o.value === actVal)) {
            const opt = document.createElement('option');
            opt.value = actVal;
            opt.textContent = actVal;
            editActEl.appendChild(opt);
        }
        editActEl.value = actVal;
    }
    const editBusEl = document.getElementById('edit-bus');
    if (editBusEl) editBusEl.value = normalizeBusLabel(delegate.bus);

    const cachedAv = avatarCache.get(firebaseKey);
    if (isSafeAvatarDataUrl(cachedAv)) {
        setAvatarPreviewUI('edit', cachedAv);
    } else if (isSafeAvatarDataUrl(delegate.avatar)) {
        setAvatarPreviewUI('edit', delegate.avatar);
    } else {
        setAvatarPreviewUI('edit', '');
        if (delegate.hasAvatar) {
            loadAvatarByKey(firebaseKey).then(url => {
                if (url && document.getElementById('edit-firebase-key')?.value === firebaseKey) {
                    setAvatarPreviewUI('edit', url);
                }
            });
        }
    }

    const currentSports = Array.isArray(delegate.sports) ? delegate.sports : [];
    document.querySelectorAll('input[name="edit-sports"]').forEach(cb => {
        cb.checked = currentSports.includes(cb.value);
    });

    const container = document.getElementById('edit-relatives-container');
    container.innerHTML = '';
    const rels = mode === 'self'
        ? (Array.isArray(privData.relatives) ? privData.relatives.filter(r => r && r.name) : [])
        : getRelativesArray(delegate);
    rels.forEach(r => addEditRelativeRow(r.name, r.relation, r.type, r.dob || ''));
    applyEditModalMode(mode);
    renderSelfEditHistory(mode === 'admin' ? firebaseKey : null);

    const modal = document.getElementById('edit-modal');
    const content = document.getElementById('edit-modal-content');
    modal.classList.remove('hidden');
    if (typeof lucide !== 'undefined') lucide.createIcons();
    setTimeout(() => {
        modal.classList.add('opacity-100');
        content.classList.remove('scale-95');
        content.classList.add('scale-100');
    }, 10);
}

function addEditRelativeRow(name = '', relation = 'Vợ/Chồng', type = 'Người lớn (Từ 12 tuổi)', dob = '') {
    const container = document.getElementById('edit-relatives-container');
    const rowId = 'edit-rel-' + Date.now() + Math.floor(Math.random() * 1000);
    const isChild = String(type || '').startsWith('Trẻ em');
    container.insertAdjacentHTML('beforeend', `
        <div id="${rowId}" class="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div class="flex justify-between items-center">
                <span class="font-bold text-fast-dark">Người thân đi kèm</span>
                <button type="button" onclick="document.getElementById('${rowId}').remove()" class="text-red-500 font-bold">Xóa</button>
            </div>
            <input type="text" value="${escapeHTML(name)}" maxlength="80" placeholder="Họ và tên..." class="edit-rel-name w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white">
            <div class="grid grid-cols-2 gap-2">
                <select class="edit-rel-relation px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white">
                    <option value="Vợ/Chồng" ${relation === 'Vợ/Chồng' ? 'selected' : ''}>Vợ / Chồng</option>
                    <option value="Con cái" ${relation === 'Con cái' ? 'selected' : ''}>Con cái</option>
                    <option value="Bố/Mẹ" ${relation === 'Bố/Mẹ' ? 'selected' : ''}>Bố / Mẹ</option>
                </select>
                <select onchange="toggleRelativeDobField(this, 'edit-rel-dob-wrap')" class="edit-rel-type px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white">
                    ${buildRelativeAgeOptionsHtml(type)}
                </select>
            </div>
            <div class="edit-rel-dob-wrap ${isChild ? '' : 'hidden'} pt-1">
                <label class="block text-xs font-bold text-fast-dark mb-1">Ngày tháng năm sinh của trẻ *</label>
                <input type="date" value="${escapeHTML(dob)}" max="2027-07-12" class="edit-rel-dob w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white">
            </div>
        </div>
    `);
}

function closeEditModal() {
    const modal = document.getElementById('edit-modal');
    const content = document.getElementById('edit-modal-content');
    if (!modal || !content) return;
    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100');
    content.classList.add('scale-95');
    setTimeout(() => modal.classList.add('hidden'), 250);
}

async function handleEditSubmit(event) {
    event.preventDefault();
    if (editModalMode === 'self') {
        await handleSelfEditSubmit();
        return;
    }
    if (!requireAdminAuth('lưu chỉnh sửa')) return;

    const firebaseKey = document.getElementById('edit-firebase-key').value;
    if (!firebaseKey) return;

    const existingDelegate = allDelegatesData.find(item => (item.firebaseKey === firebaseKey || item.id === firebaseKey));

    const selectedSports = Array.from(
        document.querySelectorAll('input[name="edit-sports"]:checked')
    ).map(cb => cb.value);

    const rawRelatives = [];
    document.querySelectorAll('#edit-relatives-container > div').forEach(row => {
        rawRelatives.push({
            name: row.querySelector('.edit-rel-name')?.value || '',
            relation: row.querySelector('.edit-rel-relation')?.value,
            type: row.querySelector('.edit-rel-type')?.value,
            dob: row.querySelector('.edit-rel-dob')?.value || ''
        });
    });

    const editBusInput = document.getElementById('edit-bus');
    const rawBusValue = editBusInput ? editBusInput.value : (existingDelegate?.bus || '');

    const validation = normalizeAndValidateDelegateInput({
        name: document.getElementById('edit-name').value,
        group: document.getElementById('edit-group').value,
        company: document.getElementById('edit-company')?.value || existingDelegate?.company || document.getElementById('edit-group').value,
        role: document.getElementById('edit-role').value,
        phone: document.getElementById('edit-phone').value,
        email: document.getElementById('edit-email').value,
        travel: document.getElementById('edit-travel').value,
        activity: document.getElementById('edit-activity').value,
        bus: rawBusValue,
        sports: selectedSports,
        relatives: rawRelatives
    });

    if (validation.error) {
        alert(validation.error);
        return;
    }

    const clean = validation.data;
    const submitBtn = document.getElementById('btn-edit-submit');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Đang lưu...';
    }

    try {
        const resolvedAvatar = resolveAvatarForDatabase(pendingAvatarData['edit']);
        const phoneKey = phoneIndexKey(clean.phone);
        if (!phoneKey) throw new Error('INVALID_PHONE');
        // BTC có quyền ghi đè index nên phải tự kiểm tra trùng SĐT với người khác
        const phoneOwner = (await db.ref('phoneIndex/' + phoneKey).once('value')).val();
        if (phoneOwner && phoneOwner !== firebaseKey) {
            alert('Số điện thoại này đã thuộc về một đại biểu khác. Vui lòng kiểm tra lại.');
            return;
        }
        const relCount = Array.isArray(clean.relatives) ? clean.relatives.length : 0;

        const updatedPublicFields = {
            name: clean.name,
            company: clean.company,
            group: clean.group,
            branch: clean.branch,
            role: clean.role,
            phoneHash: null,   // dọn trường cũ (Rules mới không cho lưu ở nhánh công khai)
            isMockData: null,
            phone: null,
            email: null,
            avatar: null,
            relatives: null,
            travel: clean.travel,
            activity: clean.activity,
            bus: clean.bus || null,
            hasAvatar: Boolean(resolvedAvatar),
            sports: clean.sports.length > 0 ? clean.sports : null,
            relativesCount: relCount,
            updatedAt: firebase.database.ServerValue.TIMESTAMP,
            updatedBy: auth.currentUser?.email || ''
        };

        const updatedPrivateFields = {
            code: existingDelegate?.code || '',
            phone: clean.phone,
            email: clean.email || null,
            relatives: clean.relatives,
            updatedAt: firebase.database.ServerValue.TIMESTAMP,
            updatedBy: auth.currentUser?.email || ''
        };

        const ops = [
            db.ref('delegates/' + firebaseKey).update(updatedPublicFields),
            db.ref('delegates_private/' + firebaseKey).update(updatedPrivateFields)
        ];
        if (resolvedAvatar) {
            ops.push(db.ref('avatars/' + firebaseKey).set(resolvedAvatar));
            avatarCache.set(firebaseKey, resolvedAvatar);
        } else {
            ops.push(db.ref('avatars/' + firebaseKey).remove().catch(() => {}));
            avatarCache.set(firebaseKey, null);
        }

        // Đồng bộ phoneIndex (chống trùng SĐT) khi BTC đổi số điện thoại
        const oldPhoneKey = phoneIndexKey(getDelegatePrivateData(existingDelegate).phone);
        if (oldPhoneKey && oldPhoneKey !== phoneKey) {
            ops.push(removeIndexEntryIfOwned('phoneIndex/' + oldPhoneKey, firebaseKey));
        }
        ops.push(db.ref('phoneIndex/' + phoneKey).set(firebaseKey));
        const existingCode = String(existingDelegate?.code || '').trim().toUpperCase();
        if (existingCode) ops.push(db.ref('codeIndex/' + existingCode).set(firebaseKey));

        await Promise.all(ops);
        closeEditModal();
        showToast("Cập nhật thông tin thành công!");
    } catch (err) {
        console.error(err);
        alert("Không thể cập nhật dữ liệu. Vui lòng kiểm tra quyền BTC.");
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Lưu thay đổi';
        }
    }
}

function addRelativeRow() {
    const container = document.getElementById('relatives-container');
    if (!container) return;
    const rowId = 'rel-row-' + Date.now() + Math.floor(Math.random() * 1000);
    container.insertAdjacentHTML('beforeend', `
        <div id="${rowId}" class="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
            <div class="flex items-center justify-between">
                <span class="font-extrabold text-fast-dark">Người thân đi kèm</span>
                <button type="button" onclick="document.getElementById('${rowId}').remove()" class="text-red-500 font-bold">Xóa dòng</button>
            </div>
            <input type="text" maxlength="80" placeholder="Họ và tên người thân..." class="rel-name-input w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none">
            <div class="grid grid-cols-2 gap-2">
                <select class="rel-relation-input px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none">
                    <option value="Vợ/Chồng">Vợ / Chồng</option>
                    <option value="Con cái">Con cái</option>
                    <option value="Bố/Mẹ">Bố / Mẹ</option>
                </select>
                <select class="rel-type-input px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none">
                    <option value="Người lớn (Từ 12 tuổi)">Người lớn (Từ 12 tuổi)</option>
                    <option value="Người cao tuổi (Từ 60 tuổi)">Người cao tuổi (Từ 60 tuổi)</option>
                    <option value="Trẻ em (2 - 12 tuổi)">Trẻ em (2 - 12 tuổi)</option>
                    <option value="Trẻ em (Dưới 2 tuổi)">Trẻ em (Dưới 2 tuổi)</option>
                </select>
            </div>
        </div>
    `);
}

// ==================== 12. CLIP CHÀO MỪNG CHẠY LẦN LƯỢT TỪNG CBNV ====================
let reelMusicEnabled = true;
let reelAudioCtx = null;
let reelSynthTimer = null;
let reelCustomAudio = null;
let reelCustomObjectUrl = '';

const DEFAULT_REEL_MUSIC_URL = './assets/welcome-music.mp3';

const NCS_MUSIC_CREDIT_TEXT = [
    "Song: Jim Yosef - Firefly",
    "Music provided by NoCopyrightSounds",
    "Free Download/Stream: https://ncs.io/jyfirefly"
].join("\n");

function copyNcsMusicCredit() {
    copyTextFallback(NCS_MUSIC_CREDIT_TEXT);
    showToast("Đã sao chép ghi nguồn nhạc NCS!");
}

function ensureReelAudioElement(srcUrl) {
    if (!srcUrl) return null;
    if (!reelCustomAudio) {
        reelCustomAudio = new Audio();
        reelCustomAudio.loop = true;
        reelCustomAudio.volume = 0.65;
        reelCustomAudio.preload = 'none';   // chỉ tải khi người dùng bấm phát
    }
    if (reelCustomAudio.src !== new URL(srcUrl, window.location.href).href) {
        reelCustomAudio.src = srcUrl;
    }
    return reelCustomAudio;
}

function updateReelMusicUI() {
    const labelEl = document.getElementById('reel-music-label');
    if (labelEl) {
        labelEl.textContent = reelMusicEnabled ? 'Nhạc nền: Bật' : 'Nhạc nền: Tắt';
    }
    updateSlideSoundButtons();
}

// Nút loa nổi trên màn trình chiếu (slide chào mừng + thâm niên)
let slideAudioBlocked = false;   // trình duyệt chặn tự phát nhạc -> cần 1 lần nhấn
function updateSlideSoundButtons() {
    const on = reelMusicEnabled && !slideAudioBlocked;
    document.querySelectorAll('.slide-sound-btn').forEach(btn => {
        btn.querySelector('.snd-on')?.classList.toggle('hidden', !on);
        btn.querySelector('.snd-off')?.classList.toggle('hidden', on);
        const label = (reelMusicEnabled && slideAudioBlocked) ? 'Nhấn để bật âm thanh' : (on ? 'Đang bật âm thanh – nhấn để tắt (M)' : 'Đang tắt âm thanh – nhấn để bật (M)');
        btn.title = label;
        btn.setAttribute('aria-label', label);
        btn.classList.toggle('f30-pulse', reelMusicEnabled && slideAudioBlocked);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
}

function markSlideAudioResult(err) {
    slideAudioBlocked = Boolean(err && err.name === 'NotAllowedError');
    updateSlideSoundButtons();
}

function isHonorSlideOpen() {
    const m = document.getElementById('honor-slide-modal');
    return Boolean(m && !m.classList.contains('hidden'));
}

function startHonorMusic() {
    if (!reelMusicEnabled) return;
    try {
        const audioEl = ensureReelAudioElement(reelCustomObjectUrl || DEFAULT_REEL_MUSIC_URL);
        if (!audioEl) return;
        audioEl.play().then(() => markSlideAudioResult(null)).catch(markSlideAudioResult);
    } catch (err) {
        console.warn('[Âm thanh] Không phát được nhạc:', err);
    }
}

function resumeSlideMusic() {
    if (isHonorSlideOpen()) startHonorMusic();
    else startReelMusic();
}

document.addEventListener('keydown', (e) => {
    if ((e.key === 'm' || e.key === 'M') && !/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) {
        const reelOpen = !document.getElementById('welcome-reel-modal')?.classList.contains('hidden');
        if (reelOpen || isHonorSlideOpen()) { e.preventDefault(); toggleReelMusic(); }
    }
});

async function playCelebrationChord() {
    if (!reelMusicEnabled || !reelPlaying) return;

    const sourceUrl = reelCustomObjectUrl || DEFAULT_REEL_MUSIC_URL;
    if (sourceUrl) {
        try {
            const audioEl = ensureReelAudioElement(sourceUrl);
            if (audioEl && audioEl.paused) {
                await audioEl.play();
            }
            markSlideAudioResult(null);
            return;
        } catch (err) {
            markSlideAudioResult(err);
            if (slideAudioBlocked) return;   // chờ người dùng nhấn nút loa
        }
    }

    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!reelAudioCtx) {
            reelAudioCtx = new AudioContextClass();
        }
        if (reelAudioCtx.state === 'suspended') {
            await reelAudioCtx.resume();
        }

        const chordProgression = [
            [523.25, 659.25, 783.99],
            [698.46, 880.00, 1046.50],
            [783.99, 987.77, 1174.66],
            [523.25, 783.99, 1046.50]
        ];
        const chord = chordProgression[Math.abs(reelIndex) % chordProgression.length];
        const now = reelAudioCtx.currentTime;

        chord.forEach((freq, idx) => {
            const osc = reelAudioCtx.createOscillator();
            const gain = reelAudioCtx.createGain();
            osc.type = idx === 0 ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.06);

            const peakGain = idx === 0 ? 0.06 : 0.035;
            gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
            gain.gain.exponentialRampToValueAtTime(peakGain, now + idx * 0.06 + 0.14);
            gain.gain.exponentialRampToValueAtTime(0.0005, now + idx * 0.06 + 1.9);

            osc.connect(gain);
            gain.connect(reelAudioCtx.destination);
            osc.start(now + idx * 0.06);
            osc.stop(now + idx * 0.06 + 2.0);
        });
    } catch (_) {}
}

function startReelMusic() {
    stopReelMusic();
    if (!reelMusicEnabled || !reelPlaying) return;

    playCelebrationChord();

    if (!reelCustomObjectUrl && !DEFAULT_REEL_MUSIC_URL) {
        reelSynthTimer = setInterval(() => {
            if (reelMusicEnabled && reelPlaying) {
                playCelebrationChord();
            }
        }, 2100);
    }
}

function stopReelMusic() {
    if (reelSynthTimer) {
        clearInterval(reelSynthTimer);
        reelSynthTimer = null;
    }
    if (reelCustomAudio) {
        try {
            reelCustomAudio.pause();
        } catch (_) {}
    }
}

function toggleReelMusic() {
    if (reelMusicEnabled && slideAudioBlocked) {
        // Nhạc đang bị trình duyệt chặn: lần nhấn này dùng để phát, không phải để tắt
        slideAudioBlocked = false;
        updateReelMusicUI();
        resumeSlideMusic();
        return;
    }
    reelMusicEnabled = !reelMusicEnabled;
    updateReelMusicUI();
    if (reelMusicEnabled) {
        resumeSlideMusic();
        showToast("Đã bật nhạc nền clip chào mừng");
    } else {
        stopReelMusic();
        showToast("Đã tắt nhạc nền");
    }
}

function handleReelMusicUpload(event) {
    const file = event.target?.files?.[0];
    if (!file) return;

    stopReelMusic();
    if (reelCustomObjectUrl) {
        URL.revokeObjectURL(reelCustomObjectUrl);
        reelCustomObjectUrl = '';
    }

    reelCustomObjectUrl = URL.createObjectURL(file);
    reelMusicEnabled = true;
    updateReelMusicUI();

    if (reelPlaying) {
        playCelebrationChord();
    }
    showToast(`Đã tải nhạc nền: ${file.name}`);
}

function syncReelFullscreenLabel() {
    const labelEl = document.getElementById('reel-fs-label');
    const isFs = Boolean(document.fullscreenElement);
    if (labelEl) {
        labelEl.textContent = isFs ? 'Thoát Full' : 'Full màn hình';
    }
}

function enterReelFullscreen() {
    const target = document.getElementById('welcome-reel-wrapper') || document.getElementById('welcome-reel-modal');
    if (target && target.requestFullscreen && !document.fullscreenElement) {
        target.requestFullscreen().catch(() => {}).finally(syncReelFullscreenLabel);
    }
}

function toggleReelFullscreen() {
    const target = document.getElementById('welcome-reel-wrapper') || document.getElementById('welcome-reel-modal');
    if (!document.fullscreenElement) {
        if (target && target.requestFullscreen) {
            target.requestFullscreen().catch(() => {}).finally(syncReelFullscreenLabel);
        }
    } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {}).finally(syncReelFullscreenLabel);
    }
}

document.addEventListener('fullscreenchange', syncReelFullscreenLabel);

// Danh sách trình chiếu: xếp theo đoàn (FHN → FDN → FSG) rồi theo tên; mỗi đoàn mở đầu bằng 1 slide giới thiệu
const REEL_BRANCH_META = {
    FHN: { title: 'Đoàn Hà Nội', city: 'FAST Hà Nội' },
    FDN: { title: 'Đoàn Đà Nẵng', city: 'FAST Đà Nẵng' },
    FSG: { title: 'Đoàn Sài Gòn', city: 'FAST TP. Hồ Chí Minh' }
};
// Ảnh tập thể làm nền slide bìa và slide mở đầu từng đoàn (file tĩnh, không tốn băng thông Firebase).
// TẠM DÙNG ảnh các khối có sẵn, chưa phải ảnh đúng đoàn: có ảnh thật thì chỉ cần đổi src ở đây.
// crop: giữ lại bao nhiêu phần chiều cao ảnh tính từ trên xuống (cắt bớt nền gạch phía dưới chân)
const REEL_PHOTOS = {
    cover: { src: 'assets/bh2.webp', crop: 0.9 },
    FHN: { src: 'assets/kinh-doanh-1.webp', crop: 0.98 },
    FDN: { src: 'assets/bh1.webp', crop: 0.9 },
    FSG: { src: 'assets/tv3.webp', crop: 0.92 }
};

function getReelPhoto(slide) {
    if (!slide) return null;
    return (slide.__cover ? REEL_PHOTOS.cover : (slide.__intro ? REEL_PHOTOS[slide.branch] : null)) || null;
}

function updateReelPhoto(slide) {
    const layer = document.getElementById('reel-photo');
    const img = layer?.querySelector('img');
    if (!img) return;
    const photo = getReelPhoto(slide);
    document.getElementById('welcome-reel-slide')?.classList.toggle('has-photo', Boolean(photo));
    if (!photo) { layer.classList.remove('is-on'); return; }
    const show = () => {
        img.parentElement.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight * photo.crop}`;
        layer.classList.add('is-on');
    };
    if (img.getAttribute('src') === photo.src) {
        if (img.complete && img.naturalWidth) show();
        return;
    }
    layer.classList.remove('is-on');
    img.onload = show; // ảnh lỗi thì giữ nền sân khấu như cũ
    img.src = photo.src;
}

let reelFx = null;
let reelRenderedKey = '';

function getReelEligibleDelegates() {
    const branches = reelBranchFilter === 'ALL' ? ['FHN', 'FDN', 'FSG'] : [reelBranchFilter];
    // Slide bìa (màn chờ): FAST 30 NĂM + đếm ngược + số FASTer, mở đầu mỗi vòng clip
    const seq = allDelegatesData.length && typeof buildReelCoverSlideHtml === 'function' ? [{ __cover: true }] : [];
    branches.forEach(b => {
        const members = allDelegatesData
            .filter(d => getMemberBranch(d) === b)
            .sort((x, y) => String(x.name || '').localeCompare(String(y.name || ''), 'vi', { sensitivity: 'base' }));
        if (!members.length) return;
        const seats = members.reduce((s, d) => s + getDelegateSeatCount(d), 0);
        seq.push({ __intro: true, branch: b, count: members.length, seats });
        seq.push(...members);
    });
    return seq;
}

function buildReelIntroSlideHtml(intro) {
    const meta = REEL_BRANCH_META[intro.branch] || { title: intro.branch, city: '' };
    return `
        <div class="f30-enter text-center space-y-3 sm:space-y-5 px-4">
            <span class="inline-block px-4 py-1 rounded-full bg-white/10 border border-fast-sun/50 text-fast-sun text-xs sm:text-sm font-extrabold uppercase tracking-[0.25em]">
                Chào mừng
            </span>
            <h2 class="reel-intro-title font-display font-black text-5xl sm:text-7xl lg:text-8xl leading-none f30-shine drop-shadow-[0_6px_30px_rgba(253,224,71,0.25)]">
                ${F30Fx.lettersHtml(meta.title.toUpperCase(), escapeHTML, 100, 45)}
            </h2>
            <p class="text-base sm:text-2xl text-teal-100 font-semibold">${escapeHTML(meta.city)}</p>
            <div class="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-1">
                <span class="px-4 py-1.5 rounded-2xl bg-fast-ink/80 border border-fast-sun/50 text-fast-sun font-display font-extrabold text-lg sm:text-3xl">${intro.count} FASTer</span>
                ${intro.seats > intro.count ? `<span class="px-4 py-1.5 rounded-2xl bg-white/10 border border-white/20 text-white/90 font-semibold text-sm sm:text-xl">cùng ${intro.seats - intro.count} người thân</span>` : ''}
            </div>
        </div>
    `;
}

function setReelBranch(branch) {
    reelBranchFilter = branch;
    ['ALL', 'FHN', 'FDN', 'FSG'].forEach(b => {
        const btn = document.getElementById(`reel-branch-${b}`);
        if (!btn) return;
        btn.className = (b === branch)
            ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-fast-sun text-fast-dark'
            : 'px-3 py-1.5 rounded-xl text-xs font-bold bg-white/15 text-white hover:bg-white/25';
    });
    reelList = getReelEligibleDelegates();
    reelIndex = 0;
    renderCurrentReelSlide(true);
}

function renderCurrentReelSlide(restartTimer = true) {
    reelList = getReelEligibleDelegates();
    const slideEl = document.getElementById('welcome-reel-slide');
    const counterEl = document.getElementById('welcome-reel-counter');
    if (!slideEl) return;

    if (reelList.length === 0) {
        if (counterEl) counterEl.textContent = '0 / 0';
        slideEl.innerHTML = `
            <div class="text-center py-12 space-y-2">
                <div class="text-2xl font-extrabold text-fast-sun">Chưa có CBNV nào trong danh sách chào mừng</div>
                <p class="text-sm text-white/80">Hãy đăng ký hoặc chọn chi nhánh khác để chạy clip chào mừng.</p>
            </div>
        `;
        updateReelPhoto(null);
        stopReelTimers();
        return;
    }

    if (reelIndex >= reelList.length) reelIndex = 0;
    if (reelIndex < 0) reelIndex = reelList.length - 1;

    const person = reelList[reelIndex];
    const isPersonSlide = x => !x.__intro && !x.__cover;
    const totalPeople = reelList.filter(isPersonSlide).length;
    const personNo = reelList.slice(0, reelIndex + 1).filter(isPersonSlide).length;
    if (counterEl) counterEl.textContent = person.__cover ? `Màn chờ · ${totalPeople} FASTer` : `${personNo} / ${totalPeople}`;
    // Slide bìa đã có tiêu đề riêng -> ẩn dòng "ĐÓN CHÀO…" cho thoáng
    const reelHeading = slideEl.previousElementSibling;
    if (reelHeading && reelHeading.tagName === 'H1') reelHeading.classList.toggle('hidden', Boolean(person.__cover));

    // Dữ liệu đổi (listener) mà vẫn là slide đang chiếu -> không vẽ lại để khỏi chạy lại hiệu ứng
    const slideKey = person.__cover ? 'cover' : (person.__intro ? `intro-${person.branch}` : (person.firebaseKey || person.id));
    if (!restartTimer && slideKey === reelRenderedKey) return;
    reelRenderedKey = slideKey;

    updateReelPhoto(person);
    const nextPhoto = getReelPhoto(reelList[(reelIndex + 1) % reelList.length]);
    if (nextPhoto) new Image().src = nextPhoto.src;

    // Slide bìa: màn chờ có đồng hồ đếm ngược
    if (person.__cover) {
        slideEl.innerHTML = buildReelCoverSlideHtml();
        if (typeof updateReelCountdowns === 'function') updateReelCountdowns();
        if (reelFx) reelFx.burst(5, true);
        if (restartTimer && reelPlaying) startReelCycle();
        return;
    }

    // Slide giới thiệu đoàn: chữ lớn + bắn pháo hoa
    if (person.__intro) {
        slideEl.innerHTML = buildReelIntroSlideHtml(person);
        if (reelFx) reelFx.burst(4);
        if (restartTimer && reelPlaying) startReelCycle();
        return;
    }

    const avatarSrc = getDelegateAvatarSrc(person);
    const branch = getMemberBranch(person);
    const sportsText = Array.isArray(person.sports) && person.sports.length ? person.sports.join(' · ') : '';
    const relCount = getRelativesCount(person);

    slideEl.innerHTML = `
        <div class="f30-enter flex flex-col md:flex-row items-center justify-center gap-4 sm:gap-8 md:gap-12 max-h-full">
            <div class="relative shrink-0 f30-float">
                <div class="pointer-events-none absolute -inset-6 sm:-inset-9 rounded-full blur-2xl opacity-80"
                     style="background: radial-gradient(circle, rgba(var(--thr-fde047,253,224,71), 0.45) 0%, rgba(var(--thr-00b5bc,0,181,188), 0.28) 52%, transparent 82%);"></div>
                <div class="sl-frame">
                    <div class="sl-photo">
                        <img src="${avatarSrc}" ${getAvatarImgAttrs(person)} alt="${escapeHTML(person.name || '')}" class="f30-ken">
                    </div>
                    <span class="sl-branch"><span>CHI NHÁNH ${escapeHTML(branch)}</span></span>
                    <div class="sl-foot">${escapeHTML(person.code || 'FAST30-XXXX')}</div>
                </div>
            </div>

            <div class="relative z-10 text-center md:text-left max-w-2xl space-y-1.5 sm:space-y-3 pt-2 md:pt-0">
                <span class="inline-block px-3 sm:px-4 py-0.5 sm:py-1 rounded-full bg-white/15 border border-fast-sun/50 text-fast-sun text-xs sm:text-xs font-extrabold uppercase tracking-wider">
                    CHÀO MỪNG FASTer
                </span>
                <h2 class="sl-name sl-name-lg" aria-label="${escapeHTML(person.name || '')}">${buildSlideNameHtml(person.name)}</h2>
                <p class="text-xs sm:text-lg text-teal-100 font-medium truncate">
                    ${escapeHTML(person.role || person.group || 'CBNV FAST')}
                </p>
                <div class="flex flex-wrap items-center justify-center md:justify-start gap-2">
                    ${sportsText ? `<span class="inline-block px-3 sm:px-4 py-1 sm:py-1.5 rounded-xl bg-black/30 border border-white/15 text-xs sm:text-sm font-bold text-fast-sun">🏅 ${escapeHTML(sportsText)}</span>` : ''}
                    ${relCount > 0 ? `<span class="inline-block px-3 sm:px-4 py-1 sm:py-1.5 rounded-xl bg-black/30 border border-white/15 text-xs sm:text-sm font-bold text-teal-100">👨‍👩‍👧 cùng ${relCount} người thân</span>` : ''}
                </div>
            </div>
        </div>
    `;

    if (delegateHasRemoteAvatar(person)) loadAvatarByKey(getDelegateAvatarKey(person));
    if (reelPlaying) preloadSlideAvatar(reelList[(reelIndex + 1) % reelList.length]);
    if (restartTimer && reelPlaying) {
        startReelCycle();
    }
}

function stopReelTimers() {
    if (reelIntervalId) {
        clearTimeout(reelIntervalId);
        reelIntervalId = null;
    }
    if (reelProgressRafId) {
        cancelAnimationFrame(reelProgressRafId);
        reelProgressRafId = null;
    }
}

function startReelCycle() {
    stopReelTimers();
    if (!reelPlaying || reelList.length === 0) return;

    reelSlideStartTime = performance.now();
    const progEl = document.getElementById('welcome-reel-progress');
    const slideMs = SLIDE_INTERVAL_MS;   // chuyển đều 5 giây, kể cả slide bìa

    const stepProgress = (now) => {
        if (!reelPlaying) return;
        const elapsed = now - reelSlideStartTime;
        const pct = Math.min(100, (elapsed / slideMs) * 100);
        if (progEl) progEl.style.width = `${pct}%`;
        if (elapsed < slideMs) {
            reelProgressRafId = requestAnimationFrame(stepProgress);
        }
    };

    if (progEl) progEl.style.width = '0%';
    reelProgressRafId = requestAnimationFrame(stepProgress);

    reelIntervalId = setTimeout(() => {
        if (!reelPlaying) return;
        reelIndex = (reelIndex + 1) % reelList.length;
        renderCurrentReelSlide(true);
    }, slideMs);
}

function toggleReelPlayPause() {
    reelPlaying = !reelPlaying;
    const btn = document.getElementById('btn-reel-toggle');
    if (btn) {
        btn.textContent = reelPlaying ? '⏸ Tạm dừng' : '▶ Tiếp tục chạy';
    }
    if (reelPlaying) {
        startReelCycle();
        startReelMusic();
    } else {
        stopReelTimers();
        stopReelMusic();
    }
}

function nextReelSlide() {
    if (reelList.length === 0) return;
    reelIndex = (reelIndex + 1) % reelList.length;
    renderCurrentReelSlide(true);
}

function prevReelSlide() {
    if (reelList.length === 0) return;
    reelIndex = (reelIndex - 1 + reelList.length) % reelList.length;
    renderCurrentReelSlide(true);
}

function changeReelSpeed(msVal) {
    reelDurationMs = SLIDE_INTERVAL_MS;   // tốc độ cố định 5 giây
    if (reelPlaying) startReelCycle();
}

function openWelcomeReelModal() {
    reelBranchFilter = 'ALL';
    reelIndex = 0;
    reelPlaying = true;
    const toggleBtn = document.getElementById('btn-reel-toggle');
    if (toggleBtn) toggleBtn.textContent = '⏸ Tạm dừng';

    document.getElementById('welcome-reel-modal')?.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    // Pháo hoa nền nhẹ (tự tắt khi đóng slide / ẩn tab)
    if (!reelFx && window.F30Fx) reelFx = F30Fx.ambient('welcome-reel-fireworks-canvas', { palette: 'gala', every: [1400, 3200] });
    reelFx?.start();
    setReelBranch('ALL');
    updateReelMusicUI();
    startReelMusic();
    enterReelFullscreen();
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeWelcomeReelModal() {
    reelPlaying = false;
    stopReelTimers();
    stopReelMusic();
    reelFx?.stop();
    if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
    }
    document.getElementById('welcome-reel-modal')?.classList.add('hidden');
    document.body.style.overflow = '';
    syncReelFullscreenLabel();
}

// ==================== 13. COUNTDOWN, LỊCH TRÌNH, ẤN PHẨM & LIGHTBOX ====================
const eventTargetDate = new Date('2027-07-09T08:00:00+07:00');
function updateCountdown() {
    const distance = eventTargetDate.getTime() - Date.now();
    if (distance <= 0) {
        ['cd-days', 'cd-hours', 'cd-minutes', 'cd-seconds'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = '00'; });
        const label = document.getElementById('cd-label');
        if (label && !label.dataset.done) { label.dataset.done = '1'; label.textContent = '🎉 Lễ kỷ niệm 30 năm FAST đang diễn ra!'; }
        return;
    }
    document.getElementById('cd-days').textContent = String(Math.floor(distance / (1000 * 60 * 60 * 24))).padStart(2, '0');
    document.getElementById('cd-hours').textContent = String(Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))).padStart(2, '0');
    document.getElementById('cd-minutes').textContent = String(Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60))).padStart(2, '0');
    document.getElementById('cd-seconds').textContent = String(Math.floor((distance % (1000 * 60)) / 1000)).padStart(2, '0');
}
updateCountdown();
setInterval(updateCountdown, 1000);

function selectDetailedDay(dayNum) {
    currentDetailedDay = dayNum;
    document.querySelectorAll('.dp-day-tab').forEach(tab => {
        tab.classList.remove('bg-fast-primary', 'text-white', 'shadow-sm');
        tab.classList.add('bg-transparent', 'hover:bg-fast-body', 'text-fast-textMain');
        const titleSpan = tab.querySelector('span:first-child');
        const subSpan = tab.querySelector('span:last-child');
        if (titleSpan) { titleSpan.classList.remove('text-white'); titleSpan.classList.add('text-fast-textMain'); }
        if (subSpan) { subSpan.classList.remove('text-white/90'); subSpan.classList.add('text-fast-textMuted'); }
    });

    const activeTab = document.getElementById(`dp-tab-${dayNum}`);
    if (activeTab) {
        activeTab.classList.remove('bg-transparent', 'hover:bg-fast-body', 'text-fast-textMain');
        activeTab.classList.add('bg-fast-primary', 'text-white', 'shadow-sm');
        const titleSpan = activeTab.querySelector('span:first-child');
        const subSpan = activeTab.querySelector('span:last-child');
        if (titleSpan) { titleSpan.classList.remove('text-fast-textMain'); titleSpan.classList.add('text-white'); }
        if (subSpan) { subSpan.classList.remove('text-fast-textMuted'); subSpan.classList.add('text-white/90'); }
    }

    document.querySelectorAll('.dp-day-section').forEach(sec => sec.classList.add('hidden'));
    const activeSec = document.getElementById(`dp-day-panel-${dayNum}`);
    if (activeSec) activeSec.classList.remove('hidden');
}

function downloadICS() {
    const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//FAST Software//FAST 30 Nam//VI',
        'BEGIN:VEVENT',
        'UID:fast30-flc-quangbinh-4n3d-2027@fast.com.vn',
        'DTSTAMP:20261126T080000Z',
        'DTSTART:20270709T010000Z',
        'DTEND:20270712T100000Z',
        'SUMMARY:FAST 30 Năm (1997–2027) — FLC Quang Binh Beach & Golf Resort (4N3Đ)',
        'LOCATION:FLC Quang Binh Beach & Golf Resort, Hải Ninh, Quảng Ninh, Quảng Bình',
        'DESCRIPTION:Lịch trình và thông tin cá nhân: https://f30n.fast.com.vn · Hotline F30N: 0903 664 886',
        // Điện thoại tự nhắc trước 7 ngày, 1 ngày và 3 giờ
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:F30N còn 7 ngày – kiểm tra thông tin trên f30n.fast.com.vn', 'TRIGGER:-P7D', 'END:VALARM',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Ngày mai khởi hành F30N – chuẩn bị CCCD/hộ chiếu', 'TRIGGER:-P1D', 'END:VALARM',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:F30N sắp bắt đầu – xem giờ tập trung trên f30n.fast.com.vn', 'TRIGGER:-PT3H', 'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'FAST-30-Nam-FLC-Quang-Binh-4N3D-2027.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Đã tải lịch sự kiện về thiết bị!');
}

const mockupDetails = {
    polo: { title: 'Áo Polo Đồng Phục FAST 30 Năm', desc: 'Áo polo xanh Teal thêu logo FAST 30 nền trắng viền vàng tại ngực trái.', specs: ['<strong>Chất liệu:</strong> Cá sấu thoáng mát', '<strong>Kích cỡ:</strong> S – 3XL'] },
    badge: { title: 'Thẻ Đại Biểu & Dây Đeo QR', desc: 'Thẻ định danh cá nhân tích hợp mã QR hỗ trợ check-in và kết nối.', specs: ['<strong>Kích thước:</strong> 9cm x 12cm'] },
    stage: { title: 'Backdrop Sân Khấu Chính Gala Dinner', desc: 'Màn hình LED trung tâm tại đêm Gala kỷ niệm 30 năm.', specs: ['<strong>Thời gian:</strong> 18:00 ngày 11/07/2027'] },
    flag: { title: 'Banner & Cờ Phướn Đón Khách', desc: 'Hệ thống cờ phướn và standee chào đón các đoàn 3 miền.', specs: ['<strong>Kích thước cờ:</strong> 0.8m x 2.2m'] }
};

function openMockupModal(key) {
    const info = mockupDetails[key];
    if (!info) return;
    document.getElementById('mockup-modal-title').textContent = info.title;
    document.getElementById('mockup-modal-desc').textContent = info.desc;
    document.getElementById('mockup-modal-specs').innerHTML = info.specs.map(s => `<p>• ${s}</p>`).join('');
    document.getElementById('mockup-modal').classList.remove('hidden');
}

function closeMockupModal() {
    document.getElementById('mockup-modal').classList.add('hidden');
}

const resortGallery = [
    { src: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1600&q=85', title: 'Hồ bơi ngoài trời & Vườn nhiệt đới', desc: 'Không gian nghỉ dưỡng và thư giãn tại FLC Quảng Bình.' },
    { src: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=85', title: 'Bãi biển cát trắng mịn', desc: 'Địa điểm Team Building & giao lưu.' },
    { src: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=85', title: 'Hệ thống Villa & Phòng nghỉ', desc: 'Lưu trú tiện nghi cho toàn thể CBNV.' },
    { src: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1600&q=85', title: 'Trung tâm Hội nghị & Gala Dinner', desc: 'Sảnh tổ chức sự kiện chính.' },
    { src: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1600&q=85', title: 'Tham Quan Vườn Quốc Gia Phong Nha – Kẻ Bàng', desc: 'Hành trình trải nghiệm kỳ quan hang động và du thuyền sông Son tại Phong Nha – Kẻ Bàng.' }
];

const mockupGallery = [
    { key: 'polo', src: 'assets/polo-30.webp', title: 'Áo Polo Đồng Phục FAST 30 Năm', desc: 'Áo polo xanh Teal (#00979C) phối viền cam (#FF6B35), logo FAST 30 Năm thêu ngực trái.' },
    { key: 'badge', src: 'assets/badge-30.webp', title: 'Thẻ Đại Biểu & Dây Đeo QR', desc: 'Thẻ định danh FAST 30 Năm tông Teal – Vàng kim kèm ảnh chân dung và mã QR.' },
    { key: 'stage', src: 'assets/stage-30.webp', title: 'Backdrop Sân Khấu Chính Gala Dinner', desc: 'Màn hình LED sân khấu Gala với logo FAST 30 Năm và thông điệp "Am hiểu nghiệp vụ, Tận tâm đồng hành".' },
    { key: 'flag', src: 'assets/flag-30.webp', title: 'Banner & Cờ Phướn Đón Khách', desc: 'Hệ thống cờ phướn và standee chào đón các đoàn 3 miền tại Quảng Bình.' }
];

let activeLightboxItems = resortGallery;
let currentLightboxIndex = 0;

// Phóng to / thu nhỏ: nút −/+, cuộn chuột, chụm 2 ngón, nhấn đúp; kéo để di chuyển khi đang phóng to
const LB_MIN_SCALE = 1;
const LB_MAX_SCALE = 4;
const LB_STEP = 1.25;
const lbView = { scale: 1, x: 0, y: 0 };
const lbPointers = new Map();
let lbGesture = null;

function applyLightboxTransform(animate = true) {
    const img = document.getElementById('lightbox-img');
    if (!img) return;
    // Giới hạn kéo để ảnh không trôi ra khỏi khung
    const vp = document.getElementById('lightbox-viewport');
    if (vp && lbView.scale > 1) {
        const maxX = Math.max(0, (img.offsetWidth * lbView.scale - vp.clientWidth) / 2);
        const maxY = Math.max(0, (img.offsetHeight * lbView.scale - vp.clientHeight) / 2);
        lbView.x = Math.max(-maxX, Math.min(maxX, lbView.x));
        lbView.y = Math.max(-maxY, Math.min(maxY, lbView.y));
    } else {
        lbView.x = 0; lbView.y = 0;
    }
    img.style.transition = animate ? 'transform .22s ease-out' : 'none';
    img.style.transform = `translate(${lbView.x}px, ${lbView.y}px) scale(${lbView.scale})`;
    img.style.cursor = lbView.scale > 1 ? 'grab' : 'zoom-in';
    const label = document.getElementById('lightbox-zoom-label');
    if (label) label.textContent = `${Math.round(lbView.scale * 100)}%`;
    const outBtn = document.getElementById('lightbox-zoom-out');
    const inBtn = document.getElementById('lightbox-zoom-in');
    if (outBtn) outBtn.disabled = lbView.scale <= LB_MIN_SCALE + 0.001;
    if (inBtn) inBtn.disabled = lbView.scale >= LB_MAX_SCALE - 0.001;
}

function setLightboxScale(next, animate = true) {
    const s = Math.max(LB_MIN_SCALE, Math.min(LB_MAX_SCALE, next));
    // Giữ tâm hiện tại khi đổi tỉ lệ
    const ratio = s / lbView.scale;
    lbView.x *= ratio; lbView.y *= ratio;
    lbView.scale = s;
    applyLightboxTransform(animate);
}

function zoomLightbox(direction) {
    if (direction === 0) return resetLightboxZoom();
    setLightboxScale(direction > 0 ? lbView.scale * LB_STEP : lbView.scale / LB_STEP);
}

function resetLightboxZoom() {
    lbView.scale = 1; lbView.x = 0; lbView.y = 0;
    applyLightboxTransform(true);
}

// Giữ tên cũ cho các chỗ đang gọi
function toggleLightboxZoom() {
    if (lbView.scale > 1) resetLightboxZoom();
    else setLightboxScale(2);
}

function initLightboxGestures() {
    const vp = document.getElementById('lightbox-viewport');
    const img = document.getElementById('lightbox-img');
    if (!vp || !img || vp.dataset.gestures) return;
    vp.dataset.gestures = '1';

    vp.addEventListener('wheel', (e) => {
        e.preventDefault();
        setLightboxScale(lbView.scale * (e.deltaY < 0 ? 1.12 : 1 / 1.12), false);
    }, { passive: false });

    img.addEventListener('dblclick', toggleLightboxZoom);

    vp.addEventListener('pointerdown', (e) => {
        lbPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        vp.setPointerCapture?.(e.pointerId);
        if (lbPointers.size === 2) {
            const [a, b] = [...lbPointers.values()];
            lbGesture = { type: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y), scale: lbView.scale };
        } else if (lbView.scale > 1) {
            lbGesture = { type: 'pan', sx: e.clientX, sy: e.clientY, ox: lbView.x, oy: lbView.y };
            img.style.cursor = 'grabbing';
        } else {
            lbGesture = { type: 'swipe', sx: e.clientX, sy: e.clientY };
        }
    });

    vp.addEventListener('pointermove', (e) => {
        if (!lbPointers.has(e.pointerId)) return;
        lbPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (lbGesture?.type === 'pinch' && lbPointers.size === 2) {
            const [a, b] = [...lbPointers.values()];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (lbGesture.dist > 0) setLightboxScale(lbGesture.scale * d / lbGesture.dist, false);
        } else if (lbGesture?.type === 'pan') {
            lbView.x = lbGesture.ox + (e.clientX - lbGesture.sx);
            lbView.y = lbGesture.oy + (e.clientY - lbGesture.sy);
            applyLightboxTransform(false);
        }
    });

    const end = (e) => {
        if (lbGesture?.type === 'swipe' && lbPointers.size === 1) {
            const dx = e.clientX - lbGesture.sx, dy = e.clientY - lbGesture.sy;
            if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) changeLightboxSlide(dx < 0 ? 1 : -1);
        }
        lbPointers.delete(e.pointerId);
        if (lbPointers.size === 0) {
            lbGesture = null;
            applyLightboxTransform(true);
        }
    };
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', end);
}

document.addEventListener('keydown', (e) => {
    const box = document.getElementById('resort-lightbox');
    if (!box || box.classList.contains('hidden')) return;
    if (e.key === 'Escape') closeResortLightbox();
    else if (e.key === 'ArrowRight') changeLightboxSlide(1);
    else if (e.key === 'ArrowLeft') changeLightboxSlide(-1);
    else if (e.key === '+' || e.key === '=') zoomLightbox(1);
    else if (e.key === '-' || e.key === '_') zoomLightbox(-1);
    else if (e.key === '0') zoomLightbox(0);
    else return;
    e.preventDefault();
});

function renderLightboxSlide() {
    const item = activeLightboxItems[currentLightboxIndex];
    if (!item) return;
    initLightboxGestures();
    resetLightboxZoom();
    const lbImg = document.getElementById('lightbox-img');
    lbImg.src = item.src;
    lbImg.dataset.cur = item.src;
    // Ảnh ấn phẩm: đổi màu theo màu chủ đạo BTC chọn
    if (item.key && window.F30Theme) F30Theme.themedSrc(item.src).then(u => { if (lbImg.dataset.cur === item.src) lbImg.src = u; }).catch(() => {});
    document.getElementById('lightbox-title').textContent = item.title;
    document.getElementById('lightbox-desc').textContent = item.desc;
    document.getElementById('lightbox-counter').textContent = `${currentLightboxIndex + 1} / ${activeLightboxItems.length}`;
}

function openResortLightbox(index) {
    activeLightboxItems = resortGallery;
    const idx = Number(index);
    currentLightboxIndex = Number.isInteger(idx) && idx >= 0 && idx < resortGallery.length ? idx : 0;
    renderLightboxSlide();
    document.getElementById('resort-lightbox').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function openMockupLightbox(key) {
    activeLightboxItems = mockupGallery;
    const foundIdx = mockupGallery.findIndex(m => m.key === key);
    currentLightboxIndex = foundIdx >= 0 ? foundIdx : 0;
    renderLightboxSlide();
    document.getElementById('resort-lightbox').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function changeLightboxSlide(step) {
    currentLightboxIndex = (currentLightboxIndex + step + activeLightboxItems.length) % activeLightboxItems.length;
    renderLightboxSlide();
}

function closeResortLightbox() {
    resetLightboxZoom();
    document.getElementById('resort-lightbox').classList.add('hidden');
    document.body.style.overflow = '';
}

// ==================== 14. BAN CHỈ ĐẠO F30N ====================
function formatPhone(rawPhone) {
    const clean = String(rawPhone || '').replace(/\D/g, '');
    const formatted = clean.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3');
    return { raw: clean, formatted };
}

const bcdData = {
    leader: { badge: "TRƯỞNG BAN CHỈ ĐẠO F30N", name: "Anh Phan Quốc Khánh", desc: "Trưởng ban · Chỉ đạo chung toàn bộ chuỗi hoạt động Kỷ niệm 30 năm FAST", phone: formatPhone("0903406696") },
    deputies: [
        { role: "PHÓ BAN", name: "Anh Phạm Ngọc Hùng", sub: "Phó Ban Chỉ Đạo F30N", phone: formatPhone("0913057969") },
        { role: "PHÓ BAN", name: "Anh Lê Khắc Bình", sub: "Phó Ban Chỉ Đạo F30N", phone: formatPhone("0903432001") },
        { role: "PHÓ BAN", name: "Chị Ninh Thị Tố Uyên", sub: "Phó Ban Chỉ Đạo F30N", phone: formatPhone("0989006042") }
    ],
    members: [
        { name: "Chị Nguyễn Thị Mỹ Hồng", tag: "Mảng Marketing, PR", tagColor: "bg-fast-primary text-white", badgeColor: "bg-[#E0F2F1] text-fast-dark", desc: "Phụ trách truyền thông, nhận diện thương hiệu và quan hệ báo chí F30N.", shortTag: "Mktg, PR", phone: formatPhone("0332714417") },
        { name: "Anh Nguyễn Duy Hiển", tag: "Mảng Marketing, PR", tagColor: "bg-fast-primary text-white", badgeColor: "bg-[#E0F2F1] text-fast-dark", desc: "Phụ trách truyền thông số và ấn phẩm sự kiện F30N.", shortTag: "Mktg, PR", phone: formatPhone("0972973999") },
        { name: "Chị Nguyễn Thị Minh Nguyệt", tag: "Kỷ yếu, PR nội bộ", tagColor: "bg-[#9A6B16] text-white", badgeColor: "bg-[#FEF3C7] text-[#92400E]", desc: "Phụ trách biên tập Kỷ yếu 30 năm FAST và truyền thông nội bộ 3 miền.", shortTag: "Kỷ yếu, PR nội bộ", phone: formatPhone("0912000114") },
        { name: "Anh Nguyễn Thành Đồng", tag: "Kỷ yếu, Nghỉ mát, Văn thể", tagColor: "bg-fast-orange text-white", badgeColor: "bg-[#FFEDD5] text-[#C2410C]", desc: "Phụ trách nội dung kỷ yếu, điều phối hậu cần nghỉ mát và các giải văn thể.", shortTag: "Kỷ yếu, Nghỉ mát, Văn thể", phone: formatPhone("0903400131") },
        { name: "Anh Hoàng Minh Quang", tag: "Kỷ yếu, Nghỉ mát, Văn thể", tagColor: "bg-fast-orange text-white", badgeColor: "bg-[#FFEDD5] text-[#C2410C]", desc: "Phụ trách tư liệu kỷ yếu, hành trình nghỉ mát 3 miền và hội thao – văn nghệ.", shortTag: "Kỷ yếu, Nghỉ mát, Văn thể", phone: formatPhone("0903664886") },
        { name: "Anh Bùi Quang Thành", tag: "Kỷ yếu, Nghỉ mát, Văn thể", tagColor: "bg-fast-orange text-white", badgeColor: "bg-[#FFEDD5] text-[#C2410C]", desc: "Phụ trách nội dung kỷ yếu, tổ chức nghỉ mát và phong trào văn thể.", shortTag: "Kỷ yếu, Nghỉ mát, Văn thể", phone: formatPhone("0913391403") }
    ]
};

function renderBCD() {
    const leaderEl = document.getElementById("bcd-leader-card");
    if (leaderEl) {
        const l = bcdData.leader;
        leaderEl.innerHTML = `
            <div class="bg-gradient-to-br from-fast-dark via-fast-primary to-fast-primary text-white rounded-2xl p-6 shadow-md border border-fast-gold/50 space-y-4">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-fast-gold/60 text-fast-sun text-xs font-bold tracking-wider uppercase">${l.badge}</span>
                <div>
                    <h3 class="text-2xl md:text-3xl font-extrabold tracking-tight">${l.name}</h3>
                    <p class="text-teal-50 text-sm mt-1.5 leading-relaxed">${l.desc}</p>
                </div>
                <div class="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2">
                    <a href="tel:${l.phone.raw}" class="text-sm font-bold text-fast-sun hover:underline">${l.phone.formatted}</a>
                    <a href="https://zalo.me/${l.phone.raw}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-1.5 rounded-full bg-[#0068FF] text-white text-xs font-bold">Zalo</a>
                </div>
            </div>
        `;
    }

    const depEl = document.getElementById("bcd-deputies-grid");
    if (depEl) {
        depEl.innerHTML = bcdData.deputies.map(d => `
            <div class="bg-white rounded-2xl p-4 border border-fast-border shadow-xs flex flex-col justify-between space-y-3">
                <div>
                    <span class="inline-block px-2.5 py-0.5 rounded-full bg-[#E0F2F1] text-fast-dark text-xs font-extrabold uppercase">${d.role}</span>
                    <h4 class="font-extrabold text-[#1E293B] text-base mt-1">${d.name}</h4>
                    <p class="text-xs text-fast-textMuted">${d.sub}</p>
                </div>
                <div class="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <a href="tel:${d.phone.raw}" class="text-xs font-bold text-fast-dark">${d.phone.formatted}</a>
                    <a href="https://zalo.me/${d.phone.raw}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-full bg-[#0068FF] text-white text-xs font-bold">Zalo</a>
                </div>
            </div>
        `).join("");
    }

    const memEl = document.getElementById("bcd-members-grid");
    if (memEl) {
        memEl.innerHTML = bcdData.members.map(m => `
            <div class="bg-white rounded-2xl p-6 border border-fast-border shadow-xs flex flex-col justify-between space-y-4">
                <div class="space-y-3">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                        <span class="px-2.5 py-1 rounded-full text-xs font-extrabold uppercase ${m.badgeColor}">THÀNH VIÊN BCĐ</span>
                        <span class="px-3 py-1 rounded-full text-xs font-bold ${m.tagColor}">${m.tag}</span>
                    </div>
                    <h4 class="text-lg font-extrabold text-fast-dark">${m.name}</h4>
                    <p class="text-sm text-[#475569] leading-relaxed">${m.desc}</p>
                </div>
                <div class="pt-3.5 border-t border-slate-100 flex items-center justify-between bg-[#F8FAFC] px-3 py-2 rounded-xl">
                    <span class="text-xs font-extrabold text-fast-dark">${m.phone.formatted}</span>
                    <a href="https://zalo.me/${m.phone.raw}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-1 rounded-full bg-[#0068FF] text-white text-xs font-bold">Zalo</a>
                </div>
            </div>
        `).join("");
    }
}

// ==================== 15. LUCKY DRAW (HIỂN THỊ THẺ CBNV + XÓA RIÊNG TỪNG KẾT QUẢ + AUTH) ====================
function setDrawGroup(groupKey, btnEl) {
    currentDrawGroup = groupKey || 'all';
    document.querySelectorAll('.draw-filter-btn').forEach(btn => {
        btn.classList.remove('bg-white', 'text-fast-dark', 'shadow-sm');
        btn.classList.add('bg-white/15', 'text-white');
    });
    if (btnEl) {
        btnEl.classList.remove('bg-white/15', 'text-white');
        btnEl.classList.add('bg-white', 'text-fast-dark', 'shadow-sm');
    }
}

// ===== Bộ chọn hạng giải dạng sân khấu (không dùng tab): ‹ Giải đang quay › =====
const LD_PRIZE_META = {
    'Giải Bảy':  { icon: '🎁', tier: 1 },
    'Giải Sáu':  { icon: '🎁', tier: 1 },
    'Giải Năm':  { icon: '🎁', tier: 1 },
    'Giải Tư':   { icon: '🎁', tier: 1 },
    'Giải Ba':   { icon: '🥉', tier: 2 },
    'Giải Nhì':  { icon: '🥈', tier: 2 },
    'Giải Nhất': { icon: '⭐', tier: 3 }
};
function ldPrizeOrder() { return Object.keys(prizeConfig); }
function ldPrizeLeft(name) { return Math.max(0, (prizeConfig[name]?.max || 0) - (prizeCounts[name] || 0)); }
function ldNextOpenPrize(from) {
    const order = ldPrizeOrder();
    const i = order.indexOf(from);
    for (let k = i + 1; k < order.length; k++) if (ldPrizeLeft(order[k]) > 0) return order[k];
    return null;
}

function syncSelectedPrizePill() {
    const box = document.getElementById('ld-prize-stage');
    const order = ldPrizeOrder();
    const idx = Math.max(0, order.indexOf(currentPrize));
    const drawn = prizeCounts[currentPrize] || 0;
    const max = prizeConfig[currentPrize]?.max || 0;
    const full = drawn >= max;
    const meta = LD_PRIZE_META[currentPrize] || { icon: '🎁', tier: 1 };
    const next = ldNextOpenPrize(currentPrize);
    if (box) {
        const dots = Array.from({ length: max }, (_, i) =>
            `<span class="ld-dot ${i < drawn ? 'is-on' : ''} ${i === drawn && !full ? 'is-next' : ''}"></span>`).join('');
        const status = full
            ? (next ? `✅ Đã trao đủ · Tiếp theo: <b>${escapeHTML(next)}</b>` : '🎉 Đã trao hết 28 giải')
            : `Suất <b>${drawn + 1}</b> / ${max} · còn ${max - drawn} suất`;
        box.innerHTML = `
            <div class="ld-ps tier-${meta.tier} ${full ? 'is-full' : ''}">
                <div class="ld-ps-main">
                    <div class="ld-ps-kicker"><span class="ld-ps-icon">${meta.icon}</span>${idx + 1}/${order.length} · Đang quay</div>
                    <div class="ld-ps-name">${escapeHTML(currentPrize)}</div>
                    <div class="ld-dots">${dots}</div>
                    <div class="ld-ps-status">${status}</div>
                </div>
            </div>
            <div class="ld-ps-hint">Bấm vào hạng giải ở Bảng vàng bên dưới để đổi giải · phím ← →</div>`;
    }
    document.querySelectorAll('[id^="history-card-"]').forEach(c => {
        const cur = c.id === `history-card-${currentPrize}`;
        c.classList.toggle('is-cur', cur);
        c.classList.toggle('is-locked', !!isDrawing);
        c.setAttribute('aria-pressed', String(cur));
    });
    const btn = document.getElementById('btn-start-draw');
    const lbl = btn && btn.querySelector('span');
    if (lbl && !isDrawing) lbl.textContent = full ? (next ? `Sang ${next} ›` : 'Đã trao hết giải') : `Quay ${currentPrize}`;
}

function stepPrize(dir) {
    if (isDrawing) return;
    const order = ldPrizeOrder();
    const i = order.indexOf(currentPrize) + dir;
    if (i < 0 || i >= order.length) return;
    selectPrizeCard(order[i]);
}

// Bấm thẻ giải ở Bảng vàng: chọn giải rồi cuộn lên sân khấu quay
function pickPrizeFromBoard(prizeName) {
    if (isDrawing || !prizeConfig[prizeName]) return;
    selectPrizeCard(prizeName);
    const panel = document.querySelector('#luckydraw-view .ld-stage-panel');
    const top = panel ? panel.getBoundingClientRect().top : 0;
    if (panel && (top < 0 || top > window.innerHeight * 0.4)) {
        panel.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
}

function selectPrizeCard(prizeName) {
    if (isDrawing) return;
    if (!prizeConfig[prizeName]) return;
    currentPrize = prizeName;
    syncSelectedPrizePill();
}

document.addEventListener('keydown', (e) => {
    const v = document.getElementById('luckydraw-view');
    if (!v || v.classList.contains('hidden')) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    // Chỉ chặn khi có hộp thoại THỰC SỰ đang hiện (khung chat thu gọn vẫn có role=dialog nhưng nằm trong phần tử cha bị ẩn)
    const isShown = d => (typeof d.checkVisibility === 'function') ? d.checkVisibility() : d.getClientRects().length > 0;
    if ([...document.querySelectorAll('[role="dialog"]')].some(d => !d.classList.contains('hidden') && isShown(d))) return;
    if (e.key === 'ArrowLeft') { stepPrize(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { stepPrize(1); e.preventDefault(); }
});

function renderLuckyDrawCardInSlot(person, prizeName, slotText, isWinner = false) {
    const slot = document.getElementById('draw-winner-card-slot');
    if (!slot) return;
    slot.innerHTML = isWinner
        ? `<div class="f30-pop"><div class="rounded-3xl f30-glow">${buildLuckyDrawCardHtml(person, prizeName, slotText, true)}</div></div>`
        : buildLuckyDrawCardHtml(person, prizeName, slotText, false);
    if (delegateHasRemoteAvatar(person)) loadAvatarByKey(getDelegateAvatarKey(person));
}

// Thẻ nhẹ khi đang quay: không tải ảnh, chỉ đổi chữ => mượt trên máy chiếu
function renderLuckyDrawRollingFrame(person, prizeName, slotText, phase) {
    const slot = document.getElementById('draw-winner-card-slot');
    if (!slot) return;
    let frame = document.getElementById('ld-roll-frame');
    if (!frame) {
        slot.innerHTML = `
            <div id="ld-roll-frame" class="relative rounded-3xl overflow-hidden border-2 border-fast-gold shadow-[0_20px_55px_rgba(0,40,42,0.45)] text-white text-center"
                 style="background: radial-gradient(circle at 50% 0%, rgba(var(--thr-fde047,253,224,71),0.25), transparent 55%), linear-gradient(145deg, var(--th-003639,#003639) 0%, var(--th-00686b,#00686B) 55%, var(--th-00898e,#00898E) 100%);">
                <div class="sl-bar px-6 py-4 flex items-center justify-between gap-3">
                    <span class="font-display font-extrabold uppercase tracking-wider text-sm sm:text-xl">🎰 Đang quay ${escapeHTML(prizeName)}</span>
                    <span class="font-mono font-extrabold text-sm sm:text-xl">${escapeHTML(slotText)}</span>
                </div>
                <div class="px-6 py-10 sm:py-14 space-y-5">
                    <div class="mx-auto w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-gradient-to-br from-fast-sun via-amber-300 to-fast-orange p-1.5">
                        <div id="ld-roll-initials" class="w-full h-full rounded-full bg-fast-ink flex items-center justify-center font-display font-black text-4xl sm:text-5xl text-fast-sun"></div>
                    </div>
                    <div id="ld-roll-code" class="font-mono font-black text-3xl sm:text-5xl lg:text-6xl tracking-wider text-[#FF8A5B]"></div>
                    <div id="ld-roll-name" class="sl-roll-name text-3xl sm:text-5xl lg:text-6xl leading-tight"></div>
                    <div id="ld-roll-branch" class="text-sm sm:text-lg text-teal-100 font-semibold"></div>
                </div>
                <div id="ld-roll-suspense" class="hidden absolute inset-0 flex items-center justify-center bg-fast-ink/80 backdrop-blur-sm">
                    <span class="font-display font-black text-4xl sm:text-6xl text-fast-sun f30-pulse">Và người may mắn là…</span>
                </div>
            </div>`;
        frame = document.getElementById('ld-roll-frame');
    }
    const name = String(person?.name || '');
    const initials = name.trim().split(/\s+/).slice(-2).map(w => w[0] || '').join('').toUpperCase();
    document.getElementById('ld-roll-initials').textContent = initials || 'F';
    document.getElementById('ld-roll-code').textContent = person?.code || '';
    document.getElementById('ld-roll-name').textContent = name;
    document.getElementById('ld-roll-branch').textContent = `Chi nhánh ${getMemberBranch(person)}`;
    const blur = phase < 0.75 ? 'blur(1.5px)' : 'none';
    ['ld-roll-code', 'ld-roll-name'].forEach(id => { const el = document.getElementById(id); if (el) el.style.filter = blur; });
}

// Chọn ngẫu nhiên an toàn (crypto), không lệch phân phối
function secureRandomIndex(n) {
    if (!(n > 0)) return 0;
    if (!window.crypto?.getRandomValues) return Math.floor(Math.random() * n);
    const limit = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    do { window.crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % n;
}

const LUCKY_DRAW_TIMING = {
    'Giải Nhất': { duration: 9000, suspense: 1800, fx: 'grand' },
    'Giải Nhì': { duration: 6500, suspense: 900, fx: 'medium' },
    'Giải Ba': { duration: 5500, suspense: 600, fx: 'medium' }
};
const LUCKY_DRAW_DEFAULT_TIMING = { duration: 4200, suspense: 0, fx: 'small' };
let localDrawCelebratedKeys = new Set();   // tránh ăn mừng 2 lần ở máy BTC vừa quay

function celebrateLuckyWinner(person, prizeName) {
    if (!window.F30Fx) return;
    const t = LUCKY_DRAW_TIMING[prizeName] || LUCKY_DRAW_DEFAULT_TIMING;
    F30Fx.celebrate(t.fx);
    if (prizeName === 'Giải Nhất') showGrandPrizeOverlay(person, prizeName);
}

function showGrandPrizeOverlay(person, prizeName) {
    document.getElementById('grand-prize-overlay')?.remove();
    const wrap = document.createElement('div');
    wrap.id = 'grand-prize-overlay';
    wrap.className = 'fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/30';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    const avatarSrc = getDelegateAvatarSrc(person);
    wrap.innerHTML = `
        <div class="f30-pop relative w-full max-w-3xl text-center text-white rounded-3xl border-4 border-fast-sun shadow-[0_0_120px_rgba(253,224,71,0.55)] overflow-hidden"
             style="background: radial-gradient(circle at 50% 0%, rgba(var(--thr-fde047,253,224,71),0.35), transparent 60%), linear-gradient(160deg, var(--th-00282a,#00282A) 0%, var(--th-00686b,#00686B) 60%, var(--th-00898e,#00898E) 100%);">
            <button type="button" onclick="document.getElementById('grand-prize-overlay')?.remove()" class="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-2xl leading-none" aria-label="Đóng">×</button>
            <div class="px-6 sm:px-12 py-10 sm:py-14 space-y-5">
                <div class="font-display font-black text-xl sm:text-3xl tracking-[0.3em] text-fast-sun">🏆 ${escapeHTML(prizeName.toUpperCase())} 🏆</div>
                <div class="mx-auto w-44 h-44 sm:w-60 sm:h-60 rounded-full p-2 bg-gradient-to-br from-fast-sun via-fast-gold to-fast-orange f30-glow">
                    <img src="${avatarSrc}" ${getAvatarImgAttrs(person)} alt="${escapeHTML(person.name || '')}" class="w-full h-full rounded-full object-cover bg-white">
                </div>
                <h2 class="font-display font-black text-4xl sm:text-7xl leading-tight f30-shine">${F30Fx.lettersHtml(person.name || '', escapeHTML, 300, 55)}</h2>
                <div class="flex flex-wrap items-center justify-center gap-3 text-base sm:text-2xl">
                    <span class="px-4 py-1.5 rounded-2xl bg-fast-orange font-mono font-black">${escapeHTML(person.code || '')}</span>
                    <span class="px-4 py-1.5 rounded-2xl bg-white/15 font-bold">Chi nhánh ${escapeHTML(getMemberBranch(person))}</span>
                </div>
                <p class="text-lg sm:text-2xl text-amber-100 font-semibold">Xin chúc mừng!</p>
            </div>
        </div>`;
    wrap.addEventListener('click', e => { if (e.target === wrap) wrap.remove(); });
    document.body.appendChild(wrap);
    if (delegateHasRemoteAvatar(person)) loadAvatarByKey(getDelegateAvatarKey(person));
}

function startLuckyDraw() {
    if (isDrawing) return;
    if (!requireAdminAuth('quay số Lucky Draw')) return;

    const currentDrawn = prizeCounts[currentPrize] || 0;
    const maxAllowed = prizeConfig[currentPrize].max;

    if (currentDrawn >= maxAllowed) {
        const next = ldNextOpenPrize(currentPrize);
        if (next) selectPrizeCard(next);
        else showToast('🎉 Đã trao hết toàn bộ giải thưởng!');
        return;
    }

    const eligibleList = allDelegatesData.filter(item => {
        if (winningHistory.some(w => w.code === item.code)) return false;
        const branch = getMemberBranch(item);
        if (currentDrawGroup === 'all') return true;
        if (currentDrawGroup === 'fhn') return branch === 'FHN';
        if (currentDrawGroup === 'fdn') return branch === 'FDN';
        if (currentDrawGroup === 'fsg') return branch === 'FSG';
        if (currentDrawGroup === 'khach') return (item.group || '').toLowerCase().includes('khách') || (item.group || '').toLowerCase().includes('đối tác');
        return true;
    });

    if (eligibleList.length === 0) {
        alert("Không còn đại biểu hợp lệ chưa trúng giải trong nhóm này!");
        return;
    }

    isDrawing = true;
    const btnStart = document.getElementById('btn-start-draw');
    if (btnStart) btnStart.disabled = true;
    syncSelectedPrizePill();

    const prizeName = currentPrize;
    const slotNum = currentDrawn + 1;
    const slotText = `Suất ${slotNum}/${maxAllowed}`;
    const timing = LUCKY_DRAW_TIMING[prizeName] || LUCKY_DRAW_DEFAULT_TIMING;
    const winner = eligibleList[secureRandomIndex(eligibleList.length)];   // chốt người trúng ngay từ đầu
    if (winner.code) localDrawCelebratedKeys.add(winner.code);
    const slotEl = document.getElementById('draw-winner-card-slot');
    if (slotEl) slotEl.innerHTML = '';

    // Quay chậm dần: khoảng cách giữa 2 khung hình tăng từ 50ms → ~420ms
    const reducedMotion = Boolean(window.F30Fx?.reduced);
    const suspenseMs = reducedMotion ? 0 : timing.suspense;
    const rollMs = reducedMotion ? 1200 : Math.max(1000, timing.duration - timing.suspense);
    const startAt = performance.now();
    const tick = () => {
        const p = Math.min(1, (performance.now() - startAt) / rollMs);
        if (p >= 1) return finishRoll();
        renderLuckyDrawRollingFrame(eligibleList[secureRandomIndex(eligibleList.length)], prizeName, slotText, p);
        setTimeout(tick, 50 + 370 * p * p);
    };

    const finishRoll = () => {
        renderLuckyDrawRollingFrame(winner, prizeName, slotText, 1);
        if (suspenseMs) document.getElementById('ld-roll-suspense')?.classList.remove('hidden');
        setTimeout(revealWinner, suspenseMs);
    };

    const revealWinner = () => {
        const wonRecord = {
            code: winner.code || '',
            name: winner.name || '',
            group: winner.group || '',
            company: winner.company || '',
            role: winner.role || '',
            branch: getMemberBranch(winner),
            delegateKey: winner.firebaseKey || winner.id || '',
            hasAvatar: Boolean(winner.hasAvatar || isSafeAvatarDataUrl(winner.avatar)),
            prizeWon: prizeName,
            slotNumber: slotNum,
            quota: maxAllowed,
            drawnBy: auth.currentUser?.email || '',
            drawnAt: firebase.database.ServerValue.TIMESTAMP
        };

        renderLuckyDrawCardInSlot(winner, prizeName, slotText, true);
        celebrateLuckyWinner(winner, prizeName);

        withDbOnline(() => db.ref('luckyDrawWinners').push(wonRecord))
            .then(() => showToast(`Chúc mừng ${winner.name} trúng ${prizeName}!`))
            .catch((err) => {
                console.error("Lỗi lưu kết quả Lucky Draw:", err);
                showToast('⚠️ Chưa lưu được kết quả lên máy chủ – kiểm tra mạng rồi ghi lại!');
                prizeCounts[prizeName] = slotNum;
                winningHistory.unshift({ ...winner, prizeWon: prizeName, slotNumber: slotNum, quota: maxAllowed });
                updatePrizeCardsUI();
                updateWinnerHistoryUI();
            })
            .finally(() => {
                isDrawing = false;
                if (btnStart) btnStart.disabled = false;
                syncSelectedPrizePill();
            });
    };

    tick();
}

async function deleteLuckyDrawWinner(identifier) {
    if (isDrawing) return;
    if (!requireAdminAuth('xóa kết quả quay thưởng')) return;

    const target = winningHistory.find(
        w => (w.firebaseKey && w.firebaseKey === identifier) ||
             (w.id && w.id === identifier) ||
             (w.code && w.code === identifier)
    );
    if (!target) {
        showToast("Không tìm thấy kết quả trúng giải cần xóa.");
        return;
    }

    const ok = confirm(
        `Xóa riêng kết quả trúng ${target.prizeWon || 'giải thưởng'} của "${target.name || target.code}"? (Danh sách đại biểu vẫn được giữ nguyên)`
    );
    if (!ok) return;

    try {
        if (target.firebaseKey) {
            await db.ref('luckyDrawWinners/' + target.firebaseKey).remove();
        } else {
            winningHistory = winningHistory.filter(w => w !== target);
            const counts = {
                'Giải Bảy': 0, 'Giải Sáu': 0, 'Giải Năm': 0,
                'Giải Tư': 0, 'Giải Ba': 0, 'Giải Nhì': 0, 'Giải Nhất': 0
            };
            winningHistory.forEach(w => {
                if (w.prizeWon && Object.prototype.hasOwnProperty.call(counts, w.prizeWon)) {
                    counts[w.prizeWon]++;
                }
            });
            prizeCounts = counts;
            updatePrizeCardsUI();
            updateWinnerHistoryUI();
        }
        showToast(`Đã xóa kết quả của ${target.name || target.code} (${target.prizeWon || ''}).`);
    } catch (err) {
        console.error("Lỗi xóa kết quả quay thưởng:", err);
        alert("Không thể xóa kết quả này. Vui lòng kiểm tra quyền BTC và Firebase Rules.");
    }
}

function updatePrizeCardsUI() {
    let total = 0;
    Object.keys(prizeConfig).forEach(prize => {
        const count = prizeCounts[prize] || 0;
        total += count;
    });
    const totalEl = document.getElementById('total-drawn-counter');
    if (totalEl) totalEl.textContent = `Đã trao: ${total} / 28 giải`;
    syncSelectedPrizePill();
}

function updateWinnerHistoryUI() {
    let total = 0;
    Object.keys(prizeConfig).forEach(prizeName => {
        const winners = winningHistory.filter(w => w.prizeWon === prizeName);
        total += winners.length;
        const card = document.getElementById(`history-card-${prizeName}`);
        if (!card) return;
        const badge = card.querySelector('.slot-badge');
        const listEl = card.querySelector('.winners-list-container');
        if (badge) badge.textContent = `${winners.length}/${prizeConfig[prizeName].max} suất`;
        if (listEl) {
            // Mỗi suất một ô: suất đã quay hiện người trúng, suất chưa quay hiện ô trống "Suất n"
            const max = prizeConfig[prizeName].max;
            const filled = winners.map(w => {
                const keyOrCode = String(w.firebaseKey || w.id || w.code || '');
                const removeBtn = isAdminLoggedIn
                    ? `<button type="button" onclick="event.stopPropagation(); deleteLuckyDrawWinner(${jsArg(keyOrCode)})" title="Xóa riêng kết quả này" aria-label="Xóa riêng kết quả này" class="ld-seat-x">✕</button>`
                    : '';
                return `
                    <div onclick="event.stopPropagation(); openDelegateCardModal(${jsArg(w.code || w.id || '')})" class="ld-seat is-won">
                        <img src="${getDelegateAvatarSrc(w)}" ${getAvatarImgAttrs(w)} alt="${escapeHTML(w.name || '')}" class="ld-seat-av">
                        <span class="ld-seat-txt"><b>${escapeHTML(w.name || '')}</b><small>${escapeHTML(w.code || '—')} · ${escapeHTML(getMemberBranch(w))}</small></span>
                        ${removeBtn}
                    </div>`;
            });
            const empty = Array.from({ length: Math.max(0, max - winners.length) }, (_, i) => {
                const n = winners.length + i + 1;
                return `<div class="ld-seat is-empty"><span class="ld-seat-av">${n}</span><span class="ld-seat-txt"><b>Suất ${n}</b><small>Chưa quay</small></span></div>`;
            });
            listEl.innerHTML = filled.concat(empty).join('');
        }
    });
    const overall = document.getElementById('overall-winner-count');
    if (overall) overall.textContent = `Tổng đã trao: ${total} / 28 giải`;
    hydrateLazyAvatars();
    if (typeof renderWinnersWall === 'function') renderWinnersWall(true);
}

function resetLuckyDraw() {
    if (isDrawing) return;
    if (!requireAdminAuth('làm mới khung quay')) return;

    const slot = document.getElementById('draw-winner-card-slot');
    if (slot) {
        slot.innerHTML = `
            <div class="rounded-3xl bg-fast-ink/85 border-2 border-fast-sun/45 px-6 py-14 sm:px-12 sm:py-20 lg:py-24 text-center space-y-4 shadow-[inset_0_0_60px_rgba(0,0,0,0.45)]">
                <span class="inline-block px-4 py-1.5 rounded-full bg-fast-sun/15 border border-fast-sun/50 text-fast-sun text-xs sm:text-sm font-extrabold uppercase tracking-[0.18em]">
                    SÂN KHẤU QUAY SỐ MAY MẮN
                </span>
                <div id="draw-display-code" class="font-mono text-5xl sm:text-7xl lg:text-[88px] font-black text-fast-sun tracking-[0.14em] leading-none drop-shadow-[0_6px_24px_rgba(253,224,71,0.3)] py-2">
                    FAST30-XXXX
                </div>
                <h3 id="draw-winner-name" class="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white">Sẵn sàng quay số</h3>
                <p id="draw-winner-company" class="text-sm sm:text-base lg:text-lg text-teal-100/85">Bấm vào hạng giải ở Bảng vàng rồi bấm "Bắt đầu quay số"</p>
            </div>
        `;
    }
}

// ==================== 16. TIỆN ÍCH CHUNG, XUẤT CSV & DỮ LIỆU MẪU ====================
let toastTimeout;
function showToast(msg) {
    const box = document.getElementById('toast-box');
    const textEl = document.getElementById('toast-message');
    if (!box || !textEl) return;
    textEl.textContent = msg;
    box.classList.remove('translate-y-20', 'opacity-0');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        box.classList.add('translate-y-20', 'opacity-0');
    }, 3000);
}

function copyTextFallback(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
        return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
}

// Dùng cho tham số trong onclick="fn(...)": JSON.stringify (an toàn cho JS) rồi escapeHTML (an toàn cho thuộc tính HTML)
function jsArg(val) {
    return escapeHTML(JSON.stringify(String(val ?? '')));
}

function escapeHTML(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Pháo hoa nhẹ ở hero trang chủ: thưa, ít hạt; chỉ chạy khi đang ở trang chủ VÀ hero đang hiện trên màn hình
let homeHeroFx = null;
let homeHeroVisible = true;
function syncHomeHeroFx() {
    if (!window.F30Fx) return;
    if (!homeHeroFx) {
        const small = window.innerWidth < 640;
        homeHeroFx = F30Fx.ambient('home-hero-fireworks-canvas', {
            palette: 'gala',
            every: small ? [4500, 8000] : [2800, 5500],
            maxParticles: small ? 300 : 600
        });
        const hero = document.getElementById('home-hero');
        if (hero && 'IntersectionObserver' in window) {
            new IntersectionObserver(entries => {
                homeHeroVisible = entries.some(e => e.isIntersecting);
                syncHomeHeroFx();
            }, { threshold: 0.1 }).observe(hero);
        }
    }
    if (currentPageView === 'home' && homeHeroVisible) homeHeroFx.start();
    else homeHeroFx.stop();
}

document.addEventListener("DOMContentLoaded", () => {
    setTimeout(syncHomeHeroFx, 1200);
    renderBCD();
    renderHonorView();
    renderStoriesList();
    startHonorShowcaseRotation();
    selectPrizeCard('Giải Bảy');
    populateDepartmentDropdownForForm('p-reg', '');
    if (typeof lucide !== 'undefined') lucide.createIcons();
});

function normalizeSearchText(str) {
    return String(str || '')
        .normalize('NFC')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/\s+/g, ' ')
        .trim();
}

function matchesSearch(targetText, rawQuery) {
    const qRaw = String(rawQuery || '').normalize('NFC').toLowerCase().trim();
    if (!qRaw) return true;

    const tRaw = String(targetText || '').normalize('NFC').toLowerCase();
    if (tRaw.includes(qRaw)) return true;

    const qNorm = normalizeSearchText(qRaw);
    const tNorm = normalizeSearchText(tRaw);
    if (!qNorm) return true;
    if (tNorm.includes(qNorm)) return true;

    const qBusNum = qNorm.replace(/\b0+(\d+)\b/g, '$1');
    const tBusNum = tNorm.replace(/\b0+(\d+)\b/g, '$1');
    return tBusNum.includes(qBusNum);
}

function escapeCsvCell(val) {
    let str = String(val ?? '').replace(/\r?\n/g, ' ').trim();
    // Chống CSV/Formula injection: ô bắt đầu bằng = + - @ hoặc tab sẽ bị Excel hiểu là công thức
    if (/^[=+\-@\t]/.test(str)) str = "'" + str;
    if (/[",\n;]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function downloadCsvFile(filename, headers, rows) {
    const lines = [
        headers.map(escapeCsvCell).join(','),
        ...rows.map(r => r.map(escapeCsvCell).join(','))
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
        type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function getFilteredDelegatesList() {
    const khachList = allDelegatesData.filter(item =>
        item.group && (item.group.toLowerCase().includes('khách') || item.group.toLowerCase().includes('đối tác'))
    );
    const fhnList = allDelegatesData.filter(item => getMemberBranch(item) === 'FHN');
    const fdnList = allDelegatesData.filter(item => getMemberBranch(item) === 'FDN');
    const fsgList = allDelegatesData.filter(item => getMemberBranch(item) === 'FSG');

    let list = allDelegatesData;
    if (currentFilter === 'khach') list = khachList;
    if (currentFilter === 'fhn') list = fhnList;
    if (currentFilter === 'fdn') list = fdnList;
    if (currentFilter === 'fsg') list = fsgList;

    if (onlyWithRelatives) {
        list = list.filter(item => getRelativesCount(item) > 0);
    }

    if (currentDepartmentFilter !== 'ALL') {
        list = list.filter(item => String(item.role || item.department || '').trim() === currentDepartmentFilter);
    }

    if (currentTravelFilter !== 'ALL') {
        list = list.filter(item => normalizeTravelMethod(item.travel) === currentTravelFilter);
    }

    if (currentBusFilter !== 'ALL') {
        list = list.filter(item => normalizeBusLabel(item.bus) === currentBusFilter);
    }

    if (currentSearchQuery) {
        list = list.filter(item => {
            const relNames = getRelativesArray(item).map(r => r.name || '').join(' ');
            const searchable = [
                item.name,
                item.code,
                item.bus,
                item.travel,
                item.phone,
                item.company,
                item.group,
                item.role,
                relNames
            ].join(' ');
            return matchesSearch(searchable, currentSearchQuery);
        });
    }
    return list;
}

function exportDelegatesCSV() {
    if (!requireAdminAuth('kết xuất danh sách')) return;
    const list = getFilteredDelegatesList();
    if (!list.length) {
        showToast("Không có dữ liệu đại biểu để kết xuất.");
        return;
    }

    const headers = [
        "Số xe",
        "Mã",
        "Họ và tên",
        "Chi nhánh",
        "Đơn vị / Nhóm",
        "Phòng ban / Bộ phận",
        "Số điện thoại",
        "Email",
        "Di chuyển tới Quảng Bình",
        "Hoạt động tham gia",
        "Môn thể thao",
        "Tổng ghế (gồm người thân)",
        "Số người thân đi kèm",
        "Danh sách người thân"
    ];

    const rows = list.map(item => {
        const rels = getRelativesArray(item);
        const relText = rels
            .map(r => `${r.name || ''} (${[r.relation, r.type, r.dob ? 'NS: ' + formatDobDisplay(r.dob) : ''].filter(Boolean).join(' - ')})`)
            .join('; ');
        return [
            normalizeBusLabel(item.bus),
            item.code || '',
            item.name || '',
            getMemberBranch(item),
            item.group || item.company || '',
            item.role || '',
            getDelegatePrivateData(item).phone || '',
            getDelegatePrivateData(item).email || '',
            normalizeTravelMethod(item.travel),
            item.activity || '',
            Array.isArray(item.sports) ? item.sports.join(', ') : '',
            1 + rels.length,
            rels.length,
            relText
        ];
    });

    const dateTag = new Date().toISOString().slice(0, 10);
    const filterTags = [currentFilter];
    if (onlyWithRelatives) filterTags.push('co-nguoi-than');
    if (currentDepartmentFilter !== 'ALL') filterTags.push(normalizeSearchText(currentDepartmentFilter).replace(/\s+/g, '-'));
    if (currentTravelFilter !== 'ALL') filterTags.push(normalizeSearchText(currentTravelFilter).replace(/\s+/g, '-'));
    if (currentBusFilter !== 'ALL') filterTags.push(normalizeSearchText(currentBusFilter).replace(/\s+/g, '-'));
    downloadCsvFile(`FAST30-Danh-Sach-${filterTags.join('-')}-${dateTag}.csv`, headers, rows);
    showToast(`Đã kết xuất ${list.length} đại biểu (tổng ${list.reduce((s, i) => s + getDelegateSeatCount(i), 0)} người) ra file CSV!`);
}

// File cho Workflows trên Teams (xem docs/HUONG-DAN-NHAC-TIN-TEAMS.md): mỗi dòng một CBNV, có nội dung nhắc soạn sẵn.
// Cột GuiLuc (dd/MM/yyyy HH:mm) và DaGui để trống cho BTC điền; Workflows gửi dòng đến giờ và đánh dấu DaGui.
function buildTeamsReminderText(item) {
    const sports = Array.isArray(item.sports) ? item.sports.filter(sp => SPORTS_LIST.includes(sp)) : [];
    const parts = [`F30N nhắc Anh/Chị ${item.name || ''}:`];
    parts.push(`Di chuyển: ${normalizeTravelMethod(item.travel)}.`);
    const bus = normalizeBusLabel(item.bus);
    if (bus) parts.push(`Xe đưa đón: ${bus}.`);
    if (sports.length) parts.push(`Thi đấu: ${sports.join(', ')}.`);
    const rels = getRelativesArray(item).length;
    if (rels) parts.push(`Người thân đi kèm: ${rels}.`);
    parts.push('Xem lịch trình và thẻ đại biểu tại f30n.fast.com.vn. Cần hỗ trợ: hotline 0903 664 886.');
    return parts.join(' ');
}

function exportTeamsReminderCSV() {
    if (!requireAdminAuth('kết xuất danh sách nhắc tin Teams')) return;
    const list = getFilteredDelegatesList();
    if (!list.length) { showToast("Không có dữ liệu đại biểu để kết xuất."); return; }
    const headers = ["Email", "HoTen", "ChiNhanh", "Ma", "SoXe", "DiChuyen", "TheThao", "NoiDung", "GuiLuc", "DaGui"];
    const rows = [];
    let missing = 0;
    list.forEach(item => {
        const email = getDelegatePrivateData(item).email || '';
        if (!email) missing++;
        rows.push([
            email,
            item.name || '',
            getMemberBranch(item),
            item.code || '',
            normalizeBusLabel(item.bus),
            normalizeTravelMethod(item.travel),
            Array.isArray(item.sports) ? item.sports.join(', ') : '',
            buildTeamsReminderText(item),
            '',
            ''
        ]);
    });
    // Người thiếu email xếp cuối để BTC dễ lọc và bổ sung
    rows.sort((a, b) => (a[0] ? 0 : 1) - (b[0] ? 0 : 1));
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`F30N-Nhac-Tin-Teams-${dateTag}.csv`, headers, rows);
    showToast(missing ? `Đã xuất ${rows.length} dòng. ${missing} người chưa có email (ở cuối file).` : `Đã xuất ${rows.length} dòng, đủ email.`);
}

function exportRelativesCSV() {
    if (!requireAdminAuth('kết xuất danh sách người thân')) return;
    const baseList = getFilteredDelegatesList();
    const rows = [];

    baseList.forEach(item => {
        const rels = getRelativesArray(item);
        rels.forEach(r => {
            rows.push([
                normalizeBusLabel(item.bus),
                item.code || '',
                item.name || '',
                getMemberBranch(item),
                item.role || item.company || '',
                getDelegatePrivateData(item).phone || '',
                r.name || '',
                r.relation || '',
                r.type || '',
                r.dob ? formatDobDisplay(r.dob) : '',
                normalizeTravelMethod(item.travel),
                item.activity || ''
            ]);
        });
    });

    if (!rows.length) {
        showToast("Không có người thân đi kèm nào trong bộ lọc hiện tại.");
        return;
    }

    const headers = [
        "Số xe",
        "Mã CBNV",
        "Họ tên CBNV",
        "Chi nhánh",
        "Phòng ban / Đơn vị",
        "SĐT CBNV",
        "Họ tên người thân",
        "Mối quan hệ",
        "Đối tượng",
        "Ngày sinh (Trẻ em)",
        "Di chuyển tới Quảng Bình",
        "Hoạt động tham gia"
    ];

    const dateTag = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`FAST30-Danh-Sach-Nguoi-Than-${dateTag}.csv`, headers, rows);
    showToast(`Đã kết xuất ${rows.length} người thân ra file CSV!`);
}

function getFilteredSportList() {
    let list = allDelegatesData.filter(d => Array.isArray(d.sports) && d.sports.includes(currentSportTab));
    if (currentSportBranch !== 'ALL') {
        list = list.filter(d => getMemberBranch(d) === currentSportBranch);
    }
    if (currentSportSearch) {
        list = list.filter(d => {
            const searchable = [
                d.name,
                d.code,
                getMemberBranch(d),
                d.group,
                d.role,
                d.company
            ].join(' ');
            return matchesSearch(searchable, currentSportSearch);
        });
    }
    return list;
}

function exportCurrentSportCSV() {
    if (!requireAdminAuth('kết xuất danh sách thể thao')) return;
    const list = getFilteredSportList();
    if (!list.length) {
        showToast(`Không có FASTer nào ở môn ${currentSportTab} để kết xuất.`);
        return;
    }

    const headers = [
        "Môn thi đấu",
        "Mã",
        "Họ và tên",
        "Chi nhánh",
        "Đơn vị / Nhóm",
        "Phòng ban",
        "Số điện thoại",
        "Tất cả môn đã đăng ký"
    ];

    const rows = list.map(item => [
        currentSportTab,
        item.code || '',
        item.name || '',
        getMemberBranch(item),
        item.group || item.company || '',
        item.role || '',
        getDelegatePrivateData(item).phone || '',
        Array.isArray(item.sports) ? item.sports.join(', ') : ''
    ]);

    const slugSport = normalizeSearchText(currentSportTab).replace(/\s+/g, '-');
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`FAST30-The-Thao-${slugSport}-${currentSportBranch}-${dateTag}.csv`, headers, rows);
    showToast(`Đã kết xuất ${list.length} VĐV môn ${currentSportTab}!`);
}

async function generateMockDelegates(totalCount = 215) {
    if (!ENABLE_DEV_TOOLS) { alert('Tính năng tạo dữ liệu mẫu đã khóa ở chế độ chạy thật.'); return; }
    if (!requireAdminAuth(`tạo ${totalCount} CBNV mẫu`)) return;

    const ok = confirm(
        `Bạn có chắc muốn tạo tự động ${totalCount} CBNV mẫu cho 3 miền (FHN, FDN, FSG) theo cây phòng ban và đề xuất xe 45 chỗ lên Firebase không?`
    );
    if (!ok) return;

    const btn = document.getElementById('btn-gen-mock-delegates');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i><span>Đang tạo ${totalCount} CBNV...</span>`;
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    try {
        const lastNames = [
            'Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ',
            'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Đinh', 'Trịnh', 'Đào'
        ];
        const middleNames = [
            'Văn', 'Thị', 'Minh', 'Hoàng', 'Thanh', 'Quốc', 'Anh', 'Đức', 'Ngọc',
            'Thu', 'Hữu', 'Gia', 'Bảo', 'Phương', 'Khánh', 'Tuấn', 'Hải', 'Kim'
        ];
        const firstNames = [
            'An', 'Bình', 'Châu', 'Cường', 'Dũng', 'Duy', 'Giang', 'Hà', 'Hải',
            'Hằng', 'Hiếu', 'Hoa', 'Hùng', 'Huy', 'Hương', 'Khang', 'Khánh', 'Khoa',
            'Lan', 'Linh', 'Long', 'Mai', 'Minh', 'My', 'Nam', 'Nga', 'Ngân', 'Nghĩa',
            'Nguyên', 'Nhung', 'Phong', 'Phúc', 'Phương', 'Quân', 'Quang', 'Quỳnh',
            'Sơn', 'Tâm', 'Tân', 'Thảo', 'Thắng', 'Thành', 'Thịnh', 'Thu', 'Thủy',
            'Trang', 'Trung', 'Tú', 'Tuấn', 'Tùng', 'Uyên', 'Vân', 'Việt', 'Vinh', 'Yến'
        ];

        const branches = [
            { code: 'FHN', group: 'CBNV FAST Hà Nội (FHN)', weight: 0.45 },
            { code: 'FSG', group: 'CBNV FAST TP.HCM (FSG)', weight: 0.35 },
            { code: 'FDN', group: 'CBNV FAST Đà Nẵng (FDN)', weight: 0.20 }
        ];

        const travels = [
            'Máy bay',
            'Tàu hỏa',
            'Tự túc'
        ];

        const activities = [
            'Tham dự trọn gói',
            'Gala Dinner & Hội thao 30 Năm',
            'Gala Dinner & Team Building Bãi Biển'
        ];

        const sportsPool = ['Pickleball', 'Bóng đá', 'Cầu lông'];
        const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
        const pickBranch = () => {
            const r = Math.random();
            if (r < branches[0].weight) return branches[0];
            if (r < branches[0].weight + branches[1].weight) return branches[1];
            return branches[2];
        };

        // Ghép mối quan hệ đúng với nhóm tuổi hợp lý (không sinh Bố/Mẹ có tuổi 2-12)
        const pickValidRelationAndAge = () => {
            const roll = Math.random();
            if (roll < 0.38) {
                return {
                    relation: 'Vợ/Chồng',
                    type: 'Người lớn (Từ 12 tuổi)',
                    dob: null
                };
            }
            if (roll < 0.56) {
                return {
                    relation: 'Bố/Mẹ',
                    type: Math.random() < 0.75 ? 'Người cao tuổi (Từ 60 tuổi)' : 'Người lớn (Từ 12 tuổi)',
                    dob: null
                };
            }
            const childRoll = Math.random();
            if (childRoll < 0.55) {
                const yr = 2015 + Math.floor(Math.random() * 10);
                const mo = String(1 + Math.floor(Math.random() * 12)).padStart(2, '0');
                const dy = String(1 + Math.floor(Math.random() * 28)).padStart(2, '0');
                return {
                    relation: 'Con cái',
                    type: 'Trẻ em (2 - 12 tuổi)',
                    dob: `${yr}-${mo}-${dy}`
                };
            }
            if (childRoll < 0.80) {
                const yr = 2025 + Math.floor(Math.random() * 2);
                const mo = String(1 + Math.floor(Math.random() * 12)).padStart(2, '0');
                const dy = String(1 + Math.floor(Math.random() * 28)).padStart(2, '0');
                return {
                    relation: 'Con cái',
                    type: 'Trẻ em (Dưới 2 tuổi)',
                    dob: `${yr}-${mo}-${dy}`
                };
            }
            return {
                relation: 'Con cái',
                type: 'Người lớn (Từ 12 tuổi)',
                dob: null
            };
        };

        const usedCodes = new Set(
            allDelegatesData.map(d => String(d.code || '').toUpperCase())
        );

        const generateUniqueCode = () => {
            const code = generateRegCode(usedCodes);
            usedCodes.add(code);
            return code;
        };

        const generatedRecords = [];
        const baseTime = Date.now();

        for (let i = 0; i < totalCount; i++) {
            const branchObj = pickBranch();
            const deptList = (BRANCH_DEPARTMENTS[branchObj.code] || ['Khác']).filter(d => d !== 'Khác');
            const fullName = normalizePersonName(`${pickRandom(lastNames)} ${pickRandom(middleNames)} ${pickRandom(firstNames)}`);
            const code = generateUniqueCode();
            const phone = `09${Math.floor(10000000 + Math.random() * 89999999)}`;
            const slugEmail = normalizeSearchText(fullName).replace(/\s+/g, '.') + `.${i + 1}@fast.com.vn`;

            const shuffledSports = [...sportsPool].sort(() => Math.random() - 0.5);
            const sportCount = Math.random() < 0.35 ? 0 : (Math.random() < 0.7 ? 1 : 2);
            const chosenSports = shuffledSports.slice(0, sportCount);

            let relatives = null;
            if (Math.random() < 0.22) {
                const relCount = Math.random() < 0.65 ? 1 : 2;
                relatives = [];
                for (let r = 0; r < relCount; r++) {
                    const pickedRel = pickValidRelationAndAge();
                    relatives.push({
                        name: normalizePersonName(`${pickRandom(lastNames)} ${pickRandom(middleNames)} ${pickRandom(firstNames)}`),
                        relation: pickedRel.relation,
                        type: pickedRel.type,
                        dob: pickedRel.dob
                    });
                }
            }

            const newKey = db.ref('delegates').push().key;
            generatedRecords.push({
                firebaseKey: newKey,
                id: newKey,
                code,
                name: fullName,
                company: branchObj.group,
                group: branchObj.group,
                branch: branchObj.code,
                role: pickRandom(deptList),
                phone,
                email: slugEmail,
                travel: pickRandom(travels),
                activity: pickRandom(activities),
                avatar: null,
                sports: chosenSports,
                relatives,
                isMockData: true,
                createdAt: baseTime - i * 1000
            });
        }

        const { assignments } = computeAutoBusPlan([...allDelegatesData, ...generatedRecords]);
        const updates = {};

        allDelegatesData.forEach(existing => {
            const key = existing.firebaseKey || existing.id;
            const assigned = assignments.get(key);
            if (key && assigned && existing.bus !== assigned.busLabel) {
                updates[`${key}/bus`] = assigned.busLabel;
            }
        });

        generatedRecords.forEach(rec => {
            const assigned = assignments.get(rec.firebaseKey);
            const { firebaseKey, id, ...payload } = rec;
            payload.bus = assigned ? assigned.busLabel : null;
            updates[firebaseKey] = payload;
        });

        await db.ref('delegates').update(updates);
        showToast(`Đã tạo thành công ${totalCount} CBNV mẫu kèm đề xuất xe 45 chỗ!`);
    } catch (err) {
        console.error("Lỗi tạo dữ liệu mẫu:", err);
        alert("Không thể tạo dữ liệu mẫu. Vui lòng kiểm tra quyền đăng nhập BTC và Firebase Rules.");
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = `<i data-lucide="wand-2" class="w-4 h-4"></i><span>Tạo ${totalCount} CBNV mẫu</span>`;
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
    }
}

async function clearAllDelegatesData() {
    if (!ENABLE_DEV_TOOLS) { alert('Tính năng xóa toàn bộ dữ liệu đã khóa ở chế độ chạy thật.'); return; }
    if (!requireAdminAuth('xóa toàn bộ dữ liệu')) return;

    const totalRecords = allDelegatesData.length;
    if (totalRecords === 0 && winningHistory.length === 0) {
        showToast("Danh sách hiện tại đang trống, không có dữ liệu để xóa.");
        return;
    }

    const confirmText = prompt(
        `CẢNH BÁO: Thao tác này sẽ XÓA TOÀN BỘ ${totalRecords} bản ghi đại biểu (và dữ liệu quay thưởng liên quan) trên Firebase và không thể hoàn tác.\n\nNhập chính xác chữ "XOA" để xác nhận:`
    );

    if (confirmText === null) return;
    if (confirmText.trim().toUpperCase() !== 'XOA') {
        alert('Chuỗi xác nhận không khớp. Đã hủy thao tác xóa.');
        return;
    }

    const btn = document.getElementById('btn-clear-all-delegates');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i><span>Đang xóa...</span>`;
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    try {
        await Promise.all([
            db.ref('delegates').remove(),
            db.ref('luckyDrawWinners').remove().catch(() => {})
        ]);

        currentDelegatePage = 1;
        currentSportPage = 1;
        showToast("Đã xóa toàn bộ dữ liệu đại biểu và kết quả quay thưởng!");
    } catch (err) {
        console.error("Lỗi xóa toàn bộ dữ liệu:", err);
        alert("Không thể xóa toàn bộ dữ liệu. Vui lòng kiểm tra quyền đăng nhập BTC và Firebase Rules.");
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = `<i data-lucide="trash-2" class="w-4 h-4"></i><span>Xóa toàn bộ</span>`;
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
    }
}

function buildLuckyDrawCardHtml(person, prizeName, slotText, isWinner = false) {
    const avatarSrc = getDelegateAvatarSrc(person);
    const branch = getMemberBranch(person);
    const frameRing = isWinner
        ? 'border-fast-sun ring-4 ring-fast-sun/55 shadow-[0_28px_80px_rgba(0,40,42,0.65)]'
        : 'border-fast-gold shadow-[0_20px_55px_rgba(0,40,42,0.45)]';

    return `
        <div class="relative rounded-3xl overflow-hidden border-2 ${frameRing} text-white text-left transition-all duration-200"
             style="background: radial-gradient(circle at 88% 12%, rgba(var(--thr-fde047,253,224,71), 0.26), transparent 44%), radial-gradient(circle at 12% 88%, rgba(var(--thr-ff6b35,255,107,53), 0.24), transparent 46%), linear-gradient(145deg, var(--th-003639,#003639) 0%, var(--th-00686b,#00686B) 55%, var(--th-00898e,#00898E) 100%);">

            <div class="sl-bar px-6 sm:px-10 py-4 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                    ${buildFast30CardLogoHtml()}
                    <span class="text-xs sm:text-base font-extrabold uppercase tracking-wider sm:tracking-[0.14em] truncate">
                        FAST 30 NĂM · 1997–2027
                    </span>
                </div>
                <span class="px-4 sm:px-6 py-1.5 sm:py-2 rounded-2xl sl-code font-mono text-base sm:text-2xl lg:text-3xl font-black tracking-wider shadow-lg whitespace-nowrap shrink-0">
                    ${escapeHTML(person.code || 'FAST30-XXXX')}
                </span>
            </div>

            <div class="p-6 sm:p-10 lg:p-12 space-y-6">
                <div class="px-5 py-3.5 rounded-2xl bg-fast-ink/80 border border-fast-sun/65 flex items-center justify-between gap-3 text-sm sm:text-xl lg:text-2xl">
                    <span class="font-display font-extrabold uppercase tracking-wider text-fast-sun">
                        ${isWinner ? `🏆 CHÚC MỪNG TRÚNG ${escapeHTML(prizeName)}` : `🎰 ĐANG QUAY ${escapeHTML(prizeName)}`}
                    </span>
                    <span class="font-mono font-extrabold text-amber-200 shrink-0">
                        ${escapeHTML(slotText)}
                    </span>
                </div>

                <div class="flex flex-col md:flex-row items-center gap-6 sm:gap-10">
                    <div class="relative shrink-0">
                        <div class="w-40 h-40 sm:w-52 sm:h-52 lg:w-60 lg:h-60 rounded-3xl sl-ring p-1.5 shadow-2xl">
                            <img src="${avatarSrc}" ${getAvatarImgAttrs(person)} alt="${escapeHTML(person.name || 'CBNV')}" class="w-full h-full object-cover rounded-3xl bg-white">
                        </div>
                    </div>

                    <div class="min-w-0 flex-1 w-full text-center md:text-left space-y-2.5 sm:space-y-3">
                        <span class="sl-tag"><span>CHI NHÁNH ${escapeHTML(branch)}</span></span>
                        <h4 class="sl-name" aria-label="${escapeHTML(person.name || '')}">${buildSlideNameHtml(person.name, false)}</h4>
                        <p class="text-base sm:text-xl lg:text-2xl text-teal-100 font-semibold">
                            ${escapeHTML(person.role || person.group || 'CBNV FAST')}
                        </p>
                        <p class="text-xs sm:text-base text-amber-200/95 font-medium">
                            FLC Quảng Bình · 09–12/07/2027
                        </p>
                    </div>
                </div>

                <div class="pt-4 border-t border-white/15 text-center text-sm sm:text-base text-amber-100/95 italic">
                    “Am hiểu nghiệp vụ, Tận tâm đồng hành”
                </div>
            </div>
        </div>
    `;
}

function buildFast30CardLogoHtml() {
    return `
        <div class="logo-square-badge logo-square-badge--card shrink-0">
            <img src="assets/logo-30-removebg-preview.png" alt="Logo FAST 30 Năm · 1997 - 2027" width="256" height="207" class="logo-square-img" decoding="async">
        </div>
    `;
}

// ==================== 17. VINH DANH THÂM NIÊN (6 Ô TRANG CHỦ TỰ ĐỔI 5S + SLIDE) ====================
const HONOR_SHOWCASE_META = {
    '5 năm':  { badge: 'THÂM NIÊN 5 NĂM',  title: 'Thâm Niên 5 Năm',  desc: 'Ghi nhận 5 năm nhiệt huyết đồng hành cùng đại gia đình FAST.', badgeBg: 'bg-fast-primary text-white', ring: 'from-fast-primary to-fast-dark' },
    '10 năm': { badge: 'THÂM NIÊN 10 NĂM', title: 'Thâm Niên 10 Năm', desc: 'Một thập kỷ gắn bó, trưởng thành và kiến tạo giá trị bền vững.', badgeBg: 'bg-fast-dark text-white', ring: 'from-fast-primary to-fast-deeper' },
    '15 năm': { badge: 'THÂM NIÊN 15 NĂM', title: 'Thâm Niên 15 Năm', desc: 'Mười lăm năm bền bỉ cống hiến và lan tỏa văn hóa tận tâm.', badgeBg: 'bg-fast-dark text-white', ring: 'from-[#00797D] to-fast-ink' },
    '20 năm': { badge: 'THÂM NIÊN 20 NĂM', title: 'Thâm Niên 20 Năm', desc: 'Hai thập kỷ vững vàng đặt nền móng cho sự phát triển của FAST.', badgeBg: 'bg-[#8A6A10] text-white', ring: 'from-fast-dark via-fast-dark to-[#8A6A10]' },
    '25 năm': { badge: 'THÂM NIÊN 25 NĂM', title: 'Thâm Niên 25 Năm', desc: 'Cột mốc bạc 25 năm kiên định, dẫn dắt qua nhiều thế hệ sản phẩm.', badgeBg: 'bg-[#B8860B] text-white', ring: 'from-[#B8860B] to-fast-dark' },
    '30 năm': { badge: 'THÂM NIÊN 30 NĂM', title: 'Thâm Niên 30 Năm', desc: 'Những người tiên phong đồng hành trọn vẹn 3 thập kỷ 1997 – 2027.', badgeBg: 'bg-fast-gold text-fast-ink', ring: 'from-fast-gold via-[#B8860B] to-fast-dark' }
};

let honorShowcaseIndices = {
    '5 năm': 0,
    '10 năm': 0,
    '15 năm': 0,
    '20 năm': 0,
    '25 năm': 0,
    '30 năm': 0
};
let honorShowcaseTimerId = null;

function syncHonorAdminControls() {
    const toolbar = document.getElementById('honor-admin-toolbar');
    const mapPanel = document.getElementById('honor-mapper-panel');
    const tablePanel = document.getElementById('honor-admin-table-panel');
    if (toolbar) {
        if (isAdminLoggedIn) toolbar.classList.remove('hidden');
        else toolbar.classList.add('hidden');
    }
    if (!isAdminLoggedIn) {
        if (mapPanel) mapPanel.classList.add('hidden');
        if (tablePanel) tablePanel.classList.add('hidden');
    }
}

function toggleHonorAdminTable() {
    if (!requireAdminAuth('xem bảng đối chiếu vinh danh')) return;
    const panel = document.getElementById('honor-admin-table-panel');
    const label = document.getElementById('honor-btc-table-label');
    if (!panel) return;
    panel.classList.toggle('hidden');
    const isOpen = !panel.classList.contains('hidden');
    if (label) label.textContent = isOpen ? 'Ẩn bảng đối chiếu (BTC)' : 'Xem bảng đối chiếu (BTC)';
    if (isOpen) renderHonorAdminTable();
}

function startHonorShowcaseRotation() {
    if (honorShowcaseTimerId) clearInterval(honorShowcaseTimerId);
    honorShowcaseTimerId = setInterval(() => {
        if (currentPageView !== 'about') return;
        if (document.hidden) return;
        HONOR_MILESTONES.forEach((m, i) => {
            const list = getHonorFilteredList(m, 'ALL', '');
            if (list.length > 1) {
                setTimeout(() => {
                    if (currentPageView !== 'about' || document.hidden) return;
                    honorShowcaseIndices[m] = (honorShowcaseIndices[m] + 1) % list.length;
                    smoothUpdateSingleHonorCard(m);
                }, i * 140);
            }
        });
    }, 5000);
}

function buildHonorCardContentHtml(milestone, activeIdx) {
    const meta = HONOR_SHOWCASE_META[milestone];
    const list = getHonorFilteredList(milestone, 'ALL', '');
    const total = list.length;
    const safeIdx = total > 0 ? Math.max(0, Math.min(activeIdx || 0, total - 1)) : 0;
    const activeEntry = total > 0 ? list[safeIdx] : null;

    let previewHtml = '';
    if (activeEntry) {
        if (activeEntry.attendingGala && activeEntry.matchedDelegate) {
            const avatarSrc = getDelegateAvatarSrc(activeEntry.matchedDelegate);
            const branch = activeEntry.branch && activeEntry.branch !== 'KHÁC' ? activeEntry.branch : '';
            previewHtml = `
                <img src="${avatarSrc}" ${getAvatarImgAttrs(activeEntry.matchedDelegate)} alt="${escapeHTML(activeEntry.name)}" class="w-full h-full object-cover">
                <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-fast-ink/95 via-fast-ink/65 to-transparent p-3.5 pt-10 text-white">
                    <div class="font-display font-extrabold text-sm sm:text-base leading-tight truncate">${escapeHTML(activeEntry.name)}</div>
                    <div class="text-xs text-amber-200 font-semibold truncate">${escapeHTML([activeEntry.role, branch].filter(Boolean).join(' · ') || 'FASTer')}</div>
                </div>
            `;
        } else {
            previewHtml = `
                <div class="w-full h-full flex flex-col items-center justify-center p-5 text-center text-white"
                     style="background: radial-gradient(circle at 85% 15%, rgba(var(--thr-fde047,253,224,71), 0.22), transparent 48%), linear-gradient(145deg, var(--th-003437,#003437) 0%, var(--th-00585b,#00585B) 55%, var(--th-007276,#007276) 100%);">
                    <span class="text-xs font-extrabold uppercase tracking-[0.18em] text-fast-sun mb-1.5">THẺ VINH DANH</span>
                    <div class="font-display font-extrabold text-xl sm:text-2xl text-white leading-snug line-clamp-2">${escapeHTML(activeEntry.name)}</div>
                </div>
            `;
        }
    } else {
        previewHtml = `
            <div class="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-gradient-to-br ${meta.ring} text-white">
                <div class="w-14 h-14 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center mb-2.5">
                    <svg viewBox="0 0 24 24" class="w-7 h-7 text-fast-sun" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>
                </div>
                <span class="font-display font-extrabold text-lg text-white">${escapeHTML(meta.title)}</span>
                <span class="text-xs text-white/85 mt-0.5">Đang cập nhật danh sách</span>
            </div>
        `;
    }

    const countChip = total > 0
        ? `<span class="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-xl bg-fast-ink/85 border border-fast-sun/50 text-fast-sun text-xs font-extrabold backdrop-blur-sm">${safeIdx + 1} / ${total} FASTer</span>`
        : `<span class="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-xl bg-black/40 text-white/90 text-xs font-bold backdrop-blur-sm">0 FASTer</span>`;

    return `
        <div>
            <div class="h-52 rounded-2xl bg-fast-body border border-fast-border relative overflow-hidden mb-5">
                ${previewHtml}
                <span class="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-xl ${meta.badgeBg} text-xs font-extrabold shadow-xs">${meta.badge}</span>
                ${countChip}
            </div>
            <h3 class="font-display font-bold text-lg text-fast-dark mb-1">${meta.title}</h3>
            <p class="text-xs text-fast-textMuted leading-relaxed">${meta.desc}</p>
        </div>
        <div class="mt-4 pt-3 border-t border-fast-border flex items-center justify-between text-xs font-bold text-fast-primary group-hover:text-fast-orange transition-colors">
            <span>Trình chiếu vinh danh (${total})</span>
            <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/></svg>
        </div>
    `;
}

function smoothUpdateSingleHonorCard(milestone) {
    const cardEl = document.getElementById(`honor-card-${milestone}`);
    if (!cardEl) return false;
    const list = getHonorFilteredList(milestone, 'ALL', '');
    if (list.length === 0) {
        honorShowcaseIndices[milestone] = 0;
    } else if (honorShowcaseIndices[milestone] >= list.length) {
        honorShowcaseIndices[milestone] = 0;
    }
    const activeIdx = honorShowcaseIndices[milestone] || 0;
    cardEl.setAttribute('onclick', `openHonorSlideModal('${escapeHTML(milestone)}', ${activeIdx})`);

    cardEl.style.transition = 'opacity 280ms ease, transform 280ms ease';
    cardEl.style.opacity = '0.25';
    cardEl.style.transform = 'scale(0.992)';

    setTimeout(() => {
        if (!document.getElementById(`honor-card-${milestone}`)) return;
        cardEl.innerHTML = buildHonorCardContentHtml(milestone, activeIdx);
        hydrateLazyAvatars(cardEl);
        requestAnimationFrame(() => {
            cardEl.style.opacity = '1';
            cardEl.style.transform = 'scale(1)';
        });
    }, 180);
    return true;
}

function renderHonorShowcaseCards() {
    const gridEl = document.getElementById('honor-showcase-grid');
    if (!gridEl) return;

    const existingCards = gridEl.querySelectorAll('[id^="honor-card-"]');
    if (existingCards.length === HONOR_MILESTONES.length) {
        HONOR_MILESTONES.forEach(milestone => {
            const list = getHonorFilteredList(milestone, 'ALL', '');
            if (list.length === 0) honorShowcaseIndices[milestone] = 0;
            else if (honorShowcaseIndices[milestone] >= list.length) honorShowcaseIndices[milestone] = 0;
            const activeIdx = honorShowcaseIndices[milestone] || 0;
            const cardEl = document.getElementById(`honor-card-${milestone}`);
            if (cardEl) {
                cardEl.setAttribute('onclick', `openHonorSlideModal('${escapeHTML(milestone)}', ${activeIdx})`);
                cardEl.innerHTML = buildHonorCardContentHtml(milestone, activeIdx);
            }
        });
        hydrateLazyAvatars(gridEl);
        return;
    }

    gridEl.innerHTML = HONOR_MILESTONES.map(milestone => {
        const list = getHonorFilteredList(milestone, 'ALL', '');
        if (list.length === 0) honorShowcaseIndices[milestone] = 0;
        else if (honorShowcaseIndices[milestone] >= list.length) honorShowcaseIndices[milestone] = 0;
        const activeIdx = honorShowcaseIndices[milestone] || 0;

        return `
            <div id="honor-card-${escapeHTML(milestone)}" onclick="openHonorSlideModal(${jsArg(milestone)}, ${activeIdx})" class="cursor-pointer bg-fast-card rounded-3xl p-6 border border-fast-border shadow-sm hover:border-fast-primary hover:shadow-md flex flex-col justify-between group transition-all duration-300" style="will-change: opacity, transform;">
                ${buildHonorCardContentHtml(milestone, activeIdx)}
            </div>
        `;
    }).join('');

    hydrateLazyAvatars(gridEl);
}

function canonicalNameKey(rawName) {
    return normalizeSearchText(normalizePersonName(rawName));
}

function normalizeTenureMilestone(rawVal) {
    const s = String(rawVal || '').trim().toLowerCase();
    const m = s.match(/^(5|10|15|20|25|30)(\s*năm)?$/);
    if (!m) return '';
    return `${m[1]} năm`;
}

function isAttendingGala(delegate) {
    if (!delegate) return false;
    const act = String(delegate.activity || '').toLowerCase();
    if (!act) return false;
    if (act.includes('không tham gia gala') || act.includes('chỉ thể thao') || act.includes('chỉ tham quan')) {
        return false;
    }
    return true;
}

const HONOR_EVENT_YEAR = 2027;

function getHonorYears(milestone) {
    const n = parseInt(String(milestone || ''), 10);
    return Number.isFinite(n) ? n : 0;
}

function buildHonorIntroSlideHtml(intro) {
    const meta = HONOR_SHOWCASE_META[intro.milestone] || { title: intro.milestone, desc: '' };
    const years = getHonorYears(intro.milestone);
    return `
        <div class="f30-enter text-center space-y-3 sm:space-y-5 px-4">
            <span class="inline-block px-4 py-1 rounded-full bg-white/10 border border-fast-sun/50 text-fast-sun text-xs sm:text-sm font-extrabold uppercase tracking-[0.25em]">
                Dấu chân gắn bó
            </span>
            <div class="flex items-end justify-center gap-2 sm:gap-4 leading-none">
                <span class="font-display font-black text-[7rem] sm:text-[11rem] lg:text-[13rem] f30-shine drop-shadow-[0_10px_40px_rgba(253,224,71,0.3)]">${years}</span>
                <span class="font-display font-extrabold text-3xl sm:text-6xl text-fast-sun pb-4 sm:pb-8">NĂM</span>
            </div>
            <p class="text-base sm:text-2xl text-teal-100 font-semibold max-w-2xl mx-auto">${escapeHTML(meta.desc || '')}</p>
            <div class="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-1">
                <span class="px-4 py-1.5 rounded-2xl bg-fast-ink/80 border border-fast-sun/50 text-fast-sun font-display font-extrabold text-lg sm:text-3xl">${intro.count} FASTer</span>
                <span class="px-4 py-1.5 rounded-2xl bg-white/10 border border-white/20 text-white/90 font-semibold text-sm sm:text-xl">đồng hành từ ${HONOR_EVENT_YEAR - years}</span>
            </div>
        </div>
    `;
}

function buildHonorSlideCardHtml(entry) {
    const item = entry?.matchedDelegate || entry || {};
    const milestone = entry?.tenure || currentHonorTab || '';
    const meta = HONOR_SHOWCASE_META[milestone] || HONOR_SHOWCASE_META['5 năm'];
    const years = getHonorYears(milestone);
    const avatarSrc = getDelegateAvatarSrc(item);
    const branch = getMemberBranch(item);

    return `
        <div class="f30-enter relative rounded-3xl overflow-hidden border-2 border-fast-gold shadow-[0_24px_65px_rgba(0,0,0,0.6)] text-white"
             style="background: radial-gradient(circle at 90% 12%, rgba(var(--thr-fde047,253,224,71), 0.24), transparent 42%), radial-gradient(circle at 12% 88%, rgba(var(--thr-ff6b35,255,107,53), 0.22), transparent 45%), linear-gradient(145deg, var(--th-003e41,#003E41) 0%, var(--th-00686b,#00686B) 55%, var(--th-00898e,#00898E) 100%);">

            <div class="sl-bar px-4 sm:px-8 py-3 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                    ${buildFast30CardLogoHtml()}
                    <span class="text-xs sm:text-sm font-extrabold uppercase tracking-wider truncate">FAST 30 NĂM · 1997–2027</span>
                </div>
                <span class="px-3 py-1 rounded-full ${meta.badgeBg} text-xs sm:text-sm font-extrabold shadow whitespace-nowrap shrink-0">${escapeHTML(meta.badge)}</span>
            </div>

            <div class="p-5 sm:p-8 flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
                <div class="relative shrink-0 f30-float">
                    <div class="w-36 h-36 sm:w-48 sm:h-48 rounded-full p-1.5 bg-gradient-to-br ${meta.ring} shadow-[0_0_45px_rgba(253,224,71,0.35)] f30-glow">
                        <div class="w-full h-full rounded-full overflow-hidden bg-white">
                            <img src="${avatarSrc}" ${getAvatarImgAttrs(item)} alt="${escapeHTML(item.name || 'CBNV')}" class="w-full h-full object-cover f30-ken">
                        </div>
                    </div>
                    <div class="absolute -bottom-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-fast-ink border-2 border-fast-sun text-fast-sun font-display font-black text-lg sm:text-xl whitespace-nowrap shadow-lg f30-pop" style="animation-delay:.5s">${years} NĂM</div>
                </div>

                <div class="min-w-0 flex-1 w-full text-center sm:text-left space-y-2">
                    <span class="sl-tag"><span>CHI NHÁNH ${escapeHTML(branch)}</span></span>
                    <h4 class="sl-name" aria-label="${escapeHTML(item.name || '')}">${buildSlideNameHtml(item.name || '')}</h4>
                    <p class="text-sm sm:text-lg text-teal-100 font-semibold">${escapeHTML(item.role || item.group || 'CBNV FAST')}</p>
                    <p class="text-sm sm:text-base text-amber-200 font-bold">Đồng hành cùng FAST từ ${HONOR_EVENT_YEAR - years}</p>
                </div>

                <div class="hidden lg:block shrink-0 font-display font-black text-[8rem] leading-none f30-shine opacity-90">${years}</div>
            </div>

            <div class="px-6 pb-5 pt-3 border-t border-white/15 text-center text-xs sm:text-sm text-amber-100/95 italic">
                “Am hiểu nghiệp vụ, Tận tâm đồng hành”
            </div>
        </div>
    `;
}

function buildBlankNameHonorCardHtml(entry) {
    const milestone = entry?.tenure || currentHonorTab || '';
    const meta = HONOR_SHOWCASE_META[milestone] || HONOR_SHOWCASE_META['5 năm'];
    const years = getHonorYears(milestone);
    return `
        <div class="f30-enter relative rounded-3xl overflow-hidden border-2 border-fast-gold/80 shadow-[0_24px_65px_rgba(0,0,0,0.6)] text-white"
             style="background: radial-gradient(circle at 85% 15%, rgba(var(--thr-fde047,253,224,71), 0.18), transparent 45%), linear-gradient(145deg, var(--th-003437,#003437) 0%, var(--th-00585b,#00585B) 55%, var(--th-007276,#007276) 100%);">
            <div class="sl-bar px-5 sm:px-7 py-3 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    ${buildFast30CardLogoHtml()}
                    <span class="text-xs sm:text-sm font-extrabold uppercase tracking-wider">FAST 30 NĂM · 1997–2027</span>
                </div>
                <span class="px-3 py-1 rounded-full ${meta.badgeBg} text-xs font-extrabold">${escapeHTML(meta.badge)}</span>
            </div>
            <div class="px-6 py-12 sm:py-16 text-center space-y-4">
                <div class="font-display font-black text-7xl sm:text-9xl leading-none f30-shine">${years}</div>
                <h4 class="sl-name" aria-label="${escapeHTML(entry?.name || 'CBNV FAST')}">${buildSlideNameHtml(entry?.name || 'CBNV FAST')}</h4>
                <p class="text-sm sm:text-base text-amber-200 font-bold">Đồng hành cùng FAST từ ${HONOR_EVENT_YEAR - years}</p>
            </div>
        </div>
    `;
}

function getCombinedHonorEntries() {
    const regByName = new Map();
    allDelegatesData.forEach(d => {
        const key = canonicalNameKey(d.name);
        if (!key) return;
        if (!regByName.has(key)) regByName.set(key, []);
        regByName.get(key).push(d);
    });

    const seenKeys = new Set();
    const combined = [];

    // 1. Map danh sách thâm niên có sẵn theo tên với thông tin đăng ký
    manualHonorEntries.forEach(m => {
        const key = canonicalNameKey(m.name);
        const milestone = normalizeTenureMilestone(m.tenure);
        if (!key || !milestone || seenKeys.has(key)) return;
        seenKeys.add(key);

        const matchedDelegates = regByName.get(key) || [];
        const matched = matchedDelegates[0] || null;
        const attendingGala = matched ? isAttendingGala(matched) : false;

        combined.push({
            id: matched?.id || matched?.firebaseKey || `manual-${key}`,
            code: matched?.code || '',
            name: matched?.name || normalizePersonName(m.name),
            role: matched?.role || '',
            group: matched?.group || '',
            branch: matched ? getMemberBranch(matched) : 'KHÁC',
            avatar: matched?.avatar || null,
            activity: matched?.activity || '',
            tenure: milestone,
            matchedDelegate: matched,
            attendingGala
        });
    });

    // 2. Gom thêm các đại biểu đã có trường `tenure` trực tiếp trên bản ghi đăng ký
    allDelegatesData.forEach(d => {
        const milestone = normalizeTenureMilestone(d.tenure);
        if (!milestone) return;
        const key = canonicalNameKey(d.name);
        if (!key || seenKeys.has(key)) return;
        seenKeys.add(key);

        combined.push({
            id: d.id || d.firebaseKey,
            code: d.code || '',
            name: d.name || '',
            role: d.role || '',
            group: d.group || '',
            branch: getMemberBranch(d),
            avatar: d.avatar || null,
            activity: d.activity || '',
            tenure: milestone,
            matchedDelegate: d,
            attendingGala: isAttendingGala(d)
        });
    });

    return combined;
}

function sortHonorByName(list) {
    return [...list].sort((a, b) =>
        String(a?.name || '').trim().localeCompare(String(b?.name || '').trim(), 'vi', { sensitivity: 'base' })
    );
}

function getHonorFilteredList(milestone = currentHonorTab, branch = currentHonorBranch, search = currentHonorSearch) {
    let list = getCombinedHonorEntries().filter(item => item.tenure === milestone);
    if (branch !== 'ALL') {
        list = list.filter(item => item.branch === branch);
    }
    if (search) {
        list = list.filter(item => {
            const searchable = [item.name, item.code, item.branch, item.role, item.tenure].join(' ');
            return matchesSearch(searchable, search);
        });
    }
    return sortHonorByName(list);
}

function toggleHonorMapperPanel() {
    if (!requireAdminAuth('map danh sách thâm niên có sẵn')) return;
    const panel = document.getElementById('honor-mapper-panel');
    if (!panel) return;
    panel.classList.toggle('hidden');
    if (!panel.classList.contains('hidden')) {
        const textarea = document.getElementById('honor-raw-list-input');
        if (textarea && !textarea.value.trim() && manualHonorEntries.length > 0) {
            textarea.value = manualHonorEntries.map(e => `${e.name} | ${e.tenure}`).join('\n');
        }
    }
}

function parseRawHonorLines(rawText) {
    const lines = String(rawText || '').split(/\r?\n/);
    const entries = [];
    for (const line of lines) {
        const cleanLine = line.trim();
        if (!cleanLine) continue;
        const parts = cleanLine.split(/[|\t,;]+/).map(s => s.trim()).filter(Boolean);
        if (parts.length < 2) continue;
        const name = normalizePersonName(parts[0]);
        const tenure = normalizeTenureMilestone(parts[1]);
        if (name && tenure) {
            entries.push({ name, tenure });
        }
    }
    return entries;
}

async function previewAndApplyHonorMapping(persistToFirebase = false) {
    if (!requireAdminAuth('map danh sách thâm niên có sẵn')) return;
    const textarea = document.getElementById('honor-raw-list-input');
    const summaryEl = document.getElementById('honor-map-summary');
    const rawVal = textarea ? textarea.value : '';
    const parsed = parseRawHonorLines(rawVal);

    if (parsed.length === 0) {
        alert('Vui lòng nhập ít nhất 1 dòng theo định dạng: Họ và tên | Mốc (5, 10, 15, 20, 25 hoặc 30).');
        return;
    }

    manualHonorEntries = parsed;

    const regByName = new Map();
    allDelegatesData.forEach(d => {
        const k = canonicalNameKey(d.name);
        if (k && !regByName.has(k)) regByName.set(k, d);
    });

    let matchedCount = 0;
    let blankNameCount = 0;
    const updates = {};

    parsed.forEach(entry => {
        const k = canonicalNameKey(entry.name);
        const found = regByName.get(k);
        if (found) {
            matchedCount++;
            if (!isAttendingGala(found)) blankNameCount++;
            if (persistToFirebase && (found.firebaseKey || found.id)) {
                updates[`${found.firebaseKey || found.id}/tenure`] = entry.tenure;
            }
        } else {
            blankNameCount++;
        }
    });

    if (persistToFirebase) {
        try {
            const ops = [db.ref('honorList').set(parsed)];
            if (Object.keys(updates).length > 0) {
                ops.push(db.ref('delegates').update(updates));
            }
            await Promise.all(ops);
            showToast(`Đã lưu ${parsed.length} mục vinh danh (${Object.keys(updates).length} hồ sơ khớp) lên Firebase!`);
        } catch (err) {
            console.error(err);
            alert('Không thể lưu map lên Firebase. Vui lòng kiểm tra quyền BTC.');
        }
    }

    if (summaryEl) {
        summaryEl.textContent = `Đã map ${parsed.length} dòng: khớp ${matchedCount} hồ sơ đăng ký · ${blankNameCount} trường hợp sẽ chiếu Thẻ trống chỉ có tên.`;
    }

    renderHonorView();
    showToast(`Đã cập nhật ${parsed.length} mục vinh danh (xếp theo tên).`);
}

function selectHonorTab(milestone) {
    currentHonorTab = milestone;
    HONOR_MILESTONES.forEach(m => {
        const btn = document.getElementById(`honor-tab-${m}`);
        if (!btn) return;
        if (m === milestone) {
            btn.className = 'honor-tab-btn px-3.5 py-2 rounded-2xl text-xs font-bold bg-fast-dark text-white shadow transition';
        } else {
            btn.className = 'honor-tab-btn px-3.5 py-2 rounded-2xl text-xs font-bold bg-fast-card text-fast-textMain border border-fast-border hover:border-fast-primary transition';
        }
    });
    renderHonorAdminTable();
}

function handleHonorSearchInput(event) {
    currentHonorSearch = String(event.target.value || '').trim();
    renderHonorAdminTable();
}

function renderHonorView() {
    syncHonorAdminControls();
    renderHonorShowcaseCards();
    const tablePanel = document.getElementById('honor-admin-table-panel');
    if (tablePanel && !tablePanel.classList.contains('hidden')) {
        renderHonorAdminTable();
    }
}

function renderHonorAdminTable() {
    const allHonor = getCombinedHonorEntries();
    HONOR_MILESTONES.forEach(m => {
        const countEl = document.getElementById(`honor-count-${m}`);
        if (!countEl) return;
        countEl.textContent = allHonor.filter(item => item.tenure === m).length;
    });

    const titleEl = document.getElementById('honor-current-title');
    if (titleEl) {
        titleEl.textContent = `Vinh danh FASTer thâm niên ${currentHonorTab}`;
    }

    const list = getHonorFilteredList(currentHonorTab, 'ALL', currentHonorSearch);
    const totalEl = document.getElementById('honor-filtered-total');
    if (totalEl) totalEl.textContent = `${list.length} CBNV`;

    const tbody = document.getElementById('honor-table-body');
    const mobileList = document.getElementById('honor-mobile-list');

    if (list.length === 0) {
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-slate-400 italic text-sm">Chưa có CBNV nào ở mốc ${escapeHTML(currentHonorTab)}.</td></tr>`;
        }
        if (mobileList) {
            mobileList.innerHTML = `<div class="p-6 text-center text-slate-400 italic text-sm">Chưa có CBNV nào ở mốc ${escapeHTML(currentHonorTab)}.</div>`;
        }
        if (typeof lucide !== 'undefined') lucide.createIcons();
        return;
    }

    if (tbody) {
        tbody.innerHTML = list.map((item, idx) => {
            const encodedKey = encodeURIComponent(canonicalNameKey(item.name));
            const statusBadge = item.attendingGala
                ? `<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">✓ Có tham gia Gala</span>`
                : `<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">◻ Thẻ trống (chỉ có tên)</span>`;

            const cardBtn = item.matchedDelegate
                ? `<button type="button" onclick="openDelegateCardModal(${jsArg(item.code || item.id)})" class="px-2.5 py-1.5 rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold text-xs mr-1">Thẻ</button>`
                : '';

            const deleteBtn = isAdminLoggedIn
                ? `<button type="button" onclick="deleteHonorEntry(${jsArg(encodedKey)})" title="Xóa khỏi danh sách dấu chân gắn bó" class="ml-1 px-2.5 py-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 font-bold text-xs align-middle">Xóa</button>`
                : '';

            return `
                <tr class="hover:bg-fast-body transition-colors border-b border-slate-100 last:border-none align-middle">
                    <td class="p-4 pl-6 font-mono font-bold text-slate-500">${idx + 1}</td>
                    <td class="p-4">
                        <div class="font-bold text-fast-textMain">${escapeHTML(item.name)}</div>
                        ${item.code ? `<div class="font-mono text-xs text-fast-primary">${escapeHTML(item.code)}</div>` : ''}
                    </td>
                    <td class="p-4">${statusBadge}</td>
                    <td class="p-4 text-xs text-slate-600">${escapeHTML([item.role, item.branch !== 'KHÁC' ? item.branch : ''].filter(Boolean).join(' · ') || '—')}</td>
                    <td class="p-4"><span class="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900">🏅 ${escapeHTML(item.tenure)}</span></td>
                    <td class="p-4 pr-6 text-right whitespace-nowrap">
                        ${cardBtn}
                        <button type="button" onclick="openHonorSlideModal(${jsArg(item.tenure)}, ${idx})" title="Chiếu slide theo tên" aria-label="Chiếu slide theo tên" class="p-2 rounded-xl bg-fast-primary/10 text-fast-dark hover:bg-fast-primary/20 inline-flex items-center justify-center align-middle">
                            <i data-lucide="presentation" class="w-4 h-4"></i>
                        </button>
                        ${deleteBtn}
                    </td>
                </tr>
            `;
        }).join('');
    }

    if (mobileList) {
        mobileList.innerHTML = list.map((item, idx) => {
            const encodedKey = encodeURIComponent(canonicalNameKey(item.name));
            const mobileDeleteBtn = isAdminLoggedIn
                ? `<button type="button" onclick="deleteHonorEntry(${jsArg(encodedKey)})" class="px-3 py-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 font-bold text-xs">Xóa</button>`
                : '';
            return `
                <div class="bg-fast-card rounded-2xl p-4 border border-fast-border shadow-xs space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-bold text-sm text-fast-textMain">${idx + 1}. ${escapeHTML(item.name)}</span>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" onclick="openHonorSlideModal(${jsArg(item.tenure)}, ${idx})" title="Chiếu slide theo tên" aria-label="Chiếu slide theo tên" class="p-2 rounded-xl bg-amber-100 text-amber-900 inline-flex items-center justify-center">
                                <i data-lucide="presentation" class="w-4 h-4"></i>
                            </button>
                            ${mobileDeleteBtn}
                        </div>
                    </div>
                    <div class="text-xs text-slate-500">${item.attendingGala ? '✓ Có tham gia Gala' : '◻ Không tham gia Gala · Thẻ trống chỉ có tên'}</div>
                </div>
            `;
        }).join('');
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();
}


async function removeTenureFromDelegates(predicateFn) {
    for (const d of allDelegatesData) {
        if (d.tenure && predicateFn(d)) {
            const k = d.firebaseKey || d.id;
            if (k) {
                try {
                    await db.ref(`delegates/${k}/tenure`).remove();
                } catch (err) {
                    if (err && err.code === 'PERMISSION_DENIED') {
                        console.warn(`Bỏ qua xóa delegates/${k}/tenure do PERMISSION_DENIED`);
                    } else {
                        throw err;
                    }
                }
            }
        }
    }
}

async function deleteHonorEntry(encodedKey) {
    if (!requireAdminAuth('xóa nhân viên khỏi danh sách dấu chân gắn bó')) return;
    const targetKey = decodeURIComponent(encodedKey || '');
    if (!targetKey) return;

    const allEntries = getCombinedHonorEntries();
    const targetItem = allEntries.find(e => canonicalNameKey(e.name) === targetKey);
    const displayName = targetItem ? targetItem.name : targetKey;

    if (!confirm(`Bạn có chắc chắn muốn xóa "${displayName}" khỏi danh sách Dấu chân gắn bó không?`)) {
        return;
    }

    try {
        const nextManual = manualHonorEntries.filter(m => canonicalNameKey(m.name) !== targetKey);
        await db.ref('honorList').set(nextManual.length > 0 ? nextManual : null);
        await removeTenureFromDelegates(d => canonicalNameKey(d.name) === targetKey);

        manualHonorEntries = nextManual;
        renderHonorView();
        showToast(`Đã xóa "${displayName}" khỏi danh sách Dấu chân gắn bó!`);
    } catch (err) {
        console.error('Lỗi xóa mục vinh danh:', err);
        alert(`Không thể xóa trên Firebase (${err?.message || err}). Vui lòng kiểm tra đăng nhập BTC và Rule nhánh honorList.`);
    }
}

async function deleteHonorMilestone(milestone = currentHonorTab) {
    if (!requireAdminAuth('xóa danh sách dấu chân gắn bó theo mốc')) return;
    const targetMilestone = HONOR_MILESTONES.includes(milestone) ? milestone : currentHonorTab;
    const milestoneList = getHonorFilteredList(targetMilestone, 'ALL', '');
    if (milestoneList.length === 0) {
        showToast(`Mốc ${targetMilestone} hiện đang trống.`);
        return;
    }

    if (!confirm(`Bạn có chắc chắn muốn xóa toàn bộ ${milestoneList.length} CBNV thuộc mốc "${targetMilestone}" không?`)) {
        return;
    }

    try {
        const nextManual = manualHonorEntries.filter(m => normalizeTenureMilestone(m.tenure) !== targetMilestone);
        await db.ref('honorList').set(nextManual.length > 0 ? nextManual : null);
        await removeTenureFromDelegates(d => normalizeTenureMilestone(d.tenure) === targetMilestone);

        manualHonorEntries = nextManual;
        renderHonorView();
        showToast(`Đã xóa toàn bộ danh sách dấu chân gắn bó mốc ${targetMilestone}!`);
    } catch (err) {
        console.error('Lỗi xóa mốc vinh danh:', err);
        alert(`Không thể xóa mốc vinh danh (${err?.message || err}). Vui lòng kiểm tra đăng nhập BTC và Rule nhánh honorList.`);
    }
}

async function clearAllHonorEntries() {
    if (!requireAdminAuth('xóa toàn bộ danh sách dấu chân gắn bó')) return;
    const totalCount = getCombinedHonorEntries().length;
    if (totalCount === 0) {
        showToast('Danh sách vinh danh hiện đang trống.');
        return;
    }

    if (!confirm(`CẢNH BÁO: Thao tác này sẽ xóa toàn bộ ${totalCount} CBNV trong danh sách Dấu chân gắn bó (các hồ sơ đăng ký sự kiện vẫn giữ nguyên). Tiếp tục?`)) {
        return;
    }

    try {
        await db.ref('honorList').remove();
        await removeTenureFromDelegates(() => true);

        manualHonorEntries = [];
        const textarea = document.getElementById('honor-raw-list-input');
        if (textarea) textarea.value = '';
        const summaryEl = document.getElementById('honor-map-summary');
        if (summaryEl) summaryEl.textContent = '';

        renderHonorView();
        showToast('Đã xóa toàn bộ danh sách Dấu chân gắn bó!');
    } catch (err) {
        console.error('Lỗi xóa toàn bộ vinh danh:', err);
        alert(`Không thể xóa danh sách dấu chân gắn bó (${err?.message || err}). Vui lòng kiểm tra đăng nhập BTC và Rule nhánh honorList.`);
    }
}

let honorFx = null;
let honorSlideMode = '5 năm';

// Chế độ 'ALL': chiếu lần lượt 30 → 5 năm, mỗi mốc mở đầu bằng 1 slide giới thiệu.
function buildHonorSlideSequence(mode) {
    if (mode !== 'ALL') return getHonorFilteredList(mode, 'ALL', '');
    const seq = [];
    HONOR_MILESTONES.forEach(m => {   // chiếu từ 5 năm lên 30 năm
        const list = getHonorFilteredList(m, 'ALL', '');
        if (!list.length) return;
        seq.push({ __intro: true, milestone: m, count: list.length });
        seq.push(...list);
    });
    return seq;
}

function syncHonorSlideButtons(mode) {
    ['ALL', ...HONOR_MILESTONES].forEach(m => {
        const btn = document.getElementById(`hs-mile-${m}`);
        if (!btn) return;
        btn.className = (m === mode)
            ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-fast-sun text-fast-dark'
            : 'px-3 py-1.5 rounded-xl text-xs font-bold bg-white/15 text-white hover:bg-white/25';
    });
}

function setHonorSlideMilestone(milestone) {
    honorSlideMode = milestone;
    if (milestone !== 'ALL') currentHonorTab = milestone;
    syncHonorSlideButtons(milestone);
    honorSlideList = buildHonorSlideSequence(milestone);
    honorSlideIndex = 0;
    renderCurrentHonorSlide(true);
}

function renderCurrentHonorSlide(restartTimer = true) {
    const stageEl = document.getElementById('honor-slide-card-stage');
    const counterEl = document.getElementById('honor-slide-counter');
    if (!stageEl) return;

    const people = honorSlideList.filter(x => !x.__intro);
    if (!people.length) {
        if (counterEl) counterEl.textContent = '0 / 0';
        stageEl.innerHTML = `
            <div class="f30-enter rounded-3xl bg-fast-ink/85 border border-fast-gold/40 p-8 text-center space-y-2">
                <div class="text-xl font-extrabold text-fast-sun">Chưa có CBNV nào ở mốc thâm niên này</div>
                <p class="text-xs text-teal-100/80">Chọn mốc thâm niên khác để tiếp tục trình chiếu.</p>
            </div>
        `;
        stopHonorSlideTimer();
        return;
    }

    if (honorSlideIndex >= honorSlideList.length) honorSlideIndex = 0;
    if (honorSlideIndex < 0) honorSlideIndex = honorSlideList.length - 1;

    const entry = honorSlideList[honorSlideIndex];
    const personPos = honorSlideList.slice(0, honorSlideIndex + 1).filter(x => !x.__intro).length;
    if (counterEl) counterEl.textContent = `${Math.max(1, personPos)} / ${people.length}`;

    if (entry.__intro) {
        stageEl.innerHTML = buildHonorIntroSlideHtml(entry);
        const years = getHonorYears(entry.milestone);
        honorFx?.burst(years >= 20 ? 6 : 4, years >= 25);
    } else if (entry.attendingGala && entry.matchedDelegate) {
        stageEl.innerHTML = buildHonorSlideCardHtml(entry);
        if (delegateHasRemoteAvatar(entry.matchedDelegate)) loadAvatarByKey(getDelegateAvatarKey(entry.matchedDelegate));
    } else {
        stageEl.innerHTML = buildBlankNameHonorCardHtml(entry);
    }

    if (honorSlidePlaying) {
        const next = honorSlideList[(honorSlideIndex + 1) % honorSlideList.length];
        if (next?.attendingGala) preloadSlideAvatar(next.matchedDelegate);
    }
    if (restartTimer && honorSlidePlaying) {
        startHonorSlideTimer();
    }
}

function stopHonorSlideTimer() {
    if (honorSlideTimer) {
        clearTimeout(honorSlideTimer);
        honorSlideTimer = null;
    }
}

function startHonorSlideTimer() {
    stopHonorSlideTimer();
    if (!honorSlidePlaying || !honorSlideList.length) return;
    const delay = SLIDE_INTERVAL_MS;   // chuyển đều 5 giây, kể cả slide giới thiệu mốc
    honorSlideTimer = setTimeout(() => {
        if (!honorSlidePlaying) return;
        honorSlideIndex = (honorSlideIndex + 1) % honorSlideList.length;
        renderCurrentHonorSlide(true);
    }, delay);
}

function openHonorSlideModal(milestone = 'ALL', startIndex = 0) {
    const mode = (milestone === 'ALL' || HONOR_MILESTONES.includes(milestone)) ? milestone : 'ALL';
    honorSlideMode = mode;
    if (mode !== 'ALL') currentHonorTab = mode;
    honorSlideList = buildHonorSlideSequence(mode);
    honorSlideIndex = Math.max(0, Math.min(startIndex, Math.max(0, honorSlideList.length - 1)));
    honorSlidePlaying = true;
    const toggleBtn = document.getElementById('btn-honor-slide-toggle');
    if (toggleBtn) toggleBtn.textContent = '⏸ Tạm dừng';
    syncHonorSlideButtons(mode);

    document.getElementById('honor-slide-modal')?.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    if (!honorFx && window.F30Fx) honorFx = F30Fx.ambient('honor-slide-fireworks-canvas', { palette: 'gold', every: [1600, 3600] });
    honorFx?.start();
    startHonorMusic();
    updateSlideSoundButtons();
    renderCurrentHonorSlide(true);
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeHonorSlideModal() {
    honorSlidePlaying = false;
    stopHonorSlideTimer();
    honorFx?.stop();
    stopReelMusic();
    document.getElementById('honor-slide-modal')?.classList.add('hidden');
    document.body.style.overflow = '';
}

function toggleHonorSlidePlay() {
    honorSlidePlaying = !honorSlidePlaying;
    const btn = document.getElementById('btn-honor-slide-toggle');
    if (btn) btn.textContent = honorSlidePlaying ? '⏸ Tạm dừng' : '▶ Tiếp tục';
    if (honorSlidePlaying) startHonorSlideTimer();
    else stopHonorSlideTimer();
}

function nextHonorSlide() {
    if (!honorSlideList.length) return;
    honorSlideIndex = (honorSlideIndex + 1) % honorSlideList.length;
    renderCurrentHonorSlide(true);
}

function prevHonorSlide() {
    if (!honorSlideList.length) return;
    honorSlideIndex = (honorSlideIndex - 1 + honorSlideList.length) % honorSlideList.length;
    renderCurrentHonorSlide(true);
}


// ==================== 18. CHUYÊN MỤC CON NGƯỜI FAST (E-MAGAZINE & LIGHTBOX) ====================
// Hướng dẫn chỉnh sửa ảnh:
// - Lưu 10 file ảnh vào thư mục `images/stories/` theo đúng tên story-01.jpg -> story-10.jpg
//   (hoặc đổi trực tiếp đường dẫn `src` và chú thích `caption` ngay trong mảng FAST_STORIES dưới đây).
const FAST_STORIES = [
    {
        id: 'ba-thap-ky-xoay-van',
        category: 'CON NGƯỜI FAST · KỶ YẾU 30 NĂM',
        title: 'Ba Thập Kỷ Xoay Vần: Chuyện Về Những Mái Đầu Muối Tiêu Và Ngọn Lửa Bất Biến Tại FAST',
        excerpt: 'Từ những hạt mầm gian khó năm 1997, câu chuyện về anh Nguyễn Đông Phong (anh PhongNĐ) đến sự trưởng thành của "Tứ trụ" Kinh doanh – Lập trình – Triển khai – Bảo hành.',
        coverImage: 'assets/phongnd.webp',
        date: 'Kỷ niệm 30 năm FAST (1997 – 2027)',
        readTime: '6 phút đọc',
        author: 'Ban Truyền thông F30N',
        chapters: [
            {
                heading: 'Chương 1: Những Hạt Mầm Gom Góp Từ Thuở Gian Khó 1997',
                paragraphs: [
                    'Câu chuyện của chúng ta bắt đầu vào ngày 11/06/1997. Khi ấy, FAST chỉ là một văn phòng nhỏ với vài anh chị trụ cột đời đầu. Tài sản lớn nhất ngày đó không phải là công nghệ tối tân, mà là một ý chí sắt đá và tinh thần "trăm dâu đổ đầu tằm".',
                    'Chưa có quy trình chuẩn chỉnh, chưa có các khối phòng ban chuyên trách, những người lính tiên phong phải kiêm nhiệm đủ mọi vai trò: sáng bôn ba gõ cửa từng doanh nghiệp để tìm kiếm niềm tin, tối thức trọn đêm thâu bên chiếc máy tính dày cộp để viết từng dòng code, ngày mai lại lặn lội mưa gió đến tận nơi cài đặt, hướng dẫn và sửa lỗi cho khách hàng. Chính sự hy sinh, lăn lộn thực chiến của thế hệ đi trước đã đặt những viên gạch nền móng kiên cố nhất, gieo những hạt mầm đầu tiên cho triết lý sống còn của FAST sau này.'
                ],
                images: []
            },
            {
                heading: 'Chương 2: Anh PhongNĐ – "Cuốn Sử Ký Sống" Và Mái Tóc Bạc Sáng Tình Đồng Nghiệp',
                paragraphs: [
                    'Để rồi, từ những hạt mầm gian khó ấy, có những con người đã đến, ở lại và dành trọn cả thanh xuân để viết nên định nghĩa về "Ngôi nhà thứ hai". Người FAST vẫn thường rỉ tai nhau câu chuyện về anh Nguyễn Đông Phong (anh PhongNĐ) – Phó Giám đốc văn phòng FAST tại TP.HCM (FSG) như một biểu tượng sống động nhất của lòng định lực.',
                    'Bén duyên với FAST từ năm 2003 sau một lời "rủ rê" tình cờ, chàng kỹ sư tốt nghiệp trường Đại học Kinh tế TP.HCM (UEH) ngày ấy bước vào công ty với mái đầu xanh non và một trái tim đầy hoài bão. Bằng sự nhạy bén và thấu cảm nghiệp vụ sâu sắc, anh nhanh chóng trở thành thủ lĩnh, được bổ nhiệm làm Phó Giám đốc phụ trách mảng Tư vấn Ứng dụng ERP (2004) rồi chuyển sang quản lý phòng Lập trình ứng dụng (2010).',
                    'Hơn hai thập kỷ trôi qua, hình ảnh anh PhongNĐ với nước da ngăm, nụ cười hiền hậu và đặc biệt là mái tóc đã bạc trắng đã trở nên quá đỗi thân thương với các Fasters. Mái tóc ấy bạc đi vì những đêm trăn trở cùng anh em bên các dự án lớn, vì những chuyến tàu xe lặn lội đi "chinh chiến" cùng đội ngũ kinh doanh.',
                    'Nhưng bất chấp thời gian, người ta vẫn thấy một anh Phong trẻ trung, là "tay chơi" thể thao đáng gờm trên mọi mặt trận từ cầu lông, bóng bàn đến vị trí Á quân giải cờ úp. Anh chính là một "cuốn sử ký sống", minh chứng cho thấy: Ở FAST, khi bạn cống hiến bằng cả trái tim, mái tóc có thể hóa muối tiêu, nhưng nụ cười hạnh phúc dưới mái nhà chung sẽ là vĩnh cửu.'
                ],
                images: [
                    {
                        src: 'assets/phongnd.webp',
                        title: 'Anh Nguyễn Đông Phong (Anh PhongNĐ)',
                        caption: 'Anh Nguyễn Đông Phong – Phó Giám đốc văn phòng FAST tại TP.HCM (FSG) tại Lễ ký kết hợp tác chiến lược cùng đối tác.'
                    }
                ]
            },
            {
                heading: 'Chương 3: Khi Sự "Kiêm Nhiệm" Nở Hoa Thành "Tứ Trụ" Vững Chãi',
                intro: 'Kế thừa ngọn lửa từ những người tiền phong như anh PhongNĐ, sự "kiêm nhiệm" thô sơ của 30 năm trước nay đã chuyển mình kỳ diệu, "nở hoa" thành 4 khối chuyên trách vững mạnh, vận hành nhịp nhàng như bốn mạch đập của một cơ thể thống nhất:',
                pillars: [
                    {
                        name: 'Khối Kinh doanh (Người mở đường)',
                        text: 'Họ mang bản lĩnh của những chiến binh, đón nhận áp lực thị trường để kết nối và mang về những cơ hội hợp tác chiến lược, biến nhu cầu của khách hàng thành tiếng nói của giải pháp.',
                        images: [
                            { src: 'assets/kinh-doanh-1.webp', title: 'Khối Kinh doanh — Người mở đường', caption: 'Tập thể Khối Kinh doanh FAST đầy nhiệt huyết và bản lĩnh.' }                            
                        ]
                    },
                    {
                        name: 'Khối Lập trình (Kiến trúc sư số)',
                        text: 'Những con người trầm lặng bên bàn phím, số hóa tri thức quản trị phức tạp vào từng dòng code mượt mà, chịu áp lực từng giờ để kiến tạo nên hệ sinh thái sản phẩm thông minh, đón đầu xu hướng.',
                        images: [
                            { src: 'assets/lt3.webp', title: 'Khối Lập trình — Kiến trúc sư số', caption: 'Đội ngũ Lập trình đứng sau hệ sinh thái giải pháp công nghệ FAST.' },
                            { src: 'assets/fsd.webp', title: 'Khối Lập trình — Sẵn sàng bứt phá', caption: 'Tinh thần quyết tâm và sáng tạo không ngừng của đội ngũ kỹ sư.' }
                        ]
                    },
                    {
                        name: 'Khối Triển khai (Lực lượng thực chiến)',
                        text: 'Những người sẵn sàng "nằm vùng" tại các nhà máy, kho bãi, cùng ăn, cùng ngủ và sống cùng hơi thở của doanh nghiệp đối tác để đưa công nghệ thực sự sinh lời cho khách hàng.',
                        images: [
                            { src: 'assets/tv1.webp', title: 'Khối Triển khai — Lực lượng thực chiến', caption: 'Đội ngũ Triển khai luôn đồng hành sát cánh cùng từng doanh nghiệp.' },
                            { src: 'assets/tv2.webp', title: 'Khối Triển khai — Năng lượng tuổi trẻ', caption: 'Sức trẻ và sự bền bỉ trên mọi dự án triển khai toàn quốc.' },
                            { src: 'assets/tv3.webp', title: 'Khối Triển khai — Chung một nhịp đập', caption: 'Tập thể Triển khai gắn bó, sẻ chia sau những ngày dự án căng thẳng.' }
                        ]
                    },
                    {
                        name: 'Khối Bảo hành (Hậu phương trọn chữ "Tâm")',
                        text: 'Điểm tựa bình yên đứng mũi chịu sào trước những lo âu của khách hàng, canh giữ sự ổn định của hệ thống bằng sự điềm tĩnh, giọng nói ân cần và lòng trắc ẩn sâu sắc.',
                        images: [
                            { src: 'assets/bh1.webp', title: 'Khối Bảo hành — Hậu phương trọn chữ "Tâm"', caption: 'Đội ngũ Bảo hành tận tụy đồng hành, chăm sóc khách hàng mỗi ngày.' },
                            { src: 'assets/bh2.webp', title: 'Khối Bảo hành — Đại gia đình gắn kết', caption: 'Nụ cười ấm áp và tinh thần tận tâm của tập thể Bảo hành FAST.' }
                        ]
                    }
                ]
            },
            {
                heading: 'Chương 4: "Quả Ngọt" Từ Lòng Tận Tụy Và Tiếng Gọi Của Kỷ Nguyên Mới',
                paragraphs: [
                    'Đi qua ba thập kỷ xoay vần, quả ngọt lớn nhất của FAST hôm nay không chỉ là hệ sinh thái giải pháp đa dạng, mạng lưới văn phòng trải dài toàn quốc, hay những chiếc cúp Sao Khuê danh giá. Quả ngọt lớn nhất chính là các bạn – những Fasters. Đó là sự gắn kết của hơn 550 con người, là niềm tin trọn vẹn của hơn 68.000 khách hàng lâu năm đã lựa chọn FAST làm người bạn đời trong kinh doanh.'
                ],
                quote: {
                    label: 'Sợi chỉ đỏ xuyên suốt 30 năm',
                    text: '“Công nghệ có thể thay đổi bằng AI, Big Data hay tự động hóa quy trình, phần mềm có thể nâng cấp từ phiên bản này sang phiên bản khác. Nhưng tinh thần trách nhiệm, sự Am hiểu nghiệp vụ sâu sắc và lòng Tận tâm đồng hành của con người FAST là giá trị độc bản, không một thuật toán nào có thể sao chép.”'
                },
                images: [
                    { src: 'assets/FAST_001.webp', title: 'Mỗi cuộc gọi — Một niềm tin', caption: 'Truyện tranh 10 khung: hành trình của một FASTer từ ngày đầu nhận việc đến lời hứa “Am hiểu nghiệp vụ, Tận tâm đồng hành”.' }
                ]
            },
            {
                heading: 'Lời Kết: Khơi Dậy Tinh Thần Faster – Vững Bước Hướng Tới Tương Lai',
                paragraphs: [
                    'Nhân cột mốc 30 năm vinh quang, FAST xin nghiêng mình tri ân tất cả các thế hệ cán bộ nhân viên – những người đã hiến dâng thanh xuân, gửi gắm cuộc đời để biến FAST thành ngôi nhà thứ hai trọn vẹn yêu thương. Cảm ơn những mái đầu xanh đã dám dấn thân, cảm ơn những mái đầu muối tiêu đã kiên cường giữ lửa!',
                    'Hỡi các chiến binh Faster! Hành trình phía trước của kỷ nguyên số đang mở ra với những đỉnh cao mới đầy thách thức. Hãy giữ vững sự kiêu hãnh trong tim, phát huy tối đa nội lực "Am hiểu nghiệp vụ" và thắp sáng hơn nữa ngọn lửa "Tận tâm đồng hành". Sát cánh bên nhau, chúng ta nhất định sẽ viết tiếp những trang sử mới còn rực rỡ và tự hào hơn nữa!',
                    'Cảm ơn các bạn, vì đã là một phần tài sản vô giá của FAST 30 năm!'
                ],
                images: []
            }
        ]
    },
    {
        "id": "lang-nghe-de-thau-hieu",
        "category": "CON NGƯỜI FAST · NHÂN VIÊN XUẤT SẮC 2025",
        "title": "Lắng Nghe Để Thấu Hiểu, Vững Chuyên Môn Để Đồng Hành",
        "excerpt": "Những câu chuyện từ các Fasters Chăm sóc khách hàng xuất sắc năm 2025 cho thấy, để mang lại dịch vụ tốt, người làm nghề cần thấu hiểu công việc của khách hàng, vững vàng chuyên môn và tận tâm trong từng yêu cầu hỗ trợ.",
        "lead": "Những câu chuyện từ các Fasters Chăm sóc khách hàng xuất sắc năm 2025 cho thấy, để mang lại dịch vụ tốt, người làm nghề cần thấu hiểu công việc của khách hàng, vững vàng chuyên môn và tận tâm trong từng yêu cầu hỗ trợ.",
        "tagline": "AM HIỂU NGHIỆP VỤ • VỮNG VÀNG CHUYÊN MÔN • TẬN TÂM ĐỒNG HÀNH",
        "coverImage": "assets/emag-cskh-2025.webp",
        "date": "Tất niên 2025 · Nhân viên xuất sắc năm 2025",
        "readTime": "5 phút đọc",
        "author": "",
        "chapters": [
            {
                "heading": "",
                "paragraphs": [
                    "Tại chương trình tất niên 2025, FAST vinh danh 12 nhân viên xuất sắc thuộc bộ phận Bảo hành và PDV: TiếnND, HoàngL, ThanhLT, KiênNĐ, SơnQH, HùngHVN, HằngLTT, TuấnMLA, LyBK, TrangPTH, AnhLM và ChiNTK.",
                    "Qua chia sẻ của anh SơnQH, chị LyBK, chị ChiNTK và chị TrangPTH, công việc chăm sóc khách hàng hiện lên với những tình huống gần gũi, thể hiện sự kết hợp giữa hiểu nghiệp vụ, làm chủ chuyên môn và trách nhiệm đồng hành cùng khách hàng."
                ],
                "images": [
                    {
                        "src": "assets/emag-cskh-2025.webp",
                        "title": "Chúc mừng Nhân viên xuất sắc 2025",
                        "caption": "Ban lãnh đạo trao bằng khen nhân viên xuất sắc. Từ trái qua: anh KhánhPQ, chị PhươngHLT (Tư vấn 1), chị QuỳnhNT (Tư vấn 1), chị AnhNTP (FCD), anh HùngNV (Tư vấn 1), chị ThảoLP (Marketing), chị LyBK, chị ChiNTK, chị AnhLM, chị TrangPTH, chị ĐàiLT (Tư vấn 2), anh KhánhHN (Tư vấn 2) và anh BìnhLK"
                    }
                ]
            },
            {
                "heading": "Hiểu khách hàng từ những vấn đề thực tế",
                "paragraphs": [
                    "Với người làm chăm sóc khách hàng, am hiểu nghiệp vụ không chỉ là nắm được cách sử dụng phần mềm mà còn phải hiểu quy trình làm việc và những khó khăn người dùng gặp phải.",
                    "Anh SơnQH thường xuyên đến trực tiếp doanh nghiệp để hỗ trợ do yêu cầu bảo mật dữ liệu. Đặc biệt, vào thời điểm cuối tháng, khi khách hàng cần tổng hợp dữ liệu lớn hoặc phát sinh chênh lệch số liệu kế toán, anh phải tìm hiểu vấn đề và hỗ trợ xử lý. Những trải nghiệm này giúp anh hiểu rõ hơn công việc thực tế, từ đó lựa chọn cách tiếp cận phù hợp. Sự tin tưởng được xây dựng qua nhiều lần hỗ trợ, đến mức có những khách hàng quen thuộc chỉ muốn được chính anh hỗ trợ khi cần bảo trì phần mềm.",
                    "Ở góc độ kinh doanh dịch vụ, chị LyBK cũng tích lũy kinh nghiệm từ quá trình tiếp xúc khách hàng. Hiểu những chức năng và giá trị khách hàng quan tâm, chị chủ động giới thiệu trực tiếp trên phần mềm để họ dễ hình dung khả năng đáp ứng nhu cầu. Với chị, tư vấn hiệu quả bắt đầu từ việc hiểu khách hàng cần gì, thay vì chỉ giới thiệu những gì sản phẩm có."
                ],
                "images": []
            },
            {
                "heading": "Vững chuyên môn để chủ động trước tình huống khó",
                "paragraphs": [
                    "Hiểu đúng vấn đề là bước đầu tiên, nhưng để hỗ trợ hiệu quả, mỗi Faster còn cần kiến thức sản phẩm, khả năng phân tích và kỹ năng phối hợp xử lý.",
                    "Với chị ChiNTK, giữ bình tĩnh và sắp xếp công việc khoa học là cách duy trì hiệu quả khi tiếp nhận nhiều yêu cầu. Chị chú trọng phân tích vấn đề, xác định mức độ ưu tiên và không ngừng nâng cao hiểu biết về sản phẩm, dịch vụ.",
                    "Một lần, sau 9 giờ tối, khách hàng gặp sự cố không thể phát hành hóa đơn. Dù không mang máy tính về phòng trọ, chị vẫn linh hoạt hỗ trợ qua cuộc gọi video Zalo. Tình huống cho thấy khả năng thích ứng và chủ động tìm cách hỗ trợ trong điều kiện không thuận lợi.",
                    "Chị TrangPTH cũng chú trọng kết hợp chuyên môn với kỹ năng giao tiếp. Khi gặp yêu cầu phức tạp, chị lắng nghe, kiểm tra vấn đề và phối hợp với các bộ phận liên quan để tìm hướng xử lý. Với anh SơnQH, những tình huống khó còn là cơ hội học hỏi khi anh chủ động trao đổi, tham khảo ý kiến chuyên môn từ cấp quản lý.",
                    "Những trải nghiệm ấy cho thấy, vững vàng chuyên môn không chỉ là kiến thức tích lũy mà còn là khả năng vận dụng linh hoạt, biết phối hợp và không ngừng học hỏi để giải quyết công việc tốt hơn."
                ],
                "images": []
            },
            {
                "heading": "Tận tâm để khách hàng luôn yên tâm",
                "paragraphs": [
                    "Trong chăm sóc khách hàng, sự tận tâm không chỉ nằm ở tốc độ phản hồi mà còn ở trách nhiệm theo sát vấn đề đến khi được giải quyết.",
                    "Với chị ChiNTK, khi khách hàng gặp sự cố khẩn cấp, chị ưu tiên trấn an, tập trung tìm phương án xử lý và chủ động liên hệ lại để xác nhận mức độ hài lòng. Chị TrangPTH cũng từng hỗ trợ một trường hợp gấp, ảnh hưởng trực tiếp đến tiến độ công việc của khách hàng. Chị nhanh chóng phối hợp xử lý và thường xuyên cập nhật tình hình để khách hàng yên tâm.",
                    "Còn với anh SơnQH, sự tận tâm được xây dựng qua những lần trực tiếp đến doanh nghiệp, kiên nhẫn lắng nghe và tìm cách tháo gỡ khó khăn. Chính thái độ trách nhiệm và gần gũi ấy đã giúp anh tạo dựng niềm tin với khách hàng."
                ],
                "quote": {
                    "label": "Thông điệp đúc kết",
                    "text": "“Hiểu đúng vấn đề để hỗ trợ đúng cách, vững chuyên môn để xử lý hiệu quả và tận tâm đến khi khách hàng thực sự yên tâm.”"
                },
                "outro": [
                    "Đó là thông điệp có thể đúc kết từ những câu chuyện của các Fasters xuất sắc, khi mỗi yêu cầu hỗ trợ không chỉ là một công việc cần hoàn thành mà còn là cơ hội củng cố niềm tin của khách hàng."
                ],
                "images": []
            },
            {
                "heading": "Không ngừng học hỏi để đồng hành tốt hơn",
                "paragraphs": [
                    "Danh hiệu Nhân viên xuất sắc năm 2025 ghi nhận những nỗ lực bền bỉ của các Fasters. Đây là lần thứ tư anh SơnQH nhận giải thưởng, lần thứ ba với chị LyBK, lần thứ hai với chị ChiNTK và lần đầu tiên với chị TrangPTH.",
                    "Bước sang năm 2026, các anh chị đều hướng đến việc tiếp tục nâng cao kiến thức nghiệp vụ, hoàn thiện kỹ năng chuyên môn và chất lượng hỗ trợ. Chị LyBK cũng kỳ vọng sản phẩm FAST ngày càng đáp ứng tốt nhu cầu thực tế, tạo thêm niềm tin để khách hàng tiếp tục lựa chọn.",
                    "Từ những câu chuyện ấy, tinh thần “Am hiểu nghiệp vụ – Tận tâm đồng hành” được thể hiện bằng những hành động cụ thể: hiểu công việc và khó khăn của khách hàng, vận dụng chuyên môn để tìm giải pháp phù hợp và kiên trì đồng hành đến khi vấn đề được giải quyết. Đó cũng là cách đội ngũ Chăm sóc khách hàng FAST từng ngày nâng cao chất lượng dịch vụ và xây dựng mối quan hệ bền vững với khách hàng."
                ],
                "images": []
            }
        ]
    }
];

let currentStoriesSearch = '';

function getStoryAllImages(story) {
    const imgs = [];
    if (!story || !Array.isArray(story.chapters)) return imgs;
    story.chapters.forEach(ch => {
        if (Array.isArray(ch.images)) {
            ch.images.forEach(img => imgs.push({
                src: img.src,
                title: img.title || story.title,
                desc: img.caption || ''
            }));
        }
        if (Array.isArray(ch.pillars)) {
            ch.pillars.forEach(p => {
                if (Array.isArray(p.images)) {
                    p.images.forEach(img => imgs.push({
                        src: img.src,
                        title: img.title || p.name,
                        desc: img.caption || ''
                    }));
                }
            });
        }
    });
    return imgs;
}

function handleStoriesSearchInput(event) {
    currentStoriesSearch = String(event.target.value || '').trim();
    renderStoriesList();
}

function renderStoriesList() {
    const gridEl = document.getElementById('stories-grid');
    if (!gridEl) return;

    const list = FAST_STORIES.filter(st => {
        if (!currentStoriesSearch) return true;
        const searchable = [st.title, st.excerpt, st.category, st.author].join(' ');
        return matchesSearch(searchable, currentStoriesSearch);
    });

    if (!list.length) {
        gridEl.innerHTML = `<div class="col-span-full p-10 text-center text-slate-400 italic bg-fast-card rounded-3xl border border-fast-border">Không tìm thấy bài viết phù hợp.</div>`;
        return;
    }

    gridEl.innerHTML = list.map(storyCardHtml).join('');
    renderEmagMoreStories();
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

// Tab E-Magazine (trang Về F30N): các bài khác ngoài bài nổi bật
const EMAG_FEATURED_STORY_ID = 'ba-thap-ky-xoay-van';
function renderEmagMoreStories() {
    const el = document.getElementById('cnfast-emag-more');
    if (!el) return;
    const others = FAST_STORIES.filter(st => st.id !== EMAG_FEATURED_STORY_ID);
    el.innerHTML = others.map(storyCardHtml).join('');
    document.getElementById('cnfast-emag-more-wrap')?.classList.toggle('hidden', !others.length);
}

function storyCardHtml(st) {
        const imgCount = getStoryAllImages(st).length;
        return `
            <article onclick="openStoryReader(${jsArg(st.id)})" class="cursor-pointer bg-fast-card rounded-3xl overflow-hidden border border-fast-border shadow-sm hover:border-fast-primary hover:shadow-md transition-all flex flex-col justify-between group">
                <div>
                    <div class="h-52 bg-fast-body relative overflow-hidden border-b border-fast-border">
                        <img loading="lazy" decoding="async" src="${escapeHTML(st.coverImage)}" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80';" alt="${escapeHTML(st.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                        <span class="absolute top-3 left-3 px-2.5 py-1 rounded-xl bg-fast-dark/90 text-fast-sun text-xs font-extrabold uppercase tracking-wider">
                            ${escapeHTML(st.category)}
                        </span>
                        <span class="absolute bottom-3 right-3 px-2.5 py-1 rounded-xl bg-black/60 text-white text-xs font-bold backdrop-blur-sm">
                            📷 ${imgCount} ảnh · ${escapeHTML(st.readTime)}
                        </span>
                    </div>
                    <div class="p-6 space-y-2.5">
                        <div class="text-xs font-semibold text-fast-primary">${escapeHTML(st.date)}</div>
                        <h3 class="font-display font-extrabold text-lg text-fast-dark leading-snug group-hover:text-fast-primary transition-colors">
                            ${escapeHTML(st.title)}
                        </h3>
                        <p class="text-xs text-fast-textMuted leading-relaxed line-clamp-3">
                            ${escapeHTML(st.excerpt)}
                        </p>
                    </div>
                </div>
                <div class="px-6 py-4 border-t border-fast-border flex items-center justify-between text-xs font-extrabold text-fast-primary group-hover:text-fast-orange transition-colors">
                    <span>Đọc bài viết</span>
                    <i data-lucide="arrow-right" class="w-4 h-4"></i>
                </div>
            </article>
        `;
}

function openStoryLightbox(storyId, imageIndex = 0) {
    const story = FAST_STORIES.find(s => s.id === storyId);
    if (!story) return;
    const allImgs = getStoryAllImages(story);
    if (!allImgs.length) return;
    activeLightboxItems = allImgs;
    currentLightboxIndex = Math.max(0, Math.min(Number(imageIndex) || 0, allImgs.length - 1));
    renderLightboxSlide();
    document.getElementById('resort-lightbox')?.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function openStoryReader(storyId) {
    const story = FAST_STORIES.find(s => s.id === storyId);
    if (!story) return;

    const topTitleEl = document.getElementById('story-reader-top-title');
    const bodyEl = document.getElementById('story-reader-body');
    if (topTitleEl) topTitleEl.textContent = story.title;

    let runningImgIdx = 0;

    const renderImageCard = (img, isSingle = false) => {
        const idx = runningImgIdx++;
        const heightCls = isSingle ? 'max-h-[460px]' : 'h-56 sm:h-64';
        return `
            <figure onclick="openStoryLightbox(${jsArg(story.id)}, ${idx})" class="cursor-pointer group rounded-2xl overflow-hidden border border-fast-border bg-fast-body shadow-xs hover:border-fast-primary transition-all">
                <div class="overflow-hidden relative bg-slate-100">
                    <img loading="lazy" decoding="async" src="${escapeHTML(img.src)}" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80';" alt="${escapeHTML(img.title || story.title)}" class="w-full ${heightCls} object-cover group-hover:scale-[1.03] transition-transform duration-500">                    
                </div>
                ${img.caption ? `<figcaption class="px-4 py-2.5 text-xs text-fast-textMuted italic">${escapeHTML(img.caption)}</figcaption>` : ''}
            </figure>
        `;
    };

    const chaptersHtml = story.chapters.map(ch => {
        const parasHtml = Array.isArray(ch.paragraphs)
            ? ch.paragraphs.map(p => `<p class="text-sm sm:text-base text-fast-textMain leading-[1.85]">${escapeHTML(p)}</p>`).join('')
            : '';

        const chImgsHtml = Array.isArray(ch.images) && ch.images.length > 0
            ? `<div class="grid ${ch.images.length === 1 ? 'grid-cols-1' : 'sm:grid-cols-2'} gap-4 pt-2">
                    ${ch.images.map(im => renderImageCard(im, ch.images.length === 1)).join('')}
               </div>`
            : '';

        const pillarsHtml = Array.isArray(ch.pillars) && ch.pillars.length > 0
            ? `<div class="space-y-6 pt-2">
                    ${ch.pillars.map(p => {
                        const gridCols = p.images.length === 3 ? 'sm:grid-cols-3' : (p.images.length === 1 ? 'grid-cols-1' : 'sm:grid-cols-2');
                        return `
                            <div class="p-5 sm:p-6 rounded-3xl bg-fast-body border border-fast-border space-y-4">
                                <div class="space-y-2">
                                    <h4 class="font-display font-extrabold text-lg text-fast-dark flex items-center gap-2">
                                        <span class="w-2.5 h-2.5 rounded-full bg-fast-orange shrink-0"></span>
                                        <span>${escapeHTML(p.name)}</span>
                                    </h4>
                                    <p class="text-sm sm:text-base text-fast-textMain leading-relaxed">${escapeHTML(p.text)}</p>
                                </div>
                                ${p.images && p.images.length ? `
                                    <div class="grid ${gridCols} gap-3.5">
                                        ${p.images.map(im => renderImageCard(im, p.images.length === 1)).join('')}
                                    </div>
                                ` : ''}
                            </div>
                        `;
                    }).join('')}
               </div>`
            : '';

        const quoteHtml = ch.quote
            ? `
                <blockquote class="my-4 p-6 sm:p-8 rounded-3xl text-white border-2 border-fast-gold shadow-lg space-y-2.5"
                            style="background: linear-gradient(135deg, var(--th-004a4d,#004A4D) 0%, var(--th-00686b,#00686B) 55%, var(--th-00898e,#00898E) 100%);">
                    <span class="inline-block px-3 py-1 rounded-full bg-white/15 border border-fast-sun/50 text-fast-sun text-xs font-extrabold uppercase tracking-wider">
                        ✨ ${escapeHTML(ch.quote.label)}
                    </span>
                    <p class="font-display font-bold text-base sm:text-xl text-amber-50 leading-relaxed italic">
                        ${escapeHTML(ch.quote.text)}
                    </p>
                </blockquote>
            `
            : '';

        return `
            <section class="space-y-4">
                ${ch.heading ? `<h3 class="font-display font-extrabold text-xl sm:text-2xl text-fast-dark border-l-4 border-fast-orange pl-3.5 leading-snug">
                    ${escapeHTML(ch.heading)}
                </h3>` : ''}
                ${ch.intro ? `<p class="text-sm sm:text-base text-fast-textMain leading-[1.85]">${escapeHTML(ch.intro)}</p>` : ''}
                ${parasHtml}
                ${chImgsHtml}
                ${pillarsHtml}
                ${quoteHtml}
                ${Array.isArray(ch.outro) ? ch.outro.map(p => `<p class="text-sm sm:text-base text-fast-textMain leading-[1.85]">${escapeHTML(p)}</p>`).join('') : ''}
            </section>
        `;
    }).join('<hr class="border-fast-border/80">');

    if (bodyEl) {
        bodyEl.innerHTML = `
            <header class="space-y-4 pb-6 border-b border-fast-border">
                <span class="inline-block px-3.5 py-1 rounded-full bg-amber-500/15 text-amber-900 border border-amber-300 text-xs font-extrabold uppercase tracking-wider">
                    ${escapeHTML(story.category)}
                </span>
                <h2 class="font-display font-extrabold text-2xl sm:text-4xl text-fast-dark leading-tight">
                    ${escapeHTML(story.title)}
                </h2>
                <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fast-textMuted font-semibold">
                    ${story.author ? `<span>✍️ ${escapeHTML(story.author)}</span><span>•</span>` : ''}
                    <span>📅 ${escapeHTML(story.date)}</span>
                    <span>•</span>
                    <span>⏱️ ${escapeHTML(story.readTime)}</span>
                </div>
                ${story.lead ? `<p class="font-display font-semibold text-base sm:text-lg text-fast-dark leading-relaxed">${escapeHTML(story.lead)}</p>` : ''}
                ${story.tagline ? `<p class="inline-block px-4 py-2 rounded-2xl bg-fast-primary/10 border border-fast-primary/30 text-fast-dark text-xs sm:text-sm font-extrabold tracking-wider">${escapeHTML(story.tagline)}</p>` : ''}
            </header>
            ${chaptersHtml}
        `;
    }

    const modal = document.getElementById('story-reader-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.scrollTop = 0;
    }
    document.body.style.overflow = 'hidden';
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeStoryReader() {
    document.getElementById('story-reader-modal')?.classList.add('hidden');
    document.body.style.overflow = '';
}


// ==================== 19. TRANG GIẢI ĐẤU 3 MÔN (DANH SÁCH 3 ĐỘI FHN/FDN/FSG & ĐIỀU HÀNH GIẢI) ====================
let activeSportTourney = 'Pickleball';
let activeSportTourneyTab = 'teams'; // 'teams' | 'operations'
let sportRefereeMode = false;

const SPORT_DISCIPLINE_CONFIG = {
    'Pickleball': {
        icon: PICKLEBALL_ICON,
        eyebrow: 'F30N · PICKLEBALL CUP · FAST 30TH ANNIVERSARY',
        title: 'Giải Đấu Pickleball F30N',
        desc: '',
        opsRule: 'Thể thức MLP cuộn sóng mỗi 5 điểm · Chạm 45 điểm · Vòng tròn 1 lượt giữa 3 đội FHN, FDN, FSG.',
        pointsRule: 'Thắng +1đ · Thua 0đ (Chạm 45 điểm)',
        winScore: 45,
        maxScore: 45,
        allowDraw: false,
        rollingWaveSize: 5,
        defaultMatches: [
            { id: 'PB-M1', round: 'Lượt 1 · Sân 1 (08:00)', teamA: 'FHN', teamB: 'FDN', scoreA: 0, scoreB: 0, isLive: false },
            { id: 'PB-M2', round: 'Lượt 2 · Sân 1 (09:05)', teamA: 'FDN', teamB: 'FSG', scoreA: 0, scoreB: 0, isLive: false },
            { id: 'PB-M3', round: 'Lượt 3 · Sân 1 (10:15)', teamA: 'FSG', teamB: 'FHN', scoreA: 0, scoreB: 0, isLive: false }
        ]
    },
    'Bóng đá': {
        icon: '⚽',
        eyebrow: 'F30N · FOOTBALL CUP · FAST 30TH ANNIVERSARY',
        title: 'Giải Đấu Bóng Đá F30N',
        desc: '',
        opsRule: 'Thi đấu vòng tròn 1 lượt giữa 3 đội FHN, FDN, FSG · Thắng 3đ, Hòa 1đ, Thua 0đ.',
        pointsRule: 'Thắng +3đ · Hòa +1đ · Thua 0đ',
        winScore: null,
        maxScore: 30,
        allowDraw: true,
        rollingWaveSize: 0,
        defaultMatches: [
            { id: 'BD-M1', round: 'Trận 1 · Sân bóng FLC (07:30)', teamA: 'FHN', teamB: 'FDN', scoreA: 0, scoreB: 0, isLive: false, finished: false },
            { id: 'BD-M2', round: 'Trận 2 · Sân bóng FLC (08:45)', teamA: 'FDN', teamB: 'FSG', scoreA: 0, scoreB: 0, isLive: false, finished: false },
            { id: 'BD-M3', round: 'Trận 3 · Sân bóng FLC (10:00)', teamA: 'FSG', teamB: 'FHN', scoreA: 0, scoreB: 0, isLive: false, finished: false }
        ]
    },
    'Cầu lông': {
        icon: '🏸',
        eyebrow: 'F30N · BADMINTON CUP · FAST 30TH ANNIVERSARY',
        title: 'Giải Đấu Cầu Lông F30N',
        desc: '',
        opsRule: 'Thi đấu đồng đội vòng tròn 1 lượt giữa 3 đội FHN, FDN, FSG · Chạm 21 điểm / ván hoặc theo điều lệ BTC.',
        pointsRule: 'Thắng +1đ · Thua 0đ (Chạm 21 điểm)',
        winScore: 21,
        maxScore: 30,
        allowDraw: false,
        rollingWaveSize: 0,
        defaultMatches: [
            { id: 'CL-M1', round: 'Lượt 1 · Sân Cầu lông 1 (08:00)', teamA: 'FHN', teamB: 'FDN', scoreA: 0, scoreB: 0, isLive: false },
            { id: 'CL-M2', round: 'Lượt 2 · Sân Cầu lông 1 (08:40)', teamA: 'FDN', teamB: 'FSG', scoreA: 0, scoreB: 0, isLive: false },
            { id: 'CL-M3', round: 'Lượt 3 · Sân Cầu lông 1 (09:20)', teamA: 'FSG', teamB: 'FHN', scoreA: 0, scoreB: 0, isLive: false }
        ]
    }
};

function createDefaultSportState(sportName) {
    const cfg = SPORT_DISCIPLINE_CONFIG[sportName] || SPORT_DISCIPLINE_CONFIG['Pickleball'];
    return {
        rosterLocked: false,
        teams: {
            FHN: { id: 'FHN', name: 'Đội FHN · FAST Hà Nội', badge: 'CHI NHÁNH HÀ NỘI' },
            FDN: { id: 'FDN', name: 'Đội FDN · FAST Đà Nẵng', badge: 'CHI NHÁNH ĐÀ NẴNG' },
            FSG: { id: 'FSG', name: 'Đội FSG · FAST Sài Gòn', badge: 'CHI NHÁNH TP.HCM' }
        },
        customOrder: { FHN: [], FDN: [], FSG: [] },
        removedIds: [],
        matches: JSON.parse(JSON.stringify(cfg.defaultMatches))
    };
}

const sportTournamentsData = {
    'Pickleball': createDefaultSportState('Pickleball'),
    'Bóng đá': createDefaultSportState('Bóng đá'),
    'Cầu lông': createDefaultSportState('Cầu lông')
};

const sportRemoteMissing = new Set();

function mergeRemoteMatches(defaults, remote) {
    // Trọng tài chỉ ghi điểm theo từng trường nên node remote có thể thiếu id/teamA/teamB -> gộp theo chỉ số với bản mặc định
    const arr = [];
    if (Array.isArray(remote)) {
        remote.forEach((m, i) => { if (m) arr[i] = m; });
    } else if (remote && typeof remote === 'object') {
        Object.keys(remote).forEach(k => {
            const i = parseInt(k, 10);
            if (!isNaN(i) && remote[k]) arr[i] = remote[k];
        });
    }
    const len = Math.max(defaults.length, arr.length);
    const out = [];
    for (let i = 0; i < len; i++) {
        const merged = { ...(defaults[i] || {}), ...(arr[i] || {}) };
        if (merged.id && merged.teamA && merged.teamB) out.push(merged);
    }
    return out;
}

db.ref('f30nSportTournaments').on('value', (snap) => {
    const val = snap.val();
    sportRemoteMissing.clear();
    SPORTS_LIST.forEach(sp => { if (!val || !val[sp]) sportRemoteMissing.add(sp); });
    if (val && typeof val === 'object') {
        SPORTS_LIST.forEach(sp => {
            if (val[sp] && typeof val[sp] === 'object') {
                const base = createDefaultSportState(sp);
                sportTournamentsData[sp] = {
                    rosterLocked: Boolean(val[sp].rosterLocked),
                    teams: {
                        FHN: { ...base.teams.FHN, ...(val[sp].teams?.FHN || {}) },
                        FDN: { ...base.teams.FDN, ...(val[sp].teams?.FDN || {}) },
                        FSG: { ...base.teams.FSG, ...(val[sp].teams?.FSG || {}) }
                    },
                    customOrder: {
                        FHN: Array.isArray(val[sp].customOrder?.FHN) ? val[sp].customOrder.FHN : [],
                        FDN: Array.isArray(val[sp].customOrder?.FDN) ? val[sp].customOrder.FDN : [],
                        FSG: Array.isArray(val[sp].customOrder?.FSG) ? val[sp].customOrder.FSG : []
                    },
                    removedIds: Array.isArray(val[sp].removedIds) ? val[sp].removedIds : [],
                    // Đã có thể thức do BTC chọn -> lịch là lịch BTC tạo, không trộn với lịch mặc định
                    matches: mergeRemoteMatches(val[sp].fmt ? [] : base.matches, val[sp].matches)
                };
                if (val[sp].fmt && typeof val[sp].fmt === 'object') sportTournamentsData[sp].fmt = val[sp].fmt;
            }
        });
    }
    if (currentPageView === 'sportTourney' && !refConsoleOpen()) {
        renderSportTournamentView();
        if (typeof htRenderFormatPanel === 'function') htRenderFormatPanel();
    }
    if (typeof renderRefereeConsole === 'function') renderRefereeConsole(true);
    if (typeof refreshStreamViewerInfo === 'function') refreshStreamViewerInfo();
    seedSportTournamentsIfMissing();
}, () => {});

function buildSportPayload(sportName) {
    return JSON.parse(JSON.stringify({
        ...sportTournamentsData[sportName],
        updatedAt: firebase.database.ServerValue.TIMESTAMP,
        updatedBy: currentAdminUser?.email || ''
    }));
}

// Admin tự tạo node giải đấu lần đầu để trọng tài chỉ cần ghi điểm
function seedSportTournamentsIfMissing() {
    if (!isAdminLoggedIn) return;
    Array.from(sportRemoteMissing).forEach(sp => {
        sportRemoteMissing.delete(sp);
        db.ref('f30nSportTournaments/' + sp).set(buildSportPayload(sp)).catch(() => {});
    });
}

// Trọng tài (claim referee) CHỈ được ghi 4 trường của từng trận
function saveSportMatchScore(m) {
    const st = sportTournamentsData[activeSportTourney];
    const idx = st.matches.findIndex(x => x.id === m.id);
    if (idx < 0) return;
    const clamp = (v) => Math.max(0, Math.min(45, parseInt(v, 10) || 0));
    const payload = {
        scoreA: clamp(m.scoreA),
        scoreB: clamp(m.scoreB),
        isLive: Boolean(m.isLive),
        finished: Boolean(m.finished)
    };
    return db.ref(`f30nSportTournaments/${activeSportTourney}/matches/${idx}`)
        .update(payload)
        .catch((err) => {
            console.warn("Lỗi ghi điểm:", err?.code || err);
            showToast("⚠️ Không ghi được điểm. Hãy đăng nhập tài khoản Trọng tài hoặc BTC.");
        });
}

// Chỉ BTC (claim admin) được thay đổi cấu hình giải (đội hình, tên đội, lượt trận...)
function saveCurrentSportTournament() {
    if (!isAdminLoggedIn) {
        showToast('Chỉ BTC mới được thay đổi cấu hình giải.');
        return;
    }
    db.ref('f30nSportTournaments/' + activeSportTourney)
        .set(buildSportPayload(activeSportTourney))
        .catch((err) => {
            console.warn("Lỗi đồng bộ f30nSportTournaments lên Firebase:", err?.code || err);
            if (err?.code === 'PERMISSION_DENIED') {
                showToast("⚠️ Không có quyền ghi cấu hình giải (cần tài khoản BTC).");
            }
        });
}

function openSportTournamentPage(sportName, tab = null) {
    activeSportTourney = SPORTS_LIST.includes(sportName) ? sportName : 'Pickleball';
    if (tab === 'teams' || tab === 'operations') {
        activeSportTourneyTab = tab;
    }
    switchPageView('sportTourney');
}

function switchSportTourneyTab(tabName) {
    activeSportTourneyTab = tabName === 'operations' ? 'operations' : 'teams';
    renderSportTournamentView();
}

function toggleSportRefereeMode() {
    if (!sportRefereeMode && !(isAdminLoggedIn || isRefereeLoggedIn)) {
        showToast('Vui lòng đăng nhập tài khoản Trọng tài hoặc BTC để chấm điểm.');
        openAdminModal('referee');
        return;
    }
    sportRefereeMode = !sportRefereeMode;
    if (sportRefereeMode) {
        activeSportTourneyTab = 'operations';
    }
    renderSportTournamentView();
    showToast(sportRefereeMode
        ? '⚖️ Đã bật Chế độ Trọng tài: sẵn sàng điều hành trận đấu và chấm điểm.'
        : '👁️ Đã tắt chế độ Trọng tài.');
}

// Nút Trọng tài chỉ hiện với tài khoản Trọng tài/BTC (khách không thấy)
function applyRefereeButtonsVisibility() {
    const allowed = isAdminLoggedIn || isRefereeLoggedIn;
    ['st-referee-toggle-btn', 'st-referee-console-btn'].forEach(id => document.getElementById(id)?.classList.toggle('hidden', !allowed));
    if (!allowed && typeof refConsole !== 'undefined' && refConsole.open) closeRefereeConsole();
}

function canEditCurrentSportRoster() {
    return isAdminLoggedIn;
}

function canScoreCurrentSport() {
    return isAdminLoggedIn || (isRefereeLoggedIn && sportRefereeMode);
}

function getOrderedTeamMembersForSport(sportName, branchCode) {
    const st = sportTournamentsData[sportName] || createDefaultSportState(sportName);
    const removedSet = new Set(st.removedIds || []);
    const rawMembers = allDelegatesData.filter(d => {
        const key = d.firebaseKey || d.id;
        if (removedSet.has(key)) return false;
        if (getMemberBranch(d) !== branchCode) return false;
        return Array.isArray(d.sports) && d.sports.includes(sportName);
    });

    const orderArr = Array.isArray(st.customOrder?.[branchCode]) ? st.customOrder[branchCode] : [];
    const orderIndex = new Map(orderArr.map((id, idx) => [id, idx]));

    const sorted = [...rawMembers].sort((a, b) => {
        const ka = a.firebaseKey || a.id;
        const kb = b.firebaseKey || b.id;
        const ia = orderIndex.has(ka) ? orderIndex.get(ka) : 999999;
        const ib = orderIndex.has(kb) ? orderIndex.get(kb) : 999999;
        if (ia !== ib) return ia - ib;
        return (a.createdAt || 0) - (b.createdAt || 0);
    });

    return sorted.map((m, i) => ({ ...m, order: i + 1 }));
}

function moveSportMemberOrder(branchCode, athKey, delta) {
    if (!canEditCurrentSportRoster()) {
        showToast('🔒 Danh sách đã khóa hoặc bạn đang ở chế độ xem.');
        return;
    }
    const st = sportTournamentsData[activeSportTourney];
    const members = getOrderedTeamMembersForSport(activeSportTourney, branchCode);
    const ids = members.map(m => m.firebaseKey || m.id);
    const idx = ids.indexOf(athKey);
    const swapIdx = idx + delta;
    if (idx < 0 || swapIdx < 0 || swapIdx >= ids.length) return;

    const tmp = ids[idx];
    ids[idx] = ids[swapIdx];
    ids[swapIdx] = tmp;

    st.customOrder[branchCode] = ids;
    saveCurrentSportTournament();
    renderSportTournamentView();
}

function renameSportTeam(branchCode) {
    if (!isAdminLoggedIn) {
        requireAdminAuth('đổi tên đội thi đấu');
        return;
    }
    const st = sportTournamentsData[activeSportTourney];
    const team = st.teams[branchCode];
    if (!team) return;
    const next = prompt('Nhập tên mới cho đội:', team.name);
    if (next && next.trim()) {
        team.name = normalizeShortText(next.trim(), 80);
        saveCurrentSportTournament();
        renderSportTournamentView();
        showToast('Đã cập nhật tên đội!');
    }
}

function removeAthleteFromSportTeam(athKey) {
    if (!isAdminLoggedIn) {
        requireAdminAuth('xóa VĐV khỏi danh sách hội thao');
        return;
    }
    if (!confirm('Xóa VĐV này khỏi danh sách hội thao hiện tại?')) return;
    const st = sportTournamentsData[activeSportTourney];
    if (!st.removedIds.includes(athKey)) {
        st.removedIds.push(athKey);
    }
    saveCurrentSportTournament();
    renderSportTournamentView();
    showToast('Đã cập nhật danh sách đội!');
}

function syncSportTeamsFromRegistrations(notify = false) {
    if (!isAdminLoggedIn) {
        requireAdminAuth('đồng bộ danh sách VĐV');
        return;
    }
    const st = sportTournamentsData[activeSportTourney];
    st.removedIds = [];
    saveCurrentSportTournament();
    renderSportTournamentView();
    if (notify) showToast(`Đã đồng bộ đầy đủ VĐV đăng ký ${activeSportTourney} cho 3 đội FHN, FDN, FSG!`);
}

function toggleSportRosterLock() {
    if (!isAdminLoggedIn) {
        requireAdminAuth('chốt danh sách hội thao');
        return;
    }
    const st = sportTournamentsData[activeSportTourney];
    st.rosterLocked = !st.rosterLocked;
    saveCurrentSportTournament();
    renderSportTournamentView();
    showToast(st.rosterLocked ? '🔒 Đã chốt danh sách 3 đội!' : '🔓 Đã mở khóa danh sách 3 đội!');
}

function getRollingPairForSportTeam(sportName, branchCode, waveIndex) {
    const members = getOrderedTeamMembersForSport(sportName, branchCode);
    const n = members.length;
    if (n === 0) return { label: 'Chưa có VĐV', pairText: '—' };
    if (n === 1) return { label: `#1`, pairText: members[0].name, players: [members[0]] };
    const p1 = members[waveIndex % n];
    const p2 = members[(waveIndex + 1) % n];
    return {
        label: `#${p1.order} & #${p2.order}`,
        pairText: `${p1.name} + ${p2.name}`,
        players: [p1, p2]
    };
}

// Thể thức (điểm chạm, thắng cách 2, trận quyết định) lấy từ getSportCfg (hoithao-formats.js)
function isSportMatchFinished(cfg, m) {
    if (cfg.allowDraw) {
        return Boolean(m.finished);
    }
    const a = Number(m.scoreA) || 0, b = Number(m.scoreB) || 0;
    const hi = Math.max(a, b), lo = Math.min(a, b);
    if (hi >= sportMatchCap(cfg, m)) return true;
    return hi >= sportMatchTarget(cfg, m) && (!cfg.winBy2 || hi - lo >= 2);
}

const refConsoleOpen = () => typeof refConsole !== 'undefined' && refConsole.open;

function updateSportMatchScore(matchId, side, delta) {
    if (!canScoreCurrentSport()) {
        showToast('Hãy bật Chế độ Trọng tài hoặc đăng nhập BTC để ghi điểm.');
        return;
    }
    const cfg = getSportCfg(activeSportTourney);
    const st = sportTournamentsData[activeSportTourney];
    const m = st.matches.find(x => x.id === matchId);
    if (!m) return;

    if (!cfg.allowDraw && isSportMatchFinished(cfg, m) && delta > 0) {
        showToast(`Trận đấu đã kết thúc (đã chạm ${sportMatchTarget(cfg, m)} điểm)!`);
        return;
    }

    const prevTotal = (Number(m.scoreA) || 0) + (Number(m.scoreB) || 0);
    if (side === 'A') {
        m.scoreA = Math.max(0, Math.min(cfg.maxScore, (Number(m.scoreA) || 0) + delta));
    } else {
        m.scoreB = Math.max(0, Math.min(cfg.maxScore, (Number(m.scoreB) || 0) + delta));
    }
    const newTotal = m.scoreA + m.scoreB;

    if (isSportMatchFinished(cfg, m)) {
        m.isLive = false;
    } else {
        m.isLive = newTotal > 0;
    }

    saveSportMatchScore(m);
    // Đang mở màn hình trọng tài: trang phía sau vẽ lại khi thoát (bấm điểm không bị giật)
    if (!refConsoleOpen()) renderSportTournamentView();

}

function setDirectSportMatchScore(matchId, side, rawVal) {
    if (!canScoreCurrentSport()) {
        showToast('Hãy bật Chế độ Trọng tài hoặc đăng nhập BTC để sửa tỷ số.');
        renderSportTournamentView();
        return;
    }
    const cfg = getSportCfg(activeSportTourney);
    const st = sportTournamentsData[activeSportTourney];
    const m = st.matches.find(x => x.id === matchId);
    if (!m) return;

    let val = parseInt(rawVal, 10);
    if (isNaN(val)) val = 0;
    val = Math.max(0, Math.min(cfg.maxScore, val));

    if (side === 'A') m.scoreA = val;
    else m.scoreB = val;

    if (isSportMatchFinished(cfg, m)) {
        m.isLive = false;
    } else {
        m.isLive = (m.scoreA + m.scoreB) > 0;
    }

    saveSportMatchScore(m);
    // Đang mở màn hình trọng tài: trang phía sau vẽ lại khi thoát (bấm điểm không bị giật)
    if (!refConsoleOpen()) renderSportTournamentView();
}

function toggleFootballMatchFinished(matchId) {
    if (!canScoreCurrentSport()) {
        showToast('Hãy bật Chế độ Trọng tài hoặc đăng nhập BTC.');
        return;
    }
    const st = sportTournamentsData[activeSportTourney];
    const m = st.matches.find(x => x.id === matchId);
    if (!m) return;
    m.finished = !m.finished;
    if (m.finished) m.isLive = false;
    saveSportMatchScore(m);
    // Đang mở màn hình trọng tài: trang phía sau vẽ lại khi thoát (bấm điểm không bị giật)
    if (!refConsoleOpen()) renderSportTournamentView();
}

function addSportMatchRow() {
    if (!isAdminLoggedIn) {
        requireAdminAuth('thêm lượt trận');
        return;
    }
    const st = sportTournamentsData[activeSportTourney];
    const idx = st.matches.length + 1;
    const prefix = activeSportTourney === 'Pickleball' ? 'PB' : (activeSportTourney === 'Bóng đá' ? 'BD' : 'CL');
    st.matches.push({
        id: `${prefix}-M${idx}`,
        round: `Lượt ${idx}`,
        teamA: 'FHN',
        teamB: 'FSG',
        scoreA: 0,
        scoreB: 0,
        isLive: false,
        finished: false
    });
    saveCurrentSportTournament();
    renderSportTournamentView();
}

function resetSportMatches() {
    if (!isAdminLoggedIn) {
        requireAdminAuth('đặt lại toàn bộ tỷ số');
        return;
    }
    if (!confirm(`Đặt lại tỷ số toàn bộ trận đấu môn ${activeSportTourney} về 0 - 0?`)) return;
    const st = sportTournamentsData[activeSportTourney];
    st.matches.forEach(m => {
        m.scoreA = 0;
        m.scoreB = 0;
        m.isLive = false;
        m.finished = false;
        delete m.pk;
    });
    saveCurrentSportTournament();
    renderSportTournamentView();
    showToast(`Đã đặt lại tỷ số môn ${activeSportTourney}!`);
}

// computeSportStandings: xem hoithao-formats.js (tính theo lượt gặp nhau, kể cả đồng đội nhiều trận nhỏ)

function renderSportTournamentView() {
    const cfg = getSportCfg(activeSportTourney);
    const st = sportTournamentsData[activeSportTourney];

    // Cập nhật nút chuyển 3 môn trên breadcrumb
    SPORTS_LIST.forEach(sp => {
        const btn = document.getElementById(`st-switch-${sp}`);
        if (!btn) return;
        btn.className = sp === activeSportTourney
            ? 'px-3 py-1.5 rounded-xl bg-fast-sun text-fast-ink font-extrabold transition'
            : 'px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 transition';
    });

    const bcEl = document.getElementById('st-breadcrumb-sport');
    if (bcEl) bcEl.textContent = activeSportTourney;
    const eyeEl = document.getElementById('st-hero-eyebrow');
    if (eyeEl) eyeEl.innerHTML = `${cfg.icon}<span>${escapeHTML(cfg.eyebrow)}</span>`;
    const titleEl = document.getElementById('st-hero-title');
    if (titleEl) {
        const t = String(cfg.title || '');
        const k = t.toLowerCase().indexOf(activeSportTourney.toLowerCase());
        titleEl.innerHTML = k >= 0
            ? `${escapeHTML(t.slice(0, k))}<span class="ht-hub-gold">${escapeHTML(t.slice(k, k + activeSportTourney.length))}</span>${escapeHTML(t.slice(k + activeSportTourney.length))}`
            : escapeHTML(t);
    }
    const descEl = document.getElementById('st-hero-desc');
    if (descEl) { descEl.textContent = cfg.desc || ''; descEl.classList.toggle('hidden', !cfg.desc); }

    // Số liệu 3 đội FHN, FDN, FSG
    const mFHN = getOrderedTeamMembersForSport(activeSportTourney, 'FHN');
    const mFDN = getOrderedTeamMembersForSport(activeSportTourney, 'FDN');
    const mFSG = getOrderedTeamMembersForSport(activeSportTourney, 'FSG');
    const totalAth = mFHN.length + mFDN.length + mFSG.length;

    const statLbl = document.getElementById('st-stat-label');
    if (statLbl) statLbl.textContent = `TỔNG VĐV ${activeSportTourney.toUpperCase()}`;
    const totEl = document.getElementById('st-total-athletes');
    if (totEl) totEl.textContent = totalAth;
    const cFhn = document.getElementById('st-count-FHN');
    if (cFhn) cFhn.textContent = mFHN.length;
    const cFdn = document.getElementById('st-count-FDN');
    if (cFdn) cFdn.textContent = mFDN.length;
    const cFsg = document.getElementById('st-count-FSG');
    if (cFsg) cFsg.textContent = mFSG.length;
    if (window.f30SyncBars) f30SyncBars(document.getElementById('st-hero'));
    const iconEl = document.getElementById('st-hero-icon');
    if (iconEl) iconEl.innerHTML = cfg.icon || '🏅';

    // Tab active state
    const btnTeams = document.getElementById('st-tab-btn-teams');
    const btnOps = document.getElementById('st-tab-btn-ops');
    const panelTeams = document.getElementById('st-panel-teams');
    const panelOps = document.getElementById('st-panel-operations');

    const isTeams = activeSportTourneyTab === 'teams';
    if (panelTeams) panelTeams.classList.toggle('hidden', !isTeams);
    if (panelOps) panelOps.classList.toggle('hidden', isTeams);

    if (btnTeams) {
        btnTeams.className = isTeams
            ? 'px-5 py-2.5 rounded-2xl bg-fast-sun text-fast-ink text-xs sm:text-sm font-extrabold shadow-md inline-flex items-center gap-2 transition'
            : 'px-5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition';
    }
    if (btnOps) {
        btnOps.className = !isTeams
            ? 'px-5 py-2.5 rounded-2xl bg-fast-sun text-fast-ink text-xs sm:text-sm font-extrabold shadow-md inline-flex items-center gap-2 transition'
            : 'px-5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition';
    }

    // Trạng thái Trọng tài & BTC
    const refBtn = document.getElementById('st-referee-toggle-btn');
    if (refBtn) {
        refBtn.className = sportRefereeMode
            ? 'px-4 py-2.5 rounded-2xl bg-emerald-400 text-fast-ink text-xs font-extrabold shadow-xs transition'
            : 'px-4 py-2.5 rounded-2xl bg-fast-ink/75 hover:bg-fast-ink text-amber-200 border border-fast-gold/50 text-xs font-extrabold transition';
        refBtn.textContent = sportRefereeMode ? '⚖️ Trọng tài: Đang bật chấm điểm' : '⚖️ Chế độ Trọng tài: Tắt';
    }
    applyRefereeButtonsVisibility();

    const liveCount = st.matches.filter(m => m.isLive && !isSportMatchFinished(cfg, m)).length;
    document.getElementById('st-live-pill')?.classList.toggle('hidden', liveCount === 0);
    document.getElementById('st-referee-banner')?.classList.toggle('hidden', !sportRefereeMode);
    const liveSumEl = document.getElementById('st-live-summary');
    if (liveSumEl) liveSumEl.textContent = liveCount > 0 ? `● Đang diễn ra trực tiếp: ${liveCount} trận LIVE` : '';

    document.getElementById('st-locked-pill')?.classList.toggle('hidden', !st.rosterLocked);
    document.getElementById('st-lock-banner')?.classList.toggle('hidden', !st.rosterLocked);

    document.getElementById('st-btn-sync-reg')?.classList.toggle('hidden', !isAdminLoggedIn);
    const lockBtn = document.getElementById('st-btn-lock-roster');
    if (lockBtn) {
        lockBtn.classList.toggle('hidden', !isAdminLoggedIn);
        lockBtn.textContent = st.rosterLocked ? '🔓 Mở khóa danh sách' : '🔒 Chốt danh sách';
    }
    document.getElementById('st-ops-btc-toolbar')?.classList.toggle('hidden', !isAdminLoggedIn);

    // Render Tab 1: Danh sách 3 đội FHN, FDN, FSG
    const teamsHeading = document.getElementById('st-teams-heading');
    if (teamsHeading) teamsHeading.closest('div')?.classList.add('hidden');

    const teamsGrid = document.getElementById('st-teams-grid');
    if (teamsGrid) {
        const editable = canEditCurrentSportRoster();
        const branchList = [
            { code: 'FHN', members: mFHN },
            { code: 'FDN', members: mFDN },
            { code: 'FSG', members: mFSG }
        ];

        teamsGrid.innerHTML = branchList.map(b => {
            const team = st.teams[b.code];
            const members = b.members;
            const renameBtn = isAdminLoggedIn
                ? `<button type="button" onclick="renameSportTeam('${b.code}')" title="Đổi tên đội" aria-label="Đổi tên đội" class="text-xs text-slate-400 hover:text-fast-primary">✏️</button>`
                : '';

            const rowsHtml = members.map((m, idx) => {
                const athKey = String(m.firebaseKey || m.id);
                const moveBtns = editable ? `
                    <div class="flex flex-col gap-0.5 shrink-0">
                        <button type="button" onclick="moveSportMemberOrder('${b.code}', ${jsArg(athKey)}, -1)" aria-label="Chuyển lên" ${idx === 0 ? 'disabled' : ''} class="w-5 h-4 rounded bg-slate-200 hover:bg-fast-primary hover:text-white disabled:opacity-30 text-xs font-black leading-none flex items-center justify-center">▲</button>
                        <button type="button" onclick="moveSportMemberOrder('${b.code}', ${jsArg(athKey)}, 1)" aria-label="Chuyển xuống" ${idx === members.length - 1 ? 'disabled' : ''} class="w-5 h-4 rounded bg-slate-200 hover:bg-fast-primary hover:text-white disabled:opacity-30 text-xs font-black leading-none flex items-center justify-center">▼</button>
                    </div>
                ` : '';

                const adminBtns = isAdminLoggedIn ? `
                    <button type="button" onclick="openEditModal(${jsArg(athKey)})" title="Sửa thông tin VĐV (BTC)" class="px-2 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs">Sửa</button>
                    <button type="button" onclick="removeAthleteFromSportTeam(${jsArg(athKey)})" title="Xóa VĐV khỏi đội (BTC)" class="px-2 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs">Xóa</button>
                ` : '';

                return `
                    <div class="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-fast-body border border-fast-border hover:border-fast-primary transition">
                        <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            ${moveBtns}
                            <span class="w-7 h-7 rounded-xl bg-fast-dark text-fast-sun font-mono font-black text-xs flex items-center justify-center shrink-0">#${m.order}</span>
                            <img src="${getDelegateAvatarSrc(m)}" ${getAvatarImgAttrs(m)} alt="${escapeHTML(m.name)}" class="w-10 h-10 rounded-xl object-cover border border-fast-gold/60 bg-white shrink-0">
                            <div class="min-w-0 flex-1">
                                <div class="font-bold text-xs sm:text-sm text-fast-textMain leading-snug break-words">${escapeHTML(m.name)}</div>
                                <div class="text-xs text-fast-textMuted font-mono break-words">${escapeHTML(m.code || '')} · ${escapeHTML(m.role || b.code)}</div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button type="button" onclick="openDelegateCardModal(${jsArg(m.code || m.id)})" class="px-2 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs">Thẻ</button>
                            ${adminBtns}
                        </div>
                    </div>
                `;
            }).join('');

            return `
                <div class="bg-fast-card rounded-3xl p-5 border border-fast-border shadow-sm space-y-4">
                    <div class="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                        <div>
                            <span class="text-xs font-extrabold uppercase tracking-wider text-fast-primary">${escapeHTML(team.badge)}</span>
                            <div class="flex items-center gap-1.5 mt-0.5">
                                <h3 class="font-display font-extrabold text-lg text-fast-dark">${escapeHTML(team.name)}</h3>
                                ${renameBtn}
                            </div>
                        </div>
                        <span class="px-2.5 py-1 rounded-full bg-fast-primary/10 text-fast-dark text-xs font-extrabold shrink-0">${members.length} VĐV</span>
                    </div>
                    <div class="space-y-2">
                        ${rowsHtml || `<p class="text-xs text-slate-400 italic text-center py-6">Chưa có CBNV ${b.code} nào đăng ký môn ${escapeHTML(activeSportTourney)}.</p>`}
                    </div>
                </div>
            `;
        }).join('');
        hydrateLazyAvatars(teamsGrid);
    }

    // Render Tab 2: Điều hành giải (BXH + Lượt trận)
    const opsHeading = document.getElementById('st-ops-heading');
    if (opsHeading) opsHeading.textContent = `Điều Hành Giải · ${activeSportTourney} F30N`;
    const opsRule = document.getElementById('st-ops-rule-desc');
    if (opsRule) opsRule.textContent = cfg.opsRule;
    const ptsBadge = document.getElementById('st-points-rule-badge');
    if (ptsBadge) ptsBadge.textContent = cfg.pointsRule;
    if (typeof htRenderFormatPanel === 'function') htRenderFormatPanel();
    const champBox = document.getElementById('st-champion-banner');
    if (champBox) champBox.innerHTML = (typeof htKoBoardHtml === 'function' && htKoBoardHtml(activeSportTourney)) || htChampionBannerHtml(activeSportTourney);

    const standBody = document.getElementById('st-standings-body');
    if (standBody) {
        const rows = computeSportStandings(activeSportTourney);
        standBody.innerHTML = rows.map((r, idx) => {
            const diff = r.pf - r.pa;
            const diffText = diff > 0 ? `+${diff}` : `${diff}`;
            const diffCls = diff > 0 ? 'text-emerald-700' : (diff < 0 ? 'text-rose-600' : 'text-slate-600');
            const rankBadge = idx === 0
                ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-fast-sun text-fast-ink font-black text-xs">🥇 #1</span>`
                : `<span class="font-mono font-bold text-slate-600 pl-1">#${idx + 1}</span>`;
            return `
                <tr class="border-b border-slate-100 last:border-none hover:bg-fast-body">
                    <td class="py-3.5 pl-4 pr-2 sm:pl-6 whitespace-nowrap">${rankBadge}</td>
                    <td class="py-3.5 px-2 sm:px-4 font-extrabold text-fast-dark">${escapeHTML(r.name)}</td>
                    <td class="py-3.5 px-2 sm:px-4 text-center font-mono font-semibold text-slate-700">${r.played}</td>
                    <td class="py-3.5 px-2 sm:px-4 text-center font-mono font-bold ${diffCls}">${diffText}</td>
                    <td class="py-3.5 pl-2 pr-4 sm:pr-6 text-right font-mono font-black text-sm sm:text-base text-fast-primary">${r.points}</td>
                </tr>
            `;
        }).join('');
    }

    const matchesGrid = document.getElementById('st-matches-grid');
    if (matchesGrid) {
        const canScore = canScoreCurrentSport();
        const seenTies = new Set();
        let koHeaderDone = false;
        matchesGrid.innerHTML = st.matches.map(m => {
            if (isSportMatchHidden(activeSportTourney, cfg, m)) return '';
            let headerHtml = '';
            if (m.stage === 'ko' && !koHeaderDone) {
                koHeaderDone = true;
                headerHtml += `<div class="lg:col-span-2 pt-2 font-display font-extrabold text-lg sm:text-xl text-fast-dark">🏆 Vòng Chung Kết</div>`;
            }
            if (m.tie && !seenTies.has(m.tie)) {
                seenTies.add(m.tie);
                headerHtml += htTieHeaderHtml(activeSportTourney, cfg, m.tie).replace('<div class="lg:col-span-2', `<div id="ht-card-${escapeHTML(m.tie)}" class="scroll-mt-28 lg:col-span-2`);
            }
            const target = sportMatchTarget(cfg, m);
            const sA = Number(m.scoreA) || 0;
            const sB = Number(m.scoreB) || 0;
            const totalScore = sA + sB;
            const finished = isSportMatchFinished(cfg, m);
            const isLiveNow = !finished && Boolean(m.isLive) && totalScore > 0;

            const teamA = st.teams[m.teamA] || { name: m.teamA };
            const teamB = st.teams[m.teamB] || { name: m.teamB };

            let stateBadge = `<span class="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 font-bold text-xs">CHƯA ĐẤU</span>`;
            if (finished) {
                stateBadge = `<span class="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-xs">✓ KẾT THÚC</span>`;
            } else if (isLiveNow) {
                stateBadge = `<span class="live-blink shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white font-black text-xs"><span class="live-dot"></span>LIVE</span>`;
            }

            let infoBanner = '';
            let pairAHtml = '';
            let pairBHtml = '';

            if (cfg.rollingWaveSize > 0) {
                const waveIndex = Math.floor(totalScore / cfg.rollingWaveSize);
                const toNext = cfg.rollingWaveSize - (totalScore % cfg.rollingWaveSize);
                const pA = getRollingPairForSportTeam(activeSportTourney, m.teamA, waveIndex);
                const pB = getRollingPairForSportTeam(activeSportTourney, m.teamB, waveIndex);

                if (finished) {
                    const wName = sA > sB ? teamA.name : teamB.name;
                    infoBanner = `<div class="px-3.5 py-2 rounded-2xl bg-emerald-600 text-white text-xs font-extrabold text-center">🏆 ${escapeHTML(wName)} THẮNG CHẠM ${cfg.winScore} ĐIỂM</div>`;
                } else {
                    infoBanner = ''; // không hiện dòng đếm điểm đổi cặp
                }

                const court = (p, color) => (p.players && typeof htCourtPlayersHtml === 'function')
                    ? `<div class="pt-2 border-t border-slate-200/80 text-xs w-full space-y-1.5"><div class="font-extrabold ${color} text-left">Cặp sân (${p.label}):</div>${htCourtPlayersHtml(p.players)}</div>`
                    : `<div class="pt-2 border-t border-slate-200/80 text-xs text-center"><span class="font-extrabold ${color}">Cặp sân (${p.label}): </span><span class="text-slate-600">${escapeHTML(p.pairText)}</span></div>`;
                pairAHtml = court(pA, 'text-fast-orange');
                pairBHtml = court(pB, 'text-fast-primary');
            } else if (cfg.allowDraw) {
                const finishBtn = canScore
                    ? `<button type="button" onclick="toggleFootballMatchFinished(${jsArg(m.id)})" class="ml-2 px-2.5 py-0.5 rounded-xl bg-fast-dark text-white text-xs font-extrabold">${finished ? 'Mở lại trận' : 'Chốt kết quả'}</button>`
                    : '';
                infoBanner = `<div class="px-3.5 py-2 rounded-2xl bg-fast-primary/10 text-fast-dark text-xs font-bold text-center">⚽ Tỷ số hiện tại: ${sA} – ${sB} ${finishBtn}</div>`;
                // Vòng chung kết không có hòa: BTC chọn đội thắng luân lưu
                if (m.stage === 'ko' && finished && sA === sB) {
                    const pkBtn = (side, name) => isAdminLoggedIn
                        ? `<button type="button" onclick="htSetPenaltyWinner(${jsArg(m.id)}, '${side}')" class="px-2.5 py-1 rounded-xl ${m.pk === side ? 'bg-emerald-600 text-white' : 'bg-white border border-fast-border text-fast-dark'} text-xs font-extrabold">${escapeHTML(name)}</button>`
                        : '';
                    infoBanner += m.pk
                        ? `<div class="px-3.5 py-2 rounded-2xl bg-emerald-600 text-white text-xs font-extrabold text-center">🏆 ${escapeHTML(m.pk === 'A' ? teamA.name : teamB.name)} THẮNG LUÂN LƯU ${isAdminLoggedIn ? pkBtn(m.pk === 'A' ? 'B' : 'A', 'Đổi') : ''}</div>`
                        : `<div class="px-3.5 py-2 rounded-2xl bg-amber-100 text-amber-900 text-xs font-extrabold text-center space-x-1">Hòa: chờ BTC chọn đội thắng luân lưu ${pkBtn('A', teamA.name)} ${pkBtn('B', teamB.name)}</div>`;
                }
            } else {
                const subTxt = m.sub ? `${escapeHTML(m.sub)} · ` : '';
                infoBanner = finished
                    ? `<div class="px-3.5 py-2 rounded-2xl bg-emerald-600 text-white text-xs font-extrabold text-center">🏆 ${subTxt}${escapeHTML(sA > sB ? teamA.name : teamB.name)} THẮNG ${Math.max(sA, sB)}-${Math.min(sA, sB)}</div>`
                    : `<div class="px-3.5 py-2 rounded-2xl bg-fast-primary/10 text-fast-dark text-xs font-bold text-center">${cfg.icon || '🏸'} ${subTxt}Thi đấu chạm ${target} điểm${cfg.winBy2 ? ' (cách 2)' : ''} · Tỷ số: ${sA} – ${sB}</div>`;
            }

            const scoreBoxA = canScore
                ? `<input type="number" min="0" max="${cfg.maxScore}" value="${sA}" onchange="setDirectSportMatchScore(${jsArg(m.id)}, 'A', this.value)" onfocus="this.select()" class="w-20 h-12 rounded-2xl bg-white border-2 border-fast-primary/35 text-center font-mono text-3xl font-black text-fast-primary outline-none">`
                : `<div class="font-mono text-3xl font-black text-fast-primary">${sA}</div>`;

            const scoreBoxB = canScore
                ? `<input type="number" min="0" max="${cfg.maxScore}" value="${sB}" onchange="setDirectSportMatchScore(${jsArg(m.id)}, 'B', this.value)" onfocus="this.select()" class="w-20 h-12 rounded-2xl bg-white border-2 border-fast-orange/35 text-center font-mono text-3xl font-black text-fast-orange outline-none">`
                : `<div class="font-mono text-3xl font-black text-fast-orange">${sB}</div>`;

            const ctrlA = canScore ? `
                <div class="flex items-center justify-center gap-2 w-full">
                    <button type="button" onclick="updateSportMatchScore(${jsArg(m.id)}, 'A', -1)" class="w-10 h-11 rounded-2xl bg-slate-200 hover:bg-slate-300 font-black text-sm text-slate-700">-1</button>
                    <button type="button" onclick="updateSportMatchScore(${jsArg(m.id)}, 'A', 1)" class="flex-1 h-11 px-3 rounded-2xl btn-fast-primary font-display font-black text-xs sm:text-sm shadow-sm">+1 ĐIỂM</button>
                </div>
            ` : '';

            const ctrlB = canScore ? `
                <div class="flex items-center justify-center gap-2 w-full">
                    <button type="button" onclick="updateSportMatchScore(${jsArg(m.id)}, 'B', -1)" class="w-10 h-11 rounded-2xl bg-slate-200 hover:bg-slate-300 font-black text-sm text-slate-700">-1</button>
                    <button type="button" onclick="updateSportMatchScore(${jsArg(m.id)}, 'B', 1)" class="flex-1 h-11 px-3 rounded-2xl btn-fast-orange font-display font-black text-xs sm:text-sm shadow-sm">+1 ĐIỂM</button>
                </div>
            ` : '';

            return headerHtml + `
                <div ${m.tie ? '' : `id="ht-card-${escapeHTML(m.id)}" `}class="scroll-mt-28 bg-fast-card rounded-3xl p-4 sm:p-6 border ${isLiveNow ? 'border-2 border-rose-500' : 'border-fast-border'} shadow-sm space-y-3.5">
                    <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <span class="px-3 py-1 rounded-xl bg-fast-dark text-white font-mono text-xs font-extrabold min-w-0">${escapeHTML(m.id)} · ${escapeHTML(m.round)}</span>
                        ${stateBadge}
                    </div>
                    ${infoBanner}
                    ${typeof buildStreamButtonsHtml === 'function' ? buildStreamButtonsHtml(m, finished) : ''}
                    <div class="grid grid-cols-1 sm:grid-cols-11 gap-3 items-stretch pt-1">
                        <div class="sm:col-span-5 p-3.5 rounded-2xl bg-fast-body border border-fast-border flex flex-col justify-between space-y-3 items-center text-center">
                            <div class="font-display font-extrabold text-sm text-fast-dark">${escapeHTML(teamA.name)}</div>
                            ${scoreBoxA}
                            ${ctrlA}
                            ${pairAHtml}
                        </div>
                        <div class="sm:col-span-1 flex items-center justify-center">
                            <span class="font-display font-black text-xs text-slate-400">VS</span>
                        </div>
                        <div class="sm:col-span-5 p-3.5 rounded-2xl bg-fast-body border border-fast-border flex flex-col justify-between space-y-3 items-center text-center">
                            <div class="font-display font-extrabold text-sm text-fast-dark">${escapeHTML(teamB.name)}</div>
                            ${scoreBoxB}
                            ${ctrlB}
                            ${pairBHtml}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        hydrateLazyAvatars(matchesGrid);
    }
}


// ==================== MIGRATION MỘT LẦN (chạy trong Console sau khi đăng nhập BTC) ====================
// Dùng:  await migrateLegacyPublicFields()          -> chạy thử, chỉ in báo cáo (không ghi gì)
//        await migrateLegacyPublicFields(true)      -> ghi thật
// - Dựng lại phoneIndex/{sđt chuẩn hóa} = key từ delegates_private (bỏ các khóa băm SHA-256/fnv cũ)
// - Dựng codeIndex/{mã} = key từ delegates
// - Xóa các trường cũ không còn được phép ở nhánh công khai: phoneHash, phone, email, avatar, relatives, isMockData
async function migrateLegacyPublicFields(apply = false) {
    if (!requireAdminAuth('chạy migration dữ liệu cũ')) {
        console.warn('[Migration] Dừng: chưa đăng nhập bằng tài khoản có custom claim admin=true (xem tools/set-admin-claim.js).');
        return;
    }
    const [pubSnap, privSnap, idxSnap] = await Promise.all([
        db.ref('delegates').once('value'),
        db.ref('delegates_private').once('value'),
        db.ref('phoneIndex').once('value')
    ]);
    const pub = pubSnap.val() || {};
    const priv = privSnap.val() || {};
    const oldIdx = idxSnap.val() || {};

    const upd = {};
    const phoneOwners = {};
    const codeOwners = {};
    const dupPhones = [];
    const dupCodes = [];
    const missingPhone = [];
    const badCodes = [];

    // Xóa mọi khóa phoneIndex cũ không phải dạng SĐT (khóa băm)
    Object.keys(oldIdx).forEach(k => {
        if (!/^0\d{9,10}$/.test(k)) upd['phoneIndex/' + k] = null;
    });

    for (const key of Object.keys(pub)) {
        const rec = pub[key] || {};
        const phKey = phoneIndexKey((priv[key] && priv[key].phone) || rec.phone);
        if (phKey) {
            if (phoneOwners[phKey] && phoneOwners[phKey] !== key) dupPhones.push([phKey, phoneOwners[phKey], key]);
            else { phoneOwners[phKey] = key; upd['phoneIndex/' + phKey] = key; }
        } else {
            missingPhone.push(key);
        }

        const code = String(rec.code || '').trim().toUpperCase();
        if (code && !/^FAST30-[0-9A-Z]{4,8}$/.test(code)) {
            badCodes.push([key, code]);   // Rules chỉ nhận mã đúng dạng -> bỏ qua, BTC sửa tay
        } else if (code) {
            if (codeOwners[code] && codeOwners[code] !== key) dupCodes.push([code, codeOwners[code], key]);
            else { codeOwners[code] = key; upd['codeIndex/' + code] = key; }
        }

        ['phoneHash', 'phone', 'email', 'avatar', 'relatives', 'isMockData'].forEach(f => {
            if (rec[f] !== undefined) upd['delegates/' + key + '/' + f] = null;
        });
    }

    console.log(`[Migration] ${Object.keys(pub).length} đại biểu · ${Object.keys(phoneOwners).length} SĐT · ${Object.keys(codeOwners).length} mã · ${Object.keys(upd).length} thao tác ghi`);
    if (dupPhones.length) console.warn('[Migration] SĐT trùng (giữ bản đầu, cần BTC xử lý tay):', dupPhones);
    if (dupCodes.length) console.warn('[Migration] Mã trùng (giữ bản đầu, cần BTC đổi mã tay):', dupCodes);
    if (missingPhone.length) console.warn('[Migration] Không có SĐT hợp lệ:', missingPhone);
    if (badCodes.length) console.warn('[Migration] Mã sai định dạng (không đưa vào codeIndex):', badCodes);

    if (!apply) {
        console.log('[Migration] Chạy thử xong. Gọi migrateLegacyPublicFields(true) để ghi thật.');
        return { dupPhones, dupCodes, missingPhone, writes: Object.keys(upd).length };
    }
    await db.ref().update(upd);   // một lệnh atomic
    console.log('[Migration] Đã ghi xong.');
    showToast(`Migration xong: ${Object.keys(upd).length} thao tác ghi.`);
    return { dupPhones, dupCodes, missingPhone, writes: Object.keys(upd).length };
}
