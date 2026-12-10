# SKT Merry T-mas 이벤트 페이지 — 백엔드 연동 규격 (API_SPEC)

작성일 2026-12-10 · 프론트엔드 프로토타입 `assets/js/api.js` 기준
대상: 지윤석 본부장님 백엔드 연동

---

## 1. 구조 요약

프론트엔드(`assets/js/app.js`)는 **`TmasAPI` 모듈의 메서드만** 호출합니다.
백엔드가 준비되면 아래 한 줄로 모의(mock) 응답에서 실제 서버 호출로 전환됩니다.

```js
TmasAPI.configure({ useMock: false, baseUrl: 'https://api.example.com' });
```

| 구분 | 파일 | 역할 |
| --- | --- | --- |
| 화면/인터랙션 | `assets/js/app.js` | UI 상태·애니메이션·라우팅(팝업) |
| 연동 계층 | `assets/js/api.js` | 모든 외부 연동(PASS·응모·공유) + 모의 응답 |
| 정적 자산 | `assets/img`, `assets/fonts`, `assets/css` | Figma 추출 이미지·폰트·스타일 |

모의 모드에서는 `localStorage['skt-tmas-merry:state:v1']` 에 진행 상태를 저장해
새로고침 후에도 응모 진행 상황이 유지됩니다.

---

## 2. 공통 규약

- Base URL: `baseUrl` + path
- 인증: PASS 인증 완료 시 발급되는 세션 쿠키(`credentials: 'include'`)
- 요청/응답: `application/json; charset=utf-8`
- 성공: HTTP 200 + `{ "ok": true, ... }`
- 실패: HTTP 4xx/5xx + `{ "ok": false, "error": "<code>", "message": "<사용자 노출 문구>" }`
- 사용자 노출 문구는 프론트에서 그대로 토스트로 출력합니다.

---

## 3. 엔드포인트

### 3.1 `GET /event/status`
이벤트 기간·미션·경품 구성. 페이지 진입 시 1회.

```json
{
  "ok": true,
  "eventId": "galaxytmas2",
  "title": "Merry T-mas",
  "period": { "start": "2026-12-01T00:00:00+09:00", "end": "2026-12-31T23:59:59+09:00" },
  "open": true,
  "missions": [
    { "id": "clover", "name": "네잎클로버 사이 숨은 선물 찾기", "goal": 3 },
    { "id": "photo",  "name": "2027년 나의 모습 만들기", "goal": 1 }
  ],
  "rewards": [
    { "id": "naverpay-1", "name": "네이버페이 포인트", "amount": 5000,  "condition": "미션 1 완료" },
    { "id": "naverpay-2", "name": "네이버페이 포인트", "amount": 10000, "condition": "미션 1 + 2 완료" }
  ]
}
```
- `open: false`이면 프론트에서 CTA를 비활성화하고 “이벤트 기간이 아닙니다” 토스트 처리(확장 포인트).

### 3.2 `POST /auth/pass` — PASS 본인인증
`[본인인증하고 참여하기]` → 참여자 정보 입력 팝업 제출 시 호출.

요청
```json
{ "name": "윤보한", "phone": "01071337287", "agreePrivacy": true, "agreeMarketing": true }
```
- `agreePrivacy`: 필수 약관(만 14세 이상 / 개인정보 수집·이용 / 동반인 정보 제공 / 위탁 안내) 전체 동의
- `agreeMarketing`: 선택 동의

응답
```json
{ "ok": true, "user": { "name": "윤보한", "phoneMasked": "010-****-7287", "ci": "PASS-CI-값", "marketing": true } }
```
실패 예
```json
{ "ok": false, "error": "phone", "message": "휴대폰 번호를 정확히 입력해 주세요." }
```
- `error.code`: `name` | `phone` | `agree` | `pass_fail` | `already_joined` | `not_target`
- PASS 인증은 서버에서 PASS(통신사) 연동 후 CI/DI를 저장하는 구조를 권장합니다.
- `already_joined`(동일 CI 1회 제한) 처리 시 프론트는 “이미 참여하신 이벤트입니다” 토스트 후 종료.

### 3.3 `GET /auth/session`
새로고침 시 로그인 유지 확인.
```json
{ "ok": true, "authed": true, "user": { "name": "윤보한", "phoneMasked": "010-****-7287", "ci": "..." } }
```

### 3.4 `GET /mission/clover` — 미션 1 진행 상태
```json
{ "ok": true, "found": [1,3], "total": 3, "completed": false }
```

### 3.5 `POST /mission/clover` — 미션 1 결과 저장
선물을 찾을 때마다(디바운스) 호출. 최종 완료 판정은 서버가 수행.

요청
```json
{ "found": [1,2,3] }
```
응답
```json
{ "ok": true, "completed": true, "progress": 3, "total": 3 }
```
- 서버는 “3개 모두 찾음”을 검증한 뒤 네이버페이 5,000원 기본 혜택 대상을 확정합니다.
- 프론트는 `completed: true` 수신 시 [선물을 모두 찾았어요!] 팝업을 띄웁니다.

### 3.6 `POST /mission/photo` — 미션 2 결과 저장
`[미션 완료하기]` 시 호출.

요청
```json
{ "optionId": 0, "resultId": 0 }
```
- `optionId`: 선택한 상황(0 여행 / 1 플렉스 / 2 반려동물)
- `resultId`: 포토 어시스트 결과 인덱스
- 실제 갤럭시 단말의 포토 어시스트 이미지를 서버에 업로드해야 하는 경우 `imageBase64` 필드를 추가로 정의해 주세요.

응답
```json
{ "ok": true, "completed": true, "photo": { "optionId": 0, "resultId": 0, "completed": true } }
```

### 3.7 `POST /draw/lucky` — 럭키 드로우 응모
미션 1(+2) 완료 후 응모 확정. 응모번호(entryId) 발급.

응답
```json
{
  "ok": true,
  "entryId": "TMXH60YM6QUI4",
  "round": 1,
  "naverPay": 10000,
  "notice": "럭키 드로우 당첨 고객님께는 입력하신 휴대폰 번호로 개별 문자(LMS)를 보내 드립니다."
}
```
실패 예: `{ "ok": false, "error": "mission1", "message": "미션 1을 먼저 완료해 주세요." }`

### 3.8 `POST /share/kakao` — 카카오톡 공유
실서비스는 Kakao JS SDK `Kakao.Share.sendDefault` 를 사용하며, 서버는 공유 로그만 적재하면 됩니다.
- 프론트 `TmasAPI.shareKakao()` 는 SDK 초기화(`Kakao.init(JS_KEY)`)가 안 되어 있으면 자동으로 링크 복사로 폴백합니다.
- 필요 값: `Kakao.init`용 JavaScript 키, OG 이미지 URL(720×720), 공유 랜딩 URL.

---

## 4. 남은 연동 작업 (백엔드 체크리스트)

1. PASS 본인인증 연동 및 CI/DI 저장, 1인 1회 제한
2. 이벤트 대상 검증(T 월드 매장 개통·단골 등록 데이터) — 미션 1 완료 시점 또는 추첨 시점
3. 추첨(1·2·3차) 로직과 당첨자 LMS 발송
4. 네이버페이 포인트 지급 배치
5. 카카오 JS 키 발급 및 도메인 등록(`skt-event.co.kr`, GitHub Pages 미리보기 도메인)
6. 접근성/보안: 개인정보 입력 필드 마스킹 로그, HTTPS 필수

## 5. 프론트 확장 포인트
- `TmasAPI.configure({ useMock: false, baseUrl })` 만 교체하면 실제 서버로 전환
- `api.js` 의 `ENDPOINTS` 객체에서 경로 수정 가능
- 이벤트 종료·대상자 아님 등 추가 분기는 `getEventStatus()` 응답 필드로 제어
