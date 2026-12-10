/*!
 * app.js — SKT Merry T-mas 프로토타입 인터랙션
 * 모든 서버 통신은 api.js(TmasAPI)만 사용합니다.
 */
(function () {
  'use strict';

  var API = window.TmasAPI;
  var state = null;
  var U = 1;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function unit() {
    U = Math.min(window.innerWidth, 840) / 840;
    return U;
  }
  function px(n) { return 'calc(var(--u) * ' + n + ')'; }

  // ------------------------------------------------------------------ toast
  var toastLayer = $('#toast-layer');
  function toast(msg, ms) {
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    toastLayer.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('is-on'); });
    setTimeout(function () {
      el.classList.remove('is-on');
      setTimeout(function () { el.remove(); }, 300);
    }, ms || 2200);
  }

  // ------------------------------------------------------------------ overlays
  var openOverlays = [];
  function openOverlay(id, opts) {
    var el = $(id);
    if (!el) return;
    el.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () {
      el.classList.add('is-open');
      el.scrollTop = 0;
    });
    openOverlays.push(el);
    if (!opts || !opts.stack) {
      // only the newest is interactive
    }
    var focusable = el.querySelector('[data-role]:not([data-role="dim"])');
    if (focusable) setTimeout(function () { try { focusable.focus({ preventScroll: true }); } catch (e) {} }, 220);
  }

  function closeOverlay(id) {
    var el = typeof id === 'string' ? $(id) : id;
    if (!el) return;
    el.classList.remove('is-open');
    setTimeout(function () {
      el.hidden = true;
      openOverlays = openOverlays.filter(function (o) { return o !== el; });
      if (!openOverlays.length) document.body.style.overflow = '';
    }, 200);
  }

  function closeAll() {
    openOverlays.slice().forEach(closeOverlay);
  }

  // ------------------------------------------------------------------ state sync
  function syncUI() {
    var lit = state.authed;
    var dim = $('[data-role="dim"]');
    var cta = $('[data-role="cta"]');
    if (dim) dim.classList.toggle('is-lit', lit);
    var landing = document.getElementById('landing');
    if (landing) landing.classList.toggle('mission-on', lit);
    if (cta) cta.style.pointerEvents = lit ? 'none' : '';
    var step = $('.clover-step');
    if (step) step.classList.toggle('is-on', lit);
    $$('.clover-step .dot').forEach(function (dot, i) {
      dot.classList.toggle('on', state.clover.found.indexOf(i + 1) !== -1);
    });
    $$('[data-role="clover"]').forEach(function (el) {
      var idx = Number(el.getAttribute('data-clover'));
      el.classList.toggle('is-found', state.clover.found.indexOf(idx) !== -1);
      if (state.clover.found.indexOf(idx) !== -1) { addGlow(el, true); addRing(el, true); }
    });
    var hint = $('.hint-chip');
    if (hint) hint.classList.toggle('is-on', lit && state.clover.found.length === 0);
  }

  // ------------------------------------------------------------------ mission 1
  function buildStep() {
    var cta = $('[data-role="cta"]');
    if (!cta || $('.clover-step')) return;
    var rect = cta.getBoundingClientRect();
    var stage = $('#landing').getBoundingClientRect();
    unit();
    var left = (rect.left - stage.left) / U;
    var top = (rect.top - stage.top) / U;
    var el = document.createElement('div');
    el.className = 'clover-step';
    el.setAttribute('aria-hidden', 'true');
    el.style.left = px(left + (740 - 385) / 2);
    el.style.top = px(top + 4);
    for (var i = 0; i < 3; i++) {
      var d = document.createElement('div');
      d.className = 'dot';
      el.appendChild(d);
    }
    cta.parentNode.appendChild(el);
  }

  function addGlow(cloverEl, instant) {
    if (cloverEl.querySelector('.glow')) return;
    var g = document.createElement('span');
    g.className = 'glow';
    g.style.left = '-32%';
    g.style.top = '-32%';
    g.style.width = '164%';
    g.style.height = '164%';
    cloverEl.insertBefore(g, cloverEl.firstChild);
    if (instant) g.classList.add('is-on');
    else requestAnimationFrame(function () { g.classList.add('is-on'); });
  }

  function addRing(cloverEl, instant) {
    if (cloverEl.querySelector('.clover-ring')) {
      if (instant) cloverEl.querySelector('.clover-ring').classList.add('is-on');
      return;
    }
    var ring = document.createElement('span');
    ring.className = 'clover-ring';
    ring.style.left = '-9%';
    ring.style.top = '-9%';
    ring.style.width = '118%';
    ring.style.height = '118%';
    cloverEl.appendChild(ring);
    if (instant) ring.classList.add('is-on');
    else requestAnimationFrame(function () { ring.classList.add('is-on'); });
  }

  function sparkleAt(cloverEl) {
    for (var i = 0; i < 6; i++) {
      (function (k) {
        var s = document.createElement('span');
        s.className = 'spark';
        s.style.left = (10 + Math.random() * 80) + '%';
        s.style.top = (10 + Math.random() * 80) + '%';
        s.style.animationDelay = (k * 40) + 'ms';
        cloverEl.appendChild(s);
        setTimeout(function () { s.remove(); }, 900);
      })(i);
    }
  }

  function onClover(el) {
    var idx = Number(el.getAttribute('data-clover'));
    if (!state.authed) {
      toast('본인인증 후 미션에 참여할 수 있어요.');
      openOverlay('#ov-auth');
      return;
    }
    if (state.clover.found.indexOf(idx) !== -1 || state.clover.completed) return;
    state.clover.found.push(idx);
    state.clover.found.sort();
    addGlow(el);
    addRing(el);
    sparkleAt(el);
    el.classList.add('is-found');
    var dot = $$('.clover-step .dot')[state.clover.found.length - 1];
    if (dot) dot.classList.add('on');
    toast('숨은 선물 ' + state.clover.found.length + '/3을 찾았어요!', 1400);
    API.submitCloverMission(state.clover.found).then(function (res) {
      state.clover.completed = res.completed;
      if (res.completed) {
        var hint = $('.hint-chip');
        if (hint) hint.classList.remove('is-on');
        setTimeout(function () { openOverlay('#ov-m1done'); }, 800);
      }
    });
  }

  // ------------------------------------------------------------------ mission 2
  var M2 = { idx: null };

  function openMission2() {
    if (!state.authed) {
      toast('본인인증 후 미션에 참여할 수 있어요.');
      openOverlay('#ov-auth');
      return;
    }
    if (!state.clover.completed) {
      toast('미션 1을 먼저 완료해 주세요.');
      document.getElementById('mission1').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    openOverlay('#ov-m2');
  }

  function setM2Photo(root, src) {
    var photo = $('[data-role="m2-photo"]', root);
    if (photo && src) photo.style.backgroundImage = 'url("assets/img/' + src + '")';
  }

  function pickOption(idx) {
    M2.idx = idx;
    var opt = (window.__M2_OPTIONS__ || [])[idx] || {};
    var panel = $('#ov-m2b .panel');
    setM2Photo(panel, opt.src);
    var cap = $('[data-role="m2-caption"]', panel);
    if (cap) cap.textContent = (opt.caption || '').trim();
    closeOverlay('#ov-m2');
    setTimeout(function () { openOverlay('#ov-m2b'); }, 180);
  }

  function makePhoto() {
    var res = (window.__M2_RESULTS__ || [])[M2.idx || 0];
    var panel = $('#ov-m2c .panel');
    setM2Photo(panel, res);
    var cap = $('[data-role="m2-caption"]', panel);
    if (cap && M2.idx != null) {
      var opt = (window.__M2_OPTIONS__ || [])[M2.idx] || {};
      cap.textContent = (opt.caption || '').trim();
    }
    closeOverlay('#ov-m2b');
    setTimeout(function () { openOverlay('#ov-m2c'); }, 180);
  }

  function completeMission2() {
    API.submitPhotoMission({ optionId: M2.idx, resultId: M2.idx }).then(function () {
      state.photo.completed = true;
      return API.drawLuckyPrize();
    }).then(function (draw) {
      closeOverlay('#ov-m2c');
      setTimeout(function () {
        openOverlay('#ov-done');
        if (draw && draw.ok) toast('럭키 드로우 응모 완료 · 응모번호 ' + draw.entryId, 2600);
      }, 200);
    });
  }

  // ------------------------------------------------------------------ auth
  function mountFields() {
    $$('[data-role="field"]').forEach(function (box) {
      if (box.querySelector('input')) return;
      var field = box.getAttribute('data-field');
      var input = document.createElement('input');
      input.className = 'field-input';
      input.type = 'text';
      input.inputMode = field === 'phone' ? 'numeric' : 'text';
      input.autocomplete = field === 'phone' ? 'tel' : 'name';
      input.placeholder = field === 'phone' ? '숫자만 입력' : '이름 입력';
      input.setAttribute('aria-label', field === 'phone' ? '휴대폰 번호' : '이름');
      input.maxLength = field === 'phone' ? 13 : 20;
      if (field === 'phone') {
        input.addEventListener('input', function () {
          var v = input.value.replace(/[^0-9]/g, '').slice(0, 11);
          input.value = v.length > 6 ? v.slice(0, 3) + '-' + v.slice(3, v.length - 4) + '-' + v.slice(-4)
            : v.length > 3 ? v.slice(0, 3) + '-' + v.slice(3) : v;
        });
      }
      box.appendChild(input);
    });
    var agree = $('[data-role="agree"]');
    if (agree && !agree.dataset.bound) {
      agree.dataset.bound = '1';
      agree.addEventListener('click', function () {
        var on = agree.getAttribute('aria-checked') === 'true';
        agree.setAttribute('aria-checked', String(!on));
        agree.style.filter = on ? 'grayscale(1) opacity(.45)' : '';
      });
    }
  }

  function submitAuth() {
    var nameEl = $('[data-role="field"][data-field="name"] input');
    var phoneEl = $('[data-role="field"][data-field="phone"] input');
    var agree = $('[data-role="agree"]');
    var agreeOn = agree ? agree.getAttribute('aria-checked') === 'true' : true;
    var payload = {
      name: nameEl ? nameEl.value : '',
      phone: phoneEl ? phoneEl.value : '',
      agreePrivacy: agreeOn,
      agreeMarketing: agreeOn
    };
    var btn = $('[data-role="auth-submit"]');
    if (btn) btn.style.opacity = '.6';
    API.requestPassAuth(payload).then(function (res) {
      if (btn) btn.style.opacity = '';
      if (!res.ok) {
        toast(res.message || '입력 정보를 확인해 주세요.');
        var target = res.error === 'phone' ? phoneEl : res.error === 'agree' ? agree : nameEl;
        if (target && target.focus) target.focus();
        return;
      }
      state.authed = true;
      state.user = res.user;
      closeOverlay('#ov-auth');
      toast(res.user.name + '님, 본인인증이 완료되었습니다.', 2000);
      setTimeout(function () {
        syncUI();
        var m1 = document.getElementById('mission1');
        if (m1) m1.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 260);
    });
  }

  // ------------------------------------------------------------------ share
  function doShare(kind) {
    var url = location.href.split('#')[0];
    if (kind === 'kakao') {
      API.shareKakao({ url: url, imageUrl: new URL('assets/img/og_G720X720.webp', location.href).href }).then(function (res) {
        if (res.ok) toast('카카오톡으로 공유했어요.');
        else API.copyLink().then(function (r) { toast(r.ok ? '링크를 복사했어요. 카카오톡에 붙여넣어 주세요.' : '링크 복사에 실패했어요.'); });
      });
    } else {
      API.copyLink().then(function (r) {
        toast(r.ok ? '링크를 복사했어요.' : '링크 복사에 실패했어요.');
      });
    }
  }

  // ------------------------------------------------------------------ accordion
  var NOTICE = null;
  function noticeData() {
    if (NOTICE) return NOTICE;
    NOTICE = [
      {
        title: '이벤트 유의 사항',
        body: [
          '• 이 이벤트는 2026년 12월 1일(화)부터 12월 31일(목)까지 진행됩니다.',
          '• 만 14세 이상 내국인 고객님만 참여하실 수 있습니다. 법인 및 외국인 고객님은 참여하실 수 없습니다.',
          '• 본인 명의의 휴대폰 번호로 1인당 1회만 참여하실 수 있습니다.',
          '• 응모 대상 1) 이벤트 기간 내 T 월드 매장에서 갤럭시 S26·Z 폴더블8 시리즈 구매 고객님 2) 이벤트 기간 내 T 월드 매장에서 단골 고객으로 등록한 SK텔레콤·KT·LG U+·알뜰폰 이용 고객님(2026년 11월 30일 기준 이미 단골 등록된 고객님은 제외)',
          '• 자급제폰, 중고폰, 해외 직구 폰 및 이벤트 대상 T 월드 매장 외 채널에서 구매한 기기는 대상에서 제외됩니다.',
          '• 이벤트 종료 후 개통 내역·단골 등록 내역을 확인해 최종 경품 증정 대상자를 선정합니다.',
          '• 참여를 위해 개인정보 수집·이용 필수 동의와 PASS 본인인증을 완료하셔야 합니다. 선택 사항인 마케팅 동의 없이도 참여하실 수 있습니다.',
          '• 명의 도용, 허위 정보 입력, 비정상적인 방법으로 참여한 경우 응모 및 당첨이 취소될 수 있습니다.',
          '• 이 이벤트는 SK텔레콤의 위탁을 받아 본애드컴(주)에서 운영합니다.'
        ]
      },
      {
        title: '이벤트 참여 안내',
        body: [
          '• T 월드 매장 내 이벤트 포스터·안내물의 QR 코드를 스캔해 모바일 이벤트 페이지에 접속해 주세요.',
          '• [본인인증하고 참여하기] 버튼을 누른 후 이름과 본인 명의의 휴대폰 번호를 정확히 입력해 주세요.',
          '• 필수 동의 및 PASS 본인인증을 완료하면 미션 1에 참여하실 수 있습니다.',
          '• 미션은 순서대로 진행됩니다. 미션 1을 완료한 뒤 [미션 2 참여하기] 버튼을 눌러야 미션 2에 참여할 수 있습니다.',
          '• 미션 1 : 네잎클로버 사이에 숨어 있는 선물 3개를 모두 찾으면 럭키 드로우 응모가 완료됩니다. 힌트는 매장 내 T 크루에게 문의해 주세요.',
          '• 미션 1만 완료해도 네이버페이 포인트 5,000원 혜택 대상 및 갤럭시 경품 추첨 대상에 포함됩니다.',
          '• 미션 2 : 포토 어시스트로 2027년에 이루고 싶은 나의 모습을 만들어 보세요. 미션 2까지 완료하면 네이버페이 포인트 총 10,000원 혜택 대상이 됩니다.'
        ]
      },
      {
        title: '경품 관련 유의 사항',
        body: [
          '• 경품 증정 대상 및 당첨자는 이벤트 종료 후 참여 조건과 미션 완료 여부를 확인한 뒤 한 번에 선정합니다. 경품은 2027년 1월 중 순차 발송됩니다.',
          '• 실물 경품은 개별 안내에 따라 입력하신 주소로, 모바일 경품은 등록하신 휴대폰 번호 문자(LMS)로 보내 드립니다.',
          '• 입력하신 이름·휴대폰 번호·주소가 부정확하거나 변경되어 경품을 받지 못하신 경우 다시 보내 드리기 어려울 수 있습니다.',
          '• 갤럭시 경품(1~3등)은 1인당 1개만 당첨될 수 있습니다. 네이버페이 포인트 기본 혜택 및 수험생 추가 혜택은 각각의 조건에 따라 증정됩니다.',
          '• 5만 원을 초과하는 경품에 대한 제세공과금(22%)은 SK텔레콤에서 부담합니다.',
          '• 제세공과금 대납 및 경품 전달 등 절차상 필요한 서류(신분증 사본 등)를 요청드릴 수 있으며, 거부하시면 경품을 받으실 수 없습니다.'
        ]
      },
      {
        title: '이벤트 운영사무국',
        body: [
          '• 카카오톡 채널 : SKT 갤럭시 체험 럭키드로우 이벤트 (http://pf.kakao.com/_bxoxceX/chat)',
          '• 전화 : 1600-1834 (평일 오전 10시~오후 5시, 점심시간 낮 12시~오후 1시, 주말·공휴일 휴무, 유료)',
          '• 이메일 : sktgalaxytmas@gmail.com'
        ]
      }
    ];
    return NOTICE;
  }

  var accOpen = -1;
  var baseStageH = 0;

  function setupAccordion() {
    var rows = $$('[data-role="acc"]');
    if (!rows.length) return;
    baseStageH = parseFloat(getComputedStyle(document.getElementById('landing')).height) || 0;

    rows.forEach(function (row, i) {
      var arrow = row.querySelector('svg, [class*="icon"]');
      row.addEventListener('click', function () { toggleAcc(i); });
      row.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleAcc(i); }
      });
    });

    window.addEventListener('resize', function () { if (accOpen >= 0) layoutAcc(accOpen, true); });
  }

  function toggleAcc(i) {
    if (accOpen === i) { closeAcc(); return; }
    if (accOpen >= 0) closeAcc(true);
    accOpen = i;
    layoutAcc(i, false);
  }

  function closeAcc(keepIndex) {
    var panel = $('.acc-panel');
    if (panel) {
      panel.classList.remove('is-open');
      setTimeout(function () { panel.remove(); }, 320);
    }
    $$('[data-role="acc"]').forEach(function (row, i) {
      row.setAttribute('aria-expanded', 'false');
      row.style.transform = '';
    });
    var footer = $('[data-role="footer"]');
    if (footer) footer.style.transform = '';
    document.getElementById('landing').style.height = '';
    if (!keepIndex) accOpen = -1;
  }

  function layoutAcc(i, isResize) {
    unit();
    var rows = $$('[data-role="acc"]');
    var row = rows[i];
    var data = noticeData()[i] || { body: [] };
    var stage = document.getElementById('landing');
    var stageRect = stage.getBoundingClientRect();
    var rect = row.getBoundingClientRect();
    var topDesign = (rect.top - stageRect.top) / U;
    var bottomDesign = (rect.bottom - stageRect.top) / U;

    var panel = $('.acc-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'acc-panel';
      panel.innerHTML = data.body.map(function (t) { return '<p>' + t + '</p>'; }).join('');
      stage.appendChild(panel);
    }
    panel.style.left = px(40);
    panel.style.width = px(760);
    panel.style.top = px(bottomDesign + 4);
    panel.classList.add('is-open');
    panel.style.maxHeight = 'none';
    var hPx = panel.scrollHeight;
    var hDesign = Math.ceil(hPx / U) + 24;
    panel.style.maxHeight = px(hDesign);
    panel.style.padding = '';

    var shift = hDesign + 12;
    rows.forEach(function (r, k) {
      r.setAttribute('aria-expanded', String(k === i));
      if (k > i) r.style.transform = 'translateY(' + px(shift) + ')';
      else r.style.transform = '';
    });
    var footer = $('[data-role="footer"]');
    if (footer) footer.style.transform = 'translateY(' + px(shift) + ')';
    stage.style.height = 'calc(' + (baseStageH ? baseStageH + 'px' : px(7819)) + ' + ' + px(shift) + ')';
    if (!isResize) {
      setTimeout(function () { panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 120);
    }
  }

  // ------------------------------------------------------------------ reveal
  function setupReveal() {
    var items = $$('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.06 });
    items.forEach(function (el) { io.observe(el); });
  }

  // ------------------------------------------------------------------ snow
  function setupSnow() {
    var canvas = document.getElementById('snow');
    if (!canvas) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches) { canvas.style.display = 'none'; return; }
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, flakes = [], raf = 0, running = false;

    function resize() {
      var r = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(W / 26);
      flakes = [];
      for (var i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 0.9 + Math.random() * 2.1,
          vy: 12 + Math.random() * 22,
          vx: -6 + Math.random() * 12,
          a: 0.35 + Math.random() * 0.45,
          p: Math.random() * Math.PI * 2
        });
      }
    }

    var last = 0;
    function frame(t) {
      if (!running) return;
      var dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt;
        f.p += dt * 1.4;
        f.x += (f.vx + Math.sin(f.p) * 8) * dt;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        if (f.x < -4) f.x = W + 4;
        if (f.x > W + 4) f.x = -4;
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255,255,255,' + f.a + ')';
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    resize();
    start();
    window.addEventListener('resize', function () { resize(); }, { passive: true });
    if ('IntersectionObserver' in window) {
      var hero = document.getElementById('hero') || canvas;
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { e.isIntersecting ? start() : stop(); });
      }, { threshold: 0 }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () {
      document.hidden ? stop() : start();
    });
  }

  // ------------------------------------------------------------------ wiring
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-role]') : null;
      if (!t) return;
      var role = t.getAttribute('data-role');
      switch (role) {
        case 'cta': openOverlay('#ov-auth'); break;
        case 'card-m1':
          document.getElementById('mission1').scrollIntoView({ behavior: 'smooth', block: 'center' });
          break;
        case 'card-m2': openMission2(); break;
        case 'clover': onClover(t); break;
        case 'kakao': doShare('kakao'); break;
        case 'copy': doShare('link'); break;
        case 'share': doShare('kakao'); break;
        case 'close': {
          var ov = t.closest('.overlay');
          if (ov) closeOverlay(ov);
          break;
        }
        case 'auth-submit': submitAuth(); break;
        case 'popup-primary': {
          var host = t.closest('.overlay');
          if (host && host.id === 'ov-m1done') {
            closeOverlay(host);
            setTimeout(openMission2, 220);
          } else {
            closeOverlay(host);
          }
          break;
        }
        case 'pick': pickOption(Number(t.getAttribute('data-idx'))); break;
        case 'm2-make': makePhoto(); break;
        case 'm2-done': completeMission2(); break;
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && openOverlays.length) closeOverlay(openOverlays[openOverlays.length - 1]);
    });

    // close on backdrop click
    $$('.overlay').forEach(function (ov) {
      ov.addEventListener('click', function (e) {
        if (e.target === ov) closeOverlay(ov);
      });
    });
  }

  // ------------------------------------------------------------------ boot
  function boot() {
    unit();
    window.addEventListener('resize', unit);
    bind();
    mountFields();
    buildStep();
    setupReveal();
    setupAccordion();
    setupSnow();
    API.getState().then(function (s) {
      state = s;
      // 진행 중이던 상태 복원
      if (state.authed && state.clover.found.length && state.clover.found.length < 3) {
        state.clover.found.forEach(function (idx) {
          var el = $('[data-role="clover"][data-clover="' + idx + '"]');
          if (el) addRing(el, true);
        });
      }
      syncUI();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // expose for debugging / demo
  window.__tmas = { openMission2: openMission2, toast: toast, reset: function () { return API.reset().then(function () { location.reload(); }); } };
})();
