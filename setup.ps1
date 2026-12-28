param([switch]$Remove)
$ErrorActionPreference = 'Stop'
$lnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'x-panel-server.lnk'
$server = Join-Path $PSScriptRoot 'server\server.js'

# 이 폴더의 서버가 이미 켜져 있으면 먼저 끈다
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
    Where-Object { $_.CommandLine -and $_.CommandLine.Contains($server) } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force }

if ($Remove) {
    if (Test-Path -LiteralPath $lnk) { Remove-Item -LiteralPath $lnk }
    Write-Host '서버를 끄고 자동 실행을 해제했어요. 크롬 확장 프로그램은 chrome://extensions 에서 삭제하세요.'
    return
}

$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { Write-Host 'Node.js가 없어요. https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 실행하세요.'; return }
if (-not (Get-Command claude -ErrorAction SilentlyContinue)) { Write-Host 'Claude Code가 없어요. 설치하고 로그인한 뒤 다시 실행하세요.'; return }

# 창 없이 서버를 켜고, 로그인할 때 자동으로 켜지게 등록
$s = (New-Object -ComObject WScript.Shell).CreateShortcut($lnk)
$s.TargetPath = "$env:SystemRoot\System32\conhost.exe"
$s.Arguments = "--headless `"$node`" `"$server`""
$s.WorkingDirectory = $PSScriptRoot
$s.Save()
Start-Process $s.TargetPath -ArgumentList $s.Arguments -WindowStyle Hidden
Start-Sleep -Seconds 2
$h = Invoke-RestMethod http://127.0.0.1:8765/health
if (-not $h.claude) { Write-Host '서버는 켜졌지만 Claude Code 실행 파일을 찾지 못했어요.'; return }

Write-Host ''
Write-Host '서버가 켜졌어요. 이제 크롬에서 한 번만 해 주세요.'
Write-Host '  1. 주소창에 chrome://extensions 입력'
Write-Host '  2. 오른쪽 위 "개발자 모드" 켜기'
Write-Host '  3. "압축해제된 확장 프로그램을 로드합니다" 누르고 아래 폴더 선택'
Write-Host "     $(Join-Path $PSScriptRoot 'extension')"
Write-Host '  4. X 페이지 새로고침 (F5)'
