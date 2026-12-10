@font-face { font-family: 'NanumSquareNeo'; font-weight: 400; font-display: swap; src: url(../fonts/NanumSquareNeo-bRg.woff2) format('woff2'); }
@font-face { font-family: 'NanumSquareNeo'; font-weight: 700; font-display: swap; src: url(../fonts/NanumSquareNeo-cBd.woff2) format('woff2'); }
@font-face { font-family: 'NanumSquareNeo'; font-weight: 800; font-display: swap; src: url(../fonts/NanumSquareNeo-dEb.woff2) format('woff2'); }
@font-face { font-family: 'NanumSquareNeo'; font-weight: 900; font-display: swap; src: url(../fonts/NanumSquareNeo-eHv.woff2) format('woff2'); }
@font-face { font-family: 'Hakgyoansim Edge'; font-weight: 400; font-display: swap; src: url(../fonts/hakgyoansim-edge.woff2) format('woff2'); }
@import url("https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.6/dist/web/variable/pretendardvariable-dynamic-subset.css");

:root {
  --u: calc(min(100vw, 840px) / 840);
  --ink: #242424;
  --navy: #1b3a6b;
}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 100%; -webkit-text-size-adjust: none; }
body {
  font-family: 'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, system-ui, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif;
  background: #cad6f7;
  color: var(--ink);
  word-break: keep-all;
  -webkit-font-smoothing: antialiased;
  min-width: 320px;
}
button, input { font: inherit; color: inherit; background: none; border: 0; }
img { vertical-align: top; }
#landing div, .panel div, #landing svg, .panel svg, .spark, .clover-ring { pointer-events: none; }
[data-role], #landing [data-role], .panel [data-role] { pointer-events: auto; cursor: pointer; }
[data-role] > div, [data-role] > svg, [data-role] > span { pointer-events: none; }
[data-role="clover"] { cursor: pointer; }
[data-role="dim"] { pointer-events: none; }

#app { max-width: 840px; margin: 0 auto; position: relative; background: #cad6f7; overflow: hidden; }
.stage { position: relative; width: calc(var(--u) * 840); height: calc(var(--u) * __H_MAIN__); margin: 0 auto; overflow: hidden; }
.stage > div { }

/* ---------- snow (hero only) ---------- */
.snow {
  position: absolute; left: 0; top: 0; z-index: 5;
  width: calc(var(--u) * 840); height: calc(var(--u) * 1394);
  pointer-events: none;
}

/* ---------- reveal ---------- */
[data-reveal] {
  opacity: 0;
  transform: translateY(calc(var(--u) * 44));
  transition: opacity .8s cubic-bezier(.22,.7,.3,1), transform .8s cubic-bezier(.22,.7,.3,1);
}
[data-reveal].is-in { opacity: 1; transform: none; }

/* ---------- overlays ---------- */
.overlay {
  position: fixed; inset: 0; z-index: 100;
  display: flex; align-items: flex-start; justify-content: center;
  overflow-y: auto; -webkit-overflow-scrolling: touch;
  background: rgba(10, 14, 26, .72);
  padding: calc(var(--u) * 50) 0;
  opacity: 0;
  transition: opacity .2s ease;
}
.overlay.is-open { opacity: 1; }
.overlay[hidden] { display: none; }
.overlay--full { padding: 0; }
.panel {
  position: relative;
  width: calc(var(--u) * 740);
  height: calc(var(--u) * var(--panel-h));
  margin: 0 auto;
  background: #fff;
  opacity: 0;
  transform: translateY(calc(var(--u) * 12));
  transition: transform .2s ease, opacity .2s ease;
}
.overlay.is-open .panel { opacity: 1; transform: none; }
.panel--full { width: calc(var(--u) * 840); background: #eaf0fc; }
.overlay--full .panel { margin: 0 auto; }

[data-cta-child] { transition: opacity .3s ease; }
.stage.mission-on [data-cta-child] { opacity: 0 !important; }

/* ---------- button feel ---------- */
[data-role="cta"], [data-role="auth-submit"], [data-role="popup-primary"],
[data-role="pick"], [data-role="m2-make"], [data-role="m2-done"],
[data-role="kakao"], [data-role="copy"], [data-role="share"], [data-role="card-m1"], [data-role="card-m2"] {
  transition: filter .15s ease, transform .15s ease;
}
[data-role="cta"]:hover, [data-role="auth-submit"]:hover, [data-role="popup-primary"]:hover,
[data-role="pick"]:hover, [data-role="m2-make"]:hover, [data-role="m2-done"]:hover,
[data-role="kakao"]:hover, [data-role="copy"]:hover, [data-role="share"]:hover,
[data-role="card-m1"]:hover, [data-role="card-m2"]:hover { filter: brightness(1.06); }
[data-role="cta"]:active, [data-role="auth-submit"]:active, [data-role="popup-primary"]:active,
[data-role="pick"]:active, [data-role="m2-make"]:active, [data-role="m2-done"]:active,
[data-role="kakao"]:active, [data-role="copy"]:active, [data-role="share"]:active,
[data-role="card-m1"]:active, [data-role="card-m2"]:active { filter: brightness(.93); }
[data-role]:focus-visible { outline: calc(var(--u) * 3) solid #2f72ef; outline-offset: calc(var(--u) * 2); }

/* ---------- mission 1 ---------- */
#dim { transition: opacity .6s ease; }
[data-role="dim"].is-lit { opacity: 0 !important; }
[data-role="dim"] { transition: opacity .6s ease; }

.clover { transition: filter .35s ease; }
.clover.is-found { animation: clover-pop .5s cubic-bezier(.2,.8,.3,1.2); }
@keyframes clover-pop {
  0% { transform: scale(1); }
  40% { transform: scale(1.08); }
  100% { transform: scale(1); }
}

/* ring drawn over a found clover */
.clover-ring {
  position: absolute; z-index: 6; pointer-events: none;
  border: calc(var(--u) * 7) solid #2f6dd8;
  border-radius: 50%;
  opacity: 0;
  transform: rotate(-14deg) scale(.82);
  transition: opacity .45s ease, transform .45s cubic-bezier(.2,.8,.3,1.1);
}
.clover-ring.is-on { opacity: 1; transform: rotate(-14deg) scale(1); }

/* glow that appears when the light turns on */
.glow {
  position: absolute; z-index: 3; pointer-events: none;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255,255,255,.95) 0%, rgba(214,255,214,.55) 42%, rgba(255,255,255,0) 70%);
  opacity: 0;
  transition: opacity .7s ease;
  mix-blend-mode: screen;
}
.glow.is-on { opacity: 1; }

/* progress dots */
.clover-step {
  position: absolute; z-index: 7;
  display: flex; gap: calc(var(--u) * 20);
  opacity: 0; transform: translateY(calc(var(--u) * 10));
  transition: opacity .35s ease, transform .35s ease;
}
.clover-step.is-on { opacity: 1; transform: none; }
.clover-step .dot {
  position: relative;
  width: calc(var(--u) * 115); height: calc(var(--u) * 115);
  background: url(../img/clover_black.webp) center/contain no-repeat;
  opacity: .5;
  transition: opacity .3s ease, transform .3s ease;
}
.clover-step .dot::after {
  content: ''; position: absolute; inset: 0;
  background: url(../img/clover_four.webp) center/contain no-repeat;
  opacity: 0; transform: scale(.7);
  transition: opacity .35s ease, transform .35s cubic-bezier(.2,.8,.3,1.2);
}
.clover-step .dot.on { opacity: 1; transform: translateY(calc(var(--u) * -4)); }
.clover-step .dot.on::after { opacity: 1; transform: none; }

/* hint chip (mission 1) */
.hint-chip {
  position: absolute; z-index: 7;
  display: flex; align-items: center; gap: calc(var(--u) * 16);
  padding: calc(var(--u) * 18) calc(var(--u) * 28);
  border-radius: calc(var(--u) * 100);
  background: rgba(255,255,255,.92);
  box-shadow: 0 calc(var(--u) * 6) calc(var(--u) * 18) rgba(20,40,80,.18);
  font-family: 'NanumSquareNeo', sans-serif; font-weight: 700;
  font-size: calc(var(--u) * 26); color: #1b3a6b;
  opacity: 0; transform: translateY(calc(var(--u) * 8));
  transition: opacity .3s ease, transform .3s ease;
  pointer-events: none;
}
.hint-chip.is-on { opacity: 1; transform: none; }

/* sparkles */
.spark {
  position: absolute; z-index: 8; pointer-events: none;
  width: calc(var(--u) * 18); height: calc(var(--u) * 18);
  background: radial-gradient(circle, #fff 0%, #fff8c9 45%, rgba(255,255,255,0) 70%);
  border-radius: 50%;
  animation: spark .7s ease-out forwards;
}
@keyframes spark {
  0% { opacity: 0; transform: scale(.2) translateY(0); }
  30% { opacity: 1; }
  100% { opacity: 0; transform: scale(1.5) translateY(calc(var(--u) * -60)); }
}

/* ---------- toast ---------- */
.toast-layer {
  position: fixed; left: 50%; bottom: calc(var(--u) * 120); z-index: 2000;
  display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 12);
  width: min(100vw, 840px); padding: 0 calc(var(--u) * 50);
  transform: translateX(-50%); pointer-events: none;
}
.toast {
  padding: calc(var(--u) * 22) calc(var(--u) * 40);
  border-radius: calc(var(--u) * 100);
  background: rgba(36,36,36,.92);
  font-family: 'NanumSquareNeo', sans-serif; font-weight: 700;
  font-size: calc(var(--u) * 28); line-height: calc(var(--u) * 40);
  color: #fff; text-align: center; white-space: pre-line;
  opacity: 0; transform: translateY(calc(var(--u) * 10));
  transition: opacity .25s ease, transform .25s ease;
}
.toast.is-on { opacity: 1; transform: none; }

/* ---------- notice accordion ---------- */
.acc-panel {
  position: absolute; z-index: 20;
  padding: calc(var(--u) * 34) calc(var(--u) * 40) calc(var(--u) * 38);
  border-radius: calc(var(--u) * 24);
  background: #fff;
  box-shadow: 0 calc(var(--u) * 10) calc(var(--u) * 30) rgba(20, 40, 80, .14);
  font-size: calc(var(--u) * 25); line-height: calc(var(--u) * 40);
  color: #3d4657; letter-spacing: -0.02em;
  max-height: 0; overflow: hidden;
  opacity: 0;
  transition: max-height .3s ease, opacity .25s ease, padding .3s ease;
}
.acc-panel.is-open { opacity: 1; }
.acc-panel p { margin: 0 0 calc(var(--u) * 14); }
.acc-panel p:last-child { margin-bottom: 0; }

[data-role="acc"] { cursor: pointer; }
[data-role="acc"] svg { transition: transform .2s ease; }
[data-role="acc"][aria-expanded="true"] svg { transform: rotate(180deg); }

/* input fields inside the auth popup */
.field-input {
  position: absolute; inset: 0;
  width: 100%; height: 100%;
  padding: 0 calc(var(--u) * 24);
  font-family: 'Pretendard Variable', sans-serif; font-weight: 500;
  font-size: calc(var(--u) * 30); color: #242424;
  background: transparent; border: 0; outline: none;
}
.field-input::placeholder { color: #9aa3b2; }

/* mission 2 photo fade */
[data-role="m2-photo"] { transition: opacity .35s ease; }
[data-role="m2-photo"].is-fading { opacity: .35; }

/* reduced motion */
@media (prefers-reduced-motion: reduce) {
  [data-reveal] { opacity: 1 !important; transform: none !important; transition: none !important; }
  .snow { display: none; }
  .clover.is-found, .spark { animation: none !important; }
  * { transition-duration: .01ms !important; }
}
