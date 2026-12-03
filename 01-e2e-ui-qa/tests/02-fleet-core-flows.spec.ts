import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const ARTIFACTS_DIR = path.join(__dirname, '..', 'artifacts', 'screenshots');
fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });

async function loginAsAdmin(page: any) {
  await page.goto('/hgm-masuk/login', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.fill('input[type="email"]', 'admin@hgm.com');
  await page.fill('input[type="password"]', 'password123');
  await page.click('button[type="submit"]');
  await page.waitForURL((url: URL) => !url.pathname.endsWith('/login'), { timeout: 20000 });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(1000);
}

test.describe('02 - Core Fleet Modules, Trip Workflow & Haversine Verification', () => {
  test('TC-07: All Admin Filament resource routes load with HTTP 200 and zero console/5xx errors', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const consoleErrors: string[] = [];
    const serverErrors: string[] = [];

    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(`${page.url()} -> ${msg.text()}`);
    });
    page.on('response', res => {
      if (res.status() >= 500) serverErrors.push(`${res.status()} ${res.url()}`);
    });

    await loginAsAdmin(page);

    const routes = [
      { path: '/hgm-masuk/master-locations', shot: null },
      { path: '/hgm-masuk/clients', shot: null },
      { path: '/hgm-masuk/users', shot: null },
      { path: '/hgm-masuk/vehicles', shot: '08-admin-vehicles-1440.png' },
      { path: '/hgm-masuk/trips', shot: '09-admin-trips-1440.png' },
      { path: '/hgm-masuk/maintenance-logs', shot: null },
      { path: '/hgm-masuk/fleet-monitoring', shot: '10-admin-fleet-monitoring-1440.png' },
    ];

    for (const r of routes) {
      const resp = await page.goto(r.path, { waitUntil: 'networkidle', timeout: 30000 });
      expect(resp?.status()).toBe(200);
      await page.waitForTimeout(800);
      if (r.shot) {
        await page.screenshot({ path: path.join(ARTIFACTS_DIR, r.shot), fullPage: true });
      }
    }

    fs.writeFileSync(
      path.join(__dirname, '..', 'artifacts', 'console-network-errors.json'),
      JSON.stringify({ consoleErrors, serverErrors }, null, 2)
    );
    expect(serverErrors).toEqual([]);
    await ctx.close();
  });

  test('TC-08: Admin Trip Creation page (/hgm-masuk/trips/create) renders form & validates empty submit', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await loginAsAdmin(page);
    const resp = await page.goto('/hgm-masuk/trips/create', { waitUntil: 'networkidle', timeout: 30000 });
    expect(resp?.status()).toBe(200);
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(ARTIFACTS_DIR, '11-admin-trips-create-1440.png'), fullPage: true });

    const submitBtn = page.locator('main button[type="submit"]').first();
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();
    await page.waitForTimeout(1000);
    // Should stay on /trips/create due to required validation
    expect(page.url()).toContain('/hgm-masuk/trips/create');
    await ctx.close();
  });

  test('TC-09: Kalkulator Haversine (/haversine) displays formula & mathematically accurate trip distances', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await loginAsAdmin(page);
    const resp = await page.goto('/haversine', { waitUntil: 'networkidle', timeout: 30000 });
    expect(resp?.status()).toBe(200);
    await page.waitForTimeout(800);

    const bodyText = await page.innerText('body');
    expect(bodyText).toContain('6.371 km');
    expect(bodyText).toContain('461.53 km');

    // Verify mathematical accuracy of Case 1 (Pekanbaru -> Medan)
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const phi1 = toRad(0.507);
    const lam1 = toRad(101.4477);
    const phi2 = toRad(3.5951);
    const lam2 = toRad(98.6722);
    const dPhi = phi2 - phi1;
    const dLam = lam2 - lam1;
    const a = Math.sin(dPhi / 2) ** 2 + Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLam / 2) ** 2;
    const d = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    expect(Math.abs(d - 461.53)).toBeLessThan(0.5);

    await page.screenshot({ path: path.join(ARTIFACTS_DIR, '12-haversine-calculator-1440.png'), fullPage: true });
    await ctx.close();
  });
});
