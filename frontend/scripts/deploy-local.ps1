#Requires -Version 7
# Build the last commit and install it on this Windows computer at https://ride.local (docs/deployment.md).
#   npm run deploy:local               install or update. Does nothing when this commit is already deployed
#   npm run deploy:local -- -Force     deploy again anyway
#   npm run remove:local               take ride.local off this computer
# It uses the certificate authority that this computer already trusts for Tutti, and leaves Tutti's gateway alone.
# Only the hosts file needs an administrator: Windows asks once at the first install and once at removal.
param([switch]$Force, [switch]$Remove)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true

$frontend = Split-Path $PSScriptRoot
$repo = Split-Path $frontend
$site = 'ride.local'
$address = '127.0.0.3'
$dest = Join-Path $env:LOCALAPPDATA 'Telo Ride 1'
$stage = Join-Path $dest 'build'
$tls = Join-Path $dest 'tls'
$tuttiTls = Join-Path $env:LOCALAPPDATA 'Tutti\tls'
$task = 'Telo Ride 1'
$hosts = Join-Path $env:SystemRoot 'System32\drivers\etc\hosts'
$entry = "$address $site # Added by Telo Ride 1"

function Say($text) { Write-Host "deploy-local: $text" }
function Get-Deployed { try { "$(Invoke-RestMethod "https://$site/version.txt" -TimeoutSec 5)".Trim() } catch { '' } }
function Test-Entry { (Get-Content $hosts) -contains $entry }
# Runs as administrator, after Windows has asked.
function Invoke-Elevated($script) {
    $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes("`$ErrorActionPreference='Stop'; $script"))
    $p = Start-Process pwsh -Verb RunAs -WindowStyle Hidden -Wait -PassThru -ArgumentList '-NoProfile', '-EncodedCommand', $encoded
    if ($p.ExitCode) { throw 'The hosts file could not be changed' }
}
# Deletes the link to node_modules by itself, so that nothing follows it into the repository.
function Remove-Stage {
    $link = Join-Path $stage 'frontend\node_modules'
    if (Test-Path $link) { [IO.Directory]::Delete($link, $false) }
    if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
}
# Stops the server and waits until its address is free. Stopping the task ends conhost but can leave node running, so
# node is stopped too, found by the script it runs.
function Stop-Server {
    if (Get-ScheduledTask $task -ErrorAction Ignore) { Stop-ScheduledTask $task }
    Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
        Where-Object { $_.CommandLine -and $_.CommandLine.Contains("$dest\serve-local.mjs") } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction Ignore }
    foreach ($i in 1..50) {
        if (-not (Get-NetTCPConnection -LocalAddress $address -State Listen -ErrorAction Ignore)) { return }
        Start-Sleep -Milliseconds 200
    }
    throw "The server on $address did not stop"
}
# A certificate for ride.local, signed by Tutti's authority. Kept until it nears its end or the authority changes.
function Update-Certificate {
    $certFile = Join-Path $tls "$site.pem"
    $keyFile = Join-Path $tls "$site-key.pem"
    $ca = [Security.Cryptography.X509Certificates.X509Certificate2]::CreateFromPemFile("$tuttiTls\ca.pem", "$tuttiTls\ca-key.pem")
    if ((Test-Path $certFile) -and (Test-Path $keyFile)) {
        $old = [Security.Cryptography.X509Certificates.X509Certificate2]::CreateFromPem((Get-Content $certFile -Raw))
        $chain = [Security.Cryptography.X509Certificates.X509Chain]::new()
        $chain.ChainPolicy.RevocationMode = 'NoCheck'
        $chain.ChainPolicy.TrustMode = 'CustomRootTrust'
        [void]$chain.ChainPolicy.CustomTrustStore.Add($ca)
        if ($old.NotAfter -gt (Get-Date).AddDays(30) -and $chain.Build($old)) { return }
    }
    $key = [Security.Cryptography.RSA]::Create(2048)
    $request = [Security.Cryptography.X509Certificates.CertificateRequest]::new("CN=$site", $key, 'SHA256', [Security.Cryptography.RSASignaturePadding]::Pkcs1)
    $names = [Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new()
    $names.AddDnsName($site)
    $use = [Security.Cryptography.OidCollection]::new()
    [void]$use.Add([Security.Cryptography.Oid]::new('1.3.6.1.5.5.7.3.1')) # a web server
    $request.CertificateExtensions.Add($names.Build())
    $request.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509EnhancedKeyUsageExtension]::new($use, $false))
    $request.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($false, $false, 0, $false))
    $request.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509KeyUsageExtension]::new('DigitalSignature, KeyEncipherment', $true))
    $serial = [Security.Cryptography.RandomNumberGenerator]::GetBytes(16)
    $serial[0] = ($serial[0] -band 0x7F) -bor 1
    $now = [DateTimeOffset]::UtcNow
    $cert = $request.Create($ca, $now.AddMinutes(-5), $now.AddDays(820), $serial)
    New-Item -ItemType Directory -Force $tls | Out-Null
    Set-Content $keyFile $key.ExportPkcs8PrivateKeyPem()
    Set-Content $certFile $cert.ExportCertificatePem()
}

if ($Remove) {
    if (Test-Entry) { Invoke-Elevated "Set-Content '$hosts' @(Get-Content '$hosts' | Where-Object { `$_ -ne '$entry' })" }
    Stop-Server
    if (Get-ScheduledTask $task -ErrorAction Ignore) { Unregister-ScheduledTask $task -Confirm:$false }
    Remove-Stage
    if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
    Say "https://$site is removed"
    exit 0
}

if (-not (Test-Path "$tuttiTls\ca-key.pem")) { throw "Tutti's local certificate authority is not installed on this computer" }

# One deploy at a time. A second one waits, then finds its commit deployed or deploys it.
$lock = [Threading.Mutex]::new($false, 'Local\TeloRide1Deploy')
try { [void]$lock.WaitOne() } catch [Threading.AbandonedMutexException] { }
$commit = git -C $repo rev-parse HEAD
if (-not $Force -and (Get-Deployed) -eq $commit) { Say "$commit is already deployed"; exit 0 }

# Build exactly what is committed, away from the working tree.
Remove-Stage
try {
    New-Item -ItemType Directory -Force $stage | Out-Null
    git -C $repo archive -o "$stage\src.tar" $commit frontend
    & "$env:SystemRoot\System32\tar.exe" -xf "$stage\src.tar" -C $stage
    Remove-Item "$stage\src.tar"
    Push-Location $frontend
    try { npm ls --silent *> $null } catch { npm ci --no-audit --no-fund } finally { Pop-Location }
    New-Item -ItemType Junction "$stage\frontend\node_modules" -Target "$frontend\node_modules" | Out-Null
    Say "building $commit"
    Push-Location "$stage\frontend"
    try { npm run --silent build } finally { Pop-Location }
    $built = "$stage\frontend\dist\ride\browser"
    # As the Azure deploy does: a changed worker is what makes a browser take its new headers.
    Add-Content "$built\ngsw-worker.js" "`n// $commit"
    Set-Content "$built\version.txt" $commit -NoNewline
    Update-Certificate

    # The server reads the host configuration when it starts, so each deploy restarts it.
    Stop-Server
    if (Test-Path "$dest\wwwroot") { Remove-Item "$dest\wwwroot" -Recurse -Force }
    Move-Item $built "$dest\wwwroot"
    Copy-Item "$PSScriptRoot\serve-local.mjs", "$PSScriptRoot\static-host.mjs" $dest
} finally { Remove-Stage }

# The server starts when this person signs in, without a window.
if (-not (Get-ScheduledTask $task -ErrorAction Ignore)) {
    $user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
    $node = (Get-Command node.exe).Source
    Register-ScheduledTask $task `
        -Action (New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\conhost.exe" -Argument "--headless `"$node`" `"$dest\serve-local.mjs`"") `
        -Trigger (New-ScheduledTaskTrigger -AtLogOn -User $user) `
        -Principal (New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited) `
        -Settings (New-ScheduledTaskSettingsSet -ExecutionTimeLimit 0 -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)) | Out-Null
}
Start-ScheduledTask $task

# The name: ride.local is this computer, and only this computer.
if (-not (Test-Entry)) {
    Say "Windows will ask for permission to add $site to the hosts file"
    Invoke-Elevated "[IO.File]::AppendAllText('$hosts', [Environment]::NewLine + '$entry' + [Environment]::NewLine); ipconfig /flushdns"
}

foreach ($i in 1..30) {
    if ((Get-Deployed) -eq $commit) { Say "https://$site is up ($commit)"; exit 0 }
    Start-Sleep 1
}
throw "https://$site did not answer with $commit"
