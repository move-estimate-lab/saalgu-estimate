# 서버의 서비스 경계

모바일 화면의 예상 금액과 직원이 보는 접수 금액은 같은 요금 정책을 사용한다. 접수 시점의 계산 결과가 저장된 후에는 요금표가 바뀌어도 영수증과 직원 조회는 저장된 값을 읽는다.

| 요청 | 실행 위치 | 상태와 일관성 |
| --- | --- | --- |
| preview | [계산 어댑터](../move_estimate/quotes.py) → [워커](../worker.mjs) → [요금 규칙](../quote/) | 허용된 조건만 워커로 전달한다. DB를 쓰지 않는다. |
| submit | [접수](../move_estimate/requests.py) | 연락처·동의·사진 검증 → 기존 접수 조회 → 신규 건 요금 계산 → 짧은 트랜잭션으로 저장 → 저장된 행에서 영수증 생성 |
| correct-phone | 접수 | 접수 전체 ID와 수정 키로 확인하고 저장된 연락처와 인증 상태를 함께 갱신한다. |
| link / read / revoke | [공유](../move_estimate/sharing.py) | 공유 종류별 공개 필드, PIN, 조회 횟수 및 만료를 적용한다. 읽기도 소모·실패 횟수를 바꿀 수 있다. |
| staff / answer / status / review / remove | [직원 작업](../move_estimate/staff.py) | 직원 키 확인 후 요약·상세 조회, 상태와 통화 답변을 저장한다. 상담에서 바뀐 조건으로 같은 요금 엔진을 실행하고 신청 원문과 별도로 보관한다. |
| dial-issue / dial-current / dial-revoke | [상담번호](../move_estimate/handoff.py) | 동의하고 발급한 조건 사본을 30분 보관한다. 소유자는 번호와 만료 시각을 복구하거나 특정 버전을 폐기할 수 있다. |
| dial-read / dial-active | [직원 인증](../move_estimate/staff.py) → [상담번호 저장소](../move_estimate/repositories/handoff.py) | 직원만 조건과 서버 계산값을 조회한다. 열린 화면의 유효성 확인에는 내용이 다시 전달되지 않는다. |
| address-search | [주소 검색](../move_estimate/address_search.py) | [카카오 제공자](../move_estimate/providers/kakao_local.py), [응답 변환](../move_estimate/dto/address.py), [중복 제거](../move_estimate/services/address_search.py)를 조합한다. 프런트에는 키를 전달하지 않는다. |
| buildings | [건물 검색](../move_estimate/directory.py) | 주소 검색용 자료를 조회한다. 접수 DB와 독립적이다. |

[HTTP](../move_estimate/http.py)는 전송과 정적 파일을, [application](../move_estimate/application.py)은 요청 분기와 일반 DB 작업의 트랜잭션을, [storage](../move_estimate/storage.py)는 스키마·만료 정리를 담당한다.

## 계산과 접수 재시도

새 접수는 SQLite 연결을 닫은 다음 워커를 호출한다. 계산 실패 시 접수 행을 생성하지 않는다. 같은 ID가 동시에 들어오면 둘 다 계산할 수 있으며, 기본 키를 먼저 저장한 요청이 승자가 된다. 후속 응답은 저장된 행과 수정 키를 대조한다. 같은 키면 저장된 전화번호와 금액을 반환하고, 다른 유효 길이의 키면 접근을 거절한다. 키 없는 기존 클라이언트는 영수증 번호만 받는다. 만료된 요청은 재사용할 수 있다. [경쟁 상태 검사](../tests/concurrent-submit.py)

워커 한 개가 계산을 순차 처리하므로 계산끼리는 대기할 수 있다. 이 대기 동안 타 요청의 SQLite 쓰기는 진행된다. 여러 서버 인스턴스가 독립 DB를 사용하면 접수 ID의 유일성도 각 DB에 한정된다.

[견적 준비](../move_estimate/quotes.py)는 프리뷰·접수·상담번호·직원 수정의 공통 진입점이다. [계산 프로세스 연결](../move_estimate/providers/pricing_worker.py)이 프로세스 수명과 메시지 전송을 맡는다. 직원은 읽은 버전에 변경을 적용해 DB 쓰기 잠금 밖에서 재계산한다. [접수 저장소](../move_estimate/repositories/requests.py)가 저장 직전에 버전을 다시 확인한다. 충돌한 수정은 최신본을 덮지 않는다.

### 대화에서 보류한 조건과 비용 비교

- 이사 방식을 아직 묻지 않은 상태와 손님이 직접 결정을 미룬 상태를 구분한다. [방식 선택](../quote/selection.mjs)에서 사용자에게 제시한 조합으로 [비용](../quote/estimate.mjs)을 비교한다. 집 이사는 포장·반포장·일반, 용달은 차량만·함께 운반·추가 인력으로 나눈다. 공통 미반영 비용은 각 조합의 교집합이다. 보관 유무는 일정에서 정한다.
- [조건 정리](../quote/prepare.mjs)에서 동승 미정과 따로 이동을 구분하고, 품목이나 잔짐 답변이 들어오면 목록 전체 보류를 해제한다. `inventoryDeferred`는 상담·저장에 필요한 표현이며 단가 계산 입력에는 추가하지 않는다. 층수 해석과 지상 1층 판정은 [건물 조건](../quote/conditions.mjs)에 모았다.
- [상담번호 계약](../move_estimate/dto/handoff.py)과 브라우저가 같은 [허용 필드](../quote/estimate-fields.json)를 사용한다. 연락처 필드, 계정·동의 데이터, 첨부 사진, 좌표, 편집 중 입력과 기존 금액을 제외한다. 전달 대상에는 주소·호수와 자유 입력 메모가 포함되므로 개인정보가 포함될 수 있다.

### 장소별 작업과 보관 시간

- [품목 작업](../quote/item-work.mjs)에서 출발지의 분해와 도착지의 조립·설치를 따로 읽는다. `disassemble`과 `selfDisassembly`는 동시에 선택할 수 없다. `install`은 둘 중 어느 쪽과도 독립적이다. `disassemblyStatus`와 `installationStatus`에는 각각 `none` 또는 `unsure`를 담는다. 값이 없으면 응답하지 않은 상태다. 이전 기록의 `workStatus`는 해당 품목에 가능한 작업 전체에 적용한다.
- 보관을 맡기는 날은 `date`, 출발 희망 시간은 `pickupTime`이다. 받는 날은 기존 필드 `pickupDate`, 도착 희망 시간은 `deliveryTime`이다. 보관을 해제하면 도착 희망 시간은 현재 견적에서 빠진다. 당일 용달에는 출발 희망 시간이 남는다. 시간은 희망 사항으로 전달하며 요금은 날짜와 보관 조건으로 계산한다.
- [보관과 작업 계약 검사](../tests/storage-and-work.py)는 임시 접수 없이 조건 정리, 인계, 한쪽만 수정한 결과와 가격 입력을 검증한다.

### 동의한 상담번호의 수명

고객 브라우저가 생성한 소유 키는 서버에서 해시로 저장한다. 6자리 숫자는 직원 조회용이다. 재발급할 때 기존 버전을 확인하고 새 코드로 교체한다. 지연된 이전 폐기 요청은 새 번호를 삭제할 수 없다. 만료 여부는 각 조회 시 서버 시각으로 확인한다. 정기 정리 작업과 쓰기 요청에서 만료 행을 지운다. 직원 화면은 조회 후 버전만 주기적으로 확인하고 탭이 숨겨지면 내용을 닫는다.

과제에서는 한 서버와 단일 SQLite 파일, 직원 키 인증을 사용한다. 실제 서비스로 전환할 때는 직원 계정별 권한, 조회 감사, 조회 시도 제한 및 공유 저장소가 필요하다. 고객이 발급 브라우저의 데이터를 직접 지우면 기존 번호의 폐기 키도 사라지며 서버 만료 기한은 유지된다.

## 변경 순서

- 포장 범위·보관의 저장 표현은 [service-scope](../quote/service-scope.mjs)에서 해석하고 [selection](../quote/selection.mjs)에서 변경한다. 기존 초안과 영수증을 읽을 수 있어야 한다.
- 기존 형식의 조건은 [견적 필드](../quote/estimate-fields.json)에 선언하고 전달할 곳을 지정한다. 실제 비용에 영향을 주는 조건이라면 공통 계산과 검증 규칙을 추가한다. [확장 검사](../tests/condition-extension.py)는 임시 사본에서 항목을 추가한 뒤 JS와 Python 양쪽의 전달 범위를 대조한다.
- 프런트의 `@move-estimate-lab/quote-domain`은 `file:../backend`를 참조한다. 공개 진입점과 타입, 프런트 계약 검사, Python 입력 검증을 함께 바꾼다. 독립적으로 배포할 때에는 함께 검증한 양쪽 리비전을 짝지어 관리한다.

## 기능 안에서의 역할 분리

| 역할 | 구현과 책임 |
| --- | --- |
| 전송과 라우팅 | [http](../move_estimate/http.py)가 JSON과 HTTP 상태를, [application](../move_estimate/application.py)이 엔드포인트와 트랜잭션 경계를 맡는다. |
| 입력·출력 계약 | [접수 DTO](../move_estimate/dto/submission.py)는 ID, 연락처, 동의의 타입을 판독한다. [계산 입력](../move_estimate/dto/pricing.py)은 워커로 넘길 조건만 추리고, [직원 목록 DTO](../move_estimate/dto/staff.py)는 목록 응답을 조립한다. |
| 업무 규칙 | [접수·수정 정책](../move_estimate/services/intake.py), [직원 확인 항목](../move_estimate/services/review.py), [공유 범위](../move_estimate/services/sharing.py)는 DB 연결이나 HTTP 요청 없이 실행할 수 있다. |
| 유스케이스 | [접수](../move_estimate/requests.py), [직원](../move_estimate/staff.py), [공유](../move_estimate/sharing.py)가 검증·계산·저장·응답 순서를 소유한다. |
| 저장 | [접수 저장소](../move_estimate/repositories/requests.py)와 [공유 저장소](../move_estimate/repositories/links.py)가 SQL과 저장 형식을 맡는다. [storage](../move_estimate/storage.py)는 SQLite 연결, 스키마, 만료 정리를 소유한다. |

직원 목록·상세 조회는 유효 기간을 조회 조건에 넣고 읽기 연결만 사용한다. 목록용 SQL은 사진이나 메모 본문을 Python으로 불러오지 않는다. 상태 변경·삭제에서 기존 호출자는 목록 응답을 받고, 새 프런트는 `returnList: false`를 보내 승인 응답을 받은 뒤 화면에 필요한 목록을 한 번 조회한다. 접수 재계산은 쓰기 트랜잭션 밖에서 이루어진다. [역할·호환성 검사](../tests/role-contracts.py)


## 접수와 상담 수정의 조건 계약

`quote/estimate-record`의 `prepareEstimate`와 서버 워커는 같은 조건 정리 규칙을 실행한다. 포장 범위와 보관 여부에 따라 남길 항목, 출발·도착에 맞는 거리, 층수와 운반 방법, 도움 인원, 짐 메모를 결정한 뒤 가격을 계산한다. 고객 접수와 상담 리비전은 이 규칙이 반환한 조건을 저장한다. 워커에는 연락처나 사진, 세부 주소와 메모 원문을 전달하지 않는다. 비공개 필드의 존재 여부만으로 제거할 필드를 정하고, 원문은 서버가 보관한다.

클라이언트의 전체 수정본은 편집 가능한 DTO 필드만 교체한다. 이전 버전의 개별 답변이나 일괄 답변은 같은 주소 교체·층수 확인·운반 선택·일정 변경·서비스 선택 명령으로 변환한다. 새 주소와 층수를 함께 보내면 이전 건물 답변을 지운 뒤 새 층수를 적용한다. 신규 접수와 변경한 날짜는 서버의 한국 날짜부터 허용한다. 저장해 둔 날짜를 다시 읽거나 그대로 둔 수정과 과거 견적 미리보기에서는 과거 날짜를 유지한다. 통화 메모와 상태, 체크리스트는 직원 업무 데이터로 따로 관리한다. 최초 접수는 그대로 보존하고 리비전이 일치한 수정만 저장한다.

`python3 tests/condition-contracts.py`는 실제 임시 DB와 워커를 사용해 계산 금액, 고객·직원 조건 원문, 구형 명령 변환, 거절 조건, 명시적 운반 확인, 예전 수령 시간 보존을 검증한다.

### 조건이 전달되는 범위

[필드 계약](../quote/estimate-fields.json)에서 계획, 장소, 짐과 하위 구조에 각각 필드 형식과 사용처를 선언한다. `stop` 필드는 출발지와 도착지에 공통으로 적용한다. [브라우저 변환](../quote/record-projection.mjs)과 [서버 입력 목록](../move_estimate/contracts.py)은 이 선언을 읽는다. 서버는 받은 값을 [DTO](../move_estimate/dto/estimate.py)에서 다시 검사한다.

| 사용처 | 의미 |
| --- | --- |
| 빈 배열 | 전체 편집 가능한 견적에는 포함된다. 상담번호용 사본과 계산 입력에서는 빠진다. 연락처, 사진, 동의처럼 별도 허가가 필요한 데이터는 각자 전용 계약을 사용한다. |
| `preview` | 공개 미리보기와 서버 계산에 값이 필요한 조건이다. |
| `worker` | 서버가 보유한 조건 중 계산 워커에 추가로 허용하는 값이다. |
| `presence` | 요청한 시간·메모 등의 입력 유무를 전달한다. 원문은 워커에 넣지 않는다. |
| `dial` | 임시 상담번호를 위해 동의한 사본에 포함할 수 있다. 중첩된 항목도 [서버 측 사본 검사](../move_estimate/dto/handoff.py)를 거친다. |
| `spec` | 규격 답변이 바뀌었는지 비교할 때 쓰는 품목 속성이다. |
| `vehicle` | 단순 운송으로 바꿨을 때도 남기는 장소 속성이다. |

새 형식, 계산 또는 정규화 규칙은 관련 입력 판독과 정책을 추가해야 한다. [확장 검사](../tests/condition-extension.py)는 기존 문자열·불리언 형식, 카탈로그의 새 가구, 장비 요금표의 신규 항목을 임시 사본에 넣어 실행한다. 한쪽 주소만 바꿨을 때 그 장소에 딸린 조건만 지워지는지, 상담번호에 허용하지 않은 값이 들어오면 거절되는지도 검사한다.

### 장소별 선택 질문

[운반 후속 질문](../quote/stop-questions.mjs)은 출발지와 도착지의 질문 순서, 적용 조건, 응답 유효성, 다음 질문과 확인 필요 여부를 함께 판단한다. 예를 들어 용달은 상차·하차 도움을 앞에서 답할 수 있다. 이후 운반 방법을 보류해도 고객이 인원만 수정할 수 있다. 저장된 미정 답은 다음 질문으로 넘어가며, 해결되지 않은 구체적인 항목만 상담사에게 남는다.

1. [견적 필드](../quote/estimate-fields.json)의 `stop.text`에 대상 범위를, `stopChoices`에 선택지 값을 등록한다. 같은 이름을 [질문 규칙](../quote/stop-questions.mjs)에 등록한다. `applies`는 현재 견적과 장소를 받는다. `undecided`는 미정으로 기록할 값이다.
2. [확인 표시](../quote/review-fields.json)에 재확인이 필요한 근거를 지정한다. 답을 바꾼 해당 장소의 표시만 지워져야 한다.
3. 프런트 `src/entities/address/model/stop-prompts.ts`에 문구를 등록한다. 각 화면이 같은 조건을 다시 판정할 필요가 없다.

요금에 영향이 없는 답은 `preview`나 `worker`로 보낼 필요가 없다. 서버 DTO는 허용값을 검사하며, 구형 부분 수정에서는 [워커 입력](../move_estimate/dto/pricing.py)에 비공개 선택지의 키만 빈 값으로 남긴다. [서버 정리](../quote/prepare.mjs)는 운반 방식 등 허용된 근거로 유효성을 확인해 비활성 필드의 삭제를 요청한다. 규칙이 참조하는 근거가 워커에 제공되는지는 별도로 확인한다.

`node tests/stop-questions.mjs`와 `python3 tests/preview-boundaries.py`로 허용값, 미정, 미입력, 장소 간 독립성, 전달 범위를 확인한다. 새 단가나 새 입력 형식은 각각 별도 계산과 입력 판독 구현이 필요하다.

### 공통 입력과 동시 수정

- [경로별 실행 정책](../move_estimate/application.py)은 직원 권한과 읽기·쓰기 세션을 선택한다. 권한을 먼저 확인하고, 가격 계산 같은 긴 처리는 쓰기 잠금 밖에서 한다. [저장소](../move_estimate/storage.py)는 초기화, 읽기 전용 연결, 쓰기 실패 시 롤백과 만료 처리를 담당한다.
- [견적 필드](../quote/estimate-fields.json)와 [접수 필드](../quote/intake-fields.json)는 용도별로 나뉜다. [견적 변환](../quote/record-projection.mjs)과 [서버 입력 판독](../move_estimate/dto/estimate.py)은 중첩된 짐 목록과 잔짐 응답까지 허용 필드를 적용한다. [가격 입력](../quote/prepare.mjs)에서 이미 싼 수와 앞으로 쌀 수를 모두 알 때만 합한다. 수납공간 단위는 원문으로 보존한다.
- [건물 제약과 출처](../quote/building-access.mjs)를 운반 수단과 따로 보관한다. 이삿짐 운반 금지는 사다리차나 스카이차 요청을 뜻하지 않는다. 새 주소를 선택하면 변경한 출발지 또는 도착지의 건물 근거가 지워진다.
- [직원 조회](../move_estimate/repositories/requests.py)는 원본과 수정본을 한 시점에서 읽고, [직원 명령](../move_estimate/staff.py)은 상담 수정 버전 및 상태 전이의 `expectedStatus`를 확인한다. 동시에 수정한 경우 먼저 쓴 내용을 유지하고 충돌을 응답한다.
- [요청 경계 검사](../tests/application-boundaries.py), [직원 수정 충돌](../tests/consultation-concurrency.py), [조건 계약](../tests/condition-contracts.py)은 임시 저장소에서 검증한다.

### 정적 문서와 요청의 분리

[HTTP 처리](../move_estimate/http.py)는 첫 화면과 주소 검색 HTML에만 브라우저가 허용하는 gzip을 적용한다. 파일 버전별 압축 결과를 서버에 최대 두 개 보관한다. 새 빌드로 바뀌면 새 파일을 읽는다. 브라우저와 중간 캐시에 대한 `no-store` 정책을 유지하고 연락처·견적·직원 API 응답은 이 보관 대상에서 제외한다. [압축과 원문 대조](../tests/public-pages.py)는 같은 문서를 요청하는 별칭과 파일 교체도 검사한다.

### 견적·상담 계약 확장

| 변경 | 책임과 검증 |
| --- | --- |
| 예상 비용 종류 | 공통 요금 계산에서 `kind`를 부여하고 운반비는 `stop`을 함께 보낸다. 층수가 미정이어도 장비 기본료가 들어갈 수 있으므로 `pendingCarryStops`로 남은 비용을 표시한다. 기존 한글 금액 설명을 수정해도 계산 항목의 정체성은 바뀌지 않는다. |
| 금액 검증 | [금액 DTO](../move_estimate/dto/charges.py)가 계산 응답과 가족 공유용 사본을 같은 기준으로 읽는다. 내역 합계, 비교 범위의 두 끝, 확정액과 미정 비용의 양립 여부를 검사한다. 비용 종류가 없던 저장본은 이전 금액 합계를 유지한다. 공유용 사본은 출처를 증명하는 예약 자료로 사용할 수 없다. 확정 요금은 서버에서 재계산한다. |
| 상담 확인 표시 | [확인 항목과 영향 필드](../quote/review-fields.json)에 항목을 선언한다. [확인 상태](../move_estimate/services/review.py)는 변경한 답과 관련된 표시만 해제한다. 고유하게 식별되는 품목은 목록 위치가 바뀌어도 해당 표시를 이어간다. 품목 구분이 모호하면 다른 물건에 확인 표시를 넘기지 않는다. 예전 문구 기반 기록은 무효가 된 항목을 함께 내려준다. |
| 주소 대체 검색 | [입출력](../move_estimate/dto/address.py), [검색어·후보 정렬](../move_estimate/services/building_search.py), [색인 생성과 조회](../move_estimate/repositories/buildings.py)를 분리한다. 공개 자료의 색인은 재생성 가능하며 고객 신청 DB와 별개다. |
| 새 저장소 | SQLite 예외와 SQL은 저장 경계에서 처리한다. 예를 들어 상담번호 충돌은 [저장소](../move_estimate/repositories/handoff.py)가 교체 성공 여부로 반환한다. [발급 흐름](../move_estimate/handoff.py)은 소유권과 만료를 확인하고 충돌 시 다른 번호를 선택한다. |

별도 견적 품목의 상담 확인은 전체 짐 목록의 행 번호를 담은 `@handling/n`으로 기록한다. [확인 표시 유지 규칙](../move_estimate/services/review.py)은 이전 목록과 바뀐 목록의 행이 각각 하나로 특정되는 경우에만 새 위치로 옮긴다. 이전 `@separate/n`은 별도 견적 품목 중 몇 번째인지 기록했다. 그 표시는 목록이 처음 변경될 때 해제한다. [확인 상태 검사](../tests/review-state.py)는 다른 품목 수량 변경, 행 삭제, 위치 변경, 같은 품목의 중복과 이전 형식까지 점검한다.

[백엔드 의존성 검사](../tests/layer-boundaries.py)는 대상 패키지의 정적 import, 순환, 저장소 밖 SQL 실행과 드라이버 소유를 확인한다. 런타임 동적 import와 실제 DB 권한은 별도 검증 대상이다. [공통 패키지 검사](../tests/quote-package.mjs)는 npm의 로컬 파일 목록을 기반으로 프런트 공개 진입점이 읽히는지 확인한다. 서버 워커, `booking.mjs`, `validate.mjs`는 배포 목록에서 제외한다.

[요금 비교](../tests/compare-tariffs.mjs)는 기준 버전과 현재 버전의 요금 코드를 각각 불러와 방식 9개, 평수·경로 6개, 건물 조건 8개, 거리 6개, 날짜 5개, 짐 4개의 조합 51,840개를 검사한다. 금액과 미확정 비용 기준에 차이가 있으면 처음 두 사례를 출력하고 실패한다. 과거 자료와 일부만 채운 조건도 포함한다. 실제 대화에서 이 조합이 전부 만들어진다는 뜻은 아니다. 과제 단가의 적정성은 이 검사에서 알 수 없다.

숫자가 없는 층 표기 등은 조합 검사와 별도로 확인한다. 예를 들어 11~20평 포장이사, 출발지 옥탑, 계단 조건에서 이전에는 계단비가 음수로 산정됐다. [장소별 운반](../quote/carry.mjs)은 사다리차 같은 장비의 기본료와 층별 가산을 구분한다. 계단 이용 구간을 정수 층수로 계산할 수 없으면 계단비를 보류한다. 정수 층수의 기존 요율은 그대로 쓴다. [가격 경계 검사](../tests/preview-boundaries.py)에서 관련 조건을 확인할 수 있다.

[조건 대조 스크립트](../tests/compare-conditions.py)는 프런트의 합성 견적을 표준 입력으로 받는다. 서버 접수 명령을 실행하지 않고 사전 계산, 상담번호용 필드, 상담사에게 보일 정규화 조건을 대조한다. DB를 열거나 연락처를 외부에 보내지 않는다.
