<#
.SYNOPSIS
    OWASP Web Security Headers, Auth Guard, CSRF & Tooling Readiness Audit
.DESCRIPTION
    Audits https://skripsi-rizkym.wasmer.app for HTTP security headers, cookie flags,
    unauthenticated access guards, CSRF enforcement, and local SAST/Agent QA CLI status.
#>
param(
    [string]$BaseUrl = "https://skripsi-rizkym.wasmer.app"
)

$ErrorActionPreference = "Continue"
$OutputDir = Join-Path $PSScriptRoot "..\artifacts"
if (!(Test-Path $OutputDir)) { New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null }

Write-Host "=== 1. HTTP Security Headers Audit ===" -ForegroundColor Cyan
$resp = Invoke-WebRequest -Uri "$BaseUrl/hgm-masuk/login" -UseBasicParsing -MaximumRedirection 0
$headersObj = @{}
foreach ($k in $resp.Headers.Keys) {
    $headersObj[$k] = ($resp.Headers[$k] -join ", ")
}

$expectedHeaders = @(
    "Strict-Transport-Security",
    "Content-Security-Policy",
    "X-Frame-Options",
    "X-Content-Type-Options",
    "Referrer-Policy",
    "Permissions-Policy"
)

$headerFindings = @()
foreach ($h in $expectedHeaders) {
    $present = $resp.Headers.Keys -contains $h
    $val = if ($present) { ($resp.Headers[$h] -join ", ") } else { "MISSING" }
    Write-Host ("  {0,-28} : {1}" -f $h, $val)
    $headerFindings += [PSCustomObject]@{
        Header  = $h
        Present = $present
        Value   = $val
    }
}

Write-Host "`n=== 2. Unauthenticated Auth Guard (No Redirect Follow) ===" -ForegroundColor Cyan
$protectedPaths = @("/hgm-masuk", "/hgm-masuk/users", "/hgm-masuk/trips", "/hgm-masuk/vehicles", "/driver/dashboard")
$authGuardResults = @()
foreach ($p in $protectedPaths) {
    $req = [System.Net.HttpWebRequest]::Create("$BaseUrl$p")
    $req.Method = "GET"
    $req.AllowAutoRedirect = $false
    $req.Timeout = 15000
    try {
        $r = $req.GetResponse()
        $code = [int]$r.StatusCode
        $loc = $r.Headers["Location"]
        $r.Close()
    } catch [System.Net.WebException] {
        $respEx = $_.Exception.Response
        if ($respEx) {
            $code = [int]$respEx.StatusCode
            $loc = $respEx.Headers["Location"]
            $respEx.Close()
        } else {
            $code = 0; $loc = ""
        }
    }
    Write-Host ("  GET {0,-28} -> HTTP {1} (Location: {2})" -f $p, $code, $loc)
    $authGuardResults += [PSCustomObject]@{
        Path     = $p
        Status   = $code
        Location = "$loc"
    }
}

Write-Host "`n=== 3. CSRF Enforcement Check (POST without token) ===" -ForegroundColor Cyan
$csrfEndpoints = @("/logout", "/hgm-masuk/login", "/livewire/update")
$csrfResults = @()
foreach ($p in $csrfEndpoints) {
    $req = [System.Net.HttpWebRequest]::Create("$BaseUrl$p")
    $req.Method = "POST"
    $req.AllowAutoRedirect = $false
    $req.ContentLength = 0
    $req.Timeout = 15000
    try {
        $r = $req.GetResponse()
        $code = [int]$r.StatusCode
        $r.Close()
    } catch [System.Net.WebException] {
        $respEx = $_.Exception.Response
        if ($respEx) {
            $code = [int]$respEx.StatusCode
            $respEx.Close()
        } else {
            $code = 0
        }
    }
    Write-Host ("  POST {0,-27} -> HTTP {1}" -f $p, $code)
    $csrfResults += [PSCustomObject]@{
        Path   = $p
        Status = $code
    }
}

Write-Host "`n=== 4. External QA/Security Tooling Status (SonarQube / TestMu AI / Rook) ===" -ForegroundColor Cyan
$tools = @("sonar", "rook", "kane-cli", "postman", "newman")
$toolStatus = @()
foreach ($t in $tools) {
    $cmd = Get-Command $t -ErrorAction SilentlyContinue
    $status = if ($cmd) { "INSTALLED ($($cmd.Source))" } else { "NOT_INSTALLED" }
    Write-Host ("  {0,-12} : {1}" -f $t, $status)
    $toolStatus += [PSCustomObject]@{
        Tool   = $t
        Status = $status
    }
}

$auditBundle = [PSCustomObject]@{
    Target           = $BaseUrl
    Timestamp        = (Get-Date).ToString("o")
    ResponseHeaders  = $headersObj
    HeaderFindings   = $headerFindings
    AuthGuardResults = $authGuardResults
    CsrfResults      = $csrfResults
    ToolingStatus    = $toolStatus
}

$auditBundle | ConvertTo-Json -Depth 6 | Set-Content -Path (Join-Path $OutputDir "ps-security-audit.json") -Encoding UTF8
Write-Host "`nSaved to artifacts/ps-security-audit.json" -ForegroundColor Green
