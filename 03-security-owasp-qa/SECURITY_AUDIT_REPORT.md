# Web Security & OWASP QA Audit Report — HGM Fleet Monitoring System

**Document ID:** `SEC-OWASP-HGM-03`  
**Target System:** `https://skripsi-rizkym.wasmer.app`  
**Execution Date:** 2026-12-03  
**Tools:** Playwright + Chromium CDP (`Network.getAllCookies`), PowerShell `.ps1` Security Scanner (`HttpWebRequest`), OWASP Top 10 Checklist  

---

## 1. Executive Summary

A live OWASP Web Security & Access Control Audit was performed against **TrukKu (HGM Fleet Monitoring System)**:
- **Playwright Security Suite:** **4 / 4 PASSED** (`SEC-01` Cookie & Headers, `SEC-02` CSRF Check, `SEC-03` RBAC Isolation, `SEC-04` Unauth Redirect).
- **Session Cookie Security:** **PASS** — `trukku-session` enforces `HttpOnly: true`, `Secure: true`, `SameSite: Lax`.
- **RBAC / Broken Access Control (OWASP A01):** **PASS** — Cross-role privilege escalation attempts by `staf@hgm.com` and `supir@hgm.com` were strictly blocked with **HTTP 403 Forbidden**.
- **HTTP Security Headers (OWASP A05):** **FINDING (Medium)** — All 6 standard OWASP HTTP security headers are **MISSING** on the live deployment.
- **Unauthenticated Driver Redirect & CSRF Observation:** **FINDING (Low)** — `/driver/dashboard` redirects unauthenticated users to `/login` (302→302) instead of `/hgm-masuk/login`; `POST /logout` without CSRF token returned `302` instead of `419`.

---

## 2. Cookie Security Audit (Chromium CDP `Network.getAllCookies`)

| Cookie Name | Domain | `HttpOnly` | `Secure` | `SameSite` | Assessment |
|---|---|---|---|---|---|
| `trukku-session` | `skripsi-rizkym.wasmer.app` | `true` | `true` | `Lax` | **PASS** — Protected against XSS theft & plaintext interception |
| `XSRF-TOKEN` | `skripsi-rizkym.wasmer.app` | `false` | `true` | `Lax` | **PASS** — Expected `httpOnly: false` for Laravel JS CSRF header |

---

## 3. HTTP Security Headers Audit (OWASP A05: Security Misconfiguration)

| Security Header | Observed Value | Risk / Impact | Severity |
|---|---|---|---|
| `Strict-Transport-Security` | **MISSING** | No HSTS enforcement against protocol downgrade | **Medium** |
| `Content-Security-Policy` | **MISSING** | No CSP defense-in-depth against inline/external XSS | **Medium** |
| `X-Frame-Options` | **MISSING** | Potential clickjacking if embedded in an `<iframe>` | **Medium** |
| `X-Content-Type-Options` | **MISSING** | Browser MIME-sniffing not explicitly disabled (`nosniff`) | **Low** |
| `Referrer-Policy` | **MISSING** | Full URL path may leak in `Referer` headers | **Low** |
| `Permissions-Policy` | **MISSING** | Browser features (camera/mic/geolocation) not restricted via header | **Low** |

---

## 4. RBAC & Broken Access Control Audit (OWASP A01)

| Actor Role | Target Route | Expected | Observed Status | Evidence |
|---|---|---|---|---|
| `staf@hgm.com` | `GET /hgm-masuk/users` | `403 Forbidden` | **403 Forbidden** | `artifacts/screenshots/sec-staf-users-403.png` |
| `supir@hgm.com` | `GET /hgm-masuk` | `403 Forbidden` | **403 Forbidden** | `artifacts/screenshots/sec-supir-admin-403.png` |
| `supir@hgm.com` | `GET /hgm-masuk/trips` | `403 Forbidden` | **403 Forbidden** | `artifacts/owasp-playwright-results.json` |
| `supir@hgm.com` | `GET /hgm-masuk/users` | `403 Forbidden` | **403 Forbidden** | `artifacts/owasp-playwright-results.json` |
| Unauthenticated | `GET /hgm-masuk/*` | `302` → `/hgm-masuk/login` | **302** → `/hgm-masuk/login` | `artifacts/ps-security-audit.json` |
| Unauthenticated | `GET /driver/dashboard` | `302` → `/hgm-masuk/login` | **302** → `/login` (then `302`) | `artifacts/ps-security-audit.json` |

---

## 5. CSRF Enforcement Check (OWASP A01 / A04)

| Endpoint | Method | CSRF Token | Observed Status | Notes |
|---|---|---|---|---|
| `/livewire/update` | `POST` | None | `302` | Redirected; did not execute state mutation |
| `/logout` | `POST` | None | `302` | Redirected (`postLogoutAdminStatus: 302`); expected `419 Page Expired` |
| `/hgm-masuk/login` | `POST` | None | `405` | Direct POST disallowed; handled via Livewire |

---

## 6. External QA & SAST Tooling Readiness Check (`rook-skill`, `TestMu AI`, `SonarQube`)

Checked via PowerShell `Get-Command` (`artifacts/ps-security-audit.json`):

| Tool / Platform | CLI Command | Local Status | Notes |
|---|---|---|---|
| **SonarQube CLI** | `sonar` | `NOT_INSTALLED` | No `sonar` binary or `sonar-project.properties` configured locally |
| **Rook AI Red-Team** | `rook` | `NOT_INSTALLED` | Applies to AI agent evaluation; target app is a Laravel fleet system |
| **TestMu AI (KaneCLI)** | `kane-cli` | `NOT_INSTALLED` | No TestMu AI credentials/CLI configured locally |
| **Postman CLI / Newman** | `postman` / `newman` | `NOT_INSTALLED` globally | Executed via `npx newman` in Project 2 (`02-api-load-qa`) |

---

## 7. Recommendations

1. **Add Laravel Security Headers Middleware:** Inject `Strict-Transport-Security`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and a baseline `Content-Security-Policy` (allowing Leaflet/OSM tiles & Vite assets).
2. **Unify Driver Login Redirect:** Update `Authenticate` middleware so unauthenticated `/driver/dashboard` redirects directly to `/hgm-masuk/login` instead of `/login`.
3. **Verify CSRF on `/logout`:** Ensure `POST /logout` without a valid `_token` returns `419 Page Expired` rather than `302`.
