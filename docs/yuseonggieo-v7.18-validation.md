# V7.18 검증 기록

[Chrome 실행 로그](https://github.com/kslee017640/MUSE_Panetary_Gear_Simulator/actions/runs/51915292992) · [시험 소스](../snapshots/Codex/V7.18/)

- V7.13과 검증 행 대조. 전체 PASS 119, FAIL 0, WARNING 3, NOT TESTED 12. A7 PASS 34, FAIL 0, WARNING 1, NOT TESTED 2. 기존 미검증 항목은 유지합니다.
- 7개 모드 방정식 최대 잔차 2.85 × 10⁻¹⁴ 이하. 4단 3.684 / 1.723 / 1.000 / 0.731, 7단 스팬 8.1005. 독립 계산 443건 및 4단 수치 비교 4,035건.
- Linux Google Chrome 오프라인 실행. 1366·1024·768·390·360px 시작 화면, 구버전 2D 이전 및 재방문, WebGL 비활성 대체 화면, 고정 바, 도움말 헤더 점검. 모바일 에뮬레이션에서 검사한 화면의 문서 가로 넘침 0px, 콘솔 오류 0건.
- D2 전환 표시와 7개 모드 3D 라벨 배치 검사.
- 치합 상대속도 등식 238건, 복합 3종 오더 화면, 4단 2단 연동 및 P–I–M–T와 O–D 외접 치합 확인. 실측 NVH 검증은 NOT TESTED.
- 구형 JSON 상태 누락, 최고속 편집 210 → 190, 취소와 재실행 및 휠 회전수 차이 표시 확인.
- 장면 수 제한과 중복 지오메트리 공유 확인. 실기기 FPS와 메모리 사용량, 로딩 시간 단축폭은 NOT TESTED.
- NOT TESTED — 실물 Android Chrome, iOS, 실제 프린터. 모바일 검사는 데스크톱 Chrome의 터치 및 화면 에뮬레이션입니다.
