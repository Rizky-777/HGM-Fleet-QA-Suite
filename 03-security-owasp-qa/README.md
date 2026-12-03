# 03 — Web Security & OWASP QA Audit Suite

OWASP Top 10 security verification covering Chromium CDP Cookie attributes (`HttpOnly`, `Secure`, `SameSite`), HTTP Security Headers, CSRF enforcement, RBAC Broken Access Control, and PowerShell `.ps1` security scanning.

## Run Locally
```powershell
npm.cmd install
npx.cmd playwright test
powershell -ExecutionPolicy Bypass -File scripts/run-security-audit.ps1
```

## Deliverables
- [`SECURITY_AUDIT_REPORT.md`](./SECURITY_AUDIT_REPORT.md) / [`SECURITY_AUDIT_REPORT.docx`](./SECURITY_AUDIT_REPORT.docx)
- [`scripts/run-security-audit.ps1`](./scripts/run-security-audit.ps1)
- [`artifacts/`](./artifacts) — `owasp-playwright-results.json`, `ps-security-audit.json`, and RBAC 403 evidence screenshots
