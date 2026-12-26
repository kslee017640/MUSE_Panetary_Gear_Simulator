# V7.19 검증 기록

[Chrome 검사 로그](https://github.com/kslee017640/MUSE_Panetary_Gear_Simulator/actions/runs/51919163571) · [검사 소스](../snapshots/Codex/V7.19/)

- Linux Google Chrome 오프라인 실행. 360px 터치 에뮬레이션에서 변속기 5종의 전진 및 후진 28개 선택지와 메인 체결 상태가 일치했습니다. 스크롤 후 단수 버튼 위치와 선택 상태, Campbell 메뉴 터치 및 단수 전환 후 분석 항목 유지, 메인 복귀를 확인했습니다.
- 싱글·더블은 단수 선택 버튼이 없습니다. 1366px에서 7단 NVH 분석 항목 9개와 중복 모델 선택 0개를 확인했습니다. 검사한 모바일 화면에서 가로 넘침 0px, 콘솔 오류 0건이었습니다.
- V7.13 기준 검증 행과 일치. 전체 PASS 119, FAIL 0, WARNING 3, NOT TESTED 12. A7 PASS 34, FAIL 0, WARNING 1, NOT TESTED 2.
- 4단 3.684 / 1.723 / 1.000 / 0.731, 7단 스팬 8.1005. 독립 계산 443건, 4단 수치 비교 4,035건, 상대속도 등식 238건을 확인했습니다.
- NOT TESTED — 실물 Android Chrome과 iOS, 실측 NVH, 실제 프린터. 실기기와 브라우저 에뮬레이션을 구분합니다.
