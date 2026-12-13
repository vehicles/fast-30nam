/* =====================================================================
 * NỀN SÂN KHẤU CHUNG CHO SỰ KIỆN FAST 30 NĂM
 * Dùng chung cho: Welcome reel, Slide vinh danh, Bảng vàng, Vòng quay may mắn.
 * - Nền teal sâu + quầng vàng, tia sáng xoay chậm, sàn lưới phối cảnh, hạt lấp lánh
 * - Logo FAST 30 trong khung kính
 * - Con số "30" khối 3D mạ vàng (đùn khối + mặt gradient + vệt sáng lướt)
 * Gọi: f30MountStage(element, { logo: 'tl' | 'bl' | 'none', num: 'right' | 'center' })
 * ===================================================================== */
(function () {
    const LOGO = 'assets/logo-30-removebg-preview.png';

    // Độ dày khối 3D của số 30: chồng nhiều lớp bóng lệch dần
    const depth = [];
    for (let i = 1; i <= 22; i++) {
        const t = i / 22;
        const r = Math.round(150 - 90 * t), g = Math.round(112 - 70 * t), b = Math.round(22 - 10 * t);
        depth.push(`${i * 0.9}px ${i * 1.1}px 0 rgb(${r},${g},${b})`);
    }
    depth.push('26px 34px 40px rgba(0,0,0,.55)', '0 0 90px rgba(253,224,71,.25)');

    const css = `
.f30-stage-host{isolation:isolate;background:#001A1B}
.f30s{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none;
  background:
    radial-gradient(ellipse 70% 45% at 50% -8%, rgba(253,224,71,.30), transparent 70%),
    radial-gradient(ellipse 55% 50% at 100% 100%, rgba(0,181,188,.30), transparent 70%),
    radial-gradient(ellipse 50% 45% at 0% 85%, rgba(255,107,53,.16), transparent 70%),
    linear-gradient(165deg,#00191A 0%,#003B3E 42%,#005C5F 78%,#00777B 100%)}
.f30s-rays{position:absolute;left:50%;top:-60vmax;width:160vmax;height:160vmax;margin-left:-80vmax;opacity:.32;
  background:repeating-conic-gradient(from 0deg at 50% 50%, rgba(253,224,71,.0) 0deg 7deg, rgba(253,224,71,.16) 9deg 11deg, rgba(253,224,71,0) 13deg 20deg);
  -webkit-mask:radial-gradient(circle at 50% 50%, #000 0 18%, transparent 46%);mask:radial-gradient(circle at 50% 50%, #000 0 18%, transparent 46%);
  animation:f30sSpin 80s linear infinite}
.f30s-floor{position:absolute;left:-25%;right:-25%;bottom:-2%;height:46%;opacity:.55;
  background-image:linear-gradient(rgba(229,193,88,.55) 1px,transparent 1px),linear-gradient(90deg,rgba(229,193,88,.55) 1px,transparent 1px);
  background-size:64px 40px;transform:perspective(420px) rotateX(62deg);transform-origin:50% 100%;
  -webkit-mask:linear-gradient(to top,#000 0%,rgba(0,0,0,.6) 35%,transparent 92%);mask:linear-gradient(to top,#000 0%,rgba(0,0,0,.6) 35%,transparent 92%);
  animation:f30sFloor 6s linear infinite}
.f30s-ribbon{position:absolute;left:-5%;right:-5%;bottom:24%;height:22%;opacity:.7}
.f30s-ribbon path{fill:none;stroke-linecap:round}
.f30s-sparks,.f30s-sparks2{position:absolute;inset:-20% 0 0 0;opacity:.55;
  background-image:radial-gradient(1.6px 1.6px at 12% 22%,#FDE047 50%,transparent 51%),radial-gradient(1.2px 1.2px at 32% 68%,#fff 50%,transparent 51%),
   radial-gradient(1.8px 1.8px at 58% 18%,#FDE047 50%,transparent 51%),radial-gradient(1.2px 1.2px at 76% 52%,#5EEAD4 50%,transparent 51%),
   radial-gradient(1.5px 1.5px at 88% 14%,#fff 50%,transparent 51%),radial-gradient(1.3px 1.3px at 46% 44%,#FDE047 50%,transparent 51%),
   radial-gradient(1.1px 1.1px at 6% 78%,#5EEAD4 50%,transparent 51%),radial-gradient(1.6px 1.6px at 66% 84%,#FDE047 50%,transparent 51%);
  background-size:420px 420px;animation:f30sRise 38s linear infinite}
.f30s-sparks2{background-size:270px 270px;opacity:.35;animation-duration:26s;animation-direction:reverse}
.f30s-logo{position:absolute;display:flex;align-items:center;gap:.6rem;padding:.45rem .9rem .45rem .55rem;border-radius:18px;
  background:linear-gradient(135deg,rgba(255,255,255,.96),rgba(255,248,220,.9));border:1.5px solid #E5C158;
  box-shadow:0 10px 30px rgba(0,0,0,.35),0 0 0 4px rgba(229,193,88,.15)}
.f30s-logo img{height:46px;width:auto;display:block}
.f30s-logo span{font:800 11px/1.25 'Plus Jakarta Sans',sans-serif;color:#00686B;letter-spacing:.14em;text-transform:uppercase}
.f30s-logo span b{display:block;color:#B8860B;font-size:10px;letter-spacing:.2em}
.f30s-logo.tl{top:18px;left:18px}.f30s-logo.bl{bottom:18px;left:18px}.f30s-logo.tr{top:18px;right:18px}
.f30s-num{position:absolute;perspective:1400px;font-family:'Plus Jakarta Sans','Be Vietnam Pro',sans-serif;font-weight:900;letter-spacing:-.06em;line-height:.8;
  font-size:min(60vh,40vw)}
.f30s-num.right{right:-3vw;bottom:0;opacity:.78}
.f30s-num.center{left:50%;top:50%;transform:translate(-50%,-48%);opacity:.2}
.f30s-3d{position:relative;transform-style:preserve-3d;transform:rotateY(-24deg) rotateX(10deg);animation:f30sSway 10s ease-in-out infinite}
.f30s-ext,.f30s-face,.f30s-shine{display:block;white-space:nowrap}
.f30s-ext{position:absolute;inset:0;color:#A57C17;text-shadow:${depth.join(',')}}
.f30s-face{position:relative;color:transparent;-webkit-text-fill-color:transparent;
  background:linear-gradient(170deg,#FFFBE6 0%,#FDE68A 18%,#F5C542 38%,#D4AF37 55%,#9A7418 72%,#E9C766 88%,#FFF3B8 100%);
  -webkit-background-clip:text;background-clip:text;-webkit-text-stroke:2px rgba(255,248,214,.55)}
.f30s-shine{position:absolute;inset:0;color:transparent;-webkit-text-fill-color:transparent;
  background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.95) 48%,transparent 60%) no-repeat;background-size:250% 100%;
  -webkit-background-clip:text;background-clip:text;animation:f30sShine 5.5s ease-in-out infinite;mix-blend-mode:screen}
.f30s-years{display:block;text-align:center;font-size:.075em;letter-spacing:.42em;font-weight:800;color:#FDE68A;margin-top:.18em;text-shadow:0 2px 10px rgba(0,0,0,.6)}
@keyframes f30sSpin{to{transform:rotate(360deg)}}
@keyframes f30sFloor{to{background-position:0 40px}}
@keyframes f30sRise{to{background-position:0 -420px}}
@keyframes f30sSway{0%,100%{transform:rotateY(-24deg) rotateX(10deg) translateY(0)}50%{transform:rotateY(-12deg) rotateX(6deg) translateY(-1.5%)}}
@keyframes f30sShine{0%,25%{background-position:130% 0}70%,100%{background-position:-60% 0}}
@media (max-width:639px){
  .f30s-num.right{right:-8vw;bottom:auto;top:50%;opacity:.32;font-size:min(46vh,70vw)}
  .f30s-logo{padding:.3rem .55rem .3rem .35rem;border-radius:14px}.f30s-logo img{height:32px}.f30s-logo span{display:none}
  .f30s-logo.tl,.f30s-logo.tr{top:12px}.f30s-logo.tl,.f30s-logo.bl{left:12px}.f30s-logo.bl{bottom:12px}
  .f30s-floor{height:30%}
}
/* Vòng quay: bộ chọn hạng giải dạng sân khấu (không tab) */
.ld-ps{display:flex;align-items:center;justify-content:center;gap:clamp(.5rem,3vw,2.5rem)}
.ld-ps-main{flex:0 1 640px;min-width:0;text-align:center;padding:.9rem 1.2rem 1rem;border-radius:28px;position:relative;
  background:radial-gradient(ellipse at 50% 0%,rgba(253,224,71,.22),transparent 70%),rgba(0,36,38,.55);border:1.5px solid rgba(253,224,71,.45);
  box-shadow:inset 0 0 40px rgba(0,0,0,.35),0 12px 30px rgba(0,0,0,.25)}
.ld-ps-kicker{font:800 11px/1 'Plus Jakarta Sans',sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#99F6E4}
.ld-ps-name{white-space:nowrap;font:900 clamp(1.7rem,7vw,4.6rem)/1.15 'Plus Jakarta Sans',sans-serif;text-transform:uppercase;letter-spacing:.02em;margin:.25rem 0 .35rem;
  background:linear-gradient(180deg,#FFFBE6 0%,#FDE047 45%,#E5A823 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;
  filter:drop-shadow(0 4px 0 rgba(120,80,10,.8)) drop-shadow(0 0 20px rgba(253,224,71,.3))}
.ld-ps-kicker .ld-ps-icon{letter-spacing:0;margin-right:.35em;font-size:1.25em;vertical-align:-.1em}
.ld-ps.tier-3 .ld-ps-main{border-color:#FDE047;box-shadow:0 0 0 4px rgba(253,224,71,.18),0 0 50px rgba(253,224,71,.35),inset 0 0 40px rgba(0,0,0,.35)}
.ld-ps.tier-3 .ld-ps-name{font-size:clamp(2.4rem,8.5vw,5.6rem)}
.ld-ps.is-full .ld-ps-main{border-color:rgba(94,234,212,.6)}
.ld-dots{display:flex;justify-content:center;gap:.45rem;flex-wrap:wrap}
.ld-dot{width:14px;height:14px;border-radius:50%;border:2px solid rgba(253,224,71,.55);background:transparent;transition:.3s}
.ld-dot.is-on{background:radial-gradient(circle at 35% 30%,#FFFBE6,#FDE047 45%,#C58B0E);border-color:#FDE047;box-shadow:0 0 10px rgba(253,224,71,.6)}
.ld-dot.is-next{border-color:#fff;animation:ldPulse 1.4s ease-in-out infinite}
@keyframes ldPulse{50%{box-shadow:0 0 0 6px rgba(255,255,255,.15)}}
.ld-ps-status{margin-top:.55rem;font-size:clamp(.8rem,2.2vw,1rem);color:#CCFBF1;font-weight:600}
.ld-ps-status b{color:#FDE047}
.ld-arrow{flex:none;width:clamp(44px,7vw,68px);height:clamp(44px,7vw,68px);border-radius:50%;font:700 clamp(1.8rem,4vw,2.6rem)/1 sans-serif;color:#00282A;
  background:linear-gradient(180deg,#FFF3B8,#FDE047 55%,#E5A823);border:2px solid #fff;box-shadow:0 8px 22px rgba(0,0,0,.35);transition:transform .15s,opacity .2s;padding-bottom:.12em}
.ld-arrow:hover:not(:disabled){transform:scale(1.08)}
.ld-arrow:disabled{opacity:.25;cursor:not-allowed}
.ld-ladder{display:flex;justify-content:center;gap:6px;margin-top:.9rem}
.ld-rung{width:clamp(22px,6vw,46px);height:6px;border-radius:99px;background:rgba(255,255,255,.18)}
.ld-rung.is-done{background:#5EEAD4}.ld-rung.is-cur{background:#FDE047;box-shadow:0 0 10px rgba(253,224,71,.7)}
@media (max-width:639px){.ld-ps{gap:.4rem}.ld-ps-main{padding:.7rem .5rem .8rem;border-radius:22px}.ld-ps-kicker{letter-spacing:.18em}.ld-dot{width:11px;height:11px}}
/* Khẩu hiệu "Dấu Ấn Hành Trình – Tỏa Sáng Tương Lai" nổi bật */
.f30-slogan{display:flex;align-items:center;justify-content:center;gap:.9rem;margin:.35rem auto 0;max-width:100%}
.f30-slogan-line{flex:0 1 110px;height:2px;background:linear-gradient(90deg,transparent,#FDE047)}
.f30-slogan-line.r{background:linear-gradient(270deg,transparent,#FDE047)}
.f30-slogan-txt{display:inline-flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.15em .5em;padding:.35em 1.1em;border-radius:999px;
  background:linear-gradient(90deg,rgba(0,40,42,.55),rgba(0,72,75,.75),rgba(0,40,42,.55));border:1.5px solid rgba(253,224,71,.65);
  box-shadow:0 0 0 4px rgba(253,224,71,.08),0 10px 30px rgba(0,0,0,.35),inset 0 0 24px rgba(253,224,71,.12);
  font:900 clamp(1rem,2vw,1.75rem)/1.25 'Plus Jakarta Sans',sans-serif;text-transform:uppercase;letter-spacing:.04em}
.f30-slogan-txt b{font-weight:900;background:linear-gradient(180deg,#FFFBE6 0%,#FDE047 45%,#E5A823 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;
  filter:drop-shadow(0 3px 0 rgba(120,80,10,.85)) drop-shadow(0 0 14px rgba(253,224,71,.35))}
.f30-slogan-txt b:last-child{background:linear-gradient(180deg,#fff 0%,#CCFBF1 50%,#5EEAD4 100%);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 3px 0 rgba(0,60,62,.9)) drop-shadow(0 0 14px rgba(94,234,212,.35))}
.f30-slogan-txt i{font-style:normal;color:#FDE047;opacity:.8}
@media (min-width:640px){.f30-slogan-txt{white-space:nowrap;flex-wrap:nowrap}}
@media (max-width:639px){.f30-slogan-line,.f30-slogan-txt i{display:none}.f30-slogan-txt{padding:.3em .8em}}
@media (prefers-reduced-motion:reduce){.f30s *{animation:none!important}}
`;

    function injectCss() {
        if (document.getElementById('f30-stage-css')) return;
        const st = document.createElement('style');
        st.id = 'f30-stage-css';
        st.textContent = css;
        document.head.appendChild(st);
    }

    function stageHtml(opt) {
        const logo = opt.logo && opt.logo !== 'none'
            ? `<div class="f30s-logo ${opt.logo}"><img src="${LOGO}" alt="FAST 30 năm"><span>Kỷ niệm 30 năm<b>1997 · 2027</b></span></div>` : '';
        return `
            <div class="f30s-rays"></div>
            <div class="f30s-sparks"></div><div class="f30s-sparks2"></div>
            <div class="f30s-floor"></div>
            <svg class="f30s-ribbon" viewBox="0 0 1200 200" preserveAspectRatio="none">
              <defs><linearGradient id="f30sG" x1="0" x2="1"><stop offset="0" stop-color="#E5C158" stop-opacity="0"/><stop offset=".35" stop-color="#FDE047"/><stop offset=".7" stop-color="#E5C158"/><stop offset="1" stop-color="#E5C158" stop-opacity="0"/></linearGradient></defs>
              <path d="M0,150 C260,60 520,190 800,110 C980,60 1100,90 1200,70" stroke="url(#f30sG)" stroke-width="3"/>
              <path d="M0,170 C300,90 540,200 820,135 C1000,95 1120,115 1200,100" stroke="#5EEAD4" stroke-opacity=".35" stroke-width="1.5"/>
            </svg>
            ${opt.num === 'none' ? '' : `<div class="f30s-num ${opt.num || 'right'}"><div class="f30s-3d"><span class="f30s-ext">30</span><span class="f30s-face">30</span><span class="f30s-shine">30</span></div></div>`}
            ${logo}`;
    }

    window.f30MountStage = function (el, opt) {
        if (!el) return null;
        injectCss();
        opt = opt || {};
        el.classList.add('f30-stage-host');
        let layer = el.querySelector(':scope > .f30s');
        if (!layer) {
            layer = document.createElement('div');
            layer.className = 'f30s';
            layer.setAttribute('aria-hidden', 'true');
            el.insertBefore(layer, el.firstChild);
        }
        layer.innerHTML = stageHtml(opt);
        return layer;
    };

    function mountAll() {
        f30MountStage(document.getElementById('welcome-reel-wrapper'), { logo: 'none', num: 'right' });
        f30MountStage(document.getElementById('honor-slide-modal'), { logo: 'bl', num: 'right' });
        f30MountStage(document.getElementById('luckydraw-view'), { logo: 'none', num: 'right' });
        const wall = document.getElementById('winners-wall-modal');
        if (wall) f30MountStage(wall, { logo: 'bl', num: 'right' });
    }
    window.f30MountAllStages = mountAll;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll);
    else mountAll();
})();
