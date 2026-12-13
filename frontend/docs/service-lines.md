# 이사 견적 서비스 구조

손님이 입력한 조건이 예상 금액, 상담 신청, 직원 화면으로 어떻게 이어지는지를 기준으로 코드를 나눈다. 프런트는 브라우저의 질문과 편집 상태를 소유한다. 서버는 접수된 건과 최종 금액을 소유한다. 요금 규칙은 백엔드 저장소에서 관리하고 두 실행 환경이 같은 커밋을 사용한다.

## 서비스별 진입점과 책임

| 서비스 | 입력 → 결과 | 변경할 위치 |
| --- | --- | --- |
| 포장·운반·보관 선택 | 집 크기, 포장 범위, 보관 여부 → 필요한 질문과 완료 조건 | [이사 조건](../src/entities/plan/model/conditions.js), [보관 일정](../src/entities/schedule/services/storage.js), [공통 선택 규칙](../../backend/quote/selection.mjs) |
| 주소와 건물 조건 | 두 장소의 주소·층·이전 건물 기록 → 운반 선택지와 확인할 조건 | [주소·기록](../src/entities/address/model/place.js), [운반 선택지](../src/entities/address/model/transport-options.js), [본문·상담 공용 입력](../src/features/address/ui/AddressFields.tsx) |
| 일정과 용달 경로 | 날짜, 출발·도착 상태 → 다음 질문 또는 이전 방문 지점 | [날짜 판정](../src/entities/schedule/model/dates.js), [용달 단계 전환](../src/features/navigation/van-navigation.js), [경로 진행](../src/app/plan/van-flow.js) |
| 짐과 사진 | 품목·종류·규격·수량 → 작성 중인 견적의 짐 목록 | [품목 병합](../src/features/inventory/model/items.js), [편집 시작·반영](../src/features/inventory/model/editor.ts), [공용 편집 화면](../src/features/inventory/ui/InventoryEditor.tsx), [사진 인식](../src/features/inventory/vision.js) |
| 금액과 비교 | 계산에 필요한 조건 → 즉시 예상액, 서버 프리뷰, 항목별 내역 | [요청 수명·캐시](../src/entities/quote/preview.ts), [전송](../src/entities/quote/api/preview.ts)과 [응답 검증](../src/entities/quote/adapter/preview.ts), [대기·재시도 표시](../src/features/quote/ui/preview-status.tsx) |
| 견적 저장·복원 | 작성 중인 견적과 질문 위치 → 같은 탭 복귀, 최근 견적, 저장 목록 | [편집 중인 견적](../src/features/estimate/model/draft.js), [세션 조합](../src/app/save-session.js), [탭 저장](../src/features/draft/session-storage.js), [최근 견적·저장 목록](../src/features/draft/plan-library.js) |
| 상담과 전화 | 기준 견적과 상담 중 수정한 조건 → 변경 충돌, 상담 요약, 전화 인계 | [초안 병합](../src/features/consultation/consultation-draft.js), [인계 요약](../src/features/consultation/brief.js), [미확인 항목](../src/entities/estimate/services/follow-up.ts), [전화 인계](../src/features/consultation/handoff.js) |
| 접수·영수증 | 선택한 초안, 연락처, 동의 → 저장된 접수 번호와 서버 금액 | [접수 데이터 변환](../src/features/consultation/adapter/submission.js), [접수 진행](../src/features/consultation/submit.js), [영수증 연락처 정정](../src/features/receipt/api/phone.ts) |
| 공유·직원 조회 | PIN과 공유 링크 또는 직원 키 → 공유 범위의 견적, 접수 목록, 상세, 확인 항목 | [공유 API](../src/features/library/api/share.ts), [직원 API](../src/features/staff/api/requests.ts), [상세 화면](../src/features/review/ui/EstimateCard.tsx), [서버 권한과 저장 경계](../../backend/docs/service-lines.md) |

## 한 요청이 지나가는 경로

1. 손님이 질문에 답하면 해당 기능의 컨트롤러가 현재 편집 대상을 정한다. 주소·운반·포장 같은 규칙에는 대상 데이터를 인자로 넘긴다. 날짜를 수정하면 양쪽 장소에서 다시 확인할 운반 조건도 갱신한다.
2. 화면에서 금액이 필요하면 현재 조건으로 먼저 예상액을 표시한다. 프리뷰는 본문·짐·상담별로 마지막 관찰 조건을 기억하고, 같은 조건의 진행 중인 요청은 공유한다. 먼저 보낸 응답이 늦게 도착해도 현재 조건이 바뀐 화면은 갱신하지 않는다.
3. 상담 신청 시 접수 어댑터가 견적을 복제해 미완성 편집 데이터와 적용되지 않는 조건을 정리한다. 접수 흐름에서 동의한 사진과 미확인 항목을 추가한다. 서버가 허용된 입력만 요금 워커에 넘겨 재계산하고, 접수 행에 실제 사용한 금액을 저장한다.
4. 같은 작성 세션에서 같은 내용으로 재시도하면 같은 접수 ID와 수정 키를 쓴다. 이전 버전이 본문 서명 없이 저장한 재시도 키는 첫 재시도에 유지해 기존 접수의 중복 생성을 방지한다. 전송 후 다른 질문이나 견적으로 이동했다면 늦게 받은 결과는 현재 입력을 유지한 채 알려 준다. 직원과 손님이 보는 접수 금액은 저장된 값이다. 직원이 확인한 항목은 신청 원문과 별도로 기록한다.

## 본문과 패널에서 무엇이 저장되는가

| 동작 | 편집 대상 | 적용 시점 |
| --- | --- | --- |
| 일반 질문에 답함 | 현재 견적 | 입력 동작에서 반영하고 작성 위치를 저장한다. |
| 이전 답변 수정 | 기존 견적의 복사본 | 저장하면 호출 지점의 견적에 반영한다. 일정 수정 중 방식만 바꾸면 바깥쪽 편집본에 반영돼 일정 수정 전체를 취소할 수 있다. |
| 용달 본문에서 짐 편집 | 현재 견적의 짐 목록 | 바로 반영한다. 본문의 편집 중인 값을 공용 짐 화면에 전달한다. |
| 짐 패널에서 편집 | 패널을 열 때 복제한 목록과 메모 | 추가 질문까지 답한 뒤 최종 적용을 누르면 활성 견적에 즉시 저장한다. 패널을 닫고 포커스를 돌려주는 처리는 그 뒤에 실행한다. 취소하면 호출자의 값으로 다시 열린다. |
| 전화 요청에서 이사 정보 확인 | 작성 중인 견적과 별도 연락처 초안 | 견적서의 항목별 편집기를 사용한다. 전화 요청으로 돌아오면 수정한 견적과 입력하던 연락처를 함께 사용한다. |
| 상담 초안을 다시 열기 | 원래 기준, 상담 초안, 현재 견적 | 필드 묶음별로 비교한다. 양쪽에서 다르게 수정한 묶음은 선택을 요청한다. |

뒤로 가기는 방문 ID와 상위 방문 ID를 따른다. [방문 위치 캡처](../src/app/capture-page.js)는 질문·스크롤·펼친 항목을 수집하고, [브라우저 탐색](../src/app/page-history.js)은 복원과 포커스를 담당한다. 예전 탭의 저장 키와 데이터 필드명은 계속 읽는다.

‘새 견적’에서 선택을 확정할 때 [저장함](../src/features/draft/plan-library.js)에 원본을 먼저 쓴다. 저장할 공간이 없으면 진행하지 않는다. 처음부터 작성하거나 집 전체와 용달 사이를 이동할 때 [견적 방문 이력](../src/features/navigation/model/estimate-history.ts)이 경로 경계에 비활성 초안을 한 번 보관한다. 일반 질문을 오갈 때는 같은 초안을 쓴다. 방문 ID로 원래 경로에 복귀하고 사진은 해당 탭의 메모리에서만 복원한다.

## 확장할 때 지킬 경계

- **서비스 옵션 추가** — 저장 표현과 계산 의미는 공통 요금 패키지에 넣는다. 기존 기록의 `type=보관이사`는 `hasStorage`와 `readSelection`이 해석한다. 포장 범위는 방식 단계에서 정하고, 일정 단계에서 당일 운송 또는 보관 후 운송을 고른다. 보관 시작일과 받는 날, 대략적인 기간은 같은 일정에 속한다. 보관 여부를 바꿔도 앞서 선택한 작업 범위는 유지한다. 프런트는 같은 상위 폴더의 백엔드 패키지를 참조한다. 두 저장소를 배포할 때 같은 입력 계약과 요금 정책을 함께 검증한다.
- **운반 후속 질문** — [장소별 선택 질문](change-boundaries.md#장소별-선택-질문)에서 필드 계약과 공통 편집기를 확인한다. 상담사도 같은 답을 읽고 수정한다. 견적 항목을 직접 선택하면 해당 질문만 열리고, 운반 수정에서는 관련 조건을 함께 조정한다.
- **본문 또는 패널 추가** — 두 화면에서 같은 질문을 쓰면 같은 표현 컴포넌트와 입력 규칙을 사용한다. 호출자가 편집 대상과 적용·취소의 범위를 정한다. 짐 편집은 [입력 모델](../src/features/inventory/model/editor-view.ts)과 [회귀 검사](../tests/inventory-draft.test.ts)를 참고한다.
- **서버 기능 추가** — HTTP 계약은 해당 기능의 `api`에 둔다. 여러 화면의 캐시·재시도가 필요하면 프리뷰처럼 요청 수명을 별도로 소유한다. 순수 정책이나 DTO 변환에서 API를 호출하지 않는다. [의존성 검사](../tests/service-boundaries.test.ts)는 모델·어댑터가 간접적으로 화면이나 전송 계층을 가져오는 경우도 검사한다.
- **배포 단위 판단** — 현재 배포는 정적 화면과 Python 서버이며 요금 워커는 서버 내부 프로세스다. 직원 화면과 요금표를 바꾸는 주기가 다르다는 이유만으로 별도 네트워크 서비스를 추가할 필요는 없다. 예를 들어 계산 대기 시간이 실제 병목이 되면, 접수 ID의 유일성과 저장된 금액 계약을 유지하면서 워커 동시성을 독립적으로 조정할 수 있다.

### 대화·직원 화면의 공통 경계

- [확인 항목](../src/entities/estimate/services/follow-up.ts)은 고객의 미입력·보류·상담 판단을 구분한다. [고객 보완](../src/features/consultation/services/customer-questions.ts)은 질문과 바로 가기를 묶고, [직원 확인 상태](../src/features/staff/services/review-state.ts)는 같은 항목의 키와 이전 문구를 처리한다. [표시 순서](../src/features/staff/adapter/review-checks.ts)는 체크에 따라 버튼을 이동시키지 않는다. 직원 확인은 고객 답을 대신 채우지 않는다.
- [직원 응답](../src/features/staff/adapter/responses.ts)은 목록과 상세의 공개 필드만 읽는다. [상담 전후](../src/features/staff/adapter/consultation.ts)는 최초 신청과 현재 조건을 별도로 복원한다. 연락처, 통화 메모, 사진과 가격 스냅샷은 편집 조건에 섞지 않는다. 원본을 보는 중에도 확인 목록의 기준은 최신 상담본이다.
- [비용 항목](../src/entities/quote/adapter/charge.ts)은 종류와 출발·도착 구분값으로 식별한다. 문구로 판단하는 호환 경로는 예전 견적에 한정한다. [서버 예상액 캐시](../src/entities/quote/query/preview.ts)는 한국 날짜와 계산 조건이 같을 때만 재사용한다. 탭으로 돌아왔을 때 날짜가 바뀌었거나 오프라인에서 연결이 복구되면 다시 조회한다. 미선택 옵션의 [비교액](../src/entities/quote/model/alternatives.js)은 해당 후보로 계산한다.
- [일반 포커스](../src/shared/browser/focus.ts)는 스크롤 위치를 보존한다. [화면 이동](../src/features/navigation/controller/focus.ts)은 대화 기록과 가시 영역을 바탕으로 이동 여부를 판단한다. 패널의 포커스는 뒤쪽 페이지를 스크롤하지 않는다. 분해·설치 패널을 떠날 때는 [작업 위치](../src/features/inventory/controller/work-position.ts)에 행 번호, 위쪽 여백과 도착지 열람 상태만 기록한다. 임시 선택값은 기존 짐 초안이 소유한다.
- [기능 공개 경계](../scripts/feature-surface.mjs)는 기능 간 직접 재사용하는 UI와 계약, 공개 진입점을 제한한다. [공통 요금 패키지 경계](../scripts/quote-surface.mjs)는 로컬 심볼릭 링크로 서버 전용 파일을 가져오는 경로를 검사한다. 자동 검사 범위는 정적으로 해석 가능한 경로와 일부 호출 형태다. 동적 문자열, 실행 시 상태 공유와 실제 사용자 행동은 별도로 점검한다.

## 대화와 공통 편집기

- [초안 선택](../src/features/draft/storage-slot.ts)은 기존 방문 이력과 이 탭의 작성 정보, 최근 저장 시각 순서로 기존 초안을 찾는다. 기존 링크와 이전 저장 키도 같은 대화 화면으로 이어진다. 새 탭에서 다른 견적을 진행한 뒤 이전 탭을 닫아도 새 작업을 덮어쓰지 않는다.
- [질문과 응답](../src/features/conversation/model/thread.ts)은 현재 경로에서 유효한 답을 순서대로 꺼낸다. [표시 모델](../src/features/conversation/adapter/question-view.ts)은 기본 포함 조건을 별도의 사용자 답으로 만들지 않고, 용달에서 두 주소·호수를 함께 보일 때 이전 주소를 중복 표시하지 않는다. [대화 조합](../src/app/chat-estimate.tsx)은 질문 종류에 맞는 입력과 공통 선택기를 연결한다.
- [편집 방문](../src/app/page-history.js)과 [작성 중 입력](../src/app/chat-draft.ts)은 취소와 저장 모두에서 돌아갈 질문을 보존한다. [질문 복귀](../src/features/conversation/return-to-question.ts)는 초점과 글자 위치를, [대화 위치](../src/features/navigation/controller/chat-position.ts)는 고정 헤더와 하단 버튼 사이에 보일 대화 범위를 관리한다. 경로가 바뀌면 유효한 질문부터 다시 계산한다.
- [짐 답변](../src/entities/inventory/model/packing-check.ts)은 빈 목록, 의도적 보류, 큰 짐 없음, 잔짐 0개를 구분한다. 사용자가 보류를 누른 경우에만 `inventoryDeferred`를 기록하고 품목이나 구체적인 짐 답을 등록하면 해제한다. 수량 0은 잔짐 없음으로 저장한다. 동승도 희망·따로 이동·미정을 구분한다. 상담용 조건과 내보내는 문서는 공통 견적 계약에서 읽는다.
- [가격 비교](../src/features/review/services/assumptions.js)는 서버에서 돌려준 대안의 공통 미반영 사항을 표시한다. 각 금액을 고를 때와 비교 후보를 계산할 때 요금 패키지의 `applyRateScope`가 같은 조건을 적용한다. [짐 편집 복귀](../src/app/inventory/page-return.js)는 금액이 원래 보였을 때만 위쪽 문맥을 함께 복원한다.

### 짐과 확인할 항목의 소유자

- [품목 선택](../src/features/inventory/inventory-steps.js)은 입력한 규격이 새 종류의 실제 선택지에 있으면 그 조합을 적용한다. 호환되지 않으면 규격을 새로 고르거나 종류로 돌아갈 수 있다. 개별 편집기가 아니라 [공통 반영 경로](../src/features/inventory/controller/commit-choice.ts)가 수량과 미정 상태를 함께 반영한다.
- [분해·설치](../src/entities/inventory/model/handling.ts)는 선택한 품목 중 작업이 가능하고 확인이 필요한 품목만 추린다. [잔짐 단위](../src/entities/inventory/model/loose-items.ts)는 이미 포장한 박스와 남은 물량을 보존한다. 실제 수량 0, 아직 모름, 수납공간으로 확인한 물량을 구별한다.
- [확인 기준](../src/entities/estimate/services/follow-up.ts)에서 유효한 미입력·미정·추가 확인 대상을 다시 계산한다. [고객 안내](../src/features/consultation/preparation.ts)는 직접 보완할 수 있는 항목에 우선순위와 편집 명령을 붙인다. 건물에서 확인한 제약과 고객이 원하는 운반 방식은 [별도 정보](../src/entities/address/model/lift-access.ts)다. [상담사 확인표](../src/features/staff/services/follow-up-checklist.js)는 작성된 메모와 확인 완료 상태를 반영한다.
- [브라우저 방문 복원](../src/app/restore-history.js) 시 연락처 화면에서 견적으로 돌아간 사실은 탭 종료 전에 기록한다. [기기용 사본](../src/features/draft/adapter/device-draft.js), [접수 전송](../src/features/consultation/adapter/intake.js), 상담번호는 포함하는 필드와 수명이 다르다. 상담번호는 발급 당시의 사본이며 기기 저장본을 바꿔도 자동 갱신되지 않는다.

### 작업 선택과 일정

- [작업 편집기](../src/features/inventory/ui/InventoryWork.tsx)는 고객과 직원이 함께 쓴다. 요금 패키지의 `itemWork`가 품목별로 가능한 작업, 기존 답과 비용 확인 대상을 구분한다. [작업 문답](../src/entities/inventory/model/handling.ts)은 처음엔 미응답 품목만 고른다. 완료한 질문을 다시 열면 답한 품목도 수정할 수 있다. 패널에서 항목을 누르는 동안에는 원래 견적을 기준으로 목록을 유지한다.
- [보관 시간](../src/entities/schedule/model/requested-time.ts)은 빈 문자열을 명시적 보류로 취급한다. 아직 답하지 않은 시간은 값이 없다. [일정 편집기](../src/features/plan/ui/ScheduleEditor.tsx)와 대화가 같은 시간 필드를 사용한다. 전달값과 가격 입력의 차이는 [인계 검사](../tests/work-and-storage.test.ts)에서 확인한다.

### 같은 질문을 고칠 때

- [편집 명령](../src/features/conversation/model/answer-sheet.ts)은 질문별로 어느 패널을 열지 정한다. [편집 세션](../src/app/answer-session.ts)은 패널을 닫을 때까지 한 임시 견적을 유지한다. 바깥쪽 패널을 저장해야 [견적 원본](../src/features/estimate/model/draft.js)을 교체한다. 날짜와 층수는 [기존 검증 규칙](../src/features/conversation/services/confirm-answer.ts)을 호출한다.
- [저장](../src/app/persist-estimate.js)에서 패널 복귀를 앞둔 경우 작성 내용은 곧바로 기록하고 화면 갱신은 복귀 시점에 한 번만 수행한다. [견적 변경 표시](../src/features/review/controller/changed-answers.ts)는 다시 그리기 전후에 보인 값만 한 번 비교한다. 표시용 비교 결과는 견적 금액 계산과 보관 데이터에 영향을 주지 않는다.
- [수량 입력](../src/features/inventory/controller/quantity-feedback.ts)은 품목 선택기와 목록의 동일한 수량 컨트롤에서 검증한다. 유효하지 않은 입력으로 새 금액을 요청하지 않는다. [동작 오류](../src/shared/model/action-error.ts)는 사용자가 복구하기 위해 알아야 할 메시지만 전달한다. 네트워크나 파일 처리 오류의 기술적인 메시지는 각 작업의 안내로 대체한다.

### 상담번호와 기기 저장

[기기 저장](../src/features/library/hooks/useSaveEstimate.ts)은 견적의 사본을 보관한다. 상담번호는 사용자가 명시적으로 동의해 생성하는 별도 임시 사본이다. 공유 후 손님이 편집해도 자동으로 바뀌지 않는다. 새 번호를 받으면 이전 번호는 즉시 무효가 된다.

| 역할 | 담당 |
| --- | --- |
| 동의·발급·재시도 | [고객 인계](../src/features/consultation/handoff.js)와 [번호 보관](../src/features/consultation/storage/dial-tickets.ts). 응답을 잃어도 다시 전송하지 않고 소유자로서 발급 결과만 복구한다. |
| 전송·응답 | [API](../src/features/consultation/api/dial.ts), [조회와 변경](../src/features/consultation/query/dial.ts), [응답 검증](../src/features/consultation/adapter/dial.ts). 상담 내용을 영구 캐시하지 않는다. |
| 직원 조회 | [조회 훅](../src/features/consultation/hooks/useDialTicket.ts)이 열린 결과의 버전과 만료를 확인한다. 화면이 숨겨지거나 확인이 끊기면 내용을 내린다. |
| 같은 정보 표시 | [인계 요약](../src/features/consultation/services/handoff-notes.js)과 [남은 확인 항목](../src/entities/estimate/services/follow-up.ts)을 고객 미리보기와 직원 조회에서 함께 사용한다. |

## 화면 이동과 기능 간 의존

화면 이동과 공통 컨트롤은 여러 기능에서 직접 사용한다. [기능을 추가할 때 고치는 곳](change-boundaries.md)에 판단을 소유한 모듈, 화면 연결부, 실제 확장 사례를 정리했다. 의존성 개수는 방향을 살펴볼 단서로만 사용한다.

질문마다 저장용 ID를 유지하고 별도로 순서를 정의한다. 일반 단계의 다음·이전, 첫 미완성 질문, 편집 명령, 저장본에서 복원 가능한 위치는 이 정의를 사용한다. 질문을 추가할 때는 단계 목록에 저장 ID를 추가하고, [완료 판정](../src/features/navigation/services/question-completion.ts)과 본문을 등록한다. 용달은 주소와 운반 범위에 따라 건너뛰는 질문이 있어 자체 단계와 조건을 사용한다. 화면 안에서 열었던 패널·상세 수정의 뒤로 가기는 실제 방문 기록을 먼저 따른다. [일반 단계](../src/features/navigation/model/stages.ts) · [용달 단계](../src/features/navigation/model/van-stages.js) · [방문과 포커스 복원](../src/app/restore-history.js)

앱은 활성 견적을 읽는 방법과 편집 후 적용·취소·저장·이동 콜백을 주소·짐 편집기에 전달한다. 전화 요청에서도 같은 견적 편집기에 연결한다. 공통 UI는 브라우저 렌더링과 스타일을 담당한다. 버튼의 시각적 역할과 상태는 공통 스타일에서, 너비·배치와 인접 요소 여백은 해당 화면에서 관리한다. [편집기 조립](../src/app/estimate-editors.ts) · [짐 적용](../src/app/inventory/workspace.js) · [버튼 역할](../src/shared/ui/Button.tsx)

| 조작 | 공통 컴포넌트와 용도 |
| --- | --- |
| 화면의 주요 행동 | `Button variant="primary"`로 다음, 담기, 저장, 신청을 표시한다. 같은 화면의 보조 행동은 `secondary` 또는 `outline`, 강조된 보조 행동은 `accent`를 사용한다. |
| 텍스트·아이콘 행동 | `text`와 `link`는 배경이 없는 행동에 사용한다. `size="icon"`도 같은 버튼 계약으로 접근 가능한 이름과 터치 영역을 제공한다. |
| 선택과 모드 전환 | `OptionButton`은 행·타일·칩, `SegmentButton`은 탭 안에서 현재 선택을 표시한다. |
| 입력과 목록 | `TextInput`, `NoteField`, `Checkbox`, `QuantityControl`이 입력 상태와 규격을 소유한다. |
| 패널 | [PanelFrame](../src/shared/ui/PanelFrame.tsx)의 `Header`, `Body`, `Footer`가 제목, 스크롤 본문, 저장 동작을 조합한다. 도구는 오류 공간이 있는 `ToolBody`와 `Footer`를 형제로 렌더링한다. 부모가 자식 요소의 타입이나 순서를 검사하지 않는다. 도구는 [패널 등록부](../src/app/estimate-tool-panels.tsx)에서 용도에 맞는 frame을 고른다. 비교·추천의 헤더 위치, 편집기의 높이, 푸터의 하단 여백은 [공통 패널 스타일](../src/shared/ui/panel-style.ts)에서 정한다. |

Tailwind의 `sg:` 유틸리티는 [공통 테마](../src/shared/ui/utility-theme.css)를 사용한다. 업무 화면은 필요한 조작을 선택하고 그룹의 순서·너비·여백을 정한다. 폰트와 토큰, 전역 리셋, 접근성·스크롤·인쇄 및 독립 주소 프레임의 스타일 진입점은 CSS로 유지한다.


`npm test`에서 기능의 앱 참조, 공통 코드의 상위 계층 참조, 실행 시 서로를 정적으로 불러오는 파일을 검사한다. `node scripts/source-dependencies.mjs`로 개별 경로와 기능 디렉터리별 집계를 확인할 수 있다. 짐·견적 화면은 공통 도메인 모듈을 사용한다. 품목·수량·규격 표시는 [짐 요약](../src/entities/inventory/model/summary.ts)이, 설치 확인 여부는 [취급 규칙](../src/entities/inventory/model/handling.ts)이, 운반 비용 해석은 [비용 항목 모델](../src/entities/quote/model/charges.js)이 소유한다. 본문·상담·짐 화면은 [견적 조회](../src/entities/quote/query/preview.ts)의 캐시와 진행 중인 요청을 공유한다. 편집 상태와 화면별 표시·재시도 동작은 각 기능에 둔다. 각 디렉터리를 독립 배포 패키지로 분리할 경우에는 별도 계약이 필요하다. 기존 화면에는 현재 견적과 브라우저 DOM을 직접 읽는 곳도 있으므로 새 편집 대상을 동시에 표시할 때는 데이터 인자를 받는 컴포넌트를 사용한다. [의존성 검사와 반례](../tests/source-dependencies.test.ts) · [동시에 두 견적 표시](../tests/independent-plan-views.test.tsx)

### 공통 컨트롤과 화면 조합

단일행 텍스트 입력은 [TextInput](../src/shared/ui/TextInput.tsx)을 사용한다. 필드 테두리·포커스·오류, 체크박스, 선택 목록, 키보드 포커스는 [스타일 진입점](../src/styles/index.css)에서 등록한다. 각 화면은 카드의 배치와 필드 간 여백을 담당한다. 패널의 헤더·본문·푸터 배치는 [PanelFrame](../src/shared/ui/PanelFrame.tsx)이, 닫기·뒤로 가기·기능별 제목은 [EstimatePanel](../src/features/shell/ui/EstimatePanel.tsx)이 소유한다.

주소 본문과 하단 버튼은 [같은 단계 판정](../src/entities/address/services/stop-question.ts)을 사용한다. 견적표와 이전 답변에서 수정을 열 때의 시작 위치는 [편집 대상](../src/features/navigation/services/edit-destination.ts)이 결정한다. 여러 기능의 답변을 한 화면에 배치하는 곳은 [이전 답변 조합](../src/app/plan/travel-extras.tsx)이다.

## 기능 안에서의 역할 분리

기본 주소는 직접 입력하거나 [주소 검색](../src/features/address/media/postal-frame.tsx)에서 선택한다. 직접 입력만 하면 건물 검색 요청을 보내지 않는다. 카카오 검색과 우편번호 위젯을 쓸 수 없으면 같은 결과 목록에서 서버의 공개 공동주택·일부 구청 색인을 검색한다. 목록의 후보를 직접 선택했을 때만 [검색 출처](../src/features/address/adapter/postal-selection.ts)를 기록한다. 이때 청사나 공동주택 주소를 재확인 대상으로 둔다. 검색어만 입력하거나 검색을 취소하면 건물 조건을 바꾸지 않는다.

| 역할 | 짐 견적 |
| --- | --- |
| 컴포넌트 | [InventoryEditor](../src/features/inventory/ui/InventoryEditor.tsx)와 [InventoryQuote](../src/features/inventory/ui/InventoryQuote.tsx) |
| 훅 | [편집 상태 구독·프리뷰 요청·재시도](../src/features/inventory/hooks/useInventoryQuote.ts) |
| 서비스 | [운반 조건·짐 수에 따른 금액 설명](../src/features/inventory/services/price-summary.ts) |
| 서버 쿼리 | [본문·상담과 공유하는 조건별 캐시 및 중복 요청 병합](../src/entities/quote/query/preview.ts) |
| API와 어댑터 | [프리뷰 HTTP 호출](../src/entities/quote/api/preview.ts) · [요금 응답 판독](../src/entities/quote/adapter/preview.ts) |
| 타입 | [짐 항목과 견적 입력](../src/entities/inventory/model/types.ts) · [요금 응답](../src/entities/quote/contracts/preview.ts) |

- **상담 접수**는 [기능 컨트롤러](../src/features/consultation/submit.js)가 검증과 전송 이벤트를 연결하고 [앱 접수 흐름](../src/app/submit-estimate.js)이 수정 키와 영수증 이동을 관리한다. [접수 어댑터](../src/features/consultation/adapter/intake.js)가 편집본에서 기기용 영수증과 서버 전송 데이터를 만들고, [mutation](../src/features/consultation/query/submit.ts)이 서버 응답을 확인한다. 사진 바이트는 동의한 전송 데이터에만 포함한다.
- **영수증 연락처 정정**은 [폼](../src/features/receipt/ui/ReceiptContact.tsx), [저장 이벤트와 상태](../src/features/receipt/hooks/useReceiptCorrection.ts), [서버 mutation](../src/features/receipt/query/phone.ts), [응답 어댑터](../src/features/receipt/adapter/contact.ts)를 거친다.
- **직원 상담**은 [공통 견적 카드](../src/features/review/ui/EstimateCard.tsx)로 고객의 신청 원본과 상담 후 견적을 보여준다. [상담 화면](../src/features/staff/ui/CaseWorkspace.tsx)의 왼쪽은 연락처·상태·확인할 조건·메모를, 오른쪽은 견적 조회와 연속 수정을 담당한다. 직원은 하나의 편집본에서 주소·층수·운반·보관·날짜·짐을 수정한다. 고객 화면과 같은 도메인 규칙 및 품목 선택기를 사용하며 [저장](../src/app/staff-estimate.ts) 시 서버에서 금액을 다시 계산한다. PDF는 같은 카드에서 금액 포함 여부를 선택하고 짐 목록만 표로 펼친다.
- **공통 UI**는 버튼 기본 스타일과 패널 배치를 소유한다. 전화 걸기 노출 조건과 명령은 상담 패널을 조립할 때 전달한다. 견적 페이지 데이터 계약도 견적 기능이 소유한다.
- **기존 컨트롤러와의 접점**은 짐 사진 분석, 직접 조작하는 수량 입력의 포커스·스크롤, 브라우저 방문 복원 등에 남아 있다. 사진 추가로 목록이 바뀌면 [짐 편집 컨트롤러](../src/features/inventory/controller/editor.ts)가 해당 편집 상태를 알린다. 금액 표시는 이 이벤트에서 DOM을 다시 그리지 않고 훅의 구독으로 갱신된다.

[경계 검사](../tests/service-boundaries.test.ts)는 모델·서비스·어댑터의 간접 화면 의존과 기능별 API의 직접 호출자를 검사한다. [역할별 회귀 검사](../tests/feature-layers.test.ts)는 쿼리의 실패·재시도와 중복 병합, 접수 전송 데이터, 동명 건물 표시 기준을 UI 없이 실행한다.

## 본문과 패널의 등록 범위

본문 번호는 저장된 방문을 복원할 때도 사용한다. 0은 규모·첫 방문, 1은 서비스·일정, 2는 출발, 3은 도착·운송 일정, 4는 구 연락처 화면, 5는 견적 확인·상담 신청, 6은 접수 결과다. 새 세션에서 4번을 복원하면 현재 상담 화면인 5번으로 연결한다. 용달은 같은 주소·짐·일정 기능을 사용하며 이동 순서를 별도로 관리한다. [본문 등록](../src/app/estimate-pages.tsx) · [초기 진입과 복원](../src/app/start.js)

| 화면 | 포함하는 기능 | 책임을 찾을 위치 |
| --- | --- | --- |
| 주소·건물 시트 | `search`, `manualAddress`, `block`, `unit0`, `unit1` | [주소 검색 열기·선택 후 복귀](../src/features/address/controller/postal-lookup.tsx), [층수 입력](../src/features/address/ui/AddressFields.tsx), [운반 질문과 선택지](../src/features/address/services/transport-question.js) |
| 견적·상담 시트 | `size`, `accountContact`, `call`, `dial`, `exit` | [시트 등록](../src/app/estimate-sheets.tsx), [상담 인계 요약](../src/features/consultation/services/handoff-notes.js), [상담번호 발급·조회·폐기](../src/features/consultation/storage/dial-tickets.ts) |
| 견적 도구 | `quote`, `distance`, `compare`, `guide`, `roles`, `calendar`, `inventory`, `storageScope` | [패널 등록](../src/app/estimate-tool-panels.tsx), [날짜별 금액과 선택 가능일](../src/features/calendar/services/month.js), [용달 조건별 비교](../src/features/plan/services/van-comparison.js), [견적에 포함·미포함된 비용](../src/features/review/services/assumptions.js) |
| 저장·공유·메뉴 | `library`, `side`, `confirmRestore`, `makeLink`, `link`, `more` | [저장한 조건 비교](../src/features/library/services/comparison.js), [공유 링크 해제·이어쓰기](../src/features/library/controller/open-shared.ts), [보관 중인 이어쓰기 사본](../src/features/draft/pending-import.js) |
| 별도 진입 | 새로 시작·재개, 신청 영수증, 직원 목록·상세, 상담번호 조회, 가족 공유·일회용 가져오기 | [영수증 갱신](../src/features/receipt/controller/receipt.ts), [직원 작업](../src/features/staff/controller/workspace.tsx), [상담번호 조회 훅](../src/features/consultation/hooks/useDialTicket.ts), [진입점](../src/app/workspace-entry.ts) |

### 대화에서 저장함으로

- [대화 위치](../src/features/draft/adapter/conversation-position.js)가 방문·재개에 쓰는 미전송 입력과 주소 단계를 한곳에서 고른다. 저장용 질문 위치에는 연락처, 동의, 편집 중인 화면 객체를 싣지 않는다.
- 브라우저 히스토리와 탭의 기록은 별개다. [작성 진행](../src/app/draft/progress.js)은 복원한 탭의 기준값을 등록하고 [기기 저장소](../src/features/draft/recent-storage.js)는 내용이 바뀌었을 때 기록한다. 새 견적·접수 완료 처리에서는 자기 기록이 그대로 남아 있는 경우에만 최근 초안을 지운다.
- [전환 전 보존](../src/app/draft/archive.js)은 현재 견적이 저장된 뒤에만 화면 전환을 허용한다. [저장본 식별](../src/features/draft/services/saved-plan-key.js)은 활성화되지 않은 이전 답도 구분한다. 현재 조건이 같은 저장본을 구별할 때만 [저장함 카드](../src/features/library/adapter/saved-card.ts)에 이전 답을 표시한다. 현재 견적이나 상담 내용에 그 답을 더하지 않는다.

### 사진과 화면 복귀

본문과 패널의 짐 편집기는 같은 사진 처리 흐름을 호출한다. 파일 읽기·축소와 인식기 로딩을 분리하고, 인식 결과를 품목·수량으로 묶는 규칙과 사진 중복·상한 검사는 서비스에서 수행한다. 분석이 끝나면 시작할 때의 작업, 편집 대상, 화면이 모두 유효할 때만 결과를 반영한다. 기존 짐이나 작성 중인 메모는 새 제안과 함께 유지된다. [편집 이벤트](../src/features/inventory/analyze-photo.ts) · [분석 작업·취소](../src/features/inventory/photo-session.ts) · [품목 규칙](../src/features/inventory/services/photo-items.ts)

뒤로 가기에서는 등록된 방문과 부모를 먼저 확인한다. 이전 방문이 없는 주소·용달·검토 단계는 다음에 보여 줄 질문을 계산한다. 실제 브라우저의 방문 이동, 시트 닫기, 포커스 이동과 스크롤 조정은 앱에서 순서대로 실행한다. 검색창, 기존 선택 항목, 패널을 연 버튼 중 어느 곳으로 복귀하는지와 요소가 가려질 때 얼마만큼 스크롤할지는 별도로 검사할 수 있다. [경로 계산](../src/features/navigation/services/back-route.ts) · [포커스 우선순위](../src/features/navigation/services/restore-target.js) · [가시 영역 계산](../src/features/navigation/services/reading-offset.ts) · [실제 포커스 처리](../src/features/navigation/controller/focus.ts)

### 전체 화면 검사 재현

두 저장소를 같은 상위 폴더에 두고 프런트 빌드와 격리 서버를 준비한다. 브라우저별 프로세스에서 각각 새 스크린샷 폴더를 지정한다.

```sh
export ORIGIN=http://127.0.0.1:48762
export SIZES=320x480,320x568,390x800,768x1024,1440x900
for engine in chromium webkit; do
  export BROWSER=$engine
  SHOTS="$(mktemp -d)" npm run test:flows
  samples="$(mktemp -d)"
  COLLECT_CONDITIONS=1 SHOTS="$samples" npm run test:flows -- customer-spectrum
  CONDITION_SAMPLES="$samples" npx --no-install vitest run tests/estimate-bridge.test.ts
  SHOTS="$(mktemp -d)" VERIFY_JOURNEYS=1 WIDTHS=320 HEIGHT=480 npm run test:flows -- visible-journeys
  SHOTS="$(mktemp -d)" VERIFY_JOURNEYS=1 WIDTHS=320,390 npm run test:flows -- visible-journeys
  SHOTS="$(mktemp -d)" VERIFY_JOURNEYS=1 WIDTHS=768 HEIGHT=1024 npm run test:flows -- visible-journeys
  SHOTS="$(mktemp -d)" VERIFY_JOURNEYS=1 WIDTHS=1440 HEIGHT=900 npm run test:flows -- visible-journeys
done
```

[기본 검사 목록](../tests/run-flows.cjs)은 주소·짐·작업·저장·복귀·연락처 등 조작을 재현한다. [고객 과업](../tests/customer-spectrum.cjs)은 실제 화면에 나타난 글자와 누를 수 있는 위치로 진행하고 마지막에 전체 견적을 확인한다. [보완 과업](../tests/resume-preparation.cjs)은 저장 후 다른 탭에서 세탁기 종류와 건물 운반 규정을 보완한다. 화면에 보였다는 사실만으로 손님의 인지, 선호, 실제 신청 결과를 추정하지 않는다.

## 견적 초반 로그인과 직접 입력

첫 화면에서 로그인하거나 평수·용달을 눌러 비회원 견적을 시작한다. 평수를 고르면 이사 방식, 용달을 고르면 출발지 질문으로 곧장 이동한다. 상담을 신청할 때는 이름·전화번호를 직접 입력할 수 있고, 같은 폼에서 로그인하면 미입력 항목에 계정 연락처가 기본값으로 표시된다. 전화 상담 패널에서 불러온 값은 그 상담 초안에 적용한다. 계정 로그인, 휴대폰 인증, 필수 동의는 별개다. 연락처는 기존 견적·상담의 저장 범위를 따르며 공유본에서는 제외한다.

[계정 연결 지점](../src/app/account-login.ts)은 현재 탭에서만 유지되는 합성 계정을 사용한다. 첫 화면과 견적 헤더의 더보기에서 로그아웃할 수 있다. 운영 SDK를 연결할 때는 로그인 처리와 함께 서버 세션을 종료하는 `endSession`을 제공한다. [계정 포트](../src/features/account/contracts/login.ts)의 `authorize(signal)`는 사용자의 클릭에서 바로 실행하고, SDK가 세션을 확립하거나 사용자가 취소했을 때 완료한다. `readSession(signal)`은 발급된 세션을 읽고, `contactFromSession`은 제공이 허용된 이름·전화번호를 골라 반환한다. 호스트가 쿠키 기반 세션을 제공하면 [서버용 연결 함수](../src/features/account/query/login.ts)에 같은 출처의 실제 세션 경로와 응답 매퍼를 넘긴다. 전체 페이지 리디렉션을 사용하는 호스트는 복귀 처리까지 호스트 측에서 연결해야 한다. 기본 설정에서는 운영 계정이나 실제 카카오 서버를 호출하지 않는다.

로그인 성공은 계정 세션만 복원한다. 전화 상담과 최종 신청 입력 시 제공된 이름·전화번호를 기본값으로 채운다. 수정하거나 지운 값은 그대로 유지하고, 접수 후 번호 수정은 실제 접수된 번호에서 시작한다.

운영 호스트가 허용된 저장 주소를 제공하면 프로필 매퍼가 `addresses: [{address, detail?, label?}]`로 반환할 수 있다. 주소 입력 화면은 프로필 주소를 제안하지 않는다. 현재 임시 계정에는 이름과 전화번호만 있다. 세션 복원에는 로그인 창을 띄우지 않는 `restore`를 연결한다.


### 지도 제공자 교체

[앱의 지도 구성](../src/app/route-maps.ts)에서 주소 좌표 조회, 견적용 경로 미리보기, 외부 길찾기를 연결한다. [지도 계약](../src/features/address/contracts/maps.ts)의 `preview`는 거리와 지도 표시·해제 동작을 제공하고, `directions`는 출발·도착 좌표로 외부 링크를 만든다. 외부 길찾기를 열어도 견적 금액은 바뀌지 않는다. 지역 대표 좌표의 출처는 거리 상세에 표시한다.

카카오맵 자동차 길찾기는 앱 키 없이 동작한다. 카카오내비를 제공하려면 카카오 Developers에 배포 도메인을 JavaScript SDK 도메인으로 등록하고 해당 앱의 공개 JavaScript 키를 `VITE_KAKAO_JAVASCRIPT_KEY`로 설정해 빌드한다. 모바일에서 길 안내를 선택하면 SDK를 불러온다. [카카오맵 URL 규격](https://apis.map.kakao.com/web/guide/#mapurl) · [카카오내비 JavaScript](https://developers.kakao.com/docs/ko/kakaonavi/js)

### 고객·상담사 편집 경계

- 주소 검색 응답은 두 화면 모두 [주소 선택 어댑터](../src/features/address/adapter/postal-selection.ts)를 거친다. 입력 필드의 주소·층수·운반 변경은 [주소 입력 처리](../src/features/address/field-answer.js)가 담당한다. 견적 금액 기능에는 이 입력을 경유시키지 않는다.
- 집 크기와 포장 범위는 두 화면이 같은 선택·설명 규칙을 사용한다. 동승은 [용달 요청](../src/entities/plan/model/van-trip.ts)에서, 출발·도착 희망 시간과 대략적인 보관 기간은 [일정 답변](../src/entities/schedule/model/requested-time.ts)에서 처리한다. [대화](../src/features/conversation/model/schedule-turns.ts)와 편집 패널은 같은 일정 필드를 사용한다.
- [고객 패널](../src/features/inventory/ui/InventoryPanel.tsx)과 [상담사 편집 연결](../src/features/inventory/ui/InlineInventoryEditor.tsx)은 같은 [짐 편집기](../src/features/inventory/ui/InventoryEditor.tsx)를 사용한다. 고객은 [목록 초안](../src/features/inventory/model/editor.ts)에, 상담사는 [해당 상담의 편집본](../src/features/staff/model/case-edits.ts)에 변경을 쌓는다. 패널을 닫을 때 그 세션의 사진 처리만 정리한다. 상담 접수와 초안 복원은 [고객 사진](../src/features/inventory/customer-photos.ts)에서 필요한 값만 읽는다.

### 같은 견적을 고객과 상담사가 수정할 때

고객은 한 질문씩 답하고, 직원은 통화 중 견적서에서 필요한 항목을 바로 연다. 직원의 수정 진입점은 출발지·도착지 각각 주소, 층수, 운반 세 개와 이사 방식, 일정·보관, 짐, 메모까지 열 개다. 각 진입점은 선택·입력 시점에 아래 명령을 호출한다. 패널 저장은 해당 항목에 남은 검증만 실행한다. [직원 편집 패널](../src/features/staff/ui/CaseEditPanel.tsx) · [항목별 저장 처리](../src/features/staff/services/confirm-section.ts)

| 수정 항목 | 고객·직원이 공유하는 판단 |
| --- | --- |
| 출발지·도착지 주소 | 주소 선택·미정은 각각 `acceptStopAddress`·`deferStopAddress`로 처리한다. 상세주소는 `editUnit`에서 층을 추론하고 `confirmUnitFloor`에서 변경된 층의 운반 조건을 확인한다. [주소](../src/entities/address/model/address-answer.ts) · [상세주소](../src/entities/address/services/answers.ts) |
| 층수 | 숫자, 반 층, 지하, 반지하, 미정을 같은 편집기가 다룬다. 층별 계단비를 산정할 수 없는 경우는 확인 항목으로 남긴다. `confirmStopFloor`는 새 층에서도 유효한 운반 선택을 유지한다. [층수 편집 규칙](../src/entities/address/services/floor-editor.ts) |
| 운반·인원·현장 메모 | `stopAnswers`에서 가능한 운반 방식과 인원을 검사한다. 운반 방식을 직접 선택했을 때만 그 답을 확정한다. 메모만 바꾸면 기존 재확인 상태를 보존한다. [답변 명령](../src/entities/address/services/answers.ts) |
| 이사 방식·평수·포장 | 고객과 직원이 같은 선택 컴포넌트에서 고른 답은 `applyPlanAnswer`가 해당 편집 대상에 반영한다. 용달 옵션은 표시 문구가 달라도 같은 키로 처리한다. 고객 화면은 다음 질문으로 이동하고, 직원 화면은 저장할 때까지 편집본에 답을 보관한다. [공통 선택 처리](../src/entities/plan/services/selection.ts) · [직원 편집 연결](../src/features/staff/ui/CaseEditPanel.tsx) |
| 이사 일정·보관 | `recordMoveDate`·`recordPickupDate`가 확정일·대략적인 시기·미정을 기록한다. `setStorage`가 보관 여부를 반영하고, `scheduleIssue`가 날짜를 검사한다. 기존 접수의 지난 날짜는 다른 항목을 수정할 때 보존한다. [일정 입력](../src/entities/schedule/services/update-move-date.js) · [일정 검증](../src/entities/schedule/services/schedule-validation.ts) |
| 짐·사진 | 품목·종류·규격·수량·작업 요청은 같은 짐 편집기를 쓴다. 사진 제안도 같은 처리기를 거치며 진행 상태는 편집 중인 초안에 속한다. 직원의 취소나 늦게 도착한 분석 결과가 고객 사진·동의를 변경하지 않는다. [짐 편집](../src/features/inventory/controller/editor.ts) · [사진 수명](../src/features/inventory/photo-session.ts) |
| 고객 요청·통화 메모 | 고객 요청 태그·요청 문구는 `consultationRequests`가 갱신한다. 직원 통화 메모는 별도 상담 기록으로 보관해 원래 고객 요청과 구분한다. [고객 요청](../src/entities/estimate/model/requests.ts) · [직원 저장 요청](../src/features/staff/adapter/answer-command.ts) |

고객 접수와 직원 저장은 모두 `submittedConditions`를 통해 조건을 직렬화한다. 고객 접수에는 연락처·동의와 허용된 사진을 추가한다. 직원 저장에는 상담 건과 수정 버전을 붙인다. 서버에서 견적을 다시 계산하며 최초 접수본과 상담 후 수정본을 따로 보존한다. [접수 조건 어댑터](../src/entities/estimate/adapter/submitted-conditions.js) · [고객 접수](../src/features/consultation/adapter/intake.js) · [고객·직원 편집 결과 검증](../tests/customer-staff-quote.cjs) · [직원 사진 편집 격리 검증](../tests/staff-inventory-photo.cjs)

서버의 미리보기·신청 접수·상담 수정은 모두 `prepare_estimate`를 호출한다. 예전 직원 클라이언트가 개별 필드로 전송한 수정은 어댑터가 원본과 변경 필드를 복원한 뒤 같은 도메인 명령에 전달한다. 두 주소의 금액 비교 외에 잘못된 입력의 거절, 원본 보존, 메모만 수정한 경우, 구형 요청을 재전송할 때의 수정 버전 충돌도 검사한다. [서버 견적 준비](../../backend/move_estimate/quotes.py) · [저장 계약 회귀 검사](../../backend/tests/condition-contracts.py)

### 견적 문서와 예약 견적의 경계

고객 화면, 상담 당시의 스냅샷, PDF·이미지·텍스트는 `features/review/adapter/estimate-document.ts`에서 견적 조건을 읽는다. 실제 예약 견적서에서 확인한 항목의 의미를 다음처럼 대응한다.

| 실제 견적 항목 | 가안의 데이터와 표시 |
| --- | --- |
| 견적일 | 서버가 계산한 한국 날짜. 예전 저장본에 계산일이 없으면 저장 시각을 ‘저장일’로 구분한다. |
| 이사일과 시간 | 고객이 입력한 날짜, 대략적인 시기, 희망 픽업 시간. 보관이면 맡기는 날과 받는 날을 구분한다. |
| 출발지와 도착지 | 각 주소의 상세주소, 층수, 운반 방법과 메모 |
| 이사 종류와 차량 종류 | 신청한 서비스와 포장 조건, 가격 엔진이 계산한 예상 차량 |
| 견적 세부사항 | 짐의 종류·규격·수량·작업 요청, 반영 비용과 미반영 항목 |
| 고객 연락처 | 접수 및 직원 화면에서 사용한다. 외부 공유 문서에서는 제외한다. |

실제 예약 시스템의 응답 계약은 제공되지 않았다. 확정 차량 대수, 배정 상담 팀장, 계약 총액·할인·예약금·잔금은 예약 시스템 연동 시 해당 원천에서 받아야 한다. 현재 서버의 예상 범위로 이 값을 계산하지 않는다.
