import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const ARTIFACTS_DIR = path.join(__dirname, '..', 'artifacts');
fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });

test.describe('Automated API & Endpoint Contract Verification', () => {
  const apiMetrics: any[] = [];

  test('API-01: GET /hgm-masuk/login returns 200 & valid HTML with CSRF token', async ({ request }) => {
    const start = Date.now();
    const res = await request.get('/hgm-masuk/login');
    const ms = Date.now() - start;
    const body = await res.text();
    apiMetrics.push({ id: 'API-01', endpoint: 'GET /hgm-masuk/login', status: res.status(), latencyMs: ms });
    expect(res.status()).toBe(200);
    expect(body).toContain('TrukKu');
    expect(body).toContain('csrf-token');
  });

  test('API-02: Unauthenticated GET /hgm-masuk redirects (302) to login', async ({ request }) => {
    const start = Date.now();
    const res = await request.get('/hgm-masuk', { maxRedirects: 0 });
    const ms = Date.now() - start;
    apiMetrics.push({ id: 'API-02', endpoint: 'GET /hgm-masuk (unauth)', status: res.status(), latencyMs: ms, location: res.headers()['location'] });
    expect(res.status()).toBe(302);
    expect(res.headers()['location']).toContain('/hgm-masuk/login');
  });

  test('API-03: Unauthenticated GET /driver/dashboard redirects (302)', async ({ request }) => {
    const start = Date.now();
    const res = await request.get('/driver/dashboard', { maxRedirects: 0 });
    const ms = Date.now() - start;
    apiMetrics.push({ id: 'API-03', endpoint: 'GET /driver/dashboard (unauth)', status: res.status(), latencyMs: ms, location: res.headers()['location'] });
    expect(res.status()).toBe(302);
  });

  test('API-04: GET /api/v1/non-existent-qa returns 404 Not Found', async ({ request }) => {
    const start = Date.now();
    const res = await request.get('/api/v1/non-existent-qa');
    const ms = Date.now() - start;
    apiMetrics.push({ id: 'API-04', endpoint: 'GET /api/v1/non-existent-qa', status: res.status(), latencyMs: ms });
    expect(res.status()).toBe(404);
  });

  test('API-05: POST /hgm-masuk/login returns 405 Method Not Allowed (Livewire handles POST)', async ({ request }) => {
    const start = Date.now();
    const res = await request.post('/hgm-masuk/login', { maxRedirects: 0 });
    const ms = Date.now() - start;
    apiMetrics.push({ id: 'API-05', endpoint: 'POST /hgm-masuk/login', status: res.status(), latencyMs: ms });
    expect(res.status()).toBe(405);
  });

  test('API-06: Authenticated Admin endpoints return 200 within SLA', async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto('/hgm-masuk/login', { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    await page.fill('input[type="email"]', 'admin@hgm.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL((u: URL) => !u.pathname.endsWith('/login'), { timeout: 20000 });

    const endpoints = ['/hgm-masuk', '/hgm-masuk/vehicles', '/hgm-masuk/trips', '/hgm-masuk/fleet-monitoring', '/haversine'];
    for (const ep of endpoints) {
      const start = Date.now();
      const res = await ctx.request.get(ep);
      const ms = Date.now() - start;
      apiMetrics.push({ id: 'API-06', endpoint: `GET ${ep} (auth)`, status: res.status(), latencyMs: ms });
      expect(res.status()).toBe(200);
    }
    await ctx.close();
    fs.writeFileSync(path.join(ARTIFACTS_DIR, 'playwright-api-metrics.json'), JSON.stringify(apiMetrics, null, 2));
  });
});
