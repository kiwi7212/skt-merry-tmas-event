/*!
 * api.js — SKT Merry T-mas 프로토타입 백엔드 연동 모듈
 * ---------------------------------------------------------------
 * 프론트엔드(app.js)는 이 모듈의 메서드만 호출합니다.
 * 실제 백엔드(PASS 본인인증 / 응모·당첨 저장 / 카카오 공유)가 준비되면
 * TmasAPI.configure({ useMock: false, baseUrl: 'https://api.example.com' })
 * 한 줄로 교체할 수 있도록 모든 엔드포인트를 분리했습니다.
 * 자세한 요청/응답 규격은 API_SPEC.md 참고.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'skt-tmas-merry:state:v1';

  var ENDPOINTS = {
    eventStatus:   { method: 'GET',  path: '/event/status' },
    passAuth:      { method: 'POST', path: '/auth/pass' },
    session:       { method: 'GET',  path: '/auth/session' },
    cloverStatus:  { method: 'GET',  path: '/mission/clover' },
    cloverSubmit:  { method: 'POST', path: '/mission/clover' },
    photoSubmit:   { method: 'POST', path: '/mission/photo' },
    luckyDraw:     { method: 'POST', path: '/draw/lucky' },
    shareKakao:    { method: 'POST', path: '/share/kakao' }
  };

  var config = {
    useMock: true,
    baseUrl: '',
    latency: 420
  };

  // ---------------------------------------------------------------- mock store
  function blank() {
    return {
      authed: false,
      user: null,
      clover: { found: [], total: 3, completed: false, lit: false },
      photo: { optionId: null, resultId: null, completed: false },
      draw: { entered: false, entryId: null, round: null, at: null }
    };
  }

  function load() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return blank();
      var parsed = JSON.parse(raw);
      var base = blank();
      return Object.assign(base, parsed);
    } catch (e) {
      return blank();
    }
  }

  function save(state) {
    try { global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    return state;
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function maskPhone(phone) {
    var digits = String(phone || '').replace(/[^0-9]/g, '');
    if (digits.length < 10) return digits;
    return digits.slice(0, 3) + '-****-' + digits.slice(-4);
  }

  function entryId() {
    return 'T' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  // ---------------------------------------------------------------- transport
  function call(name, payload) {
    var ep = ENDPOINTS[name];
    if (config.useMock) {
      return wait(config.latency);
    }
    return fetch(config.baseUrl + ep.path, {
      method: ep.method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: ep.method === 'GET' ? undefined : JSON.stringify(payload || {})
    }).then(function (res) {
      if (!res.ok) throw new Error('API ' + name + ' failed: ' + res.status);
      return res.json();
    });
  }

  // ---------------------------------------------------------------- API
  var TmasAPI = {
    /** 런타임 설정 (mock ↔ real) */
    configure: function (next) {
      config = Object.assign(config, next || {});
      return config;
    },

    config: function () { return Object.assign({}, config); },

    /** 이벤트 기본 정보 (기간·경품·미션 구성) */
    getEventStatus: function () {
      return call('eventStatus').then(function (remote) {
        if (remote) return remote;
        return {
          ok: true,
          eventId: 'galaxytmas2',
          title: 'Merry T-mas',
          period: { start: '2026-12-01T00:00:00+09:00', end: '2026-12-31T23:59:59+09:00' },
          open: true,
          missions: [
            { id: 'clover', name: '네잎클로버 사이 숨은 선물 찾기', goal: 3 },
            { id: 'photo', name: '2027년 나의 모습 만들기', goal: 1 }
          ],
          rewards: [
            { id: 'naverpay-1', name: '네이버페이 포인트', amount: 5000, condition: '미션 1 완료' },
            { id: 'naverpay-2', name: '네이버페이 포인트', amount: 10000, condition: '미션 1 + 2 완료' }
          ]
        };
      });
    },

    /** 저장된 진행 상태 */
    getState: function () {
      return wait(60).then(function () { return load(); });
    },

    getSession: function () {
      return call('session').then(function (remote) {
        if (remote) return remote;
        var s = load();
        return { ok: true, authed: s.authed, user: s.user };
      });
    },

    /**
     * PASS 본인인증 요청
     * @param {{name:string, phone:string, agreePrivacy:boolean, agreeMarketing?:boolean}} payload
     * @returns {Promise<{ok:boolean, user:{name:string, phoneMasked:string, ci:string}, error?:string}>}
     */
    requestPassAuth: function (payload) {
      return call('passAuth', payload).then(function (remote) {
        if (remote) return remote;
        var name = (payload && payload.name || '').trim();
        var digits = String(payload && payload.phone || '').replace(/[^0-9]/g, '');
        if (name.length < 2) return { ok: false, error: 'name', message: '이름을 정확히 입력해 주세요.' };
        if (digits.length < 10) return { ok: false, error: 'phone', message: '휴대폰 번호를 정확히 입력해 주세요.' };
        if (!payload.agreePrivacy) return { ok: false, error: 'agree', message: '필수 약관에 모두 동의해 주세요.' };

        var state = load();
        state.authed = true;
        state.user = {
          name: name,
          phoneMasked: maskPhone(digits),
          ci: 'MOCK-CI-' + digits.slice(-4) + name.length,
          marketing: !!payload.agreeMarketing,
          authedAt: new Date().toISOString()
        };
        save(state);
        return { ok: true, user: state.user };
      });
    },

    /** 미션 1(네잎클로버) 현재 진행 상태 */
    getCloverMission: function () {
      return wait(60).then(function () {
        var s = load();
        return Object.assign({ ok: true, total: 3 }, s.clover);
      });
    },

    /** 미션 1: 찾은 선물 id 배열 저장 */
    submitCloverMission: function (foundIds) {
      return call('cloverSubmit', { found: foundIds }).then(function (remote) {
        if (remote) return remote;
        var s = load();
        s.clover.found = (foundIds || []).slice().sort();
        s.clover.completed = s.clover.found.length >= s.clover.total;
        save(s);
        return { ok: true, completed: s.clover.completed, progress: s.clover.found.length, total: s.clover.total };
      });
    },

    /** 미션 2: 선택한 사진/결과 저장 */
    submitPhotoMission: function (payload) {
      return call('photoSubmit', payload).then(function (remote) {
        if (remote) return remote;
        var s = load();
        s.photo.optionId = payload && payload.optionId != null ? payload.optionId : s.photo.optionId;
        s.photo.resultId = payload && payload.resultId != null ? payload.resultId : s.photo.resultId;
        s.photo.completed = true;
        save(s);
        return { ok: true, completed: true, photo: s.photo };
      });
    },

    /** 럭키 드로우 응모 (미션 1 + 2 완료 시) */
    drawLuckyPrize: function () {
      return call('luckyDraw').then(function (remote) {
        if (remote) return remote;
        var s = load();
        if (!s.clover.completed) return { ok: false, error: 'mission1', message: '미션 1을 먼저 완료해 주세요.' };
        s.draw.entered = true;
        s.draw.entryId = s.draw.entryId || entryId();
        s.draw.round = s.draw.round || 1;
        s.draw.at = new Date().toISOString();
        save(s);
        return {
          ok: true,
          entryId: s.draw.entryId,
          round: s.draw.round,
          naverPay: s.photo.completed ? 10000 : 5000,
          notice: '럭키 드로우 당첨 고객님께는 입력하신 휴대폰 번호로 개별 문자(LMS)를 보내 드립니다.'
        };
      });
    },

    /** 카카오톡 공유 (실서비스에서는 Kakao JS SDK Share.sendDefault 사용) */
    shareKakao: function (payload) {
      return call('shareKakao', payload).then(function (remote) {
        if (remote) return remote;
        var kakao = global.Kakao;
        if (kakao && kakao.Share && kakao.isInitialized && kakao.isInitialized()) {
          kakao.Share.sendDefault({
            objectType: 'feed',
            content: {
              title: 'Merry T-mas! 갤럭시와 함께 찾아온 행운',
              description: '미션 2개를 완료하고 럭키 드로우에 응모하세요.',
              imageUrl: (payload && payload.imageUrl) || '',
              link: { mobileWebUrl: (payload && payload.url) || global.location.href, webUrl: (payload && payload.url) || global.location.href }
            },
            buttons: [{ title: '이벤트 참여하기', link: { mobileWebUrl: (payload && payload.url) || global.location.href } }]
          });
          return { ok: true, method: 'kakao' };
        }
        return { ok: false, method: 'kakao', fallback: 'copy', message: '카카오 SDK가 연결되지 않아 링크 복사로 대체합니다.' };
      });
    },

    /** 링크 복사 */
    copyLink: function () {
      var url = global.location.href.split('#')[0];
      var done = function () { return { ok: true, url: url }; };
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        return global.navigator.clipboard.writeText(url).then(done).catch(function () { return legacyCopy(url); });
      }
      return Promise.resolve(legacyCopy(url));
    },

    /** 프로토타입 상태 초기화 (데모용) */
    reset: function () {
      return wait(30).then(function () {
        save(blank());
        return { ok: true };
      });
    },

    util: { maskPhone: maskPhone }
  };

  function legacyCopy(url) {
    try {
      var ta = global.document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      global.document.body.appendChild(ta);
      ta.select();
      global.document.execCommand('copy');
      global.document.body.removeChild(ta);
      return { ok: true, url: url };
    } catch (e) {
      return { ok: false, url: url };
    }
  }

  global.TmasAPI = TmasAPI;
})(window);
