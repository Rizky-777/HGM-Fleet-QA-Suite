# 01 — Web E2E, Accessibility & Performance QA Suite

Playwright E2E, Multi-Role RBAC (Admin, Staf, Supir), WCAG 2.1 Accessibility (`@axe-core/playwright`), and Chromium CDP Core Web Vitals suite for **TrukKu (HGM Fleet Monitoring System)**.

## Run Locally
```powershell
npm.cmd install
npx.cmd playwright test
npx.cmd playwright show-report
```

## Deliverables
- [`TEST_SUMMARY_REPORT.md`](./TEST_SUMMARY_REPORT.md) / [`TEST_SUMMARY_REPORT.docx`](./TEST_SUMMARY_REPORT.docx)
- [`TEST_CASES.md`](./TEST_CASES.md) / [`TEST_CASES.docx`](./TEST_CASES.docx)
- [`BUG_REPORT.md`](./BUG_REPORT.md) / [`BUG_REPORT.docx`](./BUG_REPORT.docx)
- [`playwright-report/`](./playwright-report) — Interactive HTML Report
- [`artifacts/`](./artifacts) — Real Desktop (`1440×900`) & Mobile (`390×844`) screenshots, `a11y-report.json`, `perf-metrics.json`
