# IEEE 829 Test Case Specification & Execution Log

**Document ID:** `TC-HGM-01`  
**Target:** `https://skripsi-rizkym.wasmer.app/hgm-masuk/login`  
**Execution Date:** 2026-12-03  

| Test ID | Module | Test Scenario | Preconditions / Input | Expected Result | Actual Result | Status | Artifact |
|---|---|---|---|---|---|---|---|
| `TC-01` | Auth UI | Login page renders on Desktop `1440×900` & Mobile `390×844` | Unauthenticated browser | Email, password, submit visible; title contains `Login` | Rendered; note Chrome DevTools detected 400px form width inside 390px viewport (see `BUG-01`) | **PASS** (UI bug logged) | `01-login-desktop-1440.png`, `02-login-mobile-390.png` |
| `TC-02` | Auth Negative | Invalid credentials login attempt | `invalid.user@hgm.com` / `wrongpassword123` | Stay on `/hgm-masuk/login`, show error | Stayed on `/hgm-masuk/login` with error feedback | **PASS** | `03-login-invalid-error.png` |
| `TC-03` | Auth Negative | Empty form submission | Empty email & password | HTML5/Livewire required validation blocks submit | Stayed on `/hgm-masuk/login` | **PASS** | — |
| `TC-04` | RBAC / Admin | Admin login & 9-module navigation check | `admin@hgm.com` / `password123` | Redirect to `/hgm-masuk`; all 9 menus visible | Redirected to `/hgm-masuk`; all 9 menus verified | **PASS** | `04-admin-dashboard-1440.png` |
| `TC-05` | RBAC / Staf | Staf login & restricted menu check | `staf@hgm.com` / `password123` | Redirect to `/hgm-masuk`; `Pengguna` hidden, `Perjalanan` visible | `Pengguna` link absent; `Perjalanan` present | **PASS** | `05-staf-dashboard-1440.png` |
| `TC-06` | RBAC / Supir | Supir (Andi) login on Desktop `1440` & Mobile `390` | `supir@hgm.com` / `password123` | Redirect to `/driver/dashboard`, shows `Andi Supir` | Redirected to `/driver/dashboard`, `Andi Supir` visible | **PASS** | `06-supir-dashboard-desktop-1440.png`, `07-supir-dashboard-mobile-390.png` |
| `TC-07` | Fleet Modules | Visit all 7 Admin Filament routes | Logged in as Admin | All return HTTP 200, 0 console errors, 0 HTTP 5xx | 7/7 returned HTTP 200; 0 console errors; 0 5xx | **PASS** | `08-admin-vehicles-1440.png`, `09-admin-trips-1440.png`, `10-admin-fleet-monitoring-1440.png` |
| `TC-08` | Trip Dispatch | `/hgm-masuk/trips/create` form & empty validation | Logged in as Admin | Form renders & empty submit stays on `/trips/create` | Form rendered & validation prevented empty submit | **PASS** | `11-admin-trips-create-1440.png` |
| `TC-09` | Haversine | `/haversine` formula & Case 1 math verification | Logged in as Admin | Displays `R = 6.371 km` & `461.53 km` (Pekanbaru→Medan) | Exact match (`|calc - 461.53| < 0.5 km`) | **PASS** | `12-haversine-calculator-1440.png` |
| `TC-10` | Accessibility | WCAG 2.1 A/AA audit via `@axe-core/playwright` | 4 key pages | 0 critical violations; log all serious/moderate findings | 0 critical; 1 serious (`color-contrast` on `/haversine`), 1 moderate (`meta-viewport` on `/driver/dashboard`) | **PASS** (2 bugs logged) | `artifacts/a11y-report.json` |
| `TC-11` | Performance | Chromium CDP & Core Web Vitals measurement | 5 pages (1440 & 390) | TTFB, FCP, LCP, CLS captured with 0 failed requests | All 5 pages measured (LCP 528ms–2056ms, CLS ≤ 0.0167, 0 failed req) | **PASS** | `artifacts/perf-metrics.json` |
