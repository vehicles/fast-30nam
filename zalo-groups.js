/* Nhóm Zalo theo chi nhánh / theo xe / theo môn thể thao.
 * - BTC dán link mời nhóm (https://zalo.me/g/...) trong trang quản trị -> lưu config/zaloGroups (Rules: chỉ admin ghi, ai cũng đọc).
 * - Đại biểu tra cứu thẻ thấy nút "Vào nhóm Zalo" đúng chi nhánh, xe và môn đã đăng ký. */
(function () {
    'use strict';
    const BRANCHES = { FHN: 'Hà Nội (FHN)', FDN: 'Đà Nẵng (FDN)', FSG: 'TP.HCM (FSG)' };
    // Tên môn phải khớp SPORTS_LIST (app-fixed.js); mã ngắn chỉ dùng cho id ô nhập
    const SPORTS = { PB: 'Pickleball', BD: 'Bóng đá', CL: 'Cầu lông' };
    const LINK_RE = /^https:\/\/zalo\.me\/g\/[A-Za-z0-9_-]{4,64}$/;
    let groups = { branches: {}, buses: {}, sports: {} };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const el = id => document.getElementById(id);

    if (typeof db !== 'undefined') {
        db.ref('config/zaloGroups').on('value', snap => {
            const v = snap.val() || {};
            groups = { branches: v.branches || {}, buses: v.buses || {}, sports: v.sports || {} };
        }, () => {});
    }

    function btn(href, label) {
        return `<a href="${esc(href)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:12px;background:#0068ff;color:#fff;font-weight:800;font-size:13px;text-decoration:none">${esc(label)}</a>`;
    }

    // Gọi từ showLookupCard (app-fixed.js)
    window.buildZaloGroupButtonHtml = function (item) {
        if (!item) return '';
        const out = [];
        const branch = typeof getMemberBranch === 'function' ? getMemberBranch(item) : '';
        const bLink = groups.branches[branch];
        if (bLink && LINK_RE.test(bLink)) out.push(btn(bLink, `Vào nhóm Zalo ${branch}`));
        const bus = typeof normalizeBusLabel === 'function' ? normalizeBusLabel(item.bus) : '';
        const xLink = bus && groups.buses[bus];
        if (xLink && LINK_RE.test(xLink)) out.push(btn(xLink, `Vào nhóm Zalo ${bus}`));
        const joined = Array.isArray(item.sports) ? item.sports : [];
        for (const s of Object.values(SPORTS)) {
            const sLink = joined.includes(s) && groups.sports[s];
            if (sLink && LINK_RE.test(sLink)) out.push(btn(sLink, `Vào nhóm Zalo ${s}`));
        }
        if (!out.length) return '';
        return `<div style="padding-top:12px;text-align:center"><div style="font-size:12px;color:#6b7280;margin-bottom:6px">Nhận thông báo nhanh của BTC trong 4 ngày sự kiện</div><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">${out.join('')}</div></div>`;
    };

    function inputStyle() { return 'width:100%;padding:8px 12px;border:1px solid #d1d5db;border-radius:12px;font-size:14px'; }

    function ensureModal() {
        if (el('zg-modal')) return;
        const m = document.createElement('div');
        m.id = 'zg-modal';
        m.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:none;align-items:center;justify-content:center;padding:16px';
        m.innerHTML = `
          <div role="dialog" aria-modal="true" aria-labelledby="zg-title" style="background:#fff;color:#111827;max-width:520px;width:100%;max-height:90vh;overflow:auto;border-radius:20px;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.25)">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <h3 id="zg-title" style="font-size:18px;font-weight:800;margin:0">Link nhóm Zalo</h3>
              <button type="button" id="zg-close" aria-label="Đóng" style="font-size:22px;background:none;border:0;cursor:pointer">×</button>
            </div>
            <p style="font-size:12px;color:#6b7280;margin:6px 0 0">Dán link mời nhóm dạng <b>https://zalo.me/g/...</b> (Zalo: nhóm → Tùy chọn → Link tham gia nhóm). Đại biểu sẽ thấy nút "Vào nhóm Zalo" khi tra cứu thẻ. Để trống nếu chưa có.</p>
            ${Object.entries(BRANCHES).map(([k, n]) => `<label style="display:block;font-size:12px;font-weight:700;margin:10px 0 4px">Nhóm ${esc(n)}</label><input id="zg-b-${k}" maxlength="100" placeholder="https://zalo.me/g/..." style="${inputStyle()}">`).join('')}
            ${Object.entries(SPORTS).map(([k, n]) => `<label style="display:block;font-size:12px;font-weight:700;margin:10px 0 4px">Nhóm môn ${esc(n)}</label><input id="zg-s-${k}" maxlength="100" placeholder="https://zalo.me/g/..." style="${inputStyle()}">`).join('')}
            <label style="display:block;font-size:12px;font-weight:700;margin:12px 0 4px">Nhóm theo xe <span style="font-weight:400;color:#6b7280">(mỗi dòng: Xe 01 | https://zalo.me/g/...)</span></label>
            <textarea id="zg-buses" rows="4" style="${inputStyle()};font-family:monospace;font-size:12px"></textarea>
            <div style="display:flex;gap:8px;margin-top:14px">
              <button type="button" id="zg-save" style="padding:8px 14px;border-radius:12px;border:0;background:#0f766e;color:#fff;font-weight:800;font-size:13px;cursor:pointer">Lưu</button>
            </div>
            <div id="zg-result" aria-live="polite" style="margin-top:10px;font-size:13px"></div>
          </div>`;
        document.body.appendChild(m);
        el('zg-close').onclick = close;
        m.addEventListener('click', e => { if (e.target === m) close(); });
        el('zg-save').onclick = save;
    }

    function close() { const m = el('zg-modal'); if (m) m.style.display = 'none'; }

    async function save() {
        const out = { branches: {}, buses: {}, sports: {} };
        const bad = [];
        for (const k of Object.keys(BRANCHES)) {
            const v = el('zg-b-' + k).value.trim();
            if (!v) continue;
            if (!LINK_RE.test(v)) bad.push(k); else out.branches[k] = v;
        }
        for (const [k, s] of Object.entries(SPORTS)) {
            const v = el('zg-s-' + k).value.trim();
            if (!v) continue;
            if (!LINK_RE.test(v)) bad.push(s); else out.sports[s] = v;
        }
        el('zg-buses').value.split('\n').map(l => l.trim()).filter(Boolean).forEach(line => {
            const [rawBus, rawLink] = line.split('|').map(s => (s || '').trim());
            const bus = typeof normalizeBusLabel === 'function' ? normalizeBusLabel(rawBus) : rawBus;
            if (!bus || !LINK_RE.test(rawLink || '')) bad.push(line); else out.buses[bus] = rawLink;
        });
        if (bad.length) { el('zg-result').innerHTML = '<b style="color:#b91c1c">Link không hợp lệ:</b> ' + esc(bad.join(' · ')); return; }
        try {
            await db.ref('config/zaloGroups').set(out);
            el('zg-result').innerHTML = '<b style="color:#047857">Đã lưu.</b> Đại biểu tra cứu sẽ thấy nút vào nhóm.';
        } catch (e) {
            el('zg-result').innerHTML = '<b style="color:#b91c1c">Không lưu được</b> – cần đăng nhập tài khoản BTC.';
        }
    }

    window.openZaloGroupsPanel = function () {
        if (typeof requireAdminAuth === 'function' && !requireAdminAuth('cập nhật link nhóm Zalo')) return;
        ensureModal();
        for (const k of Object.keys(BRANCHES)) el('zg-b-' + k).value = groups.branches[k] || '';
        for (const [k, s] of Object.entries(SPORTS)) el('zg-s-' + k).value = groups.sports[s] || '';
        el('zg-buses').value = Object.entries(groups.buses).map(([b, l]) => `${b} | ${l}`).join('\n');
        el('zg-result').innerHTML = '';
        el('zg-modal').style.display = 'flex';
    };
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();
