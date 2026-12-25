# V7.2 · 투명 렌즈

[Liquid Glass UI의 Clear 카드](https://liquidglass.onemorethink.dev/docs/card)와 [탭](https://liquidglass.onemorethink.dev/docs/tabs)의 동작을 참고했습니다. 외부 패키지를 추가하지 않고 단일 HTML에 구현했습니다.

## 확인 방법

1. 상단 탭 뒤의 격자와 곡선을 따라가면 유리 중앙에서 선명하게 이어지다가 테두리에서 휘어집니다.
2. 선택된 탭을 길게 누르면 컬러 강조가 사라지고 터치 위치에서 투명 렌즈가 부풀어 오릅니다.
3. 메인에서 부품으로 이동하면 렌즈가 분석 탭 위를 지나갑니다. 안착한 항목은 다시 색상으로 강조합니다. 시스템에서 동작 줄이기를 사용하면 이동 및 롤링 효과를 생략합니다.

## 구현과 제한

- glass72.js에서 둥근 사각형의 가장자리까지 거리를 계산합니다. WebGL2 셰이더가 작은 굴절 지도 4개를 한 차례 만들고, Chromium의 SVG feDisplacementMap이 실제 배경을 렌즈 안에서 변형합니다. WebGL2를 사용할 수 없으면 같은 지도를 CPU로 계산합니다.
- 유리 표면에 적용했던 18px 블러를 제거했습니다. 선명한 중앙과 가장자리 반사광을 분리했습니다. 기존 차트와 기어의 렌더링 코드는 유지했습니다.
- Chromium 외 브라우저에서는 투명한 면, 반사광 및 이동 효과를 제공합니다. 실제 배경 굴절은 지원되는 Chromium에서 활성화됩니다.
- snapshots/Codex/V7.2에서 python3 build.py, node package-auto.cjs로 빌드합니다. 루트 index.html과 snapshot/index_muse_V7.2.html의 내용은 동일합니다.
