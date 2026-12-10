/*!
 * app.js — SKT Merry T-mas! 이벤트 페이지 인터랙션
 * 서버 연동은 모두 api.js(TmasAPI)만 사용합니다.
 */
(function () {
  'use strict';

  var API = window.TmasAPI;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var state = null;
  var M2 = { idx: null };

  /* ---------------------------------------------------------------- toast */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(msg, ms) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, ms || 2200);
  }

  /* ---------------------------------------------------------------- dialogs */
  function openDialog(id) {
    var dlg = typeof id === 'string' ? $(id) : id;
    if (!dlg || dlg.open) return;
    document.body.classList.add('is-locked');
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    var focusable = dlg.querySelector('input, button:not([data-close])');
    if (focusable) setTimeout(function () { try { focusable.focus({ preventScroll: true }); } catch (e) {} }, 80);
  }
  function closeDialog(dlg) {
    if (!dlg || !dlg.open) return;
    dlg.close();
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-close]') : null;
    if (btn) {
      var dlg = btn.closest('dialog');
      closeDialog(dlg);
    }
  });
  $$('dialog').forEach(function (dlg) {
    dlg.addEventListener('close', function () {
      if (!$('dialog[open]')) document.body.classList.remove('is-locked');
    });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) closeDialog(dlg); // backdrop click
    });
  });

  /* ---------------------------------------------------------------- state */
  function syncUI() {
    var authed = !!state.authed;
    document.body.classList.toggle('is-authed', authed);

    var screen = $('.stage__screen');
    if (screen) screen.classList.toggle('is-open', authed);

    var cta = $('#cta-auth');
    if (cta) {
      if (!authed) cta.textContent = '본인인증하고 참여하기';
      else if (state.clover.completed) cta.textContent = '미션 2 참여하기';
      else cta.textContent = '숨은 선물 3개를 찾아보세요';
    }

    var dots = $$('.dot');
    dots.forEach(function (dot, i) {
      dot.classList.toggle('on', state.clover.found.indexOf(i + 1) !== -1);
    });
    var sr = $('.stage__dots .sr-only');
    if (sr) sr.textContent = '찾은 선물 ' + state.clover.found.length + '/3';

    $$('.gift[data-gift]').forEach(function (el) {
      el.classList.toggle('is-found', state.clover.found.indexOf(Number(el.dataset.gift)) !== -1);
    });

    if (state.clover.completed) {
      var stage = $('.stage');
      if (stage) stage.classList.add('is-done');
    }
  }

  /* ---------------------------------------------------------------- snow */
  function snowfall() {
    var canvas = $('#snow');
    if (!canvas || reduceMotion) return;
    var ctx = canvas.getContext('2d');
    var flakes = [];
    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var raf = null;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(90, Math.max(28, w / 9)));
      flakes = [];
      for (var i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 2.4 + 0.9,
          s: Math.random() * 0.5 + 0.22,
          d: Math.random() * Math.PI * 2,
          o: Math.random() * 0.55 + 0.35
        });
      }
    }

    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.s * 1.1;
        f.d += 0.006;
        f.x += Math.sin(f.d) * 0.35;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        if (f.x < -4) f.x = w + 4;
        if (f.x > w + 4) f.x = -4;
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255,255,255,' + f.o + ')';
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    }

    function start() { if (!raf) raf = requestAnimationFrame(tick); }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

    resize();
    start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) start(); else stop(); });
      }).observe(canvas);
    }
  }

  /* ---------------------------------------------------------------- mission 1 */
  function sparkleAt(el) {
    if (reduceMotion) return;
    for (var i = 0; i < 7; i++) {
      (function (k) {
        var s = document.createElement('span');
        s.className = 'spark';
        s.style.left = (10 + Math.random() * 80) + '%';
        s.style.top = (10 + Math.random() * 80) + '%';
        s.style.setProperty('--dx', (Math.random() * 60 - 30) + 'px');
        s.style.setProperty('--dy', (-Math.random() * 50 - 10) + 'px');
        s.style.animationDelay = (k * 45) + 'ms';
        el.appendChild(s);
        setTimeout(function () { s.remove(); }, 1100);
      })(i);
    }
  }

  var hintTimer = null;
  function showHint() {
    var hint = $('#clover-hint');
    if (!hint || reduceMotion) return;
    hint.hidden = false;
    hint.classList.remove('is-out');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () {
      hint.classList.add('is-out');
      setTimeout(function () { hint.hidden = true; }, 550);
    }, 3600);
  }

  function onGift(gift) {
    if (!state.authed) {
      toast('본인인증 후 미션에 참여할 수 있어요.');
      openDialog('#dlg-auth');
      return;
    }
    var idx = Number(gift.dataset.gift);
    if (state.clover.found.indexOf(idx) !== -1 || state.clover.completed) return;

    state.clover.found.push(idx);
    state.clover.found.sort();
    gift.classList.add('is-found');
    sparkleAt(gift);
    syncUI();
    toast('숨은 선물 ' + state.clover.found.length + '/3을 찾았어요!', 1400);

    API.submitCloverMission(state.clover.found).then(function (res) {
      state.clover.completed = !!res.completed;
      syncUI();
      if (state.clover.completed) {
        var hint = $('#clover-hint');
        if (hint) hint.hidden = true;
        setTimeout(function () { openDialog('#dlg-m1done'); }, 700);
      }
    });
  }

  /* ---------------------------------------------------------------- mission 2 */
  var M2_DATA = [
    { before: 'assets/img/image_3.webp', after: 'assets/img/image_2.webp', caption: '원하는 여행지를 여행하는 나' },
    { before: 'assets/img/공원_벤치에서_찍는_셀카.webp', after: 'assets/img/노을_속_스포츠카_셀카와_오만원권.webp', caption: '돈 걱정 없이 플렉스 하는 나' },
    { before: 'assets/img/강의실에서_브이_포즈_셀카를_찍는_학생.webp', after: 'assets/img/다섯_손가락으로_평화_포즈를_취한_소녀.webp', caption: '귀여운 반려동물과 함께하는 나' }
  ];

  function openMission2() {
    if (!state.authed) {
      toast('본인인증 후 미션에 참여할 수 있어요.');
      openDialog('#dlg-auth');
      return;
    }
    if (!state.clover.completed) {
      toast('미션 1을 먼저 완료해 주세요.');
      var m1 = $('#mission1');
      if (m1) m1.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    if (state.photo.completed) {
      openDialog('#dlg-done');
      return;
    }
    openDialog('#dlg-m2');
  }

  function pickOption(idx) {
    M2.idx = idx;
    var data = M2_DATA[idx] || M2_DATA[0];
    var photo = $('#m2b-photo');
    if (photo) {
      photo.src = data.before;
      photo.alt = data.caption + ' 사진';
      photo.classList.remove('is-fade');
      void photo.offsetWidth;
      photo.classList.add('is-fade');
    }
    var cap = $('#m2b-caption');
    if (cap) cap.textContent = data.caption;
    closeDialog($('#dlg-m2'));
    setTimeout(function () { openDialog('#dlg-m2b'); }, 160);
  }

  function makePhoto() {
    var data = M2_DATA[M2.idx || 0];
    var photo = $('#m2c-photo');
    if (photo) {
      photo.src = data.after;
      photo.alt = '포토 어시스트로 만든 ' + data.caption;
      photo.classList.remove('is-fade');
      void photo.offsetWidth;
      photo.classList.add('is-fade');
    }
    var cap = $('#m2c-caption');
    if (cap) cap.textContent = data.caption;
    closeDialog($('#dlg-m2b'));
    setTimeout(function () { openDialog('#dlg-m2c'); }, 160);
  }

  function completeMission2() {
    var btn = $('#m2-complete');
    if (btn) { btn.disabled = true; btn.style.opacity = '.65'; }
    API.submitPhotoMission({ optionId: M2.idx, resultId: M2.idx }).then(function () {
      state.photo.completed = true;
      return API.drawLuckyPrize();
    }).then(function (draw) {
      if (btn) { btn.disabled = false; btn.style.opacity = ''; }
      closeDialog($('#dlg-m2c'));
      setTimeout(function () {
        openDialog('#dlg-done');
        if (draw && draw.ok) toast('럭키 드로우 응모 완료 · 응모번호 ' + draw.entryId, 2600);
      }, 220);
    });
  }

  /* ---------------------------------------------------------------- auth */
  function formatPhone(input) {
    input.addEventListener('input', function () {
      var v = input.value.replace(/[^0-9]/g, '').slice(0, 11);
      input.value = v.length > 6 ? v.slice(0, 3) + '-' + v.slice(3, v.length - 4) + '-' + v.slice(-4)
        : v.length > 3 ? v.slice(0, 3) + '-' + v.slice(3) : v;
    });
  }

  function setupAuth() {
    var form = $('#auth-form');
    if (!form) return;
    var nameEl = $('#auth-name');
    var phoneEl = $('#auth-phone');
    var allEl = $('#agree-all');
    var boxes = $$('.terms__box');
    formatPhone(phoneEl);

    allEl.addEventListener('change', function () {
      boxes.forEach(function (b) { b.checked = allEl.checked; });
    });
    boxes.forEach(function (b) {
      b.addEventListener('change', function () {
        allEl.checked = boxes.every(function (x) { return x.checked; });
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var agreeRequired = boxes.filter(function (b) { return b.dataset.required === 'true'; })
        .every(function (b) { return b.checked; });
      var payload = {
        name: nameEl.value.trim(),
        phone: phoneEl.value,
        agreePrivacy: agreeRequired,
        agreeMarketing: boxes[boxes.length - 1].checked
      };
      var btn = $('#auth-submit');
      if (btn) { btn.disabled = true; btn.style.opacity = '.65'; }

      API.requestPassAuth(payload).then(function (res) {
        if (btn) { btn.disabled = false; btn.style.opacity = ''; }
        if (!res.ok) {
          toast(res.message || '입력 정보를 확인해 주세요.');
          var target = res.error === 'phone' ? phoneEl : res.error === 'agree' ? boxes[0] : nameEl;
          if (target && target.focus) target.focus();
          return;
        }
        state.authed = true;
        state.user = res.user;
        closeDialog($('#dlg-auth'));
        syncUI();
        toast(res.user.name + '님, 본인인증이 완료되었습니다.', 2000);
        setTimeout(function () {
          var m1 = $('#mission1');
          if (m1) m1.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
          showHint();
        }, 220);
      });
    });
  }

  /* ---------------------------------------------------------------- share */
  function doShare(kind) {
    var url = location.href.split('#')[0];
    if (kind === 'kakao') {
      API.shareKakao({ url: url, imageUrl: new URL('assets/img/og_G720X720.webp', location.href).href }).then(function (res) {
        if (res.ok) toast('카카오톡으로 공유했어요.');
        else API.copyLink().then(function (r) {
          toast(r.ok ? '링크를 복사했어요. 카카오톡에 붙여넣어 주세요.' : '링크 복사에 실패했어요.');
        });
      });
    } else {
      API.copyLink().then(function (r) {
        toast(r.ok ? '링크를 복사했어요.' : '링크 복사에 실패했어요.');
      });
    }
  }

  /* ---------------------------------------------------------------- accordion */
  function setupAccordion() {
    var items = $$('.acc');
    items.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (!item.open) return;
        items.forEach(function (other) { if (other !== item) other.open = false; });
      });
    });
  }

  /* ---------------------------------------------------------------- reveal */
  function setupReveal() {
    var targets = [$('#overview'), $('#missions'), $('#prize'), $('#mission1'), $('#share'), $('#notice')].filter(Boolean);
    targets.forEach(function (el) { el.classList.add('reveal'); });
    if (!('IntersectionObserver' in window) || reduceMotion) {
      targets.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '120px 0px -8% 0px', threshold: 0.04 });
    targets.forEach(function (el) { io.observe(el); });

    // 인쇄·캡처처럼 스크롤이 없는 상황에서도 내용이 보이도록
    window.addEventListener('beforeprint', function () {
      targets.forEach(function (el) { el.classList.add('is-in'); });
    });
  }

  /* ---------------------------------------------------------------- boot */
  function bindEvents() {
    var cta = $('#cta-auth');
    if (cta) cta.addEventListener('click', function () {
      if (!state.authed) { openDialog('#dlg-auth'); return; }
      if (!state.clover.completed) {
        toast('네잎클로버 사이에서 선물 3개를 찾아보세요!');
        showHint();
        return;
      }
      openMission2();
    });

    $$('.gift[data-gift]').forEach(function (gift) {
      gift.addEventListener('click', function () { onGift(gift); });
    });

    var goM2 = $('#go-m2');
    if (goM2) goM2.addEventListener('click', function () {
      closeDialog($('#dlg-m1done'));
      setTimeout(openMission2, 160);
    });

    $$('[data-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () { pickOption(Number(btn.dataset.pick)); });
    });
    var make = $('#m2-make');
    if (make) make.addEventListener('click', makePhoto);
    var complete = $('#m2-complete');
    if (complete) complete.addEventListener('click', completeMission2);

    var top = $('#share-top');
    if (top) top.addEventListener('click', function () {
      var share = $('#share');
      if (share) share.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    });
    var kakao = $('#share-kakao');
    if (kakao) kakao.addEventListener('click', function () { doShare('kakao'); });
    var copy = $('#share-copy');
    if (copy) copy.addEventListener('click', function () { doShare('copy'); });
  }

  function boot() {
    setupAuth();
    bindEvents();
    setupAccordion();
    setupReveal();
    snowfall();

    var load = /[?&]reset=1(&|$)/.test(location.search) && API.reset ? API.reset().then(API.getState) : API.getState();
    load.then(function (s) {
      state = s;
      state.clover.found = (state.clover.found || []).map(Number);
      syncUI();
      if (state.authed && !state.clover.completed) showHint();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
