import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'https://skripsi-rizkym.wasmer.app';
const ARTIFACTS_DIR = path.join(process.cwd(), 'artifacts');
fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });

async function runConcurrentLoad(endpoint, concurrency, totalRequests) {
  const latencies = [];
  const statusCodes = {};
  let errors = 0;
  let completed = 0;

  const startAll = Date.now();
  async function worker() {
    while (true) {
      const idx = completed++;
      if (idx >= totalRequests) break;
      const t0 = performance.now();
      try {
        const res = await fetch(`${BASE_URL}${endpoint}`, { redirect: 'manual' });
        const dt = performance.now() - t0;
        latencies.push(dt);
        statusCodes[res.status] = (statusCodes[res.status] || 0) + 1;
        await res.arrayBuffer();
      } catch (err) {
        errors++;
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const durationSec = (Date.now() - startAll) / 1000;
  latencies.sort((a, b) => a - b);
  const pct = (p) => latencies.length ? Math.round(latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * p))]) : 0;
  const avg = latencies.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : 0;

  return {
    endpoint,
    concurrency,
    totalRequests,
    durationSec: Number(durationSec.toFixed(2)),
    rps: Number((totalRequests / durationSec).toFixed(2)),
    minMs: latencies.length ? Math.round(latencies[0]) : 0,
    avgMs: avg,
    p50Ms: pct(0.5),
    p95Ms: pct(0.95),
    p99Ms: pct(0.99),
    maxMs: latencies.length ? Math.round(latencies[latencies.length - 1]) : 0,
    statusCodes,
    errors,
    errorRatePct: Number(((errors / totalRequests) * 100).toFixed(2)),
  };
}

(async () => {
  console.log('Running concurrent HTTP load tests...');
  const results = [];
  results.push(await runConcurrentLoad('/hgm-masuk/login', 10, 100));
  results.push(await runConcurrentLoad('/hgm-masuk', 10, 60));
  console.log(JSON.stringify(results, null, 2));
  fs.writeFileSync(path.join(ARTIFACTS_DIR, 'load-test-results.json'), JSON.stringify(results, null, 2));
})();
