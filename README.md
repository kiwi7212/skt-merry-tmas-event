# SKT Merry T-mas — 이벤트 페이지 프로토타입

Figma 원본(`SKT-삼성_12월오프라인이벤트_261203`, 6차 시안)을 파싱해 **실제 동작하는 웹 프로토타입**으로 구현했습니다.
프론트엔드 비주얼·레이아웃·카피는 Figma 노드(좌표·폰트·색상·벡터 패스·이미지 해시)를 그대로 추출해 만들었고,
PASS 본인인증·응모 저장·카카오 공유처럼 외부 키가 필요한 부분만 `api.js` 모듈로 분리해 모의 응답으로 전체 플로우를 체험할 수 있습니다.

## 미리보기

- GitHub Pages: **https://kiwi7212.github.io/skt-merry-tmas-event/**
- 로컬: `python3 -m http.server 8000` 후 `http://localhost:8000/`

## 폴더 구조

```
index.html              # 랜딩 + 모든 오버레이(팝업/미션2) — Figma 좌표를 그대로 쓰는 단일 페이지
assets/
  css/app.css           # 공통 스타일·모션(빌드 산출물)
  js/api.js             # ★ 백엔드 연동 모듈 (mock ↔ real 전환)
  js/app.js             # 화면 상태·인터랙션
  img/                  # .fig 내장 이미지 39종 (webp 변환)
  fonts/                # NanumSquareNeo, 학교안심 엣지 (셀프호스팅)
API_SPEC.md             # 지윤석 본부장님 백엔드 연동 규격
build/                  # Figma 파서·생성기 (재빌드용)
  gen.py                # .fig → HTML/CSS 렌더러 (Kiwi 디코드, 벡터 패스, 클립, 그라디언트)
  build.py              # index.html 조립 + 마커(인터랙션 훅)
  app.css.tpl           # 스타일 원본
  template.html         # 페이지 템플릿
```

## 구현된 화면 / 기능

| 구분 | 내용 |
| --- | --- |
| 랜딩 | 히어로(Merry T-mas · 눈 내림) · 이벤트 안내(기간/대상/당첨발표) · 응모 미션 카드 · 경품 안내(기본 혜택·럭키 드로우 경품) · 미션 1(클로버) · 공유 · 유의사항 4종 아코디언 · 푸터 |
| 본인인증 팝업 | 이름/휴대폰 입력, 전체 동의 토글, 필수값 검증, PASS 모의 인증 |
| 미션 1 | 인증 완료 시 조명(빛) 페이드인 → 숨은 선물 3개 발견(글로우·링·스파클) → 진행 도트 0/3→3/3 → 완료 팝업 |
| 미션 2 | 상황 3종 선택 → 선택 사진 크게 보기(만들기) → 포토 어시스트 결과 → 미션 완료하기 |
| 응모 완료 | 럭키 드로우 응모번호 발급 + 완료 팝업 |
| 공유 | 카카오톡 공유(SDK 미연결 시 링크 복사 폴백) · 링크 복사 · 토스트 |
| 유의사항 | 4개 아코디언(화살표 회전, 하단 푸터 밀어내기) |

## 모션 (라이브 사이트 실측 + 크리스마스 연출)

- 팝업: `opacity .2s`, 패널 `transform+opacity .2s`
- 토스트: `opacity/transform .25s`
- 버튼: `filter .15s` (hover 밝게 / active 어둡게)
- 아코디언 화살표: `transform .2s`
- 미션1 조명·글로우: `opacity .6s ~ .7s ease-out`
- 캐릭터(사진) 전환: `opacity .35s`
- 섹션 등장: `IntersectionObserver` 1회 fade-up
- 히어로 한정 눈 내림: canvas, `pointer-events:none`, 화면 밖/탭 비활성 시 정지
- `prefers-reduced-motion: reduce` 에서 눈·스파클·전환 모두 최소화

## 재빌드

```bash
cd build
python3 gen.py          # .fig 이미지 → assets/img (webp)
python3 build.py        # index.html 생성
```

`gen.py`는 `../../skt-figma/{schema.raw,nodes.raw,images}` 를 읽습니다.
