# HGM-Fleet-QA-Suite — Enterprise QA & Security Portfolio

Comprehensive Quality Assurance, API & Load Testing, and OWASP Web Security Audit suite for the **PT Humala Giat Mandiri Fleet Monitoring System (TrukKu)** (`https://skripsi-rizkym.wasmer.app/hgm-masuk/login`).

## Repository Structure

| Folder | Project | Stack & Deliverables |
|---|---|---|
| [`01-e2e-ui-qa`](./01-e2e-ui-qa) | **Web E2E, Accessibility & Performance QA Suite** | Playwright, Chromium CDP, `@axe-core/playwright`, Lighthouse, IEEE 829 (`TEST_SUMMARY_REPORT`, `TEST_CASES`, `BUG_REPORT` in `.md` & `.docx`), Live HTML Report |
| [`02-api-load-qa`](./02-api-load-qa) | **Automated API & Load Testing Suite** | Postman Collection + Newman CLI, Playwright `APIRequestContext`, `k6/load-test.js`, Node Concurrent Load Runner, PowerShell `.ps1`, `API_LOAD_TEST_REPORT` (`.md` & `.docx`) |
| [`03-security-owasp-qa`](./03-security-owasp-qa) | **Web Security & OWASP QA Audit Suite** | Chromium CDP Cookie Audit, HTTP Security Headers, CSRF & RBAC Isolation Tests, PowerShell `.ps1`, Tooling Readiness (`SonarQube` / `TestMu AI` / `Rook`), `SECURITY_AUDIT_REPORT` (`.md` & `.docx`) |

**Target Application Repo:** [`Rizky-777/HGM-Logistic`](https://github.com/Rizky-777/HGM-Logistic/tree/sidang-akhir-final)  
**Author:** Rizky Maulana Harahap
