import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const ARTIFACTS_DIR = path.join(__dirname, '..', 'artifacts');
fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });

async function loginAs(page: any, email: string) {
  await page.goto('/hgm-masuk/login', { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', 'password123');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle', timeout: 30000 }).catch(() => {}),
    page.click('button[type="submit"]'),
  ]);
  await page.waitForTimeout(800);
}

async function measurePagePerf(page: any, url: string) {
  await page.addInitScript(() => {
    (window as any).__perfData = { lcp: 0, cls: 0 };
    try {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) (window as any).__perfData.lcp = last.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as any[]) {
          if (!entry.hadRecentInput) (window as any).__perfData.cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}
  });

  const failedRequests: { url: string; status: number }[] = [];
  page.on('response', (res: any) => {
    if (res.status() >= 400) {
      failedRequests.push({ url: res.url(), status: res.status() });
    }
  });

  const start = Date.now();
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(1500);
  const wallLoadMs = Date.now() - start;

  const metrics = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const fcpEntry = performance.getEntriesByName('first-contentful-paint')[0];
    const perfData = (window as any).__perfData || { lcp: 0, cls: 0 };
    return {
      ttfbMs: nav ? Math.round(nav.responseStart - nav.requestStart) : 0,
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd - nav.startTime) : 0,
      loadEventMs: nav ? Math.round(nav.loadEventEnd - nav.startTime) : 0,
      fcpMs: fcpEntry ? Math.round(fcpEntry.startTime) : 0,
      lcpMs: Math.round(perfData.lcp),
      cls: Number(perfData.cls.toFixed(4)),
    };
  });

  return { ...metrics, wallLoadMs, failedRequests };
}

test.describe('04 - Chromium CDP & Core Web Vitals Performance Audit', () => {
  test('TC-11: Measure TTFB, FCP, LCP, CLS across key pages (Desktop 1440 & Mobile 390)', async ({ browser }) => {
    const report: any[] = [];

    // 1. Login Desktop
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Performance.enable');
      const m = await measurePagePerf(page, '/hgm-masuk/login');
      const cdpMetrics = await cdp.send('Performance.getMetrics');
      const jsHeapUsedMB = Number(((cdpMetrics.metrics.find((x: any) => x.name === 'JSHeapUsedSize')?.value || 0) / 1048576).toFixed(2));
      report.push({ name: 'Login (Desktop 1440x900)', url: '/hgm-masuk/login', ...m, jsHeapUsedMB });
      await ctx.close();
    }

    // 2. Admin Dashboard & Fleet Monitoring
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      await loginAs(page, 'admin@hgm.com');
      const m1 = await measurePagePerf(page, '/hgm-masuk');
      report.push({ name: 'Admin Dashboard (Desktop 1440x900)', url: '/hgm-masuk', ...m1 });
      const m2 = await measurePagePerf(page, '/hgm-masuk/fleet-monitoring');
      report.push({ name: 'Fleet Monitoring Map (Desktop 1440x900)', url: '/hgm-masuk/fleet-monitoring', ...m2 });
      const m3 = await measurePagePerf(page, '/haversine');
      report.push({ name: 'Haversine Calculator (Desktop 1440x900)', url: '/haversine', ...m3 });
      await ctx.close();
    }

    // 3. Driver Dashboard Mobile 390x844
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      await loginAs(page, 'supir@hgm.com');
      const m4 = await measurePagePerf(page, '/driver/dashboard');
      report.push({ name: 'Driver Dashboard (Mobile 390x844)', url: '/driver/dashboard', ...m4 });
      await ctx.close();
    }

    fs.writeFileSync(path.join(ARTIFACTS_DIR, 'perf-metrics.json'), JSON.stringify(report, null, 2));
    expect(report.length).toBe(5);
    for (const item of report) {
      expect(item.ttfbMs).toBeGreaterThan(0);
    }
  });
});
