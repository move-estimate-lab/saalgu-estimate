# 살구 이사 견적 신청 고도화

신청 도중 정보를 확인하러 떠난 손님이 돌아와 이어 쓰고, 상담사는 이미 받은 답을 보면서 남은 조건을 확인할 수 있는 과제용 시제품입니다.

**평가에는 가상 정보만 사용해 주세요.** 실제 살구 접수·문자 인증·배차·결제와 연결되지 않습니다. 예상액은 과제용 요금 규칙으로 계산합니다. 로그인은 예시 연락처를 불러오는 체험 기능입니다.

## 살펴볼 흐름

1. 포장이사 또는 용달을 고릅니다. 이사 날짜가 없으면 미정으로 두고, 운반 방법을 모르면 상담 후 결정으로 진행합니다.
2. 짐 목록에서 규격을 모르는 가전을 하나 담습니다. 포장이사에서는 잔짐을 박스 수 대신 옷장이나 책장 단위로도 남길 수 있습니다.
3. 견적서에서 포함하지 않은 비용과 확인 방법을 살펴봅니다. ‘이 기기에 저장’을 누르고 같은 브라우저에서 다시 엽니다. 확인한 한 가지 답만 고쳐 새 견적과 원본을 비교합니다.
4. 상담 신청은 과제용 서버에만 저장됩니다. 로컬 실행 시 직원 화면에서 접수 원본과 상담 중 변경한 조건, 남은 질문을 나눠 볼 수 있습니다.

[운영 화면을 관찰한 기록](frontend/docs/customer-journey.md) · [시나리오와 검증 한계](frontend/docs/hybrid-validation.md)

## 로컬 실행

저장소 루트에서 다음 명령을 실행합니다. Docker가 있으면 Node.js와 Python을 별도로 설치할 필요가 없습니다.

```sh
docker build -t saalgu-estimate .
docker run --rm -p 127.0.0.1:48762:48762 \
  -e PUBLIC_ORIGIN=http://127.0.0.1:48762 \
  -v saalgu-review:/data saalgu-estimate
```

초기 주소 색인 생성이 끝나면 [손님 화면](http://127.0.0.1:48762/)을 엽니다. Docker의 예시 볼륨에는 서버를 다시 시작해도 저장한 데이터가 남습니다.

직접 실행할 때는 Node.js 22.12 이상과 Python 3.12를 권장합니다. 프런트가 백엔드의 요금 패키지를 상대 경로로 읽으므로 두 폴더를 함께 둡니다.

```sh
(cd frontend && npm ci && npm run build)
(cd backend && QUOTE_DATA="$PWD/../.data" python3 server.py)
```

직접 실행하면 `.data/staff.html`에 로컬 직원 화면으로 연결하는 링크가 생성됩니다. [직원 화면](http://127.0.0.1:48762/?staff) 인증에 쓰는 `staff.key`는 실행 환경에서만 보관하세요. Docker에서는 컨테이너의 `/data`가 저장 경로입니다. 직원 키가 포함된 파일이나 링크는 공유하지 마세요.

## 구현 범위

- [프런트엔드](frontend/README.md)에서 대화, 목록 편집, 기기 저장, 확인 방법 안내와 직원 화면을 제공합니다. [기능별 변경 기준](frontend/docs/change-boundaries.md)
- [백엔드](backend/README.md)는 Python과 SQLite로 임시 접수, 공유 만료, 직원 권한과 상담 이력을 관리합니다. 신청 데이터의 보관 기간은 30일이고 별도 동의로 발급하는 전화 상담번호는 30분 동안 유효합니다. 신청 데이터와 기기 저장본은 별개입니다.
- [요금 규칙](backend/quote)은 프런트와 서버가 공유합니다. 서버는 신청 시 조건을 다시 검증하고 금액을 계산합니다. [서버 책임과 저장 처리](backend/docs/service-lines.md)
- 카카오 주소 검색용 키는 선택 사항입니다. 외부 주소·지도 검색 시 검색어나 좌표가 제공업체에 전달될 수 있습니다. 실제 주소나 개인 사진을 사용하지 마세요. [공동주택 색인과 출처](backend/directory/APARTMENTS.md)

## 검증

```sh
(cd frontend && npm test)
(cd backend && node tests/quote-package.mjs && node tests/selection.mjs)
(cd backend && python3 tests/layer-boundaries.py && python3 tests/preview-boundaries.py && python3 tests/public-pages.py)
```

[브라우저 검사 실행법](frontend/README.md#검증)에는 합성 데이터로 화면을 검증하는 시나리오가 있습니다. 실제 신청률이나 이탈률을 측정한 결과는 없습니다.

살구의 명칭과 로고는 과제 화면을 설명하기 위해 사용했습니다. [글꼴](frontend/public/OFL.txt)과 [사진 인식 모델](frontend/public/assets/LICENSE-models.txt)의 라이선스를 함께 제공합니다.
