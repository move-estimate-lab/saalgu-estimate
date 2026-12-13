# 이사 견적 API

Python 표준 라이브러리와 SQLite로 견적 프리뷰, 상담 접수, 공유, 건물 검색을 제공한다. Node 22.12 이상이 필요하다.

- `move_estimate/http.py`는 HTTP 요청과 응답 및 정적 파일 제공을 맡는다.
- `move_estimate/application.py`는 프리뷰, 접수(`requests.py`), 상담번호(`handoff.py`), 링크 공유(`sharing.py`), 직원 작업(`staff.py`)을 연결한다. `storage.py`는 SQLite 초기화와 보관 기한을 관리한다.
- `move_estimate/quotes.py`는 계산에 필요한 조건의 검증과 요금 적용을 조합한다. `providers/pricing_worker.py`가 로컬 Node 프로세스와 통신한다. 직원 수정은 최초 접수와 별도 버전으로 기록한다.
- `quote/`가 예상 요금과 조건 규칙을 소유한다. 예약 확정과 최종 입력 검사는 서버 전용이다. 서버는 `worker.mjs`에서 계산하고, 프런트는 같은 상위 폴더의 이 저장소를 로컬 패키지로 참조한다.

```sh
python3 server.py
python3 tests/storage.py
```

기본 주소는 http://127.0.0.1:48762 이다. `QUOTE_DATA`에서 DB와 직원 키 경로를, `FRONTEND_DIST`에서 빌드한 프런트의 경로를 지정한다. 나란히 체크아웃한 경우 기본 프런트 경로는 `../frontend/dist`다. 원격 배포 시 서비스 주소를 `PUBLIC_ORIGIN`으로 지정한다.

`node tests/selection.mjs`로 포장과 보관의 추가·해제 및 비교 금액을 검증한다. 격리된 서버에서 `ORIGIN`과 `STAFF_KEY`를 설정하고 `python3 tests/server-preview.py`를 실행하면 프리뷰·접수 영수증·직원 조회 및 재시도의 금액을 비교한다.

`python3 tests/condition-extension.py`는 임시 사본에 품목, 운반 장비와 조건 필드를 추가한다. 실제 서버를 띄우거나 신청을 만들지 않고 요금 계산과 데이터 전달 범위를 검증한다. [조건이 전달되는 범위](docs/service-lines.md#조건이-전달되는-범위)에서 항목별 선택 기준을 확인한다.

장소별 선택 질문을 추가할 때는 [질문 규칙과 전송 범위](docs/service-lines.md#장소별-선택-질문)를 따른다. `node tests/stop-questions.mjs`로 질문과 수정 조건을, `python3 tests/preview-boundaries.py`로 서버 입력을 확인한다.

[서비스별 책임과 접수 트랜잭션](docs/service-lines.md)에 요금 규칙 변경 순서와 동시 접수 정책을 정리했다. `python3 tests/concurrent-submit.py`로 같은 접수 ID의 동시 저장과 수정 키 검사를 재현한다.

### 전화 상담번호

손님이 동의하면 이사 조건과 서버 계산 결과를 30분간 보관한다. 직원은 같은 서버의 `/?staff`에서 인증 후 번호를 조회한다. 손님은 발급한 브라우저에서 언제든 폐기할 수 있다. 신청·예약으로 접수되지 않는다. 과제용 직원 키를 사용하는 구현이며 운영 계정에는 연결하지 않는다.

`python3 tests/dial-handoff.py`로 발급·권한·재발급·만료·폐기를, `python3 tests/consultation-concurrency.py`로 재계산 중의 다른 작업과 동시 수정 충돌을 검증한다. 두 테스트는 임시 DB에서 실행한다.

### 주소 검색

개인 과제 서버 환경에 `MOVE_ESTIMATE_KAKAO_REST_KEY`를 설정하면 카카오 Local의 주소·키워드 검색을 사용한다. `POST /api/address-search`는 장소명, 도로명주소, 지번주소를 반환한다. 키가 없거나 공급자 호출에 실패하면 공식 카카오 우편번호 위젯을 사용한다. 두 경로 모두 이용할 수 없으면 [공개 공동주택·구청 색인](directory/APARTMENTS.md)을 검색하고 직접 입력을 유지한다. 자체 검색 결과는 상담에서 확인할 후보로 남긴다. 검색어·키는 데이터베이스에 저장하지 않으며 REST 키는 프런트엔드 번들에 전달하지 않는다.

### 접수 없이 검증하기

- `python3 tests/public-pages.py`는 임시 로컬 서버에서 첫 문서와 주소 창의 gzip 응답, 압축을 거부한 요청, 빌드 교체 시 새 파일을 확인한다.
- `node tests/compare-tariffs.mjs /path/to/previous-backend`는 로컬의 신뢰하는 이전 백엔드 디렉터리가 있을 때만 사용한다. 양쪽 요금 모듈을 읽어 예상 범위, 금액 항목, 미확정 비용과 확정 여부를 비교한다. 실제 견적 신청이나 DB 연결은 하지 않는다.

`python3 tests/layer-boundaries.py`는 모듈을 실행하지 않고 의존 관계를 검사한다. `node tests/quote-package.mjs`는 로컬 패키지 목록으로 공개 진입점과 서버 코드 제외 여부를 확인한다. Node.js와 npm이 있는 개발 환경에서 실행한다.

`python3 tests/preview-boundaries.py`, `python3 tests/review-state.py`, `python3 tests/building-search.py`는 각각 금액·공유 범위, 상담 확인 상태, 도로명 본번·부번과 청사 검색을 검사한다. DB에 쓰는 검사는 임시 경로와 합성 데이터만 사용한다.
