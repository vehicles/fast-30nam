/* =====================================================================================
 * F30Fx – Hiệu ứng pháo hoa & pháo giấy (confetti) cho FAST 30 Năm. Không dùng thư viện ngoài.
 *
 *   const ctl = F30Fx.ambient('canvas-id', { palette: 'gala' | 'gold', every: [900, 2200] });
 *   ctl.start(); ctl.burst(3); ctl.stop();       // pháo hoa nền nhẹ cho slide
 *   F30Fx.celebrate('small' | 'medium' | 'grand') // hiệu ứng chúc mừng toàn màn hình (quay số)
 *
 * - Tự tạm dừng khi tab bị ẩn; tắt khi người dùng bật "giảm chuyển động" (prefers-reduced-motion).
 * - Giới hạn số hạt & độ phân giải để chạy mượt trên máy chiếu / laptop văn phòng.
 * - Kèm các lớp CSS hoạt ảnh: f30-enter, f30-pop, f30-glow, f30-shine, f30-ken, f30-letter.
 * ===================================================================================== */
(function () {
    'use strict';

    const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const PALETTES = {
        gala: ['#FDE047', '#FF6B35', '#5EEAD4', '#FFFFFF', '#F7E08B', '#00B5BC'],
        gold: ['#FDE047', '#F7E08B', '#D4AF37', '#FFF7CC', '#FFB347', '#FFFFFF']
    };
    const CONFETTI_COLORS = ['#FDE047', '#FF6B35', '#00B5BC', '#FFFFFF', '#D4AF37', '#5EEAD4'];
    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    // ---------- CSS hoạt ảnh dùng chung ----------
    const css = `
    @keyframes f30Enter{from{opacity:0;transform:translateY(26px) scale(.96);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}
    @keyframes f30Pop{0%{opacity:0;transform:scale(.6)}60%{opacity:1;transform:scale(1.04)}100%{transform:scale(1)}}
    @keyframes f30Glow{from{box-shadow:0 0 0 0 rgba(var(--thr-fde047,253,224,71),.0),0 24px 70px rgba(0,0,0,.55)}to{box-shadow:0 0 60px 8px rgba(var(--thr-fde047,253,224,71),.55),0 24px 70px rgba(0,0,0,.55)}}
    @keyframes f30Shine{to{background-position:200% center}}
    @keyframes f30Ken{from{transform:scale(1.12)}to{transform:scale(1)}}
    @keyframes f30Letter{from{opacity:0;transform:translateY(.45em) rotate(4deg)}to{opacity:1;transform:none}}
    @keyframes f30Float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
    @keyframes f30Pulse{0%,100%{opacity:.55}50%{opacity:1}}
    .f30-enter{animation:f30Enter .75s cubic-bezier(.2,.8,.2,1) both}
    .f30-pop{animation:f30Pop .85s cubic-bezier(.18,1.25,.4,1) both}
    .f30-glow{animation:f30Glow 1.4s ease-in-out infinite alternate}
    .f30-shine{background:linear-gradient(100deg,var(--th-fde047,#FDE047) 0%,var(--th-fff7cc,#FFF7CC) 25%,var(--th-d4af37,#D4AF37) 50%,var(--th-fff7cc,#FFF7CC) 75%,var(--th-fde047,#FDE047) 100%);background-size:200% auto;
               -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:f30Shine 3.2s linear infinite}
    .f30-ken{animation:f30Ken 7s ease-out both}
    .f30-float{animation:f30Float 4s ease-in-out infinite}
    .f30-pulse{animation:f30Pulse 1.1s ease-in-out infinite}
    .f30-word{display:inline-block;white-space:nowrap}
    .f30-letter{display:inline-block;opacity:0;animation:f30Letter .5s cubic-bezier(.2,.8,.2,1) forwards}
    .f30-shine .f30-letter{background:linear-gradient(100deg,var(--th-fde047,#FDE047) 0%,var(--th-fff7cc,#FFF7CC) 25%,var(--th-d4af37,#D4AF37) 50%,var(--th-fff7cc,#FFF7CC) 75%,var(--th-fde047,#FDE047) 100%);background-size:200% auto;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;
               animation:f30Letter .5s cubic-bezier(.2,.8,.2,1) forwards,f30Shine 3.2s linear infinite}
    #f30-fx-overlay{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:90}
    @media (prefers-reduced-motion: reduce){
      .f30-enter,.f30-pop,.f30-glow,.f30-shine,.f30-ken,.f30-letter,.f30-float,.f30-pulse{animation:none!important;opacity:1!important;filter:none!important;transform:none!important}
    }`;
    if (typeof document !== 'undefined' && document.head && !document.getElementById('f30-fx-style')) {
        const style = document.createElement('style');
        style.id = 'f30-fx-style';
        style.textContent = css;
        document.head.appendChild(style);
    }

    // ---------- Bộ vẽ chung: pháo hoa + confetti ----------
    class FxCanvas {
        constructor(canvas, opts = {}) {
            this.c = canvas;
            this.ctx = canvas.getContext('2d');
            this.opts = Object.assign({ palette: 'gala', every: [900, 2200], auto: true, maxParticles: 1400, trail: 0.2 }, opts);
            this.rockets = [];
            this.sparks = [];
            this.confetti = [];
            this.running = false;
            this.raf = 0;
            this.nextLaunch = 0;
            this.endAt = Infinity;
            this.onIdle = null;
            this._resize = () => this.resize();
            this._vis = () => { if (document.hidden) this.pause(); else if (this.wanted) this.start(); };
        }
        get palette() { return PALETTES[this.opts.palette] || PALETTES.gala; }
        resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            this.w = this.c.clientWidth || window.innerWidth;
            this.h = this.c.clientHeight || window.innerHeight;
            this.c.width = Math.round(this.w * dpr);
            this.c.height = Math.round(this.h * dpr);
            this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        start() {
            this.wanted = true;
            if (REDUCED || this.running || document.hidden) return this;
            this.running = true;
            this.resize();
            window.addEventListener('resize', this._resize);
            document.addEventListener('visibilitychange', this._vis);
            this.last = performance.now();
            this.nextLaunch = this.last + 300;
            const loop = (t) => { if (!this.running) return; this.frame(t); this.raf = requestAnimationFrame(loop); };
            this.raf = requestAnimationFrame(loop);
            return this;
        }
        pause() {
            this.running = false;
            cancelAnimationFrame(this.raf);
        }
        stop() {
            this.wanted = false;
            this.pause();
            window.removeEventListener('resize', this._resize);
            document.removeEventListener('visibilitychange', this._vis);
            this.rockets = []; this.sparks = []; this.confetti = [];
            if (this.ctx) this.ctx.clearRect(0, 0, this.c.width, this.c.height);
        }
        // Bắn pháo: x (0..1), độ cao nổ (0..1 tính từ trên xuống)
        launch(xRatio = rand(0.15, 0.85), heightRatio = rand(0.15, 0.42), big = false) {
            if (!this.w) this.resize();
            const x = xRatio * this.w;
            const targetY = heightRatio * this.h;
            const g = 0.12;
            this.rockets.push({ x, y: this.h + 10, vx: rand(-0.6, 0.6), vy: -Math.sqrt(2 * g * (this.h - targetY)), color: pick(this.palette), big });
        }
        burst(n = 3, big = false) {
            if (REDUCED) return;
            if (!this.running) this.start();
            for (let i = 0; i < n; i++) setTimeout(() => this.launch(undefined, undefined, big), i * rand(120, 320));
        }
        explode(x, y, color, big) {
            const count = Math.min(big ? 150 : 85, this.opts.maxParticles - this.sparks.length);
            const ring = Math.random() < 0.25;
            const second = Math.random() < 0.5 ? pick(this.palette) : color;
            for (let i = 0; i < count; i++) {
                const a = (i / count) * Math.PI * 2 + rand(-0.05, 0.05);
                const sp = ring ? (big ? 5.2 : 4.2) : rand(0.8, big ? 6.4 : 4.8);
                this.sparks.push({
                    x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                    life: 1, decay: rand(0.009, 0.017), color: i % 3 === 0 ? second : color,
                    size: rand(1.2, big ? 2.8 : 2.2), twinkle: Math.random() < 0.3
                });
            }
        }
        // Pháo giấy: from = 'sides' (bắn chéo từ 2 góc dưới) | 'top' (mưa từ trên xuống)
        confettiBurst(count = 120, from = 'sides') {
            if (REDUCED) return;
            if (!this.running) this.start();
            if (!this.w) this.resize();
            for (let i = 0; i < count; i++) {
                let x, y, vx, vy;
                if (from === 'top') { x = rand(0, this.w); y = rand(-60, -10); vx = rand(-1, 1); vy = rand(1, 3); }
                else {
                    const left = i % 2 === 0;
                    x = left ? -10 : this.w + 10; y = this.h * rand(0.65, 0.95);
                    vx = (left ? 1 : -1) * rand(5, 12); vy = -rand(7, 15);
                }
                this.confetti.push({
                    x, y, vx, vy, rot: rand(0, Math.PI), vr: rand(-0.25, 0.25), w: rand(6, 11), h: rand(3, 6),
                    color: pick(CONFETTI_COLORS), life: 1, decay: rand(0.0035, 0.006), sway: rand(0, Math.PI * 2)
                });
            }
        }
        frame(t) {
            const dt = Math.min(2.5, (t - this.last) / 16.67);
            this.last = t;
            const ctx = this.ctx;

            // Mờ dần khung trước -> vệt sáng của pháo
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = `rgba(0,0,0,${this.opts.trail})`;
            ctx.fillRect(0, 0, this.w, this.h);

            if (this.opts.auto && t >= this.nextLaunch && t < this.endAt) {
                this.launch();
                const [a, b] = this.opts.every;
                this.nextLaunch = t + rand(a, b);
            }

            ctx.globalCompositeOperation = 'lighter';
            // Đạn pháo bay lên
            for (let i = this.rockets.length - 1; i >= 0; i--) {
                const r = this.rockets[i];
                r.x += r.vx * dt; r.y += r.vy * dt; r.vy += 0.12 * dt;
                ctx.fillStyle = r.color;
                ctx.beginPath(); ctx.arc(r.x, r.y, 2, 0, Math.PI * 2); ctx.fill();
                if (r.vy >= -0.4) { this.explode(r.x, r.y, r.color, r.big); this.rockets.splice(i, 1); }
            }
            // Tia lửa
            for (let i = this.sparks.length - 1; i >= 0; i--) {
                const p = this.sparks[i];
                p.vx *= Math.pow(0.975, dt); p.vy = p.vy * Math.pow(0.975, dt) + 0.045 * dt;
                p.x += p.vx * dt; p.y += p.vy * dt;
                p.life -= p.decay * dt;
                if (p.life <= 0) { this.sparks.splice(i, 1); continue; }
                ctx.globalAlpha = p.twinkle ? p.life * (0.5 + Math.random() * 0.5) : p.life;
                ctx.fillStyle = p.color;
                ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
            // Pháo giấy
            for (let i = this.confetti.length - 1; i >= 0; i--) {
                const c = this.confetti[i];
                c.vx *= Math.pow(0.985, dt); c.vy = Math.min(c.vy + 0.18 * dt, 4.2);
                c.sway += 0.08 * dt;
                c.x += (c.vx + Math.sin(c.sway) * 0.8) * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
                c.life -= c.decay * dt;
                if (c.life <= 0 || c.y > this.h + 40) { this.confetti.splice(i, 1); continue; }
                ctx.save();
                ctx.globalAlpha = Math.min(1, c.life * 2);
                ctx.translate(c.x, c.y); ctx.rotate(c.rot);
                ctx.fillStyle = c.color;
                ctx.fillRect(-c.w / 2, -c.h / 2 * Math.abs(Math.cos(c.sway)), c.w, c.h);
                ctx.restore();
            }

            if (t >= this.endAt && !this.rockets.length && !this.sparks.length && !this.confetti.length) {
                this.stop();
                if (this.onIdle) this.onIdle();
            }
        }
    }

    function resolveCanvas(canvasOrId) {
        return typeof canvasOrId === 'string' ? document.getElementById(canvasOrId) : canvasOrId;
    }

    // Pháo hoa nền nhẹ cho slide
    function ambient(canvasOrId, opts = {}) {
        const canvas = resolveCanvas(canvasOrId);
        if (!canvas || !canvas.getContext) return { start() {}, stop() {}, burst() {}, confetti() {} };
        const fx = new FxCanvas(canvas, Object.assign({ every: [900, 2200], trail: 0.18 }, opts));
        return {
            start: () => fx.start(),
            stop: () => fx.stop(),
            burst: (n, big) => fx.burst(n, big),
            confetti: (n, from) => fx.confettiBurst(n, from)
        };
    }

    // Hiệu ứng chúc mừng toàn màn hình (tự dọn sau khi xong)
    let overlayFx = null;
    function celebrate(level = 'small') {
        if (REDUCED || typeof document === 'undefined') return;
        let canvas = document.getElementById('f30-fx-overlay');
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.id = 'f30-fx-overlay';
            document.body.appendChild(canvas);
        }
        if (overlayFx) overlayFx.stop();
        const conf = {
            small: { palette: 'gala', every: [99999, 99999], duration: 2600, rockets: 0, confetti: 160 },
            medium: { palette: 'gala', every: [450, 900], duration: 4200, rockets: 4, confetti: 200 },
            grand: { palette: 'gold', every: [220, 480], duration: 9000, rockets: 8, confetti: 260 }
        }[level] || {};
        overlayFx = new FxCanvas(canvas, { palette: conf.palette, every: conf.every, trail: 0.22, maxParticles: 2200 });
        overlayFx.start();
        overlayFx.endAt = performance.now() + conf.duration;
        overlayFx.onIdle = () => { canvas.remove(); overlayFx = null; };
        overlayFx.confettiBurst(conf.confetti, 'sides');
        for (let i = 0; i < conf.rockets; i++) setTimeout(() => overlayFx && overlayFx.launch(rand(0.15, 0.85), rand(0.12, 0.35), level === 'grand'), i * 180);
        if (level === 'grand') {
            // Mưa pháo giấy vàng từ trên xuống thêm vài đợt
            [900, 2200, 3600, 5000].forEach(ms => setTimeout(() => overlayFx && overlayFx.confettiBurst(90, 'top'), ms));
        }
    }

    // Tách chữ để hiện từng ký tự (giữ nguyên từ không bị ngắt dòng giữa chừng)
    function lettersHtml(text, escapeFn, startDelayMs = 150, stepMs = 35) {
        let i = 0;
        return String(text || '').split(' ').map(word => {
            const letters = Array.from(word).map(ch => {
                const d = startDelayMs + (i++) * stepMs;
                return `<span class="f30-letter" style="animation-delay:${d}ms">${escapeFn(ch)}</span>`;
            }).join('');
            i++;
            return `<span class="f30-word">${letters}</span>`;
        }).join(' ');
    }

    window.F30Fx = { ambient, celebrate, lettersHtml, reduced: REDUCED };
})();
