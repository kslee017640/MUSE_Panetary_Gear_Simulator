package main

import (
	"bytes"
	"context"
	"crypto/sha1"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"time"
)

const endpoint = "repos/kslee017640/MUSE_Panetary_Gear_Simulator/contents/index.html?ref=development%2Fv6.8"
const raw = "application/vnd.github.raw+json"
const meta = "application/vnd.github+json"

// Git blob ID for matching the version returned by the GitHub Contents API.
func blob(data []byte) string {
	h := sha1.New()
	fmt.Fprintf(h, "blob %d\x00", len(data))
	h.Write(data)
	return fmt.Sprintf("%x", h.Sum(nil))
}
func valid(data []byte) bool {
	return bytes.HasPrefix(bytes.TrimSpace(data), []byte("<!doctype html>")) &&
		bytes.Contains(data, []byte("<title>유성기어 시뮬레이터")) &&
		bytes.HasSuffix(bytes.TrimSpace(data), []byte("</html>"))
}

func api(accept string) ([]byte, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, "gh.exe", "api", "--hostname", "github.com", endpoint, "-H", "Accept: "+accept)
	cmd.Env = append(os.Environ(), "GH_PROMPT_DISABLED=1", "GH_NO_UPDATE_NOTIFIER=1")
	return cmd.Output()
}

func update(file string, get func(string) ([]byte, error)) (string, error) {
	data, err := get(meta)
	if err != nil {
		return "", err
	}
	var m struct {
		SHA  string
		Size int
	}
	if json.Unmarshal(data, &m) != nil || len(m.SHA) != 40 || m.Size <= 0 || m.Size > 64<<20 {
		return "", errors.New("metadata")
	}
	if local, e := os.ReadFile(file); e == nil && valid(local) && blob(local) == m.SHA {
		return "최신 버전입니다.", nil
	}
	data, err = get(raw)
	if err != nil {
		return "", err
	}
	if len(data) != m.Size || !valid(data) || blob(data) != m.SHA {
		return "", errors.New("invalid download")
	}
	tmp, err := os.CreateTemp(filepath.Dir(file), "muse-*.tmp")
	if err != nil {
		return "", err
	}
	defer os.Remove(tmp.Name())
	_, err = tmp.Write(data)
	if err == nil {
		err = tmp.Sync()
	}
	closeErr := tmp.Close()
	if err != nil {
		return "", err
	}
	if closeErr != nil {
		return "", closeErr
	}
	if err = os.Rename(tmp.Name(), file); err != nil {
		return "", err
	}
	return "업데이트를 완료했습니다.", nil
}

func shortcut(exe string) error {
	ps := filepath.Join(os.Getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe")
	cmd := exec.Command(ps, "-NoProfile", "-NonInteractive", "-Command", `$ErrorActionPreference='Stop'
 $path=Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'MUSE Gear.lnk'
 if (!(Test-Path -LiteralPath $path)) {
 $link=(New-Object -ComObject WScript.Shell).CreateShortcut($path)
 $link.TargetPath=$env:MUSE_EXE
 $link.WorkingDirectory=Split-Path -LiteralPath $env:MUSE_EXE
 $link.Save()
 }`)
	cmd.Env = append(os.Environ(), "MUSE_EXE="+exe)
	return cmd.Run()
}
func open(file string) error {
	for _, key := range []string{"ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"} {
		if root := os.Getenv(key); root != "" {
			chrome := filepath.Join(root, "Google", "Chrome", "Application", "chrome.exe")
			if exec.Command(chrome, file).Start() == nil {
				return nil
			}
		}
	}
	return exec.Command(filepath.Join(os.Getenv("SystemRoot"), "explorer.exe"), file).Start()
}
func run() error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	dir := filepath.Dir(exe)
	file := filepath.Join(dir, "index.html")
	if shortcut(exe) != nil {
		fmt.Println("바로가기 생성 실패. 폴더에서 직접 실행할 수 있습니다.")
	}
	fmt.Println("MUSE Gear | development/v6.8 업데이트 확인 중")
	msg, err := update(file, api)
	if err != nil {
		fmt.Println("업데이트 확인 또는 적용 실패. 저장된 버전을 엽니다.")
		if errors.Is(err, exec.ErrNotFound) {
			fmt.Println("자동 업데이트에는 GitHub CLI 설치가 필요합니다. https://cli.github.com/")
		} else {
			fmt.Println("인터넷, 폴더 쓰기 권한 및 gh auth status 를 확인하세요.")
		}
		time.Sleep(4 * time.Second)
	} else {
		fmt.Println(msg)
	}
	for _, path := range []string{file, filepath.Join(dir, "V7.0.html")} {
		if data, e := os.ReadFile(path); e == nil && valid(data) {
			return open(path)
		}
	}
	return errors.New("no local file")
}
func main() {
	if err := run(); err != nil {
		fmt.Println("실행 실패. 압축을 모두 풀고 V7.0.html 또는 index.html을 직접 열어 주세요.")
		fmt.Println("Enter 키를 누르면 종료합니다.")
		fmt.Scanln()
	}
}
