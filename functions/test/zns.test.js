// Kiểm thử gửi ZNS với Zalo và DB giả lập. Chạy: npm test
'use strict';
const assert = require('assert');
const { createZns, toZaloPhone, buildTemplateData } = require('../zns.js');

const store = {
    delegates: {
        k1: { name: 'Nguyễn Văn A', code: 'FHN-1', travel: 'Máy bay', bus: '3', sports: ['Bóng đá'] },
        k2: { name: 'Trần Thị B', code: 'FDN-2', travel: 'tàu' },
        k3: { name: 'Lê C', code: 'FSG-3' },
    },
    delegates_private: { k1: { phone: '0912 345 678' }, k2: { phone: '+84987654321' } },
    znsLog: {}, zaloOA: null,
};
const get = p => p.split('/').reduce((o, k) => (o == null ? undefined : o[k]), store);
const set = (p, v) => { const ks = p.split('/'); let o = store; ks.slice(0, -1).forEach(k => { o[k] = o[k] || {}; o = o[k]; }); o[ks[ks.length - 1]] = v; };
const db = { ref: p => ({ once: async () => ({ val: () => get(p) ?? null }), set: async v => set(p, v), update: async v => set(p, { ...(get(p) || {}), ...v }) }) };

const calls = [];
const fetchImpl = async (url, opt) => {
    calls.push({ url, opt });
    if (url.includes('oauth')) return { status: 200, json: async () => ({ access_token: 'AT1', refresh_token: 'RT2', expires_in: '90000' }) };
    const body = JSON.parse(opt.body);
    return { status: 200, json: async () => (body.phone === '84987654321' ? { error: -124, message: 'invalid' } : { error: 0, message: 'Success', data: { msg_id: 'm1' } }) };
};
const auth = tok => ({ verifyIdToken: async t => { if (t !== tok.t) throw new Error('bad'); return tok.claims; } });
const cfg = { appId: '123', templates: { nhac_tap_trung: { id: 'T3', params: ['ten', 'phuong_tien', 'so_xe', 'thoi_gian', 'dia_diem'] }, chua_duyet: { id: '', params: ['ten'] } } };

function call(zns, body, token = 'adm') {
    return new Promise(resolve => {
        const res = { code: 0, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } };
        zns.handle({ method: 'POST', headers: { authorization: 'Bearer ' + token }, body }, res);
    });
}

(async () => {
    assert.strictEqual(toZaloPhone('0912 345 678'), '84912345678');
    assert.strictEqual(toZaloPhone('+84987654321'), '84987654321');
    assert.strictEqual(toZaloPhone('123'), '');
    assert.deepStrictEqual(buildTemplateData(['ten', 'so_xe', 'mon_thi'], { name: 'A', bus: '3' }, {}), { ten: 'A', so_xe: 'Xe 03', mon_thi: 'Không đăng ký' });

    const mk = claims => createZns({ getDb: () => db, getAuth: () => auth({ t: 'adm', claims }), logger: { info() {}, error() {} }, fetchImpl, appSecret: () => 'SEC', initialRefreshToken: () => 'RT1', config: cfg });
    const zns = mk({ admin: true, email: 'btc@x' });
    const base = { template: 'nhac_tap_trung', campaign: 'dot-3', keys: ['k1', 'k2', 'k3'], extra: { thoi_gian: '06:00 09/07/2027', dia_diem: 'Nội Bài' } };

    // Không phải BTC
    assert.strictEqual((await call(mk({ admin: false }), base)).code, 403);
    assert.strictEqual((await call(zns, base, 'sai')).code, 401);
    // Thiếu trường đợt gửi
    assert.strictEqual((await call(zns, { ...base, extra: {} })).body.error, 'missing_fields');
    // Mẫu chưa duyệt: xem trước được, gửi thật bị chặn
    assert.strictEqual((await call(zns, { ...base, template: 'chua_duyet' })).code, 409);

    // Xem trước
    let r = await call(zns, { ...base, dryRun: true });
    assert.strictEqual(r.code, 200);
    assert.deepStrictEqual([r.body.ready, r.body.missingPhone], [2, 1]);
    assert.deepStrictEqual(r.body.sample, { ten: 'Nguyễn Văn A', phuong_tien: 'Máy bay', so_xe: 'Xe 03', thoi_gian: '06:00 09/07/2027', dia_diem: 'Nội Bài' });
    assert.strictEqual(calls.length, 0);

    // Gửi thật
    r = await call(zns, base);
    assert.deepStrictEqual([r.body.sent, r.body.failed, r.body.errors['-124']], [1, 1, 1]);
    const oauth = calls.find(c => c.url.includes('oauth'));
    assert.strictEqual(oauth.opt.headers.secret_key, 'SEC');
    assert.match(String(oauth.opt.body), /refresh_token=RT1/);
    assert.strictEqual(store.zaloOA.refreshToken, 'RT2');
    const sent = calls.filter(c => c.url.includes('message/template'));
    assert.strictEqual(sent[0].opt.headers.access_token, 'AT1');
    assert.strictEqual(JSON.parse(sent[0].opt.body).template_id, 'T3');
    assert.strictEqual(store.znsLog['dot-3'].k1.ok, true);

    // Gửi lại cùng đợt: không gửi trùng người đã nhận, dùng lại access token
    calls.length = 0;
    r = await call(zns, base);
    assert.deepStrictEqual([r.body.alreadySent, r.body.sent, r.body.failed], [1, 0, 1]);
    assert.ok(!calls.some(c => c.url.includes('oauth')));
    console.log('ZNS: tất cả kiểm thử đạt');
})().catch(e => { console.error(e); process.exit(1); });
