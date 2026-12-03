import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const ARTIFACTS_DIR = path.join(__dirname, '..', 'artifacts', 'screenshots');
fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });

async function loginAs(page: any, email: string, password = 'password123') {
  await page.goto('/hgm-masuk/login', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL((url: URL) => !url.pathname.endsWith('/login'), { timeout: 20000 }).catch(() => {});
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(1000);
}

test.describe('01 - Authentication & Multi-Role Access (Desktop 1440x900 & Mobile 390x844)', () => {
  test('TC-01: Login page renders cleanly on Desktop 1440x900 and Mobile 390x844', async ({ browser }) => {
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const dPage = await desktopCtx.newPage();
    await dPage.goto('/hgm-masuk/login', { waitUntil: 'networkidle' });
    await expect(dPage).toHaveTitle(/Login/i);
    await expect(dPage.locator('input[type="email"]')).toBeVisible();
    await expect(dPage.locator('input[type="password"]')).toBeVisible();
    await expect(dPage.locator('button[type="submit"]')).toBeVisible();
    await dPage.screenshot({ path: path.join(ARTIFACTS_DIR, '01-login-desktop-1440.png'), fullPage: true });
    await desktopCtx.close();

    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mobileCtx.newPage();
    await mPage.goto('/hgm-masuk/login', { waitUntil: 'networkidle' });
    await expect(mPage.locator('input[type="email"]')).toBeVisible();
    const hasOverflow = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(hasOverflow).toBe(false);
    await mPage.screenshot({ path: path.join(ARTIFACTS_DIR, '02-login-mobile-390.png'), fullPage: true });
    await mobileCtx.close();
  });

  test('TC-02: Negative Login - Invalid credentials rejected cleanly', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await loginAs(page, 'invalid.user@hgm.com', 'wrongpassword123');
    expect(page.url()).toContain('/hgm-masuk/login');
    const bodyText = await page.innerText('body');
    expect(bodyText.length).toBeGreaterThan(20);
    await page.screenshot({ path: path.join(ARTIFACTS_DIR, '03-login-invalid-error.png'), fullPage: true });
    await ctx.close();
  });

  test('TC-03: Negative Login - Empty fields stay on login page', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('/hgm-masuk/login', { waitUntil: 'networkidle' });
    await page.click('button[type="submit"]');
    await page.waitForTimeout(800);
    expect(page.url()).toContain('/hgm-masuk/login');
    await ctx.close();
  });

  test('TC-04: Admin login & full navigation verification (1440x900)', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await loginAs(page, 'admin@hgm.com');
    expect(page.url()).toMatch(/\/hgm-masuk\/?$/);
    await expect(page).toHaveTitle(/Dashboard/i);

    const expectedMenus = ['Dashboard', 'Master Lokasi', 'Klien', 'Pengguna', 'Kendaraan', 'Perjalanan', 'Maintenance', 'Monitoring'];
    const bodyText = await page.innerText('body');
    for (const menu of expectedMenus) {
      expect(bodyText).toContain(menu);
    }
    await page.screenshot({ path: path.join(ARTIFACTS_DIR, '04-admin-dashboard-1440.png'), fullPage: true });
    await ctx.close();
  });

  test('TC-05: Staf login & restricted menu verification (no Pengguna menu)', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await loginAs(page, 'staf@hgm.com');
    expect(page.url()).toMatch(/\/hgm-masuk\/?$/);
    const navHrefs = await page.$$eval('a[href]', els => els.map(e => e.getAttribute('href') || ''));
    expect(navHrefs.some(h => h.includes('/hgm-masuk/users'))).toBe(false);
    expect(navHrefs.some(h => h.includes('/hgm-masuk/trips'))).toBe(true);
    await page.screenshot({ path: path.join(ARTIFACTS_DIR, '05-staf-dashboard-1440.png'), fullPage: true });
    await ctx.close();
  });

  test('TC-06: Supir (Andi) login & Driver Dashboard on Desktop & Mobile 390x844', async ({ browser }) => {
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const dPage = await desktopCtx.newPage();
    await loginAs(dPage, 'supir@hgm.com');
    expect(dPage.url()).toContain('/driver/dashboard');
    await expect(dPage.locator('body')).toContainText('Andi Supir');
    await dPage.screenshot({ path: path.join(ARTIFACTS_DIR, '06-supir-dashboard-desktop-1440.png'), fullPage: true });
    await desktopCtx.close();

    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mobileCtx.newPage();
    await loginAs(mPage, 'supir@hgm.com');
    expect(mPage.url()).toContain('/driver/dashboard');
    await expect(mPage.locator('body')).toContainText('Andi Supir');
    const hasOverflow = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(hasOverflow).toBe(false);
    await mPage.screenshot({ path: path.join(ARTIFACTS_DIR, '07-supir-dashboard-mobile-390.png'), fullPage: true });
    await mobileCtx.close();
  });
});
