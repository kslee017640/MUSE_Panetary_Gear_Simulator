---
name: gear-transmission-review
description: 기어·유성기어·자동변속기 설계 검토와 시뮬레이터 검증에 사용한다. 헬리컬 잇수·축간거리·조립성, Willis 기어비, 동력흐름·클러치·브레이크, 피니언 하중·스러스트 방향·베어링, P2/P3 HEV 컨셉, A7TR1H 검산 및 HTML·시트 회귀시험에 적용한다. Use for gear mesh, planetary gear train and transmission design reviews.
---

# 기어와 변속기 설계 검토

검토할 자료의 버전과 설계 단계부터 기록한다. 한국어 요청에는 존댓말로 결론과 근거 수치를 먼저 쓴다. 분석 요청만 받은 경우 원본과 설계값을 유지한다.

## 작업 순서

1. 대상과 입력을 분리한다. 최신 도면·연결도·사양표·프로그램을 대조하고 각 값에 출처, 단위, 확정/가정/예시/미정 상태를 붙인다. 모순은 두 근거를 나란히 남긴다. 타 프로젝트의 계수나 단면 방향을 자동 적용하지 않는다.
2. 입력축·출력축·고정점·강결 노드·단별 체결표, 회전과 축력의 양의 방향을 먼저 그린다. 컨셉 단계에는 필요한 결정 순서와 기호식부터 제공한다. 결과를 바꾸는 누락 정보만 묻고 계산 가능한 부분은 계속한다.
3. 아래 자료 중 해당 범위를 읽고 원본 식과 별개의 경로로 검산한다. 단위, 극한조건, 토크·동력·작용반작용 잔차를 확인한다. 원본을 실행할 수 없으면 정적 검토로 범위를 한정한다.
4. 설계 가정, 산술 일치, 화면 동작, 실물 검증을 구별한다. 판정은 일치·불일치·조건부·미검증으로 나눈다. 입력 없는 항목에 합격을 부여하지 않는다.
5. 보고는 중요한 오류부터 재현 입력 → 기대값과 관측값 → 영향 → 최소 수정 → 재시험 순으로 쓴다. 컨셉은 다음에 결정할 입력과 결정 이유를 앞세운다. 시뮬레이터 검토 끝에는 사용자가 제외하지 않는 한 짧은 뮤즈 수정 프롬프트를 제공한다.

## 참고 자료

- [기어 기하·치합력·베어링](references/mesh.md) — 축간거리, 전위, 헬릭스, 피니언, 강도와 수명
- [유성기어와 변속기](references/train.md) — 단순·더블, Simpson, Ravigneaux, Lepelletier, 속도와 토크 연립식
- [P2/P3 컨셉 입력 순서](references/concept.md) — 요구성능에서 단비·잇수·패키지로, 4단 예시 포함
- [시뮬레이터 사례](references/muse.md) — MUSE V4.1 전용. 완료된 7단은 참고 검산용이며 4단 수치와 독립이다.
- [회귀시험과 보고 양식](references/review.md) — 독립 비교, 화면·CSV·재저장, 판정 양식

## 독립 계산

Python 3 표준 라이브러리만 사용한다. 다음 명령은 이 문서 폴더 기준이다. 다른 위치에서는 스크립트의 절대경로를 사용한다. 실제 입력을 받아 대체하고 예시 수치를 채택하지 않는다.

```sh
python3 scripts/gear_check.py --help
python3 scripts/gear_check.py mesh --mn 2 --z 40 --beta 20 --alpha 20 --hand RH --torque 100 --paths 4
python3 scripts/gear_check.py simple --sun 24 --ring 72 --planets 4
python3 scripts/gear_check.py cst --teeth 38 102 42 114 --torque 100
python3 scripts/gear_check.py a7 --gear R --torque 555.54 --rev-coef 0.60036
python3 scripts/test_gear.py
```

스크립트는 이상 정적 모델이며 수명·강도 승인에 사용하지 않는다. 일반 연결도는 train.md의 행렬을 만들고 gear_check.py의 solve 함수를 사용한다. 파일 실행이 불가능하면 같은 식으로 수계산하고 시험 여부를 명시한다.
