# 기능을 추가할 때 고치는 곳

한 기능을 두 화면에서 쓸 때 같은 업무 판단을 두 번 구현해야 하는지부터 살핀다. 예를 들어 운반 장비 한 종류가 늘었다면, 고객과 상담사에게 보이는 선택지, 층별 요금, 서버의 허용 목록과 비용 설명에 같은 이름을 각각 넣어야 하는지가 기준이다.

## 변경 시나리오

| 변경하려는 내용 | 판단을 맡는 곳 | 화면과 연결할 때 확인할 것 |
| --- | --- | --- |
| 기존 형식의 가전·가구 또는 규격 추가 | 백엔드 `quote/catalog.json`의 카테고리, 품목, 작업 가능 여부 | [품목 분류·예시](../src/entities/inventory/model/catalog-display.ts)와 [규격 선택](../src/features/inventory/adapter/specification-options.js)은 공개 목록에서 읽는다. 대표 품목으로 먼저 보여주거나 자체 요금을 붙일 때만 해당 정책도 바꾼다. |
| 기존 층별 요금 규칙을 쓰는 장비 추가 | 백엔드 `quote/tariff.mjs`의 `equipment.base`. `carryMethods`와 `carryAtStop`이 선택지, 검증과 한 장소의 비용을 제공한다. | [운반 선택지](../src/entities/address/model/transport.js)와 [비용 기준](../src/features/quote/services/cost-disclosures.js)에 자동으로 반영된다. 전용 그림과 설명이 필요하면 표시 정보만 추가한다. 다른 요율이나 배차 제약이 필요하면 공통 정책도 변경한다. |
| 기존 형식의 장소·품목 조건 추가 | 백엔드 `quote/estimate-fields.json`에서 형식과 전달 범위를 설정한다. | 두 주소와 품목의 편집본, 비용 입력, 임시 상담번호가 같은 정의를 읽는다. 고객에게 질문하려면 입력과 답변 처리도 연결한다. 계산, 확인 표시의 해제 기준, 별도 동의가 필요한 경우 해당 규칙은 명시한다. |
| 운반 방식 다음에 장소별 선택 질문 추가 | 공통 견적 패키지의 `stopChoices`에서 순서·대상·답의 유효성·추가 확인 여부를 결정한다. | [질문 문구](../src/entities/address/model/stop-prompts.ts)를 등록하면 고객 대화와 이전 답 수정, 견적서, 상담사 수정, 저장본 비교가 연결된다. [실험 범위](#장소별-선택-질문)에서 추가할 계약을 확인한다. |
| 희망 시간·보관 기간이 필요한 조건 변경 | [일정 답변](../src/entities/schedule/model/requested-time.ts)의 `tripText.active`와 `next`, [용달에서 다음 질문 선택](../src/features/navigation/services/van-journey.js) | [대화 기록](../src/features/conversation/model/schedule-turns.ts), [현재 질문](../src/features/conversation/services/active-question.ts), 저장한 답에 적용된다. 미입력과 미정, 동승 거절을 구분한다. |
| 짐 담기·추가·작업·이전 답 수정에서 이어갈 위치 변경 | [짐 질문별 명령](../src/entities/inventory/model/turns.ts)과 [패널 세션](../src/app/inventory/panel-session.js) | 같은 [짐 편집기](../src/features/inventory/ui/InventoryEditor.tsx)를 사용한다. 고객의 [임시 목록](../src/features/inventory/model/editor.ts)과 [직원 상담 건](../src/features/staff/model/case-edits.ts)이 각자의 사진, 미리보기, 적용·취소 대상을 갖는다. |
| 탭 재개·이전 답 기록 | [현재 질문의 입력 위치](../src/features/draft/adapter/conversation-position.js)와 [기기용 사본](../src/features/draft/adapter/device-draft.js) | 방문 기록, 초안과 저장본은 같은 입력 필드 목록을 쓴다. [진행 상태 조립](../src/app/draft/progress.js)은 탭 새로고침 때 기존 입력을 복구하고 [최근 초안 저장소](../src/features/draft/recent-storage.js)는 내용이 그대로인 탭의 재기록을 건너뛴다. |
| 새 견적, 저장본 불러오기, 같은 조건의 사본 보존 | [전환 전 보존](../src/app/draft/archive.js)과 [같은 사본 판정](../src/features/draft/services/saved-plan-key.js) | [기기 저장과 구독](../src/features/draft/storage/plan-vault.js)은 데이터의 의미를 해석하지 않는다. [저장함 카드](../src/features/library/ui/SavedPlanCard.tsx)에만 방식 변경 시 되살아나는 차이를 표시한다. |
| 직원이 확인한 내용을 유지할 조건 변경 | 백엔드 `quote/review-fields.json`과 `move_estimate/services/review.py`가 편집 전후에 어떤 표시를 남길지 정한다. | [확인 행](../src/features/staff/adapter/review-checks.ts)은 제목이 같아도 서로 다른 품목으로 구분한다. [저장 순서](../src/features/staff/hooks/useCaseChecks.ts)와 [요청](../src/features/staff/query/requests.ts)은 분리한다. |
| 상담·예약 진입과 재개 조건 변경 | [진입 목적과 금액](../src/entities/estimate/model/review-contact.ts), [기존 저장값 해석](../src/entities/estimate/adapter/review-contact.ts), [다음 동작](../src/features/contact/services/contact-action.ts) | 예약을 선택한 시점의 고정액과 다시 계산한 금액을 비교한다. 다르면 연락처를 제출하기 전에 견적으로 돌아간다. |

## 공통 코드와 화면 이동

- [공통 패널](../src/shared/ui/PanelFrame.tsx)은 제목·스크롤 영역·하단 버튼의 배치를 맡는다. 도구가 `ToolBody`와 `Footer`를 형제로 조합한다. 짐 편집기를 Context로 감싸더라도 푸터는 같은 자리에 남는다. 공통 패널은 품목, 날짜, 보관 조건을 해석하지 않는다.
- [현재 대화 조립](../src/app/navigation/current-conversation.ts)이 현재 위치, 경로와 편집 대상을 읽는다. 어떤 질문인지 판정한 결과를 화면, 진행 상태, 저장과 복귀에서 쓴다. 집 전체와 용달의 경로가 달라지는 독립 단계를 넣을 때는 [대화 단계](../src/features/navigation/model/stages.ts)와 [완료 조건](../src/features/navigation/services/question-completion.ts), 해당 질문의 렌더링과 답변 명령을 함께 검토한다. 저장된 단계 ID는 기존 초안에서 다시 읽을 수 있어야 한다.
- [상담사 화면 연결](../src/app/staff-session.ts)은 주소 검색 등 현재 문서에서 열린 도구를 해당 세션으로 연결한다. 패널을 닫거나 다른 상담 건으로 바꾸면 이전 요청이 새 건을 수정하지 않아야 한다. 현재 한 문서에는 활성 견적 하나가 있다. 한 문서에 둘을 동시에 편집하려면 도구 대상과 포커스, 방문 기록도 편집기별로 분리해야 한다.

## 장소별 선택 질문

실제 사본에 ‘이삿날 엘리베이터를 미리 예약해야 하나요?’를 추가했다. 두 장소에서 별도로 답하고, 운반을 맡긴 장소에서 엘리베이터를 골랐을 때만 묻는다. 미정은 유효한 답이다. 가격이 같아도 저장본에서 예약 필요 여부를 비교할 수 있다. 메인 화면에서는 이 질문을 묻지 않는다.

| 변경할 파일 | 한 번 정할 내용 |
| --- | --- |
| `backend/quote/estimate-fields.json` | `stop.text`에 전달 범위, `stopChoices`에 허용값과 질문 순서를 선언한다. 출발지와 도착지 키는 자동으로 생긴다. |
| `backend/quote/stop-questions.mjs` | 질문할 조건과 미정 값을 정의한다. 지금 물을 수 있는 조건과 이미 받은 답을 보완할 조건이 다르면 여기서 구분한다. |
| `backend/quote/review-fields.json` | 직원이 확인한 표시를 해제할 근거 필드에 해당 답과 건물 조건을 연결한다. |
| [장소별 문구](../src/entities/address/model/stop-prompts.ts) | 제목, 질문 문장, 선택지, 짧은 답과 필요한 경우에만 확인 방법을 등록한다. 저장 키는 문구를 바꿔도 유지한다. |

[질문 순서](../src/features/address/page-actions.tsx)는 이미 답한 항목을 건너뛴다. [대화 기록](../src/features/conversation/model/stop-turns.ts)과 [이전 답 편집](../src/features/conversation/model/answer-sheet.ts)이 같은 질문을 찾는다. [선택지](../src/features/address/ui/StopChoiceOptions.tsx)와 [입력 처리](../src/features/address/hooks/useStopAnswers.ts)는 고객과 상담사가 공유한다. 고객은 현재 질문으로 돌아오고, 직원은 고객 원본을 보존한 채 상담 후 수정본을 저장한다. 직원이 상담 전 탭에서 이전 질문을 열 때는 최신 답에도 그 질문이 유효한지 확인한다.

미입력, 미정, 명시적인 ‘없음’을 구분해 [고객이 확인할 항목](../src/features/consultation/services/customer-questions.ts)과 [직원이 확인할 항목](../src/features/staff/services/follow-up-checklist.js)을 만든다. 새 주소로 바꾸면 해당 주소에 종속된 답이 사라진다. 용달에서 두 장소를 한 번에 답한 인원은 장소가 바뀌어도 보존할 수 있다.

이 경로는 운반 방식과 메모 사이에서 받는 장소별 단일 선택에 적용한다. 다중 선택, 사진이나 날짜처럼 새로운 입력 방식, 가격 정책 또는 새로운 독립 단계가 필요할 때는 각각 편집기, 공통 계산, 이동·완료 조건을 설계해야 한다. [공통 계약 검사](../tests/stop-prompts.test.ts)는 질문별 선택지와 수정 연결을 검사한다. [용달 보완 검사](../tests/van-help-review.cjs)는 운반 방법이 미정인 경우에도 한쪽 인원만 수정하고 재방문할 수 있는지 확인한다.

## 구조가 동작에 미친 영향

| 변경 전 재현 | 변경 결과와 검사 |
| --- | --- |
| 용달 견적에서 픽업 시간만 바꾸면 이미 답한 동승 여부가 다시 나왔다. | [시간 수정 후 복귀](../tests/van-trip-return.cjs)에서 답이 남아 있으면 견적으로 돌아온다. |
| 숫자가 없는 옥탑·지층·단층을 계단으로 옮길 때 음수 추가비가 붙었다. | 정수 층이 확인되지 않은 계단은 확인 대상으로 남긴다. 장비는 계산할 수 있는 기본료와 추가 확인분을 구분한다. [층과 운반](../tests/stop-floor-command.test.ts) · [층수 입력](../tests/floor-choices.cjs) |
| 한 탭에서 희망 시간을 작성 중일 때 다른 탭에서 새 견적을 시작하면 최근 기록이 비었다. | [두 탭 전환](../tests/van-trip-return.cjs)에서 두 번째 탭에 팝업이 열린 경우와 새로고침한 경우를 각각 실행한다. 세 번째 탭에서 미전송 시간, 짐, 동승 여부를 확인한다. |
| 반포장 견적과 금액이 같으면 포장으로 바꿀 때 복원할 수량이 다른 저장본도 합쳐질 수 있었다. | [기기 보존 기준](../tests/draft-ownership.test.ts)과 [저장함 재방문](../tests/saved-variants.cjs)으로 4박스와 9박스 보존, 가격 비교 제외, 첫 사본 복귀를 확인한다. 빈 목록 자체는 짐 없음·미정·미입력을 판단하는 근거로 쓰지 않는다. |
| 다른 짐을 수정하면 상담사가 확인한 별도 견적 표시까지 사라졌다. | [직원 확인 상태](../tests/staff-handling.cjs)에서 다른 짐의 수량·순서만 바뀌면 확인 상태를 유지하고, 해당 짐을 바꾸면 해제한다. 같은 짐이 중복되어 식별이 모호하거나 이전 형식의 순번만 남은 경우에는 잘못된 품목으로 표시가 넘어가지 않도록 목록 변경 시 해제한다. |
| 한 항목을 저장하는 동안 누른 다른 항목이 반영되지 않았다. | [연속 확인](../tests/staff-rapid-checks.cjs)에서 탭 순서를 유지하고 실패한 항목만 되돌린 뒤 재시도한다. |
| 설치를 보던 중 새로고침하면 다른 짐의 선택지로 포커스가 갔다. | [작업 위치](../tests/work-landing.cjs)에서 도착지에 남긴 실제 선택 행, 포커스와 스크롤을 확인한다. |

### 현재 지원 범위

주소가 바뀌어 층수나 운반 근거가 사라져도 사용자가 쓰던 다른 장소의 메모와 이미 확인한 견적은 복구한다. [방문 위치 판단](../src/features/draft/services/resume-question.js)과 [실제 진행 조건](../src/features/navigation/services/advance-question.js)을 구분한다. 견적서에는 확인할 조건이 남고, 자동 보관은 동일한 저장본의 시각과 순서를 바꾸지 않는다.

기기에서 바로 이어 쓰는 최근 초안은 하나다. 여러 탭에서 다른 견적을 실제로 입력하면 마지막 입력이 우선한다. 탭마다 명시적으로 저장한 사본은 독립적이다. 이 구조는 서로 다른 기기의 실시간 공동 편집이나 동시 쓰기의 원자적 병합을 제공하지 않는다. 기기 저장함, 다른 사람과 조건을 비교하는 사본, 상담번호와 전체 접수의 데이터 범위를 구별한다.

서버의 부분 수정용 어댑터 `move_estimate/dto/consultation.py`는 구형 클라이언트가 보낼 수 있는 필드를 제한한다. 새 계약에 필드를 추가해도 구형 수정 명령에서는 자동으로 허용하지 않는다. 상담사가 확인한 표시를 해제해야 하는 필드는 금액 계산에 필요한 필드와 다를 수 있으므로 별도 계약에 둔다.

## 확장 실험 재현

백엔드 디렉터리에서 `python3 tests/condition-extension.py`를 실행한다. 임시 사본에 진열장 두 규격, 장비 기본료, 장소별 출입 시간과 미공유 메모, 짐 보호 여부를 넣는다. 알려지지 않은 장비는 거절하고 새로 등록한 장비는 허용하는지, 한쪽 주소만 바꿀 때 다른 쪽 정보가 남는지, 미리보기와 상담번호에 허용된 필드만 포함되는지 검사한다. 실행이 끝나면 임시 사본을 지운다.

브라우저에서는 별도 사본을 빌드해 고객과 직원 양쪽에서 새 장비 선택, 분해·조립, 견적과 수정본을 확인했다. 첫 실행에서는 선택과 계산은 됐으나 장비 그림과 비용 설명이 빠졌다. 기본 그림을 제공하고 설명이 같은 요금표를 읽도록 수정했다. 시험용 요금과 품목은 실제 빌드에 포함하지 않는다.

[사용자별 검증 범위와 재현 명령](hybrid-validation.md) · [서비스별 진입점](service-lines.md)
