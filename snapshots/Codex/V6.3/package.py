from pathlib import Path
import csv,json,zipfile
v='Codex_FWD_V6.3'
with open(v+'_Validation.csv','w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f)
 w.writerow(['시험','결과','근거'])
 for item in [
 ('사진 대조','PASS','12조건 48개 고유진동수 최대 오차 0.00490 Hz 이내. 모델 추정에 사용한 자료'),
 ('싱글 추가 검증','PASS','ksp 22 및 Jp 0.60 각각 3개 주파수 예측 일치'),
 ('V6.1 고정 기준','PASS','토크 200 N·m에서 1.803배, 설정 배율 2일 때 중심 2배 및 반폭 1.5배, 공진 설정 복원'),
 ('㉗~㉚ 고유진동수','PASS','20개 표시값의 반올림 범위 확인'),
 ('㉗~㉘ 진폭','대조','기본식 유지. 5점 평균 절대오차 0.007867 및 1점 절대오차 0.009665'),
 ('㉙ 동위상','보정','6점 평균 절대오차 0.096548 → 0.000084. 보정 자료에 대한 오차'),
 ('㉚ 교대위상','잠정','2차 최대 표시 약 0.71에 맞춰 0.707078. 개별 진폭과 보고서 미확인'),
 ('V6.3 사진 31점','보정 대조','절대오차 평균 0.002184, 최대 0.009832. 독립 검증 아님'),
 ('V6.3 더블 200 N·m 1× GMF','대조','1183 및 1455 rpm 사진 0.132 및 0.230, 추정 0.131606 및 0.229588'),
 ('보고서','PASS','2803 Hz 공진, 97개 워터폴 표본 및 인쇄용 측대역 표 확인'),
 ('모달 계산','PASS','400조건 전체 행렬 대조 최대 오차 2.01e-11 Hz 이내'),
 ('치합 응답','PASS','2400점 복소 응답 대조 최대 오차 5.85e-15 µm/N 이내'),
 ('모드 그림','PASS','강체 정지와 탄성 모드 변화, 일시정지'),
 ('워터폴','PASS','드래그 회전 및 시점 복원, 가진력·감쇠 변화'),
 ('측대역','PASS','더블 163개, 싱글 125개 후보 및 위상 검토'),
 ('기존 계산','PASS','7속 21행, 전륜 4속 20행 1000 rpm CSV V6.2와 동일'),
 ('실차 소음과 전체 변속기 공진 진폭','미평가','경계 조건과 계측 자료 필요')]:w.writerow(item)
files=[v+x for x in ['.html','_Phase.csv','_Amplitude.csv','_Example.json','_Start.json','_HANDOFF.md','_Example_Handoff.html','_Validation.csv','_A7_1000rpm.csv','_FWD_Example_1000rpm.csv']]
dev='reference.log modal-check.py modal-check.log build.py template.html lab.js nv.js nv.css cases.json Codex_FWD_V5.2_Example.json package.py'.split()+sorted(str(p) for p in Path('.').glob('*.cjs'))
with zipfile.ZipFile(v+'_Muse_Kit.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in files:z.write(f)
 for f in dev:z.write(f,'dev/'+f)
