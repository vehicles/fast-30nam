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
    depth.push('26px 34px 40px rgba(0,0,0,.55)', '0 0 90px rgba(var(--thr-fde047,253,224,71),.25)');

    const css = `
.f30-stage-host{isolation:isolate;background:var(--th-001a1b,#001A1B)}
.f30s{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none;
  background:
    radial-gradient(ellipse 70% 45% at 50% -8%, rgba(var(--thr-fde047,253,224,71),.30), transparent 70%),
    radial-gradient(ellipse 55% 50% at 100% 100%, rgba(var(--thr-00b5bc,0,181,188),.30), transparent 70%),
    radial-gradient(ellipse 50% 45% at 0% 85%, rgba(var(--thr-ff6b35,255,107,53),.16), transparent 70%),
    linear-gradient(165deg,var(--th-00191a,#00191A) 0%,var(--th-003b3e,#003B3E) 42%,var(--th-005c5f,#005C5F) 78%,var(--th-00777b,#00777B) 100%)}
.f30s-rays{position:absolute;left:50%;top:-60vmax;width:160vmax;height:160vmax;margin-left:-80vmax;opacity:.32;
  background:repeating-conic-gradient(from 0deg at 50% 50%, rgba(var(--thr-fde047,253,224,71),.0) 0deg 7deg, rgba(var(--thr-fde047,253,224,71),.16) 9deg 11deg, rgba(var(--thr-fde047,253,224,71),0) 13deg 20deg);
  -webkit-mask:radial-gradient(circle at 50% 50%, #000 0 18%, transparent 46%);mask:radial-gradient(circle at 50% 50%, #000 0 18%, transparent 46%);
  animation:f30sSpin 80s linear infinite}
.f30s-floor{position:absolute;left:-25%;right:-25%;bottom:-2%;height:46%;opacity:.55;
  background-image:linear-gradient(rgba(var(--thr-e5c158,229,193,88),.55) 1px,transparent 1px),linear-gradient(90deg,rgba(var(--thr-e5c158,229,193,88),.55) 1px,transparent 1px);
  background-size:64px 40px;transform:perspective(420px) rotateX(62deg);transform-origin:50% 100%;
  -webkit-mask:linear-gradient(to top,#000 0%,rgba(0,0,0,.6) 35%,transparent 92%);mask:linear-gradient(to top,#000 0%,rgba(0,0,0,.6) 35%,transparent 92%);
  animation:f30sFloor 6s linear infinite}
.f30s-ribbon{position:absolute;left:-5%;right:-5%;bottom:24%;height:22%;opacity:.7}
.f30s-ribbon path{fill:none;stroke-linecap:round}
.f30s-sparks,.f30s-sparks2{position:absolute;inset:-20% 0 0 0;opacity:.55;
  background-image:radial-gradient(1.6px 1.6px at 12% 22%,var(--th-fde047,#FDE047) 50%,transparent 51%),radial-gradient(1.2px 1.2px at 32% 68%,#fff 50%,transparent 51%),
   radial-gradient(1.8px 1.8px at 58% 18%,var(--th-fde047,#FDE047) 50%,transparent 51%),radial-gradient(1.2px 1.2px at 76% 52%,var(--th-5eead4,#5EEAD4) 50%,transparent 51%),
   radial-gradient(1.5px 1.5px at 88% 14%,#fff 50%,transparent 51%),radial-gradient(1.3px 1.3px at 46% 44%,var(--th-fde047,#FDE047) 50%,transparent 51%),
   radial-gradient(1.1px 1.1px at 6% 78%,var(--th-5eead4,#5EEAD4) 50%,transparent 51%),radial-gradient(1.6px 1.6px at 66% 84%,var(--th-fde047,#FDE047) 50%,transparent 51%);
  background-size:420px 420px;animation:f30sRise 38s linear infinite}
.f30s-sparks2{background-size:270px 270px;opacity:.35;animation-duration:26s;animation-direction:reverse}
.f30s-logo{position:absolute;display:flex;align-items:center;gap:.6rem;padding:.45rem .9rem .45rem .55rem;border-radius:18px;
  background:linear-gradient(135deg,rgba(255,255,255,.96),rgba(var(--thr-fff8dc,255,248,220),.9));border:1.5px solid var(--th-e5c158,#E5C158);
  box-shadow:0 10px 30px rgba(0,0,0,.35),0 0 0 4px rgba(var(--thr-e5c158,229,193,88),.15)}
.f30s-logo img{height:46px;width:auto;display:block}
.f30s-logo span{font:800 11px/1.25 'Plus Jakarta Sans',sans-serif;color:var(--th-00686b,#00686B);letter-spacing:.14em;text-transform:uppercase}
.f30s-logo span b{display:block;color:var(--th-b8860b,#B8860B);font-size:10px;letter-spacing:.2em}
.f30s-logo.tl{top:18px;left:18px}.f30s-logo.bl{bottom:18px;left:18px}.f30s-logo.tr{top:18px;right:18px}
.f30s-num{position:absolute;perspective:1400px;font-family:'Plus Jakarta Sans','Be Vietnam Pro',sans-serif;font-weight:900;letter-spacing:-.06em;line-height:.8;
  font-size:min(60vh,40vw)}
.f30s-num.right{right:-3vw;bottom:0;opacity:.78}
.f30s-num.center{left:50%;top:50%;transform:translate(-50%,-48%);opacity:.2}
.f30s-3d{position:relative;transform-style:preserve-3d;transform:rotateY(-24deg) rotateX(10deg);animation:f30sSway 10s ease-in-out infinite}
.f30s-ext,.f30s-face,.f30s-shine{display:block;white-space:nowrap}
.f30s-ext{position:absolute;inset:0;color:var(--th-a57c17,#A57C17);text-shadow:${depth.join(',')}}
.f30s-face{position:relative;padding-top:.12em;margin-top:-.12em;color:transparent;-webkit-text-fill-color:transparent;
  background:linear-gradient(170deg,var(--th-fffbe6,#FFFBE6) 0%,var(--th-fde68a,#FDE68A) 18%,var(--th-f5c542,#F5C542) 38%,var(--th-d4af37,#D4AF37) 55%,var(--th-9a7418,#9A7418) 72%,var(--th-e9c766,#E9C766) 88%,var(--th-fff3b8,#FFF3B8) 100%);
  -webkit-background-clip:text;background-clip:text;-webkit-text-stroke:2px rgba(var(--thr-fff8d6,255,248,214),.55)}
.f30s-shine{position:absolute;inset:0;color:transparent;-webkit-text-fill-color:transparent;
  background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.95) 48%,transparent 60%) no-repeat;background-size:250% 100%;
  -webkit-background-clip:text;background-clip:text;animation:f30sShine 5.5s ease-in-out infinite;mix-blend-mode:screen}
.f30s-years{display:block;text-align:center;font-size:.075em;letter-spacing:.42em;font-weight:800;color:var(--th-fde68a,#FDE68A);margin-top:.18em;text-shadow:0 2px 10px rgba(0,0,0,.6)}
/* Biểu tượng "30 NĂM" khối 3D đặt ở góc slide (rõ, không đè nội dung) */
.f30s-emb{position:absolute;display:flex;align-items:center;gap:.1em;font-family:'Plus Jakarta Sans','Be Vietnam Pro',sans-serif;font-weight:900;line-height:.8;
  font-size:min(17vh,13vw);perspective:900px;z-index:2}
.f30s-emb.tl{top:clamp(14px,3vh,34px);left:clamp(14px,2.5vw,40px)}
.f30s-emb.inline{position:relative;font-size:clamp(46px,10vh,104px);text-align:left}
.f30s-emb.br{bottom:clamp(14px,3vh,34px);right:clamp(14px,2.5vw,40px)}
.f30s-emb::before{content:'';position:absolute;left:-.25em;top:-.35em;width:1.6em;height:1.6em;border-radius:50%;
  background:radial-gradient(circle,rgba(var(--thr-fde047,253,224,71),.38),rgba(var(--thr-fde047,253,224,71),0) 65%);animation:f30sHalo 3.5s ease-in-out infinite;z-index:-1}
.f30s-emb .f30s-3d{animation:f30sSwayS 7s ease-in-out infinite;letter-spacing:-.05em}
.f30s-emb .f30s-ext{text-shadow:0.6px 0.75px 0 rgb(var(--thr-906b15,144,107,21)),1.2px 1.50px 0 rgb(var(--thr-896615,137,102,21)),1.8px 2.25px 0 rgb(var(--thr-836114,131,97,20)),2.4px 3.00px 0 rgb(var(--thr-7c5c13,124,92,19)),3.0px 3.75px 0 rgb(var(--thr-765712,118,87,18)),3.6px 4.50px 0 rgb(var(--thr-6f5212,111,82,18)),4.2px 5.25px 0 rgb(var(--thr-694d11,105,77,17)),4.8px 6.00px 0 rgb(var(--thr-634810,99,72,16)),5.4px 6.75px 0 rgb(var(--thr-5c4310,92,67,16)),6.0px 7.50px 0 rgb(var(--thr-563e0f,86,62,15)),6.6px 8.25px 0 rgb(var(--thr-4f390e,79,57,14)),7.2px 9.00px 0 rgb(var(--thr-49340d,73,52,13)),7.8px 9.75px 0 rgb(var(--thr-422f0d,66,47,13)),8.4px 10.50px 0 rgb(var(--thr-3c2a0c,60,42,12)),14px 18px 22px rgba(0,0,0,.55),0 0 40px rgba(var(--thr-fde047,253,224,71),.35)}
.f30s-emb-side{display:flex;flex-direction:column;align-items:flex-start;gap:.08em;padding-left:.06em}
.f30s-emb-side .a{font-size:.17em;letter-spacing:.42em;color:var(--th-ccfbf1,#CCFBF1);font-weight:800}
.f30s-emb-side .b{font-size:.42em;line-height:1.15;padding-top:.08em;background:linear-gradient(180deg,var(--th-fffbe6,#FFFBE6),var(--th-fde047,#FDE047) 50%,var(--th-d9a21b,#D9A21B));-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;
  filter:drop-shadow(0 3px 0 var(--th-87620f,#87620F)) drop-shadow(0 6px 10px rgba(0,0,0,.45))}
.f30s-emb-side .c{font-size:.14em;letter-spacing:.3em;color:var(--th-fde68a,#FDE68A);font-weight:800;white-space:nowrap}
@keyframes f30sHalo{50%{transform:scale(1.12);opacity:.7}}
@keyframes f30sSwayS{0%,100%{transform:rotateY(-20deg) rotateX(8deg)}50%{transform:rotateY(-6deg) rotateX(4deg)}}
@media (max-width:639px){.f30s-emb{font-size:min(11vh,19vw)}.f30s-emb.inline{font-size:46px}}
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
  background:radial-gradient(ellipse at 50% 0%,rgba(var(--thr-fde047,253,224,71),.22),transparent 70%),rgba(var(--thr-002426,0,36,38),.55);border:1.5px solid rgba(var(--thr-fde047,253,224,71),.45);
  box-shadow:inset 0 0 40px rgba(0,0,0,.35),0 12px 30px rgba(0,0,0,.25)}
.ld-ps-kicker{font:800 11px/1 'Plus Jakarta Sans',sans-serif;letter-spacing:.3em;text-transform:uppercase;color:var(--th-99f6e4,#99F6E4)}
.ld-ps-name{white-space:nowrap;padding:.12em .1em .06em;font:900 clamp(1.7rem,7vw,4.6rem)/1.35 'Plus Jakarta Sans',sans-serif;text-transform:uppercase;letter-spacing:.02em;margin:.25rem 0 .35rem;
  background:linear-gradient(180deg,var(--th-fffbe6,#FFFBE6) 0%,var(--th-fde047,#FDE047) 45%,var(--th-e5a823,#E5A823) 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;
  filter:drop-shadow(0 4px 0 rgba(var(--thr-78500a,120,80,10),.8)) drop-shadow(0 0 20px rgba(var(--thr-fde047,253,224,71),.3))}
.ld-ps-kicker .ld-ps-icon{letter-spacing:0;margin-right:.35em;font-size:1.25em;vertical-align:-.1em}
.ld-ps.tier-3 .ld-ps-main{border-color:var(--th-fde047,#FDE047);box-shadow:0 0 0 4px rgba(var(--thr-fde047,253,224,71),.18),0 0 50px rgba(var(--thr-fde047,253,224,71),.35),inset 0 0 40px rgba(0,0,0,.35)}
.ld-ps.tier-3 .ld-ps-name{font-size:clamp(2.4rem,8.5vw,5.6rem)}
.ld-ps.is-full .ld-ps-main{border-color:rgba(var(--thr-5eead4,94,234,212),.6)}
.ld-dots{display:flex;justify-content:center;gap:.45rem;flex-wrap:wrap}
.ld-dot{width:14px;height:14px;border-radius:50%;border:2px solid rgba(var(--thr-fde047,253,224,71),.55);background:transparent;transition:.3s}
.ld-dot.is-on{background:radial-gradient(circle at 35% 30%,var(--th-fffbe6,#FFFBE6),var(--th-fde047,#FDE047) 45%,var(--th-c58b0e,#C58B0E));border-color:var(--th-fde047,#FDE047);box-shadow:0 0 10px rgba(var(--thr-fde047,253,224,71),.6)}
.ld-dot.is-next{border-color:#fff;animation:ldPulse 1.4s ease-in-out infinite}
@keyframes ldPulse{50%{box-shadow:0 0 0 6px rgba(255,255,255,.15)}}
.ld-ps-status{margin-top:.55rem;font-size:clamp(.8rem,2.2vw,1rem);color:var(--th-ccfbf1,#CCFBF1);font-weight:600}
.ld-ps-status b{color:var(--th-fde047,#FDE047)}
.ld-arrow{flex:none;width:clamp(44px,7vw,68px);height:clamp(44px,7vw,68px);border-radius:50%;font:700 clamp(1.8rem,4vw,2.6rem)/1 sans-serif;color:var(--th-00282a,#00282A);
  background:linear-gradient(180deg,var(--th-fff3b8,#FFF3B8),var(--th-fde047,#FDE047) 55%,var(--th-e5a823,#E5A823));border:2px solid #fff;box-shadow:0 8px 22px rgba(0,0,0,.35);transition:transform .15s,opacity .2s;padding-bottom:.12em}
.ld-arrow:hover:not(:disabled){transform:scale(1.08)}
.ld-arrow:disabled{opacity:.25;cursor:not-allowed}
.ld-ladder{display:flex;justify-content:center;gap:6px;margin-top:.9rem}
.ld-rung{width:clamp(22px,6vw,46px);height:6px;border-radius:99px;background:rgba(255,255,255,.18)}
.ld-rung.is-done{background:var(--th-5eead4,#5EEAD4)}.ld-rung.is-cur{background:var(--th-fde047,#FDE047);box-shadow:0 0 10px rgba(var(--thr-fde047,253,224,71),.7)}
@media (max-width:639px){.ld-ps{gap:.4rem}.ld-ps-main{padding:.7rem .5rem .8rem;border-radius:22px}.ld-ps-kicker{letter-spacing:.18em}.ld-dot{width:11px;height:11px}}
/* ===== 5 DẤU ẤN KIẾN TẠO: dòng thời gian ===== */
.da-gold{padding:.12em 0 .04em;background:linear-gradient(180deg,var(--th-fffbe6,#FFFBE6),var(--th-fde047,#FDE047) 50%,var(--th-e5a823,#E5A823));-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;filter:drop-shadow(0 3px 0 rgba(var(--thr-78500a,120,80,10),.8))}
.da-five{display:inline-block;font-size:1.5em;line-height:.8;vertical-align:-.12em;color:var(--th-fde047,#FDE047);text-shadow:1px 1px 0 var(--th-c9971a,#C9971A),2px 2px 0 var(--th-b5861a,#B5861A),3px 3px 0 var(--th-9e7414,#9E7414),4px 4px 0 var(--th-87620f,#87620F),5px 5px 0 var(--th-6e4f0b,#6E4F0B),8px 10px 18px rgba(0,0,0,.5)}
.da-track{position:relative;list-style:none;margin:0;padding:0;display:grid;gap:1.25rem}
.da-wave{display:none}
.da-step{position:relative;display:flex;gap:1rem;align-items:flex-start;opacity:0;transform:translateY(10px);transition:opacity .9s cubic-bezier(.22,.61,.36,1),transform .9s cubic-bezier(.22,.61,.36,1);transition-delay:calc(var(--i)*.07s)}
.da-step.in{opacity:1;transform:none}
.da-node{flex:none;position:relative;z-index:1;width:72px;height:72px;border-radius:50%;display:grid;place-items:center;
  background:radial-gradient(circle at 35% 30%,var(--th-00686b,#00686B),var(--th-00282a,#00282A) 70%);border:3px solid var(--ac);
  box-shadow:0 0 0 6px rgba(255,255,255,.06),0 0 30px color-mix(in srgb,var(--ac) 55%,transparent),inset 0 0 18px rgba(0,0,0,.5)}
.da-node::after{content:'';position:absolute;inset:-10px;border-radius:50%;border:1.5px dashed color-mix(in srgb,var(--ac) 60%,transparent);animation:f30sSpin 18s linear infinite}
.da-num{font:900 30px/1 'Plus Jakarta Sans',sans-serif;color:var(--th-fde047,#FDE047);letter-spacing:-.02em;
  text-shadow:1px 1px 0 var(--th-c9971a,#C9971A),2px 2px 0 var(--th-a87c14,#A87C14),3px 3px 0 var(--th-87620f,#87620F),6px 7px 12px rgba(0,0,0,.55)}
.da-card{position:relative;flex:1;min-width:0;padding:1.3rem 1.3rem 1.4rem;border-radius:24px;overflow:hidden;
  background:linear-gradient(160deg,rgba(255,255,255,.13),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.18);
  box-shadow:0 18px 40px rgba(0,0,0,.28);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);transition:transform .3s,box-shadow .3s,border-color .3s}
.da-card::before{content:'';position:absolute;left:0;right:0;top:0;height:4px;background:linear-gradient(90deg,transparent,var(--ac),transparent)}

.da-card:hover{transform:translateY(-3px);border-color:var(--ac);box-shadow:0 24px 50px rgba(0,0,0,.35),0 0 28px color-mix(in srgb,var(--ac) 35%,transparent)}
.da-ic{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;margin-bottom:.8rem;color:var(--th-00282a,#00282A);background:var(--ac);box-shadow:0 8px 18px color-mix(in srgb,var(--ac) 40%,transparent)}
.da-kicker{font:800 11px/1 'Plus Jakarta Sans',sans-serif;letter-spacing:.22em;text-transform:uppercase;color:var(--ac)}
.da-card h3{font:800 1.2rem/1.3 'Plus Jakarta Sans',sans-serif;margin:.45rem 0 .5rem;color:#fff}
.da-card p{font-size:.9rem;line-height:1.65;color:rgba(var(--thr-ccfbf1,204,251,241),.88)}
@media (max-width:1023px){
  .da-track::before{content:'';position:absolute;left:35px;top:20px;bottom:20px;width:3px;border-radius:3px;background:linear-gradient(var(--th-5eead4,#5EEAD4),var(--th-fde047,#FDE047),var(--th-ff8a5c,#FF8A5C),var(--th-fde047,#FDE047))}
}
@media (min-width:1024px){
  .da-track{grid-template-columns:repeat(5,1fr);grid-template-rows:auto 96px auto;column-gap:1.25rem;row-gap:0}
  .da-wave{display:block;position:absolute;left:0;right:0;top:50%;width:100%;height:60px;transform:translateY(-50%);overflow:visible;pointer-events:none}
  .da-track{align-items:stretch}
  .da-wave path{fill:none;stroke:url(#f30sG);stroke:var(--th-fde047,#FDE047);stroke-width:3;stroke-dasharray:10 8;filter:drop-shadow(0 0 6px rgba(var(--thr-fde047,253,224,71),.6));animation:daDash 2.5s linear infinite}
  .da-step{display:contents}
  .da-node{grid-row:2;grid-column:var(--i);justify-self:center;align-self:center;width:88px;height:88px;opacity:0;transform:scale(.92);transition:opacity .9s ease-out,transform .9s cubic-bezier(.22,.61,.36,1);transition-delay:calc(var(--i)*.07s)}
  .da-num{font-size:36px}
  .da-card{grid-column:var(--i);opacity:0;transform:translateY(10px);transition:opacity .9s cubic-bezier(.22,.61,.36,1),transform .9s cubic-bezier(.22,.61,.36,1),box-shadow .3s,border-color .3s;transition-delay:calc(var(--i)*.07s)}
  .da-up .da-card{grid-row:1;align-self:end;margin-bottom:.5rem}
  .da-down .da-card{grid-row:3;align-self:start;margin-top:.5rem}
  .da-up .da-card::after,.da-down .da-card::after{content:'';position:absolute;left:50%;width:2px;height:22px;background:var(--ac);transform:translateX(-50%)}
  .da-up .da-card{overflow:visible}.da-down .da-card{overflow:visible}
  .da-up .da-card::after{bottom:-24px}.da-down .da-card::after{top:-24px}
  .da-track.in .da-node{opacity:1;transform:none}
  .da-track.in .da-card{opacity:1;transform:none}
  .da-track.in .da-card:hover{transform:translateY(-3px)}
}
.da-sec .f30s-num{opacity:.3}
/* Dấu ấn: nền teal sáng cùng tông hero trang chủ (bớt tối) */
.da-sec.f30-stage-host{background:var(--th-00979c,#00979C)}
.da-sec .f30s{background:
    radial-gradient(ellipse 70% 45% at 50% -8%, rgba(var(--thr-fde047,253,224,71),.30), transparent 70%),
    radial-gradient(ellipse 50% 45% at 100% 100%, rgba(var(--thr-d4af37,212,175,55),.22), transparent 70%),
    radial-gradient(ellipse 50% 45% at 0% 85%, rgba(var(--thr-ff6b35,255,107,53),.18), transparent 70%),
    linear-gradient(165deg,var(--th-00686b,#00686B) 0%,var(--th-00979c,#00979C) 52%,var(--th-00b2b8,#00B2B8) 100%)}
.da-sec .f30s-rays{opacity:.22}
.da-sec .f30s-floor{opacity:.35}
.da-sec .da-card{background:linear-gradient(160deg,rgba(var(--thr-00484b,0,72,75),.55),rgba(var(--thr-00484b,0,72,75),.35));border-color:rgba(255,255,255,.28);box-shadow:0 18px 40px rgba(var(--thr-003c3e,0,60,62),.28)}
.da-sec .da-card p{color:rgba(255,255,255,.92)}
.da-sec .da-node{background:radial-gradient(circle at 35% 30%,var(--th-00979c,#00979C),var(--th-00585b,#00585B) 72%)}
#ht-hub-hero .f30s-num,#delegates-hero .f30s-num,#st-hero .f30s-num,.f30-subhero .f30s-num{opacity:.22;font-size:min(46vh,34vw)}
#delegates-hero .ht-br,#st-hero .ht-br{grid-template-columns:72px 1fr 48px}
.ht-pill{display:inline-flex;align-items:center;min-height:36px;padding:.45rem .9rem;border-radius:12px;font-size:12px;font-weight:800;color:#fff;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.3)}
.ht-pill:hover{background:rgba(255,255,255,.22)}
@keyframes daDash{to{stroke-dashoffset:-36}}
@media (prefers-reduced-motion:reduce){.da-step,.da-node,.da-card{opacity:1!important;transform:none!important;transition:none!important}.da-wave path,.da-node::after{animation:none!important}}
.f30-shine{padding-top:.14em;padding-bottom:.04em}
.f30-shine .f30-letter{padding:.24em .01em .08em;margin:-.24em -.01em -.08em}
.f30-shine:has(.f30-letter){background:none!important;-webkit-text-fill-color:initial;animation:none!important}
/* ===== Trang tổng Hội thao ===== */
.ht-hub-title{font-size:clamp(2.1rem,5.4vw,4.2rem)}
.ht-hub-gold{padding:.1em 0 .04em;background:linear-gradient(180deg,var(--th-fffbe6,#FFFBE6),var(--th-fde047,#FDE047) 50%,var(--th-e5a823,#E5A823));-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;filter:drop-shadow(0 4px 0 rgba(var(--thr-78500a,120,80,10),.85)) drop-shadow(0 0 24px rgba(var(--thr-fde047,253,224,71),.3))}
.ht-hub-cta{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:44px;padding:.625rem 1.25rem;border-radius:12px;font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;font-size:.875rem;color:#fff;
  background:var(--th-ff6b35,#FF6B35);box-shadow:0 10px 24px rgba(0,0,0,.25);transition:transform .2s,background-color .2s}
.ht-hub-cta:not(.ghost):hover{background:var(--th-e85a24,#E85A24)}
.ht-hub-cta:hover{transform:translateY(-2px)}
.ht-hub-cta.ghost{color:#fff;background:rgba(255,255,255,.1);border:1.5px solid rgba(255,255,255,.35);box-shadow:none}
.ht-hub-stat{position:relative;padding:1.4rem 1.5rem 1.5rem;border-radius:28px;background:linear-gradient(160deg,rgba(var(--thr-00282a,0,40,42),.85),rgba(var(--thr-00484b,0,72,75),.7));
  border:1.5px solid rgba(var(--thr-fde047,253,224,71),.55);box-shadow:0 24px 50px rgba(0,0,0,.35),0 0 0 6px rgba(var(--thr-fde047,253,224,71),.06);backdrop-filter:blur(8px)}
.ht-hub-big{font:900 clamp(3.2rem,8vw,5rem)/1 'Plus Jakarta Sans',sans-serif;color:var(--th-fde047,#FDE047);letter-spacing:-.03em;
  text-shadow:1px 1px 0 var(--th-d9a21b,#D9A21B),2px 2px 0 var(--th-c48f14,#C48F14),3px 3px 0 var(--th-a87c14,#A87C14),4px 4px 0 var(--th-8a6510,#8A6510),5px 5px 0 var(--th-6e500c,#6E500C),10px 12px 22px rgba(0,0,0,.5)}
.ht-br{display:grid;grid-template-columns:42px 1fr 44px;align-items:center;gap:.6rem}
.ht-br .n{font-size:12px;font-weight:800;color:var(--th-ccfbf1,#CCFBF1);letter-spacing:.06em}
.ht-br .bar{height:12px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden}
.ht-br .bar i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 60%,transparent),var(--c));box-shadow:0 0 12px var(--c);transition:width 1s cubic-bezier(.2,.8,.2,1)}
.ht-br b{text-align:right;font:900 1.2rem/1 'Plus Jakarta Sans',sans-serif;color:#fff}
.ht-sc{cursor:pointer;display:flex;flex-direction:column;border-radius:28px;overflow:hidden;background:#fff;border:1px solid #E2E8F0;
  box-shadow:0 14px 34px rgba(var(--thr-004a4d,0,74,77),.12);transition:transform .3s,box-shadow .3s}
.ht-sc:hover{transform:translateY(-8px);box-shadow:0 26px 50px rgba(var(--thr-004a4d,0,74,77),.22)}
.ht-sc-top{position:relative;padding:1.4rem 1.5rem 1.3rem;color:#fff;overflow:hidden;min-height:170px}
.ht-sc-top::after{content:'';position:absolute;right:-40px;bottom:-60px;width:180px;height:180px;border-radius:50%;border:24px solid rgba(255,255,255,.08)}
.ht-sc-pb .ht-sc-top{background:radial-gradient(circle at 90% 0%,rgba(var(--thr-fde047,253,224,71),.35),transparent 55%),linear-gradient(135deg,var(--th-00686b,#00686B),var(--th-00979c,#00979C) 60%,var(--th-14b8a6,#14B8A6))}
.ht-sc-fb .ht-sc-top{background:radial-gradient(circle at 90% 0%,rgba(var(--thr-fde047,253,224,71),.3),transparent 55%),linear-gradient(135deg,var(--th-065f46,#065F46),var(--th-059669,#059669) 60%,#34D399)}
.ht-sc-bm .ht-sc-top{background:radial-gradient(circle at 90% 0%,rgba(var(--thr-fde047,253,224,71),.3),transparent 55%),linear-gradient(135deg,var(--th-c2410c,#C2410C),var(--th-ff6b35,#FF6B35) 60%,var(--th-fdba74,#FDBA74))}
.ht-sc-ic{width:68px;height:68px;border-radius:22px;display:grid;place-items:center;font-size:38px;background:rgba(255,255,255,.18);border:1.5px solid rgba(255,255,255,.35);
  box-shadow:0 10px 24px rgba(0,0,0,.2);transition:transform .4s}
.ht-sc:hover .ht-sc-ic{transform:rotate(-10deg) scale(1.08)}
.ht-sc-chip,.ht-sc-live{position:absolute;top:1.2rem;right:1.2rem;padding:.3rem .75rem;border-radius:99px;font-size:11px;font-weight:800;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.3)}
.ht-sc-live{background:#E11D48;border-color:#FDA4AF;animation:ldPulse 1.4s infinite}
.ht-sc h3{font:900 1.9rem/1.2 'Plus Jakarta Sans',sans-serif;margin-top:.8rem;padding-top:.06em;text-shadow:0 3px 10px rgba(0,0,0,.25)}
.ht-sc-fmt{font-size:.82rem;font-weight:700;color:rgba(255,255,255,.88)}
.ht-sc-body{flex:1;display:flex;flex-direction:column;gap:.9rem;padding:1.2rem 1.5rem 1.5rem}
.ht-sc-meta{display:flex;flex-wrap:wrap;gap:.4rem .9rem;font-size:.8rem;font-weight:700;color:var(--th-00686b,#00686B)}
.ht-sc-meta span{display:inline-flex;align-items:center;gap:.3rem}
.ht-sc-count{display:flex;align-items:baseline;gap:.5rem}
.ht-sc-count b{font:900 2.6rem/1 'Plus Jakarta Sans',sans-serif;color:var(--th-004a4d,#004A4D)}
.ht-sc-count span{font-size:.85rem;font-weight:700;color:#64748B}
.ht-sc-stack{display:flex;height:12px;border-radius:99px;overflow:hidden;background:#EEF2F2}
.ht-sc-stack i{display:block;height:100%}
.ht-sc-legend{display:flex;justify-content:space-between;font-size:.78rem;font-weight:700;color:#475569}
.ht-sc-legend span{display:inline-flex;align-items:center;gap:.35rem}
.ht-sc-legend i{width:10px;height:10px;border-radius:3px;display:inline-block}
.ht-sc-legend b{color:#0F172A}
.ht-sc-btn{margin-top:auto;display:flex;justify-content:center;align-items:center;gap:.5rem;padding:.85rem 1rem;border-radius:16px;font-weight:800;font-size:.9rem;color:#fff;
  background:linear-gradient(135deg,var(--th-004a4d,#004A4D),var(--th-00686b,#00686B));transition:background .2s,gap .2s}
.ht-sc:hover .ht-sc-btn{background:linear-gradient(135deg,var(--th-ff6b35,#FF6B35),var(--th-f59e0b,#F59E0B));gap:.8rem}
/* Khẩu hiệu "Dấu Ấn Hành Trình – Tỏa Sáng Tương Lai" nổi bật */
.f30-slogan{display:flex;align-items:center;justify-content:center;gap:.9rem;margin:.35rem auto 0;max-width:100%}
.f30-slogan-line{flex:0 1 110px;height:2px;background:linear-gradient(90deg,transparent,var(--th-fde047,#FDE047))}
.f30-slogan-line.r{background:linear-gradient(270deg,transparent,var(--th-fde047,#FDE047))}
.f30-slogan-txt{display:inline-flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.15em .5em;padding:.35em 1.1em;border-radius:999px;
  background:linear-gradient(90deg,rgba(var(--thr-00282a,0,40,42),.55),rgba(var(--thr-00484b,0,72,75),.75),rgba(var(--thr-00282a,0,40,42),.55));border:1.5px solid rgba(var(--thr-fde047,253,224,71),.65);
  box-shadow:0 0 0 4px rgba(var(--thr-fde047,253,224,71),.08),0 10px 30px rgba(0,0,0,.35),inset 0 0 24px rgba(var(--thr-fde047,253,224,71),.12);
  font:900 clamp(1rem,2vw,1.75rem)/1.25 'Plus Jakarta Sans',sans-serif;text-transform:uppercase;letter-spacing:.04em}
.f30-slogan-txt b{font-weight:900;padding:.14em 0 .04em;background:linear-gradient(180deg,var(--th-fffbe6,#FFFBE6) 0%,var(--th-fde047,#FDE047) 45%,var(--th-e5a823,#E5A823) 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;
  filter:drop-shadow(0 3px 0 rgba(var(--thr-78500a,120,80,10),.85)) drop-shadow(0 0 14px rgba(var(--thr-fde047,253,224,71),.35))}
.f30-slogan-txt b:last-child{background:linear-gradient(180deg,#fff 0%,var(--th-ccfbf1,#CCFBF1) 50%,var(--th-5eead4,#5EEAD4) 100%);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 3px 0 rgba(var(--thr-003c3e,0,60,62),.9)) drop-shadow(0 0 14px rgba(var(--thr-5eead4,94,234,212),.35))}
.f30-slogan-txt i{font-style:normal;color:var(--th-fde047,#FDE047);opacity:.8}
@media (min-width:640px){.f30-slogan-txt{white-space:nowrap;flex-wrap:nowrap}}
@media (max-width:639px){.f30-slogan-line,.f30-slogan-txt i{display:none}.f30-slogan-txt{padding:.3em .8em}}
@media (prefers-reduced-motion:reduce){.f30s *{animation:none!important}}
/* ===== Tổng quan chương trình: 4 ngày trên cùng kiểu dòng thời gian ===== */
.da-card ul{list-style:none;margin:.2rem 0 0;padding:0;display:grid;gap:.55rem}
.da-card li{font-size:.86rem;line-height:1.55;color:rgba(255,255,255,.92);padding-left:.9rem;position:relative}
.da-card li::before{content:'';position:absolute;left:0;top:.55em;width:6px;height:6px;border-radius:50%;background:var(--ac)}
.da-card li b{display:block;font:800 .78rem/1.3 'Plus Jakarta Sans',sans-serif;color:var(--th-fde047,#FDE047);letter-spacing:.02em}
.da-card .da-hl{color:var(--th-ffd3bf,#FFD3BF)}
.da-day{font:900 12px/1 'Plus Jakarta Sans',sans-serif;color:var(--th-fde047,#FDE047);letter-spacing:.08em;margin-top:2px;opacity:.9}
.da-node.da-node-day{flex-direction:column;gap:0}
@media (min-width:1024px){
  .da-track.da-4{grid-template-columns:repeat(4,1fr)}
}
.da-gala{margin-top:2.5rem;border-radius:28px;padding:1.6rem 1.5rem;display:flex;flex-direction:column;gap:1.2rem;
  background:linear-gradient(120deg,rgba(var(--thr-00282a,0,40,42),.72),rgba(var(--thr-00585b,0,88,91),.55));border:1.5px solid rgba(var(--thr-fde047,253,224,71),.55);box-shadow:0 20px 44px rgba(var(--thr-003234,0,50,52),.35)}
@media (min-width:1024px){.da-gala{flex-direction:row;align-items:center;justify-content:space-between;padding:2.2rem 2.5rem}}
/* Ngày (thay N1..N4) + ngày Gala nổi bật */
.da-date{font:900 26px/1 'Plus Jakarta Sans',sans-serif;color:var(--th-fde047,#FDE047);letter-spacing:-.02em;text-shadow:1px 1px 0 var(--th-c9971a,#C9971A),2px 2px 0 var(--th-a87c14,#A87C14),4px 5px 10px rgba(0,0,0,.45)}
.da-date small{font-size:.55em;font-weight:800;color:var(--th-fef3c7,#FEF3C7);margin-left:1px}
@media (min-width:1024px){.da-date{font-size:30px}}
.da-gala-tag{position:absolute;top:-11px;left:50%;transform:translateX(-50%);z-index:2;padding:2px 9px;border-radius:99px;font:900 10px/1.4 'Plus Jakarta Sans',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--th-3b2a00,#3B2A00);background:linear-gradient(180deg,var(--th-fff3b0,#FFF3B0),var(--th-fde047,#FDE047) 55%,var(--th-e5a823,#E5A823));box-shadow:0 3px 10px rgba(0,0,0,.3)}
.da-is-gala .da-node{background:radial-gradient(circle at 35% 30%,var(--th-fff3b0,#FFF3B0),var(--th-e5a823,#E5A823) 55%,var(--th-8a5a00,#8A5A00));border-color:var(--th-fff3b0,#FFF3B0);box-shadow:0 0 0 6px rgba(var(--thr-fde047,253,224,71),.22),0 0 40px rgba(var(--thr-fde047,253,224,71),.75)}
.da-is-gala .da-node .da-date{color:var(--th-3b2a00,#3B2A00);text-shadow:0 1px 0 rgba(255,255,255,.5)}
.da-is-gala .da-node .da-date small{color:var(--th-5a3e00,#5A3E00)}
@media (min-width:1024px){.da-is-gala .da-node{width:100px;height:100px}}
.da-sec .da-is-gala .da-card{background:linear-gradient(160deg,rgba(var(--thr-785000,120,80,0),.55),rgba(var(--thr-00484b,0,72,75),.55));border:1.5px solid var(--th-fde047,#FDE047);box-shadow:0 22px 48px rgba(var(--thr-003234,0,50,52),.35),0 0 34px rgba(var(--thr-fde047,253,224,71),.35)}
.da-is-gala .da-card h3{color:var(--th-fde047,#FDE047)}
.da-is-gala .da-ic{color:var(--th-3b2a00,#3B2A00)}
/* Trang Chi tiết chương trình */
.dp-gala-badge{display:inline-block;font-style:normal;padding:1px 8px;border-radius:99px;font:800 10px/1.6 'Plus Jakarta Sans',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--th-3b2a00,#3B2A00);background:linear-gradient(180deg,var(--th-fff3b0,#FFF3B0),var(--th-fde047,#FDE047) 55%,var(--th-e5a823,#E5A823));vertical-align:middle;margin-left:4px}
.dp-tab-gala{position:relative;box-shadow:inset 0 0 0 2px var(--th-e5a823,#E5A823)}
.dp-day-tab.dp-tab-gala[class~="bg-fast-primary"]{background:linear-gradient(135deg,var(--th-b8860b,#B8860B),var(--th-e5a823,#E5A823) 50%,var(--th-00979c,#00979C))!important}
.dp-slots{position:relative}
@media (min-width:640px){
  .dp-slots{padding-left:26px}
  .dp-slots::before{content:'';position:absolute;left:8px;top:14px;bottom:14px;width:3px;border-radius:3px;background:linear-gradient(var(--th-5eead4,#5EEAD4),var(--th-00979c,#00979C),var(--th-fde047,#FDE047))}
  .dp-slot{position:relative}
  .dp-slot::before{content:'';position:absolute;left:-25px;top:30px;width:13px;height:13px;border-radius:50%;background:#fff;border:3px solid var(--th-00979c,#00979C)}
  .dp-slot-gala::before{border-color:var(--th-e5a823,#E5A823);background:var(--th-fde047,#FDE047);box-shadow:0 0 0 5px rgba(var(--thr-fde047,253,224,71),.3)}
}
.dp-slot-gala{background:linear-gradient(120deg,var(--th-00585b,#00585B),var(--th-00797d,#00797D) 60%,var(--th-8a6a10,#8A6A10))!important;color:#fff;border:1.5px solid var(--th-e5a823,#E5A823);box-shadow:0 14px 34px rgba(var(--thr-00585b,0,88,91),.25),0 0 24px rgba(var(--thr-e5a823,229,168,35),.25)}
.dp-slot-gala>span{color:var(--th-fde047,#FDE047)}
.dp-slot-gala ul,.dp-slot-gala li,.dp-slot-gala strong{color:#fff!important}
/* Ô trạng thái đồng bộ: chỉ biểu tượng, rê/nhấn giữ mới hiện chữ */
.db-sync-mini{padding:.4rem .55rem!important;opacity:.75}
.db-sync-mini #db-sync-label{display:none}
@media (hover:hover){.db-sync-mini:hover{opacity:1;padding:.4rem .8rem!important}.db-sync-mini:hover #db-sync-label{display:inline}}
/* ===== Cuộn mượt: dừng hiệu ứng nền khi khuất, giảm tải trên điện thoại ===== */
.f30s{contain:strict}
.f30s-off .f30s *,.f30s-off .f30s{animation-play-state:paused!important}
.f30s-off .da-node::after,.f30s-off .da-wave path{animation-play-state:paused!important}
@media (max-width:1023px),(pointer:coarse){
  .f30s-rays,.f30s-floor,.f30s-sparks,.f30s-sparks2,.f30s-3d,.f30s-shine,.f30s-halo{animation:none!important}
  .f30s-shine{display:none}
  .da-card{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
  .da-node::after{animation:none!important}
  .da-card,.da-node{will-change:auto}
}
/* ===== Nền chung = nền hero trang chủ (.fast-hero-gradient) cho mọi trang trong + slide ===== */
.f30-stage-host{background:var(--th-00979c,#00979C)}
.f30s{background-image:radial-gradient(at 88% 12%,rgba(var(--thr-d4af37,212,175,55),.24) 0,transparent 48%),radial-gradient(at 10% 90%,rgba(var(--thr-ff6b35,255,107,53),.22) 0,transparent 50%),linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(135deg,var(--th-00686b,#00686b) 0,var(--th-00979c,#00979c) 52%,var(--th-00b2b8,#00b2b8) 100%)!important;background-size:100% 100%,100% 100%,44px 44px,44px 44px,100% 100%!important}
.f30s-rays,.f30s-floor,.f30s-ribbon,.f30s-num,.f30s-emb,[data-f30-emb],.f30s-sparks,.f30s-sparks2{display:none!important}
`;

    function injectCss() {
        if (document.getElementById('f30-stage-css')) return;
        const st = document.createElement('style');
        st.id = 'f30-stage-css';
        st.textContent = css;
        document.head.appendChild(st);
    }

    const EMB_INNER = '<div class="f30s-3d"><span class="f30s-ext">30</span><span class="f30s-face">30</span><span class="f30s-shine">30</span></div><div class="f30s-emb-side"><span class="a">FAST</span><span class="b">NĂM</span><span class="c">1997 – 2027</span></div>';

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
            ${opt.emb ? `<div class="f30s-emb ${opt.emb}">${EMB_INNER}</div>` : ''}
            ${opt.num === 'none' ? '' : `<div class="f30s-num ${opt.num || 'right'}"><div class="f30s-3d"><span class="f30s-ext">30</span><span class="f30s-face">30</span><span class="f30s-shine">30</span></div></div>`}
            ${logo}`;
    }

    window.f30SyncBars = function (root) {
        if (!root) return;
        const bars = [...root.querySelectorAll('[data-bar-for]')];
        const vals = bars.map(b => Number((document.getElementById(b.dataset.barFor) || {}).textContent) || 0);
        const max = Math.max(1, ...vals);
        bars.forEach((b, i) => { b.style.width = Math.round(vals[i] / max * 100) + '%'; });
    };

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
        f30MountStage(document.getElementById('welcome-reel-wrapper'), { logo: 'none', num: 'none' });
        document.querySelectorAll('[data-f30-emb]').forEach(el => { injectCss(); el.innerHTML = EMB_INNER; });
        f30MountStage(document.getElementById('honor-slide-modal'), { logo: 'none', num: 'none', emb: 'none' });
        f30MountStage(document.getElementById('luckydraw-view'), { logo: 'none', num: 'none' });
        document.querySelectorAll('.da-sec, .da-plain').forEach(da => {
            if (da.classList.contains('da-sec')) f30MountStage(da, { logo: 'none', num: da.dataset.num || 'right' });
            const track = da.querySelector('.da-track');
            if (!track) return;
            const show = () => { track.classList.add('in'); da.querySelectorAll('.da-step').forEach(x => x.classList.add('in')); };
            if ('IntersectionObserver' in window) {
                const io = new IntersectionObserver((es) => { if (es.some(e => e.isIntersecting)) { show(); io.disconnect(); } }, { threshold: 0.15 });
                io.observe(track);
            } else show();
        });
        f30MountStage(document.getElementById('ht-hub-hero'), { logo: 'none', num: 'right' });
        f30MountStage(document.getElementById('delegates-hero'), { logo: 'none', num: 'right' });
        f30MountStage(document.getElementById('st-hero'), { logo: 'none', num: 'right' });
        document.querySelectorAll('.f30-subhero').forEach(h => f30MountStage(h, { logo: 'none', num: 'right' }));
        const wall = document.getElementById('winners-wall-modal');
        if (wall) f30MountStage(wall, { logo: 'bl', num: 'none', emb: 'br' });
        // Nền sân khấu đang khuất màn hình thì dừng hiệu ứng để cuộn không giật
        if ('IntersectionObserver' in window) {
            const vis = new IntersectionObserver((es) => es.forEach(e => e.target.classList.toggle('f30s-off', !e.isIntersecting)), { rootMargin: '80px 0px' });
            document.querySelectorAll('.f30-stage-host').forEach(h => { if (!h.dataset.f30sObs) { h.dataset.f30sObs = '1'; vis.observe(h); } });
        }
    }
    window.f30MountAllStages = mountAll;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll);
    else mountAll();
})();
