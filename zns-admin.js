/* Bảng "Nhắc qua Zalo (ZNS)" trong trang quản trị.
 * Gửi tới hàm máy chủ f30nZnsSend (functions/zns.js). Đối tượng = danh sách đại biểu theo BỘ LỌC hiện tại.
 * Khi chức năng chưa bật (functions/zns-config.json enabled=false) hàm chưa tồn tại -> báo "đang tắt". */
(function () {
    'use strict';
    const ZNS_ENDPOINT = 'https://asia-southeast1-f30n-d8bbb.cloudfunctions.net/f30nZnsSend';
    const TEMPLATES = {
        xac_nhan_dang_ky: { label: 'Mẫu 1 – Xác nhận đăng ký', extra: [] },
        nhac_kiem_tra: { label: 'Mẫu 2 – Nhắc kiểm tra thông tin', extra: ['thoi_gian'] },
        nhac_tap_trung: { label: 'Mẫu 3 – Nhắc lịch tập trung', extra: ['thoi_gian', 'dia_diem'] },
        nhac_thi_dau: { label: 'Mẫu 4 – Nhắc lịch thi đấu', extra: ['thoi_gian', 'dia_diem'] },
        thong_bao: { label: 'Mẫu 5 – Thông báo cập nhật', extra: ['noi_dung', 'thoi_gian'] },
    };
    const EXTRA_LABEL = { thoi_gian: 'Thời gian (vd: 06:00 09/07/2027)', dia_diem: 'Địa điểm', noi_dung: 'Nội dung cập nhật (tối đa 100 ký tự)' };
    const EXTRA_MAX = { thoi_gian: 30, dia_diem: 60, noi_dung: 100 };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function currentKeys() {
        const list = typeof getFilteredDelegatesList === 'function' ? getFilteredDelegatesList() : [];
        return list.map(d => d.firebaseKey || d.id).filter(Boolean);
    }

    function el(id) { return document.getElementById(id); }

    function renderExtra() {
        const t = TEMPLATES[el('zns-template').value];
        el('zns-extra').innerHTML = t.extra.map(f => `
            <label style="display:block;font-size:12px;font-weight:700;margin:10px 0 4px">${esc(EXTRA_LABEL[f])} *</label>
            <input id="zns-f-${f}" maxlength="${EXTRA_MAX[f]}" style="width:100%;padding:8px 12px;border:1px solid #d1d5db;border-radius:12px;font-size:14px">`).join('');
    }

    function setResult(html) { el('zns-result').innerHTML = html; }

    async function submit(dryRun) {
        const keys = currentKeys();
        const template = el('zns-template').value;
        const campaign = el('zns-campaign').value.trim();
        if (!campaign) { setResult('<b style="color:#b91c1c">Nhập tên đợt gửi.</b>'); return; }
        const extra = {};
        for (const f of TEMPLATES[template].extra) {
            extra[f] = (el('zns-f-' + f).value || '').trim();
            if (!extra[f]) { setResult(`<b style="color:#b91c1c">Nhập ${esc(EXTRA_LABEL[f])}.</b>`); return; }
        }
        if (!dryRun && !confirm(`Gửi tin Zalo (mất phí) cho các đại biểu đủ điều kiện trong ${keys.length} người đang lọc?\nĐợt: ${campaign}`)) return;
        const user = (typeof auth !== 'undefined' && auth.currentUser) || null;
        if (!user) { setResult('<b style="color:#b91c1c">Cần đăng nhập tài khoản BTC.</b>'); return; }
        el('zns-preview').disabled = el('zns-send').disabled = true;
        setResult(dryRun ? 'Đang kiểm tra...' : 'Đang gửi, vui lòng không đóng trang (có thể mất vài phút)...');
        try {
            const token = await user.getIdToken();
            const r = await fetch(ZNS_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ template, campaign, keys, extra, dryRun }) });
            const j = await r.json().catch(() => ({}));
            if (r.status === 404) { setResult('<b>Chức năng gửi Zalo ZNS đang TẮT</b> – chờ BTC xác nhận và Zalo duyệt mẫu tin.'); return; }
            if (r.status === 409) { setResult('<b style="color:#b91c1c">Mẫu tin này chưa có Template ID</b> (chưa được Zalo duyệt).'); return; }
            if (!r.ok) { setResult(`<b style="color:#b91c1c">Lỗi ${r.status}</b> ${esc(j.error || '')} ${esc((j.fields || []).join(', '))}`); return; }
            const sample = j.sample ? '<div style="margin-top:8px;padding:8px;background:#f3f4f6;border-radius:10px;font-size:12px">Ví dụ dữ liệu người đầu tiên: ' + Object.entries(j.sample).map(([k, v]) => `<b>${esc(k)}</b>: ${esc(v)}`).join(' · ') + '</div>' : '';
            const errs = Object.keys(j.errors || {}).length ? `<div style="font-size:12px;color:#b91c1c">Mã lỗi Zalo: ${esc(JSON.stringify(j.errors))}</div>` : '';
            setResult(dryRun
                ? `Đang lọc <b>${j.total}</b> người → sẽ gửi <b>${j.ready}</b> tin · thiếu SĐT hợp lệ: ${j.missingPhone} · đã nhận trong đợt này: ${j.alreadySent}${sample}`
                : `Đã gửi <b>${j.sent}</b> · lỗi ${j.failed} · thiếu SĐT ${j.missingPhone} · bỏ qua (đã nhận) ${j.alreadySent}${errs}`);
        } catch (e) {
            setResult('<b>Không kết nối được chức năng gửi Zalo</b> – có thể đang tắt (chờ BTC xác nhận).');
        } finally {
            el('zns-preview').disabled = el('zns-send').disabled = false;
        }
    }

    function ensureModal() {
        if (el('zns-modal')) return;
        const m = document.createElement('div');
        m.id = 'zns-modal';
        m.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:none;align-items:center;justify-content:center;padding:16px';
        m.innerHTML = `
          <div role="dialog" aria-modal="true" aria-labelledby="zns-title" style="background:#fff;color:#111827;max-width:520px;width:100%;max-height:90vh;overflow:auto;border-radius:20px;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.25)">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <h3 id="zns-title" style="font-size:18px;font-weight:800;margin:0">Nhắc qua Zalo (ZNS)</h3>
              <button type="button" id="zns-close" aria-label="Đóng" style="font-size:22px;line-height:1;background:none;border:0;cursor:pointer">×</button>
            </div>
            <p style="font-size:12px;color:#6b7280;margin:6px 0 0">Gửi tới các đại biểu theo <b>bộ lọc hiện tại</b> của danh sách (<span id="zns-count">0</span> người). Tin ZNS <b>mất phí</b> theo từng tin; mỗi người chỉ nhận 1 lần trong cùng một đợt.</p>
            <label style="display:block;font-size:12px;font-weight:700;margin:12px 0 4px">Mẫu tin</label>
            <select id="zns-template" style="width:100%;padding:8px 12px;border:1px solid #d1d5db;border-radius:12px;font-size:14px;background:#fff">${Object.entries(TEMPLATES).map(([k, t]) => `<option value="${k}">${esc(t.label)}</option>`).join('')}</select>
            <label style="display:block;font-size:12px;font-weight:700;margin:10px 0 4px">Tên đợt gửi * <span style="font-weight:400;color:#6b7280">(vd: dot3-tap-trung-FHN)</span></label>
            <input id="zns-campaign" maxlength="40" style="width:100%;padding:8px 12px;border:1px solid #d1d5db;border-radius:12px;font-size:14px">
            <div id="zns-extra"></div>
            <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
              <button type="button" id="zns-preview" style="padding:8px 14px;border-radius:12px;border:1px solid #d1d5db;background:#fff;font-weight:700;font-size:13px;cursor:pointer">Xem trước (không gửi)</button>
              <button type="button" id="zns-send" style="padding:8px 14px;border-radius:12px;border:0;background:#0f766e;color:#fff;font-weight:800;font-size:13px;cursor:pointer">Gửi tin Zalo</button>
            </div>
            <div id="zns-result" aria-live="polite" style="margin-top:12px;font-size:13px"></div>
          </div>`;
        document.body.appendChild(m);
        el('zns-close').onclick = closeZnsPanel;
        m.addEventListener('click', e => { if (e.target === m) closeZnsPanel(); });
        el('zns-template').onchange = renderExtra;
        el('zns-preview').onclick = () => submit(true);
        el('zns-send').onclick = () => submit(false);
        renderExtra();
    }

    function closeZnsPanel() { const m = el('zns-modal'); if (m) m.style.display = 'none'; }

    window.openZnsPanel = function () {
        if (typeof requireAdminAuth === 'function' && !requireAdminAuth('gửi nhắc qua Zalo')) return;
        ensureModal();
        el('zns-count').textContent = currentKeys().length;
        setResult('');
        el('zns-modal').style.display = 'flex';
    };
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeZnsPanel(); });
})();
