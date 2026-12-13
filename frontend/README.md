# 이사 견적 웹

React 19, TypeScript, Vite로 만든 이사 견적과 상담 업무 화면이다. 집 크기·포장 범위·일정·두 장소의 운반 조건을 받아 예상 금액을 보여 준다. 용달은 출발지와 도착지를 먼저 받는다. 좁은 화면에서는 비용을 아래에 두고 PC에서는 대화나 견적 옆에 비용 내역을 둔다.

손님은 한 번에 한 질문에 답한다. 이전 답 옆에서 고치고 저장하거나 취소하면 읽던 위치로 돌아온다. 여러 품목·규격·수량과 사진은 ‘짐 추가’에서 한 번에 관리한다. 견적에서 확인할 항목을 누르면 알아보는 방법과 수정할 곳이 함께 보인다. 이 기기에 저장해 둔 견적을 나중에 다시 열어 보완하거나 바로 상담으로 넘어갈 수 있다. ‘새 견적’은 원본을 기기에 보관한 뒤 방식만 바꾸거나 처음부터 작성한다.

고객 진입점은 `/` 한 곳이다. 기존 `/?view=chat`, `/?view=form` 링크도 같은 대화를 연다. 이전 두 버전의 기록이 있으면 현재 탭과 최근 작성 시각 순으로 초안을 선택한다.

[운영 관찰과 설계 근거](docs/customer-journey.md)에서 처음 이사하는 손님과 기존 손님에게 어떤 변화가 필요한지, 각 경로에서 확인한 사실과 검증이 필요한 가설을 구분했다.

## 실행

Node.js 22.12 이상과 Python 3.12를 준비하고 이 저장소의 `frontend` 폴더에서 실행한다.

```sh
npm ci
npm run build
cd ../backend && python3 server.py
```

브라우저에서 http://127.0.0.1:48762 를 연다. UI 개발 중에는 백엔드를 실행한 채 프런트 폴더에서 `npm run dev`를 실행한다. Vite가 알려 주는 개발 주소에서 수정 내용을 볼 수 있고, API 요청은 백엔드로 전달된다.

전화 아이콘에서 공유에 동의하면 임시 서버에 30분간 유효한 상담번호를 발급한다. 같은 서버에 연결된 다른 브라우저의 `/?staff`에서 직원 인증 후 조회할 수 있다. 발급한 브라우저에서 번호를 폐기할 수 있다. 상담 신청 목록에는 추가되지 않는다.

[기능별 변경 기준](docs/change-boundaries.md)에서 운반 장비, 품목, 일정, 상담 확인과 기기 저장의 수정 위치를 찾을 수 있다. [서비스별 구조](docs/service-lines.md)에서 견적 작성부터 상담 인계·접수·직원 조회까지의 책임, 상태 소유자, 확장 기준을 확인할 수 있다.

## 소스 구조

| 위치 | 책임 |
| --- | --- |
| `src/app` | 첫 화면 선택, 탭 상태 조합, 브라우저 방문 복원, 본문·패널 명령 연결 |
| `src/features` | 주소, 이사 계획, 짐, 견적, 상담, 공유·저장, 접수 확인, 직원 조회별 화면과 동작 |
| `src/entities` | 대화·견적·저장·상담이 공유하는 주소, 짐, 일정, 방식, 견적 문서와 금액 표시 정책 및 조회 계약 |
| `src/shared` | 공통 버튼, 셀렉트, 아코디언, 패널 전환·스크롤, HTTP 전송 |
| `src/styles` | 전역 리셋·폰트와 공통 CSS 진입점 |
| `tests` | 도메인 단위 검사와 격리된 서버를 사용하는 브라우저 시나리오 |

각 화면은 ES 모듈로 필요한 기능을 가져온다. 상세주소와 층수는 `features/address/ui/AddressFields.tsx`, 연락처와 동의는 `features/contact/ui/ContactFields.tsx`, 짐 편집은 `features/inventory/ui/InventoryEditor.tsx`를 본문과 패널이 함께 사용한다. 전화 요청 패널은 연락처와 상담 요청을 보관한다. 이사 정보 확인을 누르면 작성 중인 견적서에서 같은 항목별 편집기를 사용하고 전화 요청으로 돌아온다. 하단 동작은 React 포털로 표시해 편집 중에도 원래 질문과 연결된다.

포장과 보관은 별개로 선택한다. 포장부터 고르면 같은 범위로 보관을 추가할 수 있고, 보관부터 시작하면 포장 범위를 한 번 고른다. 기본 운반 조건과 예상 비용은 같이 체크아웃한 백엔드의 요금 패키지와 입력 계약을 사용한다. 신청 금액은 서버가 재계산한다. 빌드 결과와 접수 데이터는 Git에 포함하지 않는다. [요금 패키지와 API](../backend)

## 검증

[혼합형 검증 범위](docs/hybrid-validation.md)에 사용자별 과업, 서버 대조와 상담사 편집 재현 명령을 정리했다.

`npm test`는 요금, 지역 검색, 상담 인계, 짐 편집 격리, 모델·API 의존 방향을 확인한다. `npm run build`는 전체 TypeScript 검사와 공통 UI의 엄격한 타입 검사를 실행한 뒤 배포용 HTML과 자산을 만든다. 화면은 TSX와 Tailwind로 작성한다. 버튼·선택·입력은 [공통 UI](src/shared/ui)에서 제공하며 기존 JS 컨트롤러도 ES 모듈로 사용한다.

[손님 상황별 검증](docs/customer-journey.md)은 견적을 열 수 있는지와 손님이 알고 있는 답까지 견적에 남는지를 따로 집계한다. 기본 모바일 세 크기에 태블릿과 PC를 더하려면 `SIZES=320x480,320x568,390x800,768x1024,1440x900`을 사용한다. 자동화에는 Chromium과 WebKit을 준비한다.

```sh
ORIGIN=http://127.0.0.1:48762 SHOTS="$(mktemp -d)" npm run test:flows -- customer-spectrum
ORIGIN=http://127.0.0.1:48762 SHOTS="$(mktemp -d)" BROWSER=webkit npm run test:flows -- customer-spectrum
```

기본 `npm run test:flows`와 `npm run test:flows -- --hybrid`는 같은 로컬 무제출 검사다. 이름으로 실행해도 기본 목록의 검사는 항상 `REVIEW_ONLY=1`을 사용한다. `resume-preparation`은 탭을 닫고 새 탭에서 조건을 보완한 뒤 원본과 새 저장본을 비교한다. `partial-inventory`는 규격 유지와 호환되지 않는 종류에서 뒤로 가기를 확인한다.

다음 명령으로 화면에 보이는 선택지만 사용하는 검증을 재현한다. `npx playwright install chromium webkit`으로 브라우저를 준비한다. 화면에 보이는 선택지로 진행하는 과업은 서버에 견적 미리보기만 요청한다. 별도 주소 검색 검사는 격리된 서버의 공개 건물 색인도 조회한다. `SHOTS`에는 합성 데이터로 재현한 화면과 동작 기록을 저장한다.

```sh
export ORIGIN=http://127.0.0.1:48762
export VERIFY_JOURNEYS=1
SHOTS="$(mktemp -d)" npm run test:flows -- visible-journeys
SHOTS="$(mktemp -d)" BROWSER=webkit npm run test:flows -- visible-journeys
# 작은 화면에서 견적 저장과 짐 추가가 하단 버튼에 가려지는지 확인한다.
SHOTS="$(mktemp -d)" WIDTHS=320 HEIGHT=480 npm run test:flows -- visible-journeys
SHOTS="$(mktemp -d)" WIDTHS=320 HEIGHT=480 BROWSER=webkit npm run test:flows -- visible-journeys
```

별도 임시 서버를 대상으로 `STAFF_KEY`에 해당 테스트 서버의 직원 키 **파일 경로**를 지정한 후 `npm run test:flows -- dial-handoff dial-return dial-comparison`을 실행한다. 임시 상담번호만 발급하고 폐기한다.

접수, 공유 발급, 인증이 포함된 별도 통합 검사는 격리된 빈 DB에서만 실행한다. 실행할 파일 이름을 명시하고 서버 주소와 테스트 직원 키 파일의 경로를 `ORIGIN`, `STAFF_KEY`로 지정한다. `BROWSER=webkit`으로 엔진을 전환한다.

[전체 화면 검사 재현](docs/service-lines.md#전체-화면-검사-재현)에 기본 회귀 검사와 사용자별 과업의 범위를 정리했다.
