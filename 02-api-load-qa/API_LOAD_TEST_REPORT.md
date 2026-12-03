# Automated API & Load Testing Report — HGM Fleet Monitoring System

**Document ID:** `API-LOAD-HGM-02`  
**Target System:** `https://skripsi-rizkym.wasmer.app`  
**Execution Date:** 2026-12-03  
**Tools:** Playwright `APIRequestContext`, Newman CLI (Postman Collection v2.1), PowerShell `.ps1` Latency Sampler, Node.js Concurrent HTTP Load Runner (`k6/load-test.js` included for CI)  

---

## 1. Executive Summary

- **Playwright API Contract Suite:** **6 / 6 PASSED (100%)** in `14.2s`.
- **Postman / Newman CLI Run:** **5 requests executed, 7 / 7 assertions passed** in `4.3s` when run with `--ignore-redirects` (`avg 779ms`). Note: without `--ignore-redirects`, Newman follows HTTP `302` redirects on `POST /logout` → `200 Login Page` (6/7 assertions).
- **PowerShell Endpoint Latency Sampler:** **80 total requests** (20 samples × 4 endpoints) — **0% error rate**.
- **Concurrent Load Benchmark (10 Virtual Users):** **160 total requests** across `/hgm-masuk/login` (100 req) and `/hgm-masuk` (60 req) — **0% error rate**, **13.64–17.21 RPS**, P95 latency `1428–1756 ms`.
- **Tooling Note:** `k6` binary was not installed locally, so `k6/load-test.js` is provided for CI/k6 environments while real concurrent load execution was performed using `load-runner.mjs` and PowerShell `scripts/run-api-load-qa.ps1`.

---

## 2. Playwright API Contract Test Results

| Test ID | Endpoint | Expected | Observed Status | Latency (ms) | Result |
|---|---|---|---:|---:|---|
| `API-01` | `GET /hgm-masuk/login` | `200` + CSRF token | `200` | 1,300 | **PASS** |
| `API-02` | `GET /hgm-masuk` (Unauthenticated) | `302` → `/hgm-masuk/login` | `302` | 920 | **PASS** |
| `API-03` | `GET /driver/dashboard` (Unauthenticated) | `302` redirect | `302` | 870 | **PASS** |
| `API-04` | `GET /api/v1/non-existent-qa` | `404 Not Found` | `404` | 882 | **PASS** |
| `API-05` | `POST /hgm-masuk/login` (Direct POST) | `405` (Livewire handles POST) | `405` | 927 | **PASS** |
| `API-06` | Authenticated Admin routes (`/hgm-masuk`, `/vehicles`, `/trips`, `/fleet-monitoring`, `/haversine`) | `200` within SLA | `200` (all 5) | ≤ 1,600/req | **PASS** |

---

## 3. Postman / Newman CLI Execution Summary

Executed via `npx.cmd -y newman run postman/HGM_Fleet_API.postman_collection.json -e postman/HGM_Fleet_Env.postman_environment.json --ignore-redirects`:

- **Total Requests:** 5 | **Total Assertions:** 7 (**7 Passed, 0 Failed**)
- **Total Duration:** `4.3s` | **Total Data Received:** `61.67 kB`
- **Average Response Time:** `779 ms` (Min: `465 ms`, Max: `1939 ms`, StdDev: `579 ms`)
- **Redirect Note:** Running without `--ignore-redirects` causes Newman to follow the `302` redirect on `POST /logout` → `200 OK` (`/hgm-masuk/login`), which triggers an assertion mismatch unless redirects are ignored.

---

## 4. PowerShell `.ps1` Endpoint Latency Sampling (20 Samples / Endpoint)

| Endpoint | Path | Samples | Min (ms) | Avg (ms) | P95 (ms) | Max (ms) | Status Codes |
|---|---|---:|---:|---:|---:|---:|---|
| Login Page | `/hgm-masuk/login` | 20 | 396 | 501.6 | 1647 | 1647 | `200: 20` |
| Root Redirect | `/` | 20 | 345 | 357.05 | 381 | 381 | `200: 20` |
| Unauth Admin Guard | `/hgm-masuk` | 20 | 706 | 754.35 | 989 | 989 | `200: 20` |
| 404 Not Found | `/non-existent-qa-check` | 20 | 364 | 475.8 | 1802 | 1802 | `404: 20` |

---

## 5. Concurrent Load Test Results (`load-runner.mjs` — 10 Concurrent VUs)

| Endpoint | Concurrency | Total Req | Duration (s) | Throughput (RPS) | Min (ms) | Avg (ms) | P50 (ms) | P95 (ms) | P99 (ms) | Max (ms) | Error Rate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `/hgm-masuk/login` | 10 | 100 | 7.33 | **13.64** | 413 | 634 | 510 | 1756 | 1812 | 1812 | **0.00%** (`200: 100`) |
| `/hgm-masuk` | 10 | 60 | 3.49 | **17.21** | 408 | 549 | 509 | 1428 | 1507 | 1507 | **0.00%** (`302: 60`) |

### Key Observations
1. **Zero Failures Under 10-VU Concurrency:** All 160 concurrent requests completed with `0` socket/5xx errors.
2. **Tail Latency:** P50 is fast (~`510 ms`), while P95/P99 spikes to `1.4s–1.8s` due to serverless/edge cold or PHP worker scheduling on Wasmer.
