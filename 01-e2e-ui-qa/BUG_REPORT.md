# IEEE 829 Defect / Bug Report — HGM Fleet Monitoring System (TrukKu)

**Document ID:** `BUG-HGM-01`  
**Target System:** `https://skripsi-rizkym.wasmer.app`  
**Reported By:** Rizky Maulana Harahap  
**Date:** 2026-12-03  

---

## Summary of Logged Defects

| Bug ID | Title | Severity | Module / URL | Detection Tool |
|---|---|---|---|---|
| `BUG-01` | Login form elements overflow 390px mobile viewport (`400px` computed width) | **Medium** | `/hgm-masuk/login` (390×844) | Chrome DevTools MCP |
| `BUG-02` | WCAG 2.1 AA `color-contrast` violation across 44 DOM nodes | **High (Serious)** | `/haversine` | `@axe-core/playwright` |
| `BUG-03` | `meta-viewport` disables pinch-to-zoom (`user-scalable=no`) | **Medium (Moderate)** | `/driver/dashboard` | `@axe-core/playwright` & Lighthouse |
| `BUG-04` | Filament modal dialogs missing accessible `aria-label` (`aria-dialog-name`) | **Medium** | `/hgm-masuk` | Lighthouse |
| `BUG-05` | Missing `<main>` landmark & `<meta name="description">` on Login page | **Low** | `/hgm-masuk/login` | Lighthouse |
| `BUG-06` | Login inputs lack `<label for>` and "Ingat saya" checkbox is `18×18px` | **Low** | `/hgm-masuk/login` | Chrome DevTools MCP |

---

## Detailed Defect Descriptions

### `BUG-01`: Mobile Login Form Horizontal Overflow (`400px` inside `390px` Viewport)
- **Severity:** Medium | **Priority:** P2
- **Environment:** Mobile `390×844` (Chromium / Chrome DevTools MCP)
- **Steps to Reproduce:**
  1. Open `https://skripsi-rizkym.wasmer.app/hgm-masuk/login` at `390×844` viewport.
  2. Inspect computed widths of `form`, `input.hgm-group-input`, `button.hgm-btn`, and Google OAuth `a`.
- **Actual Result:** All listed elements compute to `width: 400px`, causing a **10px horizontal overflow** on 390px screens.
- **Expected Result:** Form container and controls should use `max-width: 100%` / `w-full` within padded container so computed width ≤ `358px–390px`.

### `BUG-02`: WCAG 2.1 AA Color Contrast Failure on Haversine Calculator (`44` Nodes)
- **Severity:** High (axe-core `serious`) | **Priority:** P1
- **Environment:** Desktop `1440×900`, `/haversine`
- **Actual Result:** `@axe-core/playwright` flagged `color-contrast` on **44 DOM nodes** (sample selector: `.text-gray-900 > .text-emerald-600`) failing the 4.5:1 WCAG AA contrast ratio.
- **Expected Result:** Darken green accent text (e.g., `text-emerald-700` or `text-emerald-800`) on light surfaces to meet ≥ 4.5:1 contrast.

### `BUG-03`: Pinch-to-Zoom Disabled on Driver Dashboard (`user-scalable=no`)
- **Severity:** Medium (axe-core `moderate`) | **Priority:** P2
- **Environment:** Mobile `390×844`, `/driver/dashboard`
- **Actual Result:** `<meta name="viewport">` includes `user-scalable=no` (or `maximum-scale=1`), blocking zoom for low-vision users and lowering Lighthouse A11y to `88` and SEO to `80`.
- **Expected Result:** Use `width=device-width, initial-scale=1` without `user-scalable=no`.

### `BUG-04`: Missing Accessible Names on Filament Modal Dialogs (`aria-dialog-name`)
- **Severity:** Medium | **Priority:** P3
- **Environment:** `/hgm-masuk` (Admin Dashboard)
- **Actual Result:** Lighthouse flagged 3 `div.fi-modal` elements with `role="dialog"` lacking `aria-label` or `aria-labelledby`, dropping Lighthouse SEO/A11y checks.
- **Expected Result:** Ensure modal containers include `aria-labelledby` pointing to the modal heading.

### `BUG-05`: Missing `<main>` Landmark & `<meta name="description">` on Login
- **Severity:** Low | **Priority:** P3
- **Environment:** `/hgm-masuk/login`
- **Actual Result:** Lighthouse reported `landmark-one-main` and `meta-description` failures (SEO: `91`).
- **Expected Result:** Wrap primary login container in `<main>` and add `<meta name="description" content="...">`.

### `BUG-06`: Login Inputs Rely on Placeholder & Small Checkbox Tap Target (`18×18px`)
- **Severity:** Low | **Priority:** P3
- **Environment:** `/hgm-masuk/login` (Mobile `390×844` & Desktop `1440×900`)
- **Actual Result:** Email/Password inputs rely on `placeholder` rather than explicit `<label for="...">` associations; `input.hgm-chk` renders at `18px × 18px` (< 48×48px recommended mobile tap target).
- **Expected Result:** Associate `<label for="...">` with each input and wrap checkbox in a `min-h-[44px]` / `48px` clickable label area.
