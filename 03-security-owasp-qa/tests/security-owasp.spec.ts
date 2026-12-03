import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const ARTIFACTS_DIR = path.join(__dirname, '..', 'artifacts');
const SHOTS_DIR = path.join(ARTIFACTS_DIR, 'screenshots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

async function loginAs(page: any, email: string) {
  await page.goto('/hgm-masuk/login', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', 'password123');
  await page.click('button[type="submit"]');
  await page.waitForURL((u: URL) => !u.pathname.endsWith('/login'), { timeout: 20000 });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(800);
}

test.describe('OWASP Web Security, Cookie, Header, CSRF & RBAC Audit', () => {
  const securityFindings: any = {
    cookies: [],
    headers: {},
    csrf: [],
    rbac: [],
    unauthenticatedRedirect: {},
  };

  test('SEC-01: Chromium CDP Cookie Attributes & HTTP Security Headers Audit', async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);

    const resp = await page.goto('/hgm-masuk/login', { waitUntil: 'networkidle' });
    const headers = resp?.headers() || {};
    const expected = [
      'strict-transport-security',
      'content-security-policy',
      'x-frame-options',
      'x-content-type-options',
      'referrer-policy',
      'permissions-policy',
    ];
    for (const h of expected) {
      securityFindings.headers[h] = headers[h] || 'MISSING';
    }
    securityFindings.headers['server'] = headers['server'] || 'N/A';

    await loginAs(page, 'admin@hgm.com');
    const cdpCookies = await cdp.send('Network.getAllCookies');
    securityFindings.cookies = cdpCookies.cookies.map((c: any) => ({
      name: c.name,
      domain: c.domain,
      httpOnly: c.httpOnly,
      secure: c.secure,
      sameSite: c.sameSite,
    }));

    const sessionCookie = securityFindings.cookies.find((c: any) => c.name.includes('session'));
    expect(sessionCookie).toBeTruthy();
    expect(sessionCookie.httpOnly).toBe(true);
    expect(sessionCookie.secure).toBe(true);
    await ctx.close();
  });

  test('SEC-02: CSRF Enforcement Check (POST /logout & POST /livewire/update without CSRF token)', async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await loginAs(page, 'admin@hgm.com');

    const resLivewire = await ctx.request.post('/livewire/update', {
      maxRedirects: 0,
      headers: { 'Content-Type': 'application/json' },
      data: { components: [] },
    });
    const resLogout = await ctx.request.post('/logout', { maxRedirects: 0 });
    const afterLogoutCheck = await ctx.request.get('/hgm-masuk', { maxRedirects: 0 });

    securityFindings.csrf.push(
      { endpoint: 'POST /livewire/update (no CSRF token)', status: resLivewire.status() },
      { endpoint: 'POST /logout (no CSRF token)', status: resLogout.status(), postLogoutAdminStatus: afterLogoutCheck.status() }
    );
    // Livewire update without CSRF token must be rejected (419)
    expect([419, 302, 403]).toContain(resLivewire.status());
    await ctx.close();
  });

  test('SEC-03: RBAC Broken Access Control - Staf & Supir cross-role route restrictions', async ({ browser }) => {
    // 1. Staf trying Admin-only /hgm-masuk/users
    const stafCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const stafPage = await stafCtx.newPage();
    await loginAs(stafPage, 'staf@hgm.com');
    const stafUsersResp = await stafPage.goto('/hgm-masuk/users', { waitUntil: 'networkidle' });
    securityFindings.rbac.push({
      actor: 'staf@hgm.com',
      target: '/hgm-masuk/users',
      status: stafUsersResp?.status(),
      finalUrl: stafPage.url(),
    });
    await stafPage.screenshot({ path: path.join(SHOTS_DIR, 'sec-staf-users-403.png'), fullPage: true });
    expect([403, 404]).toContain(stafUsersResp?.status());
    await stafCtx.close();

    // 2. Supir trying Admin panel /hgm-masuk and /hgm-masuk/trips
    const supirCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const supirPage = await supirCtx.newPage();
    await loginAs(supirPage, 'supir@hgm.com');
    for (const target of ['/hgm-masuk', '/hgm-masuk/trips', '/hgm-masuk/users']) {
      const r = await supirPage.goto(target, { waitUntil: 'networkidle' });
      securityFindings.rbac.push({
        actor: 'supir@hgm.com',
        target,
        status: r?.status(),
        finalUrl: supirPage.url(),
      });
      if (target === '/hgm-masuk') {
        await supirPage.screenshot({ path: path.join(SHOTS_DIR, 'sec-supir-admin-403.png'), fullPage: true });
      }
      expect(r?.status()).not.toBe(200);
    }
    await supirCtx.close();
  });

  test('SEC-04: Unauthenticated /driver/dashboard redirect target check (/login)', async ({ request }) => {
    const r1 = await request.get('/driver/dashboard', { maxRedirects: 0 });
    const loc = r1.headers()['location'] || '';
    const r2 = loc ? await request.get(loc, { maxRedirects: 0 }) : null;
    securityFindings.unauthenticatedRedirect = {
      source: '/driver/dashboard',
      status: r1.status(),
      location: loc,
      targetStatus: r2?.status() ?? null,
    };
    expect(r1.status()).toBe(302);
  });

  test.afterAll(() => {
    fs.writeFileSync(path.join(ARTIFACTS_DIR, 'owasp-playwright-results.json'), JSON.stringify(securityFindings, null, 2));
  });
});
