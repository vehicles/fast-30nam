/* =====================================================================
 * f30nZnsSend – gửi tin Zalo ZNS cá nhân hóa cho từng đại biểu (chỉ BTC có claim admin).
 *
 * - Chỉ được deploy khi zns-config.json có "enabled": true (xem index.js).
 * - Bí mật: ZALO_APP_SECRET, ZALO_REFRESH_TOKEN (Secret Manager). Refresh token của Zalo
 *   đổi mới sau mỗi lần dùng nên bản mới nhất lưu ở Realtime DB nhánh zaloOA/ (client không đọc được).
 * - Mỗi đợt gửi có mã "campaign"; ai đã gửi thành công trong đợt sẽ không bị gửi lại (nhánh znsLog/).
 *
 * Hợp đồng: POST (Authorization: Bearer <Firebase ID token của BTC>)
 *   { template, campaign, keys: [delegateKey...], extra: { thoi_gian, dia_diem, noi_dung }, dryRun }
 *   200 { total, ready, missingPhone, alreadySent, sent, failed, sample, errors }
 * ===================================================================== */
'use strict';

const CONFIG = require('./zns-config.json');

const PARAM_MAX = { ten: 30, ma_dai_bieu: 20, phuong_tien: 20, so_xe: 10, mon_thi: 40, thoi_gian: 30, dia_diem: 60, noi_dung: 100 };
const OAUTH_URL = 'https://oauth.zaloapp.com/v4/oa/access_token';
const SEND_URL = 'https://business.openapi.zalo.me/message/template';
const MAX_KEYS = 1000;
const CONCURRENCY = 5;

const clip = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

function toZaloPhone(raw) {
    let p = String(raw || '').replace(/[^\d+]/g, '');
    if (p.startsWith('+')) p = p.slice(1);
    if (p.startsWith('0')) p = '84' + p.slice(1);
    return /^84\d{9,10}$/.test(p) ? p : '';
}

function travelOf(d) {
    const t = String(d.travel || '').normalize('NFC').toLowerCase();
    if (t.includes('tàu') || t.includes('tau')) return 'Tàu hỏa';
    if (t.includes('tự túc') || t.includes('tu tuc')) return 'Tự túc';
    return 'Máy bay';
}

function busOf(d) {
    const m = String(d.bus || '').trim().match(/^(?:xe\s*)?0*(\d+)$/i);
    return m ? `Xe ${String(parseInt(m[1], 10)).padStart(2, '0')}` : clip(d.bus, 10);
}

function buildTemplateData(params, d, extra) {
    const all = {
        ten: d.name,
        ma_dai_bieu: d.code || '',
        phuong_tien: travelOf(d),
        so_xe: busOf(d) || 'Đang cập nhật',
        mon_thi: Array.isArray(d.sports) && d.sports.length ? d.sports.join(', ') : 'Không đăng ký',
        thoi_gian: extra.thoi_gian,
        dia_diem: extra.dia_diem,
        noi_dung: extra.noi_dung,
    };
    const out = {};
    for (const p of params) out[p] = clip(all[p], PARAM_MAX[p] || 30);
    return out;
}

function createZns({ getDb, getAuth, logger, fetchImpl, appSecret, initialRefreshToken, config = CONFIG }) {
    const doFetch = fetchImpl || fetch;

    async function getAccessToken() {
        const ref = getDb().ref('zaloOA');
        const cur = (await ref.once('value')).val() || {};
        if (cur.accessToken && cur.expiresAt && cur.expiresAt - Date.now() > 5 * 60 * 1000) return cur.accessToken;
        const refreshToken = cur.refreshToken || initialRefreshToken();
        if (!refreshToken) throw new Error('missing_refresh_token');
        const body = new URLSearchParams({ refresh_token: refreshToken, app_id: String(config.appId), grant_type: 'refresh_token' });
        const r = await doFetch(OAUTH_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', secret_key: appSecret() }, body });
        const j = await r.json();
        if (!j.access_token) throw new Error('zalo_token_error: ' + (j.error_description || j.message || j.error || r.status));
        await ref.update({ accessToken: j.access_token, refreshToken: j.refresh_token || refreshToken, expiresAt: Date.now() + (parseInt(j.expires_in, 10) || 3600) * 1000 });
        return j.access_token;
    }

    async function sendOne(token, phone, templateId, data, trackingId) {
        const r = await doFetch(SEND_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', access_token: token },
            body: JSON.stringify({ phone, template_id: templateId, template_data: data, tracking_id: trackingId }),
        });
        const j = await r.json().catch(() => ({}));
        return { ok: j.error === 0, code: j.error, message: j.message || '' };
    }

    async function handle(req, res) {
        if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return; }
        const authz = String(req.headers.authorization || '');
        const idToken = authz.startsWith('Bearer ') ? authz.slice(7) : '';
        let caller;
        try { caller = await getAuth().verifyIdToken(idToken); } catch (e) { res.status(401).json({ error: 'auth' }); return; }
        if (!caller || caller.admin !== true) { res.status(403).json({ error: 'not_admin' }); return; }

        const b = req.body || {};
        const tpl = config.templates[b.template];
        const campaign = clip(b.campaign, 40).replace(/[.#$\[\]\/]/g, '-');
        const keys = Array.isArray(b.keys) ? [...new Set(b.keys.map(k => String(k)).filter(k => /^[\w-]{1,128}$/.test(k)))].slice(0, MAX_KEYS) : [];
        const extra = { thoi_gian: clip(b.extra && b.extra.thoi_gian, 30), dia_diem: clip(b.extra && b.extra.dia_diem, 60), noi_dung: clip(b.extra && b.extra.noi_dung, 100) };
        if (!tpl || !campaign || !keys.length) { res.status(400).json({ error: 'bad_request' }); return; }
        const missingExtra = tpl.params.filter(p => ['thoi_gian', 'dia_diem', 'noi_dung'].includes(p) && !extra[p]);
        if (missingExtra.length) { res.status(400).json({ error: 'missing_fields', fields: missingExtra }); return; }
        if (!b.dryRun && !tpl.id) { res.status(409).json({ error: 'template_not_approved' }); return; }

        const db = getDb();
        const [pub, priv, log] = await Promise.all([
            db.ref('delegates').once('value'), db.ref('delegates_private').once('value'), db.ref(`znsLog/${campaign}`).once('value'),
        ]).then(s => s.map(x => x.val() || {}));

        const jobs = []; let missingPhone = 0; let alreadySent = 0;
        for (const k of keys) {
            const d = pub[k]; if (!d || !d.name) continue;
            const phone = toZaloPhone((priv[k] && priv[k].phone) || d.phone);
            if (!phone) { missingPhone++; continue; }
            if (log[k] && log[k].ok) { alreadySent++; continue; }
            jobs.push({ k, phone, data: buildTemplateData(tpl.params, d, extra) });
        }
        const summary = { total: keys.length, ready: jobs.length, missingPhone, alreadySent, sent: 0, failed: 0, sample: jobs[0] ? jobs[0].data : null, errors: {} };
        if (b.dryRun || !jobs.length) { res.status(200).json(summary); return; }

        let token;
        try { token = await getAccessToken(); } catch (e) { logger.error('zns token', { message: e.message }); res.status(502).json({ error: 'zalo_token' }); return; }

        let i = 0;
        async function worker() {
            while (i < jobs.length) {
                const job = jobs[i++];
                let r;
                try { r = await sendOne(token, job.phone, tpl.id, job.data, `${campaign}:${job.k}`.slice(0, 48)); } catch (e) { r = { ok: false, code: 'network', message: e.message }; }
                if (r.ok) summary.sent++; else { summary.failed++; summary.errors[r.code] = (summary.errors[r.code] || 0) + 1; }
                await db.ref(`znsLog/${campaign}/${job.k}`).set({ ok: r.ok, code: r.code == null ? null : r.code, at: Date.now(), by: caller.email || caller.uid, template: b.template });
            }
        }
        await Promise.all(Array.from({ length: CONCURRENCY }, worker));
        logger.info('zns campaign', { campaign, template: b.template, sent: summary.sent, failed: summary.failed, errors: summary.errors });
        res.status(200).json(summary);
    }

    return { handle, getAccessToken };
}

module.exports = { createZns, toZaloPhone, buildTemplateData, CONFIG };
