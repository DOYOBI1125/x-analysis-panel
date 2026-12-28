param([switch]$Remove, [switch]$NativeHostOnly)
$ErrorActionPreference = 'Stop'
$lnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'x-panel-server.lnk'
$server = Join-Path $PSScriptRoot 'server\server.js'
$port = 8765
$serverPattern = '(?i)\s+"?' + [regex]::Escape($server) + '"?\s*$'
$nativeKey = 'HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.x_analysis_panel.start_server'
$nativeManifest = Join-Path $PSScriptRoot 'server\native-host-manifest.json'

function Register-NativeHost($node) {
    if ((Test-Path -LiteralPath $nativeKey) -and (Get-Item -LiteralPath $nativeKey).GetValue('') -ne $nativeManifest) {
        throw '다른 경로의 Native Messaging 호스트가 이미 등록되어 있어요.'
    }
    $json = & $node (Join-Path $PSScriptRoot 'server\native-host.js') --manifest
    if ($LASTEXITCODE -ne 0 -or -not $json) { throw 'Native Messaging 설정을 만들지 못했어요.' }
    $config = $json | ConvertFrom-Json
    if (@($config.allowed_origins).Count -ne 1 -or $config.allowed_origins[0] -cnotmatch '^chrome-extension://[a-p]{32}/$' -or
        -not (Test-Path -LiteralPath $config.path -PathType Leaf)) { throw 'Native Messaging 설정이 올바르지 않아요.' }
    if (-not (Test-Path -LiteralPath $nativeManifest -PathType Leaf) -or
        [IO.File]::ReadAllText($nativeManifest) -cne $json) {
        [IO.File]::WriteAllText($nativeManifest, $json, [Text.UTF8Encoding]::new($false))
    }
    if (-not (Test-Path -LiteralPath $nativeKey)) {
        New-Item -Path $nativeKey -Force | Out-Null
        Set-Item -LiteralPath $nativeKey -Value $nativeManifest
    }
}

function Get-PanelHealth {
    try {
        Invoke-RestMethod -Uri "http://127.0.0.1:$port/health" -TimeoutSec 1 -MaximumRedirection 0
    } catch { return $null }
}

function Find-Chrome {
    $command = Get-Command chrome.exe -CommandType Application -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }
    foreach ($hive in 'HKCU:', 'HKLM:') {
        $key = "$hive\Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe"
        if (Test-Path -LiteralPath $key) {
            $exe = (Get-Item -LiteralPath $key).GetValue('')
            if ($exe -and (Test-Path -LiteralPath $exe -PathType Leaf)) { return $exe }
        }
    }
    foreach ($folder in @($env:LOCALAPPDATA, $env:ProgramFiles, ${env:ProgramFiles(x86)})) {
        if (-not $folder) { continue }
        $exe = Join-Path $folder 'Google\Chrome\Application\chrome.exe'
        if (Test-Path -LiteralPath $exe -PathType Leaf) { return $exe }
    }
}

if ($NativeHostOnly) {
    if ($Remove) { throw '서버 호스트 등록과 제거는 동시에 할 수 없어요.' }
    $node = (Get-Command node -ErrorAction Stop).Source
    Register-NativeHost $node
    return
}

if ($Remove) {
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
        Where-Object CommandLine -Match $serverPattern |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
    if ((Test-Path -LiteralPath $nativeKey) -and (Get-Item -LiteralPath $nativeKey).GetValue('') -eq $nativeManifest) {
        Remove-Item -LiteralPath $nativeKey
    }
    if (Test-Path -LiteralPath $lnk) {
        $shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($lnk)
        if ($shortcut.Arguments -match $serverPattern) { Remove-Item -LiteralPath $lnk }
    }
    Write-Host '서버를 끄고 자동 실행을 해제했어요. 크롬 확장 프로그램은 chrome://extensions 에서 삭제하세요.'
    return
}

$node = (Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue).Source
if (-not $node) { Write-Host 'Node.js가 필요해요. https://nodejs.org 에서 LTS 버전을 직접 설치해 주세요.'; exit 1 }
& $node -e 'process.exit(typeof fetch === typeof Function ? 0 : 1)'
if ($LASTEXITCODE -ne 0) { Write-Host '현재 Node.js에는 필요한 기능이 없어요. https://nodejs.org 에서 LTS 버전을 설치해 주세요.'; exit 1 }

$guard = [Threading.Mutex]::new($false, 'Local\XAnalysisPanelSetup')
$locked = $false
try {
    try { $locked = $guard.WaitOne(0) } catch [Threading.AbandonedMutexException] { $locked = $true }
    if (-not $locked) { Write-Host '다른 설치 창에서 설정 중이에요. 그 창의 안내를 따라 주세요.'; exit 1 }

    $listener = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
    $h = Get-PanelHealth
    if ($listener.Count -or $h) {
        if ($listener.Count -ne 1) { Write-Host "$port 포트의 서버를 확인하지 못했어요. 기존 프로세스는 종료하지 않았어요."; exit 1 }
        $owner = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener[0].OwningProcess)"
        if ($owner.Name -ne 'node.exe' -or $owner.CommandLine -notmatch $serverPattern) {
            Write-Host "$port 포트는 다른 프로그램이나 설치본이 사용 중이에요. 먼저 해당 프로그램 상태를 확인해 주세요."
            exit 1
        }
        if ($h.ok -ne $true) { Write-Host '이 설치의 서버가 응답하지 않아요. 기존 프로세스는 종료하지 않았어요.'; exit 1 }
        Write-Host '이미 실행 중인 해석 서버를 그대로 사용해요.'
    } else {
        $claude = Get-Command claude -CommandType Application -ErrorAction SilentlyContinue
        if (-not $claude -and -not (Test-Path -LiteralPath (Join-Path $env:USERPROFILE '.local\bin\claude.exe')) -and
            -not (Test-Path -LiteralPath (Join-Path $env:APPDATA 'npm\claude.cmd'))) {
            Write-Host 'Claude Code가 필요해요. https://code.claude.com/docs/en/setup 에서 직접 설치하고 claude로 로그인해 주세요.'
            exit 1
        }
        $hostPath = "$env:SystemRoot\System32\conhost.exe"
        $serverArgs = "--headless `"$node`" `"$server`""
        Start-Process -FilePath $hostPath -ArgumentList $serverArgs -WorkingDirectory $PSScriptRoot -WindowStyle Hidden
        for ($i = 0; $i -lt 8 -and $h.ok -ne $true; $i++) {
            Start-Sleep -Milliseconds 350
            $h = Get-PanelHealth
        }
        if ($h.ok -ne $true) { Write-Host '해석 서버를 시작하지 못했어요. server\server-diagnostics.ndjson을 확인해 주세요.'; exit 1 }
        Write-Host '로컬 해석 서버를 시작했어요.'
    }

    if ($h.claude -ne $true) { Write-Host '서버는 응답하지만 Claude Code 실행 파일을 찾지 못했어요. Claude Code 설치 경로를 확인해 주세요.'; exit 1 }
    $listener = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
    if ($listener.Count -ne 1 -or $listener[0].LocalAddress -ne '127.0.0.1') { Write-Host '로컬 해석 서버의 주소를 확인하지 못했어요.'; exit 1 }
    $owner = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener[0].OwningProcess)"
    if ($owner.Name -ne 'node.exe' -or $owner.CommandLine -notmatch $serverPattern) { Write-Host '다른 서버가 포트를 사용 중이에요.'; exit 1 }

    $s = (New-Object -ComObject WScript.Shell).CreateShortcut($lnk)
    $hostPath = "$env:SystemRoot\System32\conhost.exe"
    $serverArgs = "--headless `"$node`" `"$server`""
    if ($s.TargetPath -ne $hostPath -or $s.Arguments -ne $serverArgs -or $s.WorkingDirectory -ne $PSScriptRoot) {
        $s.TargetPath = $hostPath
        $s.Arguments = $serverArgs
        $s.WorkingDirectory = $PSScriptRoot
        $s.Save()
    }
    try { Register-NativeHost $node } catch { Write-Warning '패널의 서버 다시 켜기를 등록하지 못했어요. 설치.cmd로 서버를 켤 수 있어요.' }

    Write-Host ''
    Write-Host 'Chrome에서 확장을 사용할 프로필을 선택해 주세요.'
    Write-Host '  1. chrome://extensions에서 개발자 모드를 켜세요.'
    Write-Host '  2. 새 설치는 압축해제된 확장 프로그램을 로드합니다를 눌러 아래 폴더를 선택하세요.'
    Write-Host "     $(Join-Path $PSScriptRoot 'extension')"
    Write-Host '  3. 이미 등록했다면 확장 카드의 새로고침을 누르고, X 탭을 새로고침하세요.'
    Write-Host '  개발자 모드나 로드 버튼이 관리 정책으로 제한되면 조직 관리자에게 확인해 주세요.'
    Write-Host '  Claude Code 로그인은 터미널에서 claude를 실행해 직접 완료해 주세요.'
    $chrome = Find-Chrome
    if (-not $chrome) { Write-Warning 'Chrome을 찾지 못했어요. https://www.google.com/chrome/ 에서 설치한 뒤 chrome://extensions를 직접 열어 주세요.'; exit 1 }
    try { Start-Process -FilePath $chrome -ArgumentList 'chrome://extensions/' }
    catch { Write-Warning '확장 관리 화면을 열지 못했어요. Chrome 주소창에서 chrome://extensions를 직접 열어 주세요.'; exit 1 }
} catch {
    Write-Warning '설치 중 오류가 발생했어요. 현재 폴더의 쓰기 권한과 서버 진단 로그를 확인해 주세요.'
    exit 1
} finally {
    if ($locked) { $guard.ReleaseMutex() }
    $guard.Dispose()
}
