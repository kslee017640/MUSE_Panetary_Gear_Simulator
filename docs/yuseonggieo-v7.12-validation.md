# V7.12 검증 기록

기준은 development/v6.8 V7.11 (7525f3a)입니다. [실행 로그](https://github.com/kslee017640/MUSE_Panetary_Gear_Simulator/actions/runs/51894459234) · HTML blob `e9bdbbde36f31e28967495a4627d4e45ccf35a0b`

## 계산 회귀

- 두 버전의 verifyAll과 verifyExtra 함수 본문이 동일합니다. Chrome에서 전체 교차 검증 134행과 A7 검증 표가 동일했습니다.
- 7개 모드 최대 잔차 2.842170943040401e-14. PASS 119 / FAIL 0 / WARNING 3 / NOT TESTED 12, 자유 요소 과속 알림 5건. A7 PASS 34 / FAIL 0 / WARNING 1 / NOT TESTED 2.
- V8에서 잇수 36쌍과 목표값 4,035건, 운동학·맞물림·평형을 포함한 기본 검사 443건 통과. 4단 3.684 / 1.723 / 1.000 / 0.731, A7 스팬 8.100544841608649.
- 메인 2단 선택 후 검사 코드가 직접 호출한 verifyAll 1회 외 자동 실행 0회. 핸드오프 생성은 verifyAll, verifyExtra, runSelfCheck 각각 1회. 프레임률과 180ms 지연의 개선 폭은 측정하지 않았습니다.

## 모바일 Chrome

Playwright로 로컬 HTML에 검사 전용 호출 계수기와 관찰 코드를 삽입해 오프라인 실행했습니다. 게시 HTML에는 관찰 코드를 포함하지 않습니다.

- 다크·라이트 360 / 390 / 430 × 844에서 메인 탭 6개 전환 시 문서와 래퍼 가로 넘침 0px. 콘솔 오류 및 페이지 예외 0건.
- 폭 360에서 NVH 하위 탭 9개와 어두운 레일, 전륜 설계 7단계, 7개 모드 3D 명칭 영역과 그림 영역 분리를 확인했습니다. 심슨·라비뇨·레펠레티에에서 NVH를 차단하고 다시 지원 모드에서 활성화했습니다.
- 기본 라벨 크기 조정만으로는 원래 위치에서 기어를 가렸습니다. 작은 화면은 위치 번호만 기어 위에 두고 명칭은 아래에 배치했습니다. 검사 범위는 기본 시점의 명칭 영역입니다.
- B안 42/102 · 42/114 및 3단 복원, A7 4단과 회전한 3D 시점 복원, 소프트웨어 렌더러 경량 분기 진입 확인.
- 도움말, 전체 동력 경로, 보고서 열기와 닫기, 컨셉 적용 취소, 두 JSON 입력 경로의 확인, 복사·예시·초기화 취소, 경고 및 전체 리셋 동작을 검사했습니다.

## NOT TESTED

Android·iOS 실기기, 앱 내 웹뷰, Safari·Firefox, 실물 프린터·PDF 출력과 웹뷰 파일 저장, 모든 회전·확대 조합의 위치 번호 간섭, 저사양 실기기 FPS는 미검증입니다. 기존 NOT TESTED 판정은 유지했습니다.

## 재실행

snapshots/Codex/V7.12 폴더에서 `node audit.cjs`를 실행합니다. Chrome 검사는 저장소 루트에서 `node snapshots/Codex/V7.12/validation712.cjs`를 실행합니다. 검사 환경에만 Google Chrome, 한글 글꼴, playwright-core가 필요합니다.
