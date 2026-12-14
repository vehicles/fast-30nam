// Chạy "Phân xe tự động" từ máy BTC, dùng ĐÚNG hàm computeAutoBusPlan trong app-fixed.js.
//   node run-bus-plan.js            -> in đề xuất
//   node run-bus-plan.js --apply    -> ghi nhãn xe vào delegates/{id}/bus
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const admin = require('firebase-admin');
admin.initializeApp({
    credential: admin.credential.cert(require(path.join(__dirname, 'service-account.json'))),
    databaseURL: process.env.F30N_DB_URL || 'https://f30n-d8bbb-default-rtdb.asia-southeast1.firebasedatabase.app'
});
const APPLY = process.argv.includes('--apply');

// Nạp app-fixed.js trong môi trường giả (không kết nối Firebase) để lấy các hàm thuần
function loadAppFunctions() {
    const noop = () => {};
    const el = () => new Proxy(function () {}, {
        get: (t, k) => k === 'classList' ? { add: noop, remove: noop, toggle: noop, contains: () => false }
            : (k === 'style' || k === 'dataset') ? {} : (k === 'then' ? undefined : (k === Symbol.toPrimitive ? () => '' : el())),
        set: () => true, apply: () => el()
    });
    const ref = () => ({ on: noop, off: noop, once: () => new Promise(noop), set: noop, update: noop, push: () => ({ key: 'x' }) });
    const dbFn = () => ({ ref, goOnline: noop, goOffline: noop });
    dbFn.ServerValue = { TIMESTAMP: 0 };
    const ctx = {
        firebase: { apps: [1], initializeApp: noop, database: dbFn, auth: () => ({ onAuthStateChanged: noop }) },
        document: { getElementById: el, querySelector: el, querySelectorAll: () => [], createElement: el, addEventListener: noop, body: el(), documentElement: el(), visibilityState: 'hidden' },
        console: { ...console, log: noop, info: noop, warn: noop }, setTimeout: () => 0, clearTimeout: noop, setInterval: () => 0, clearInterval: noop,
        location: { hostname: 'localhost', protocol: 'http:', search: '', hash: '' }, navigator: {},
        localStorage: { getItem: () => null, setItem: noop }, IntersectionObserver: function () { return { observe: noop }; },
        requestAnimationFrame: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), addEventListener: noop, scrollTo: noop,
        URL, TextEncoder, crypto: require('crypto').webcrypto, Audio: function () { return el(); }
    };
    ctx.window = ctx; ctx.self = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app-fixed.js'), 'utf8') +
        ';globalThis.__api = { computeAutoBusPlan, BUS_CAPACITY };', ctx);
    return ctx.__api;
}

(async () => {
    const api = loadAppFunctions();
    const pub = (await admin.database().ref('delegates').get()).val() || {};
    const delegates = Object.entries(pub).map(([k, d]) => ({ id: k, firebaseKey: k, ...d }));
    const { assignments, buses } = api.computeAutoBusPlan(delegates);

    const seats = delegates.reduce((s, d) => s + 1 + (d.relativesCount || 0), 0);
    console.log(`${delegates.length} đại biểu · ${seats} ghế (gồm người thân) · ${buses.length} xe ${api.BUS_CAPACITY} chỗ`);
    buses.forEach(b => console.log(`  ${b.busLabel} (${b.branch}): ${b.usedSeats}/${api.BUS_CAPACITY} ghế · ${b.members.length} hồ sơ`));

    const upd = {};
    let changed = 0;
    for (const d of delegates) {
        const a = assignments.get(d.firebaseKey);
        if (a && a.busLabel !== d.bus) { upd[`delegates/${d.firebaseKey}/bus`] = a.busLabel; changed++; }
    }
    console.log(`Số hồ sơ đổi xe: ${changed}`);
    if (!APPLY) { console.log('Chạy thử xong. Thêm --apply để ghi.'); process.exit(0); }
    if (changed) await admin.database().ref().update(upd);
    console.log('Đã ghi phân xe.');
    process.exit(0);
})().catch(e => { console.error('LỖI:', e.message); process.exit(1); });
