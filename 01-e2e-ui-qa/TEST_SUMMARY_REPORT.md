# IEEE 829 Test Summary Report — HGM Fleet Monitoring System (TrukKu)

**Document ID:** `TSR-HGM-01`  
**Target System:** PT Humala Giat Mandiri — Fleet Monitoring System (`https://skripsi-rizkym.wasmer.app/hgm-masuk/login`)  
**Source Repository:** `https://github.com/Rizky-777/HGM-Logistic/tree/sidang-akhir-final`  
**QA Engineer:** Rizky Maulana Harahap  
**Execution Date:** 2026-12-03  
**Tools:** Playwright v1.65.1, Chromium Headless + CDP, `@axe-core/playwright`, Chrome DevTools MCP & Lighthouse  

---

## 1. Executive Summary

Automated End-to-End (E2E), Multi-Role RBAC, WCAG 2.1 Accessibility, and Chromium CDP / Lighthouse Performance testing was executed against the live production deployment of **TrukKu (HGM Fleet Monitoring System)**.

- **Playwright Automated Suite:** **11 / 11 tests PASSED (100%)** in `3.3m` (single worker, zero retries).
- **Viewports Tested:** Desktop (`1440×900`) and Mobile (`390×844`).
- **Multi-Role Accounts Verified:** Admin (`admin@hgm.com`), Staf (`staf@hgm.com`), Supir (`supir@hgm.com` — Andi Supir).
- **Console Errors & 5xx Server Errors:** `0` console errors, `0` HTTP 5xx responses across all tested routes.
- **Open Defects Found:** **6 real defects** (0 Critical, 1 High/Serious A11y contrast issue, 3 Medium UI/Mobile/SEO/A11y issues, 2 Low UX/A11y issues) documented in [`BUG_REPORT.md`](./BUG_REPORT.md).

---

## 2. Test Execution Summary by Suite

| Suite ID | Test Scope | Executed | Passed | Failed | Notes |
|---|---|---:|---:|---:|---|
| `01-auth-and-roles.spec.ts` | Login UI (Desktop & Mobile), Negative Login, Admin/Staf/Supir Roles | 6 | 6 | 0 | Verified role-based menus & `/driver/dashboard` |
| `02-fleet-core-flows.spec.ts` | All Filament Modules, `/trips/create` validation, `/haversine` math | 3 | 3 | 0 | Case 1 Haversine `461.53 km` verified |
| `03-accessibility-wcag.spec.ts` | WCAG 2.1 A/AA audit via `@axe-core/playwright` | 1 (4 pages) | 1 | 0 | 0 critical; 1 serious & 1 moderate violation logged |
| `04-performance-cdp.spec.ts` | Chromium CDP & PerformanceObserver Core Web Vitals | 1 (5 pages) | 1 | 0 | Real TTFB, FCP, LCP, CLS & JS Heap captured |
| **Total** | **All Automated E2E, A11y & Perf Checks** | **11** | **11** | **0** | **100% suite pass; 6 defects logged** |

---

## 3. Core Web Vitals & Chromium CDP Performance Results

Measured live against `https://skripsi-rizkym.wasmer.app` using Chromium CDP & `PerformanceObserver`:

| Page / Route | Viewport | TTFB (ms) | FCP (ms) | LCP (ms) | DOMContentLoaded (ms) | Load (ms) | CLS | Failed Req |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Login (`/hgm-masuk/login`) | 1440×900 | 364 | 1552 | 2056 | 2318 | 2318 | 0.0167 | 0 |
| Admin Dashboard (`/hgm-masuk`) | 1440×900 | 403 | 540 | 540 | 471 | 483 | 0.0069 | 0 |
| Fleet Monitoring (`/hgm-masuk/fleet-monitoring`) | 1440×900 | 453 | 888 | 1256 | 820 | 847 | 0.0000 | 0 |
| Haversine Calculator (`/haversine`) | 1440×900 | 376 | 856 | 856 | 785 | 1179 | 0.0013 | 0 |
| Driver Dashboard (`/driver/dashboard`) | 390×844 | 352 | 528 | 528 | 495 | 504 | 0.0000 | 0 |

- **Login JS Heap Used (CDP):** `4.31 MB`.
- **All LCP values** are well under the Google Core Web Vitals "Good" threshold (`≤ 2500 ms`), ranging from `528 ms` to `2056 ms`.
- **All CLS values** are well under `0.1` (`0.0000` to `0.0167`).

---

## 4. Lighthouse & Accessibility (`@axe-core/playwright`) Summary

### 4.1 Chrome DevTools MCP & Lighthouse Scores

| Page Audited | Accessibility | Best Practices | SEO | Agentic Browsing | Key Failed Audits |
|---|---:|---:|---:|---:|---|
| Login (`/hgm-masuk/login`) | 97 | 100 | 91 | 100 | `landmark-one-main`, `meta-description` |
| Admin Dashboard (`/hgm-masuk`) | 96 | 100 | 80 | — | `aria-dialog-name` (3 Filament `div.fi-modal` elements) |
| Driver Dashboard (`/driver/dashboard`) | 88 | 100 | 80 | — | `meta-viewport` (`user-scalable=no` disables zoom) |

### 4.2 `@axe-core/playwright` (WCAG 2.1 A/AA) Results

| Page | Viewport | Passes | Violations | Details |
|---|---|---:|---:|---|
| Login Page | 1440×900 | 16 | 0 | Clean on axe-core; Lighthouse noted missing `<main>` & `18×18px` checkbox |
| Admin Dashboard | 1440×900 | 23 | 0 | Clean on axe-core; Lighthouse noted `aria-dialog-name` on hidden modals |
| Driver Dashboard | 390×844 | 8 | 1 | **Moderate:** `meta-viewport` disables pinch-to-zoom (`user-scalable=no`) |
| Haversine Calculator | 1440×900 | 10 | 1 | **Serious:** `color-contrast` on **44 DOM nodes** (`.text-emerald-600` on light bg) |

---

## 5. Multi-Role Functional Verification & Visual Evidence

- **Admin (`admin@hgm.com`):** Lands on `/hgm-masuk` (`Admin HGM`, KPI cards: `Total Armada: 11`, `Trip Aktif: 0`, `Biaya Hari Ini: Rp 0`, `Maintenance Pending: 0`). Full access to 9 modules verified (`artifacts/screenshots/04-admin-dashboard-1440.png`, `08-admin-vehicles-1440.png`, `09-admin-trips-1440.png`, `10-admin-fleet-monitoring-1440.png`, `11-admin-trips-create-1440.png`).
- **Staf (`staf@hgm.com`):** Lands on `/hgm-masuk` (`Budi Staf`). `Pengguna` (`/hgm-masuk/users`) menu is hidden (`artifacts/screenshots/05-staf-dashboard-1440.png`).
- **Supir (`supir@hgm.com`):** Lands on `/driver/dashboard` (`Andi Supir`, `0 TRIP AKTIF`, `0 SELESAI`). Note: trips are dispatched by Admin/Staf from `/hgm-masuk/trips/create`, not created by the driver (`artifacts/screenshots/06-supir-dashboard-desktop-1440.png`, `07-supir-dashboard-mobile-390.png`).

---

## 6. Conclusion & Sign-Off

The core functional workflows, multi-role separation, Haversine distance calculations, and Core Web Vitals of **TrukKu (HGM Fleet Monitoring System)** are **stable and production-ready** (11/11 Playwright tests passing, 0 console/5xx errors, LCP ≤ 2.06s). Remediation is recommended for the **6 logged UI/Mobile/Accessibility/SEO defects** (especially the 400px mobile login overflow on 390px viewports, `color-contrast` on `/haversine`, and `user-scalable=no` on `/driver/dashboard`).
