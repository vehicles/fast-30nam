/* =====================================================================
 * NÚT CHAT "TRỢ LÝ F30N" (hỏi đáp tự do bằng Claude AI)
 * - Bố cục theo nút trợ lý bên Dự án Marketing: nút tròn nổi góc phải dưới,
 *   khung chat bên phải (máy tính) / trượt từ dưới lên (điện thoại).
 * - Người dùng KHÔNG nhập API key. Trình duyệt chỉ gửi câu hỏi tới
 *   CHAT_ENDPOINT (hàm máy chủ, ví dụ Firebase Cloud Function). Key Claude
 *   nằm trong Secret Manager của máy chủ, không bao giờ xuống trình duyệt.
 * - CHAT_ENDPOINT để trống = chế độ chờ kết nối: vẫn mở được khung chat,
 *   trả lời bằng hướng dẫn xem Cẩm nang & Hỏi đáp trên trang.
 * - Hợp đồng với máy chủ:
 *     POST CHAT_ENDPOINT  { messages: [{ role: 'user'|'assistant', content: '...' }] }
 *     -> 200 { reply: '...' }   |   429 (hết lượt / hết hạn mức)   |   lỗi khác
 *   Khi đặt CHAT_ENDPOINT, nhớ thêm tên miền của nó vào connect-src trong CSP (index.html).
 * ===================================================================== */
(function () {
    'use strict';

    const CHAT_ENDPOINT = 'https://asia-southeast1-f30n-d8bbb.cloudfunctions.net/f30nChat'; // hàm functions/index.js (đổi khi chuyển sang project bản thật)
    const ASSISTANT_NAME = 'F30N';     // tên trợ lý (anh Tuấn chốt 19/12/2026)
    const HOTLINE = '0903 664 886';    // hotline khẩn cấp: anh Hoàng Minh Quang (Ban Chỉ đạo)
    const HOTLINE_NAME = 'anh Hoàng Minh Quang (Ban Chỉ đạo F30N)';
    const STORE_KEY = 'f30n-chat';
    const MAX_KEEP = 40;               // số tin giữ trong phiên
    const MAX_SEND = 10;               // số tin gần nhất gửi kèm cho máy chủ
    const MAX_LEN = 1000;              // độ dài tối đa một câu hỏi

    const SUGGESTIONS = [
        'Lịch trình ngày 09/07 thế nào?',
        'Đi Quảng Bình bằng gì?',
        'Cần mang theo những gì?',
        'Đăng ký hội thao ở đâu?',
    ];

    const ICON = {
        spark: '<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0L14.06 8.5A2 2 0 0 0 15.5 9.94l6.14 1.58a.5.5 0 0 1 0 .96L15.5 14.06a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/>',
        x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
        pen: '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/>',
        up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
        mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
        siren: '<path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z"/><path d="M21 12h1"/><path d="M18.5 4.5 18 5"/><path d="M2 12h1"/><path d="M12 2v1"/><path d="m4.929 4.929.707.707"/><path d="M12 12v6"/>',
        book: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    };
    const svg = (name, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // Định dạng tối giản cho câu trả lời: **đậm**, dòng "- " thành gạch đầu dòng, link http(s)
    function format(text) {
        const lines = esc(text).split('\n');
        let html = '', inList = false;
        for (const raw of lines) {
            let line = raw.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
            const m = line.match(/^\s*[-•*]\s+(.*)$/);
            if (m) {
                if (!inList) { html += '<ul>'; inList = true; }
                html += `<li>${m[1]}</li>`;
            } else {
                if (inList) { html += '</ul>'; inList = false; }
                if (line.trim()) html += `<p>${line}</p>`;
            }
        }
        if (inList) html += '</ul>';
        return html;
    }

    function load() {
        try { return JSON.parse(sessionStorage.getItem(STORE_KEY)) || []; } catch (e) { return []; }
    }
    function save(list) {
        try { sessionStorage.setItem(STORE_KEY, JSON.stringify(list.slice(-MAX_KEEP))); } catch (e) { /* bộ nhớ đầy: bỏ qua */ }
    }

    let history = load();
    let busy = false;
    let els = {};

    function build() {
        const fab = document.createElement('button');
        fab.type = 'button';
        fab.id = 'f30n-chat-fab';
        fab.title = `${ASSISTANT_NAME}: hỏi đáp về chương trình`;
        fab.setAttribute('aria-label', `Mở ${ASSISTANT_NAME}`);
        fab.setAttribute('aria-expanded', 'false');
        fab.innerHTML = svg('spark', 26);

        const wrap = document.createElement('div');
        wrap.id = 'f30n-chat';
        wrap.hidden = true;
        wrap.innerHTML = `
<div class="fc-backdrop" data-close></div>
<section class="fc-sheet" role="dialog" aria-modal="true" aria-labelledby="fc-title">
  <header class="fc-head">
    <div class="fc-id">
      <span class="fc-avatar">${svg('spark', 18)}</span>
      <div class="fc-id-text">
        <h3 id="fc-title">${esc(ASSISTANT_NAME)}</h3>
        <p>Trả lời theo thông tin BTC công bố</p>
      </div>
    </div>
    <div class="fc-actions">
      <button type="button" class="fc-icon-btn" data-new title="Cuộc trò chuyện mới" aria-label="Cuộc trò chuyện mới">${svg('pen', 18)}</button>
      <button type="button" class="fc-icon-btn" data-close title="Đóng" aria-label="Đóng">${svg('x', 20)}</button>
    </div>
  </header>
  <button type="button" class="fc-sos" data-sos>${svg('siren', 16)}<span>Khẩn cấp / Y tế</span></button>
  <div class="fc-log" aria-live="polite"></div>
  <footer class="fc-foot">
    <div class="fc-input">
      <button type="button" class="fc-icon-btn fc-mic" data-mic title="Nói thay vì gõ" aria-label="Nói thay vì gõ" hidden>${svg('mic', 20)}</button>
      <textarea rows="1" maxlength="${MAX_LEN}" placeholder="Anh/Chị cần hỏi gì về F30N?" aria-label="Câu hỏi"></textarea>
      <button type="button" class="fc-send" data-send aria-label="Gửi">${svg('up', 20)}</button>
    </div>
    <p class="fc-note">Trợ lý AI trả lời theo thông tin BTC công bố. Thông tin chính thức xem tại f30n.fast.com.vn.</p>
  </footer>
</section>`;

        document.body.appendChild(fab);
        document.body.appendChild(wrap);

        els = {
            fab, wrap,
            log: wrap.querySelector('.fc-log'),
            input: wrap.querySelector('textarea'),
            send: wrap.querySelector('[data-send]'),
            mic: wrap.querySelector('[data-mic]'),
        };

        fab.addEventListener('click', open);
        wrap.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
        wrap.querySelector('[data-new]').addEventListener('click', reset);
        wrap.querySelector('[data-sos]').addEventListener('click', sos);
        els.send.addEventListener('click', () => ask(els.input.value));
        els.input.addEventListener('input', grow);
        els.input.addEventListener('keydown', e => {
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(els.input.value); }
        });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !wrap.hidden) close(); });
        setupMic();
    }

    function grow() {
        const t = els.input;
        t.style.height = 'auto';
        t.style.height = Math.min(t.scrollHeight, 160) + 'px';
    }

    function open() {
        els.wrap.hidden = false;
        els.fab.setAttribute('aria-expanded', 'true');
        document.documentElement.classList.add('fc-open');
        render();
        setTimeout(() => els.input.focus(), 50);
    }
    function close() {
        els.wrap.hidden = true;
        els.fab.setAttribute('aria-expanded', 'false');
        document.documentElement.classList.remove('fc-open');
        els.fab.focus();
    }
    function reset() {
        if (busy) return;
        history = [];
        save(history);
        render();
        els.input.focus();
    }

    function bubble(role, html) {
        const d = document.createElement('div');
        d.className = 'fc-msg fc-' + role;
        d.innerHTML = html;
        els.log.appendChild(d);
        return d;
    }

    function render() {
        els.log.innerHTML = '';
        bubble('assistant', format(`Chào Anh/Chị, em là trợ lý ${ASSISTANT_NAME}. Anh/Chị cần hỏi gì về chương trình F30N – Ba mươi năm đồng hành, 09–12/07/2027 tại FLC Quảng Bình?`));
        if (!history.length) {
            const box = document.createElement('div');
            box.className = 'fc-suggest';
            for (const q of SUGGESTIONS) {
                const b = document.createElement('button');
                b.type = 'button';
                b.textContent = q;
                b.addEventListener('click', () => ask(q));
                box.appendChild(b);
            }
            els.log.appendChild(box);
        }
        for (const m of history) bubble(m.role, m.role === 'user' ? `<p>${esc(m.content)}</p>` : format(m.content));
        els.log.scrollTop = els.log.scrollHeight;
    }

    function guideLink() {
        return `<button type="button" class="fc-link" data-guide>${svg('book', 14)}<span>Xem Cẩm nang & Hỏi đáp</span></button>`;
    }
    function bindGuide(node) {
        const b = node.querySelector('[data-guide]');
        if (!b) return;
        b.addEventListener('click', () => {
            close();
            if (typeof window.navigateToHomeSection === 'function') window.navigateToHomeSection('cam-nang-faq');
            else location.hash = 'cam-nang-faq';
        });
    }

    function sos() {
        const line = HOTLINE
            ? `Anh/Chị gọi ngay hotline F30N: <a href="tel:${esc(HOTLINE.replace(/\s/g, ''))}"><strong>${esc(HOTLINE)}</strong></a> – ${esc(HOTLINE_NAME)}.`
            : 'Hotline khẩn cấp của BTC sẽ được cập nhật trước ngày sự kiện. Anh/Chị liên hệ trực tiếp đầu mối khu vực hoặc thành viên BTC gần nhất.';
        bubble('assistant fc-alert', `<p>${line}</p><p>Nếu nguy hiểm đến tính mạng, gọi ngay <a href="tel:115"><strong>115</strong></a>.</p>`);
        els.log.scrollTop = els.log.scrollHeight;
    }

    async function ask(text) {
        text = String(text || '').trim().slice(0, MAX_LEN);
        if (!text || busy) return;
        busy = true;
        els.send.disabled = true;
        els.input.value = '';
        grow();

        const sug = els.log.querySelector('.fc-suggest');
        if (sug) sug.remove();
        history.push({ role: 'user', content: text });
        save(history);
        bubble('user', `<p>${esc(text)}</p>`);
        const wait = bubble('assistant fc-wait', '<p>Trợ lý đang soạn câu trả lời<span class="fc-dots"><i></i><i></i><i></i></span></p>');
        els.log.scrollTop = els.log.scrollHeight;

        let reply = null, fallback = null;
        if (!CHAT_ENDPOINT) {
            fallback = 'Trợ lý AI đang được kết nối và sẽ sớm trả lời trực tiếp. Trong lúc chờ, Anh/Chị xem mục Cẩm nang & Hỏi đáp trên trang.';
        } else {
            try {
                const res = await fetch(CHAT_ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ messages: history.slice(-MAX_SEND) }),
                });
                if (res.status === 429) {
                    fallback = 'Anh/Chị đã hỏi khá nhiều trong hôm nay, trợ lý xin tạm nghỉ. Anh/Chị vui lòng xem mục Cẩm nang & Hỏi đáp hoặc liên hệ BTC.';
                } else if (!res.ok) {
                    throw new Error('HTTP ' + res.status);
                } else {
                    const data = await res.json();
                    if (data && typeof data.reply === 'string' && data.reply.trim()) reply = data.reply.trim();
                    else throw new Error('empty');
                }
            } catch (e) {
                fallback = 'Trợ lý đang bận, Anh/Chị vui lòng thử lại sau ít phút, hoặc xem mục Cẩm nang & Hỏi đáp.';
            }
        }

        wait.remove();
        if (reply) {
            history.push({ role: 'assistant', content: reply });
            save(history);
            bubble('assistant', format(reply));
        } else {
            // Tin báo bận/chờ không lưu vào lịch sử để không gửi lại cho AI
            bindGuide(bubble('assistant', `<p>${esc(fallback)}</p>${guideLink()}`));
        }
        els.log.scrollTop = els.log.scrollHeight;
        busy = false;
        els.send.disabled = false;
        els.input.focus();
    }

    function setupMic() {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) return;
        let rec = null;
        els.mic.hidden = false;
        els.mic.addEventListener('click', () => {
            if (rec) { rec.stop(); return; }
            rec = new SR();
            rec.lang = 'vi-VN';
            rec.interimResults = true;
            const base = els.input.value ? els.input.value.trim() + ' ' : '';
            rec.onresult = e => {
                let t = '';
                for (const r of e.results) t += r[0].transcript;
                els.input.value = (base + t).slice(0, MAX_LEN);
                grow();
            };
            rec.onend = () => { rec = null; els.mic.classList.remove('on'); els.input.focus(); };
            rec.onerror = () => { };
            els.mic.classList.add('on');
            rec.start();
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else build();
})();
