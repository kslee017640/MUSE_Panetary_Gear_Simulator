# MUSE Gear 개인 PC 실행기

Windows 10/11 x64용입니다. GitHub 저장소에 접근할 권한이 있는 개인 PC에만 사용하세요.

## 기존 실행기 업데이트

`development/v6.8`에서 업데이트하던 실행기는 새 ZIP의 `MUSE-Gear.exe`로 한 번 교체하세요. 기존 바로가기와 로컬 HTML은 그대로 두셔도 됩니다.

## 처음 한 번

1. ZIP 전체를 압축 해제합니다. 쓰기 가능한 개인 폴더에 두고 이후에는 폴더를 이동하지 마세요.
2. https://cli.github.com/ 에서 GitHub CLI를 설치합니다. 이미 설치하고 github.com 계정으로 로그인했다면 아래 로그인 과정은 생략합니다.
3. 새 터미널에서 다음 명령을 실행하고 저장소 권한이 있는 계정으로 브라우저 안내를 따라 로그인합니다.

    gh auth login --hostname github.com --web --git-protocol https

4. MUSE-Gear.exe를 실행합니다. 바탕화면에 MUSE Gear 바로가기가 생성됩니다. 윈도우에서 바로가기 생성이 제한되면 폴더에서 실행하세요. 실행 파일은 코드 서명이 없으므로 출처가 불확실하거나 실행이 차단되면 HTML을 직접 여세요.

## 사용 방법

- 바로가기를 실행할 때마다 kslee017640/MUSE_Panetary_Gear_Simulator 저장소의 `development` 브랜치에서 루트 index.html을 확인합니다. 내용이 바뀐 경우에만 HTML을 내려받습니다. 실행기 자체는 자동 갱신하지 않습니다.
- 다운로드한 크기, Git 객체 ID와 HTML 형식을 확인하고 같은 폴더의 index.html을 교체합니다. 이 파일을 직접 수정하면 다음 업데이트 때 덮어쓸 수 있습니다.
- 연결 또는 인증 실패 시 기존 index.html을 사용하며, 유효한 사본이 없으면 함께 제공된 V7.0.html을 엽니다. Chrome을 표준 위치에서 찾지 못하면 Windows 기본 연결 프로그램을 사용합니다.
- 열려 있는 화면과 개인 설계안은 자동 동기화되지 않습니다. 작업 내용을 JSON으로 저장한 후 바로가기로 새 버전을 열고 필요하면 JSON을 불러오세요. 실행기는 설계안이나 다른 파일을 업로드하지 않습니다.
- 로그인 확인 명령은 gh auth status 입니다. 실행기는 자체 인증 파일을 생성하지 않습니다. 로그인은 GitHub CLI가 관리합니다. 바로가기 경로를 바꾸려면 이전 바로가기를 삭제하고 새 위치에서 실행합니다.
- 회사 PC에서는 사내 규정에 맞는 단독 HTML을 사용하세요. 이 패키지의 HTML 파일은 암호화되지 않았습니다.

## 개발 및 검증

launcher 폴더에서 Go로 빌드합니다. 외부 Go 패키지를 사용하지 않습니다.

    go test -v .
    GOOS=windows GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o MUSE-Gear.exe .

배포 시 실행 파일과 이 안내문, V7.0.html 이름으로 복사한 snapshot/index_muse_V7.0.html을 같은 폴더에 둡니다. 테스트는 모의 GitHub 응답을 사용합니다. Windows 바로가기 생성, 실계정 인증 및 Chrome 실행은 별도로 확인해야 합니다.
