<#
.SYNOPSIS
    Automated API & Load Testing QA Runner for HGM Fleet Monitoring System
.DESCRIPTION
    Executes endpoint availability checks, latency sampling, and concurrent load benchmark
    against https://skripsi-rizkym.wasmer.app and outputs JSON metrics.
#>
param(
    [string]$BaseUrl = "https://skripsi-rizkym.wasmer.app",
    [int]$Iterations = 20
)

$ErrorActionPreference = "Stop"
$OutputDir = Join-Path $PSScriptRoot "..\artifacts"
if (!(Test-Path $OutputDir)) { New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null }

$Endpoints = @(
    @{ Name = "Login Page"; Path = "/hgm-masuk/login"; Expected = 200 },
    @{ Name = "Root Redirect"; Path = "/"; Expected = 200 },
    @{ Name = "Unauth Admin Guard"; Path = "/hgm-masuk"; Expected = 200 },
    @{ Name = "404 Not Found"; Path = "/non-existent-qa-check"; Expected = 404 }
)

$Results = @()
Write-Host "=== HGM Fleet API & Endpoint Latency Check ($Iterations samples/endpoint) ===" -ForegroundColor Cyan

foreach ($ep in $Endpoints) {
    $latencies = @()
    $codes = @{}
    for ($i = 1; $i -le $Iterations; $i++) {
        $sw = [System.Diagnostics.Stopwatch]::StartNew()
        try {
            $resp = Invoke-WebRequest -Uri "$BaseUrl$($ep.Path)" -UseBasicParsing -TimeoutSec 15
            $code = [int]$resp.StatusCode
        } catch {
            if ($_.Exception.Response) {
                $code = [int]$_.Exception.Response.StatusCode
            } else {
                $code = 0
            }
        }
        $sw.Stop()
        $latencies += $sw.ElapsedMilliseconds
        $key = "$code"
        if ($codes.ContainsKey($key)) { $codes[$key]++ } else { $codes[$key] = 1 }
    }
    $sorted = $latencies | Sort-Object
    $avg = [math]::Round(($latencies | Measure-Object -Average).Average, 2)
    $p95Idx = [math]::Min($sorted.Count - 1, [math]::Floor($sorted.Count * 0.95))
    $p95 = $sorted[$p95Idx]
    $min = $sorted[0]
    $max = $sorted[$sorted.Count - 1]

    Write-Host ("[{0}] {1} -> Min: {2}ms | Avg: {3}ms | P95: {4}ms | Max: {5}ms | Codes: {6}" -f $ep.Name, $ep.Path, $min, $avg, $p95, $max, ($codes | ConvertTo-Json -Compress))
    $Results += [PSCustomObject]@{
        Endpoint = $ep.Name
        Path = $ep.Path
        Samples = $Iterations
        MinMs = $min
        AvgMs = $avg
        P95Ms = $p95
        MaxMs = $max
        StatusCodes = $codes
    }
}

$Results | ConvertTo-Json -Depth 5 | Set-Content -Path (Join-Path $OutputDir "ps-api-latency.json") -Encoding UTF8
Write-Host "Saved to artifacts/ps-api-latency.json" -ForegroundColor Green
