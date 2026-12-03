# 02 — Automated API & Load Testing Suite

Automated API contract verification and concurrent load benchmarking for **TrukKu (HGM Fleet Monitoring System)**.

## Run Locally
```powershell
npm.cmd install
npx.cmd playwright test
npx.cmd -y newman run postman/HGM_Fleet_API.postman_collection.json -e postman/HGM_Fleet_Env.postman_environment.json --ignore-redirects
node load-runner.mjs
powershell -ExecutionPolicy Bypass -File scripts/run-api-load-qa.ps1
```

## Deliverables
- [`API_LOAD_TEST_REPORT.md`](./API_LOAD_TEST_REPORT.md) / [`API_LOAD_TEST_REPORT.docx`](./API_LOAD_TEST_REPORT.docx)
- [`postman/`](./postman) — Postman Collection v2.1 & Environment
- [`k6/load-test.js`](./k6/load-test.js) & [`load-runner.mjs`](./load-runner.mjs)
- [`scripts/run-api-load-qa.ps1`](./scripts/run-api-load-qa.ps1)
