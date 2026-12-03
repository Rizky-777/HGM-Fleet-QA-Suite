import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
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
  await page.waitForTimeout(1000);
}

test.describe('03 - WCAG 2.1 Accessibility (a11y) Audit via axe-core', () => {
  const resultsSummary: any[] = [];

  test('TC-10: Audit Login, Admin Dashboard, Driver Dashboard (Mobile), and Haversine Calculator', async ({ browser }) => {
    const targets = [
      { name: 'Login Page (Desktop 1440)', url: '/hgm-masuk/login', role: null, viewport: { width: 1440, height: 900 } },
      { name: 'Admin Dashboard (Desktop 1440)', url: '/hgm-masuk', role: 'admin@hgm.com', viewport: { width: 1440, height: 900 } },
      { name: 'Driver Dashboard (Mobile 390)', url: '/driver/dashboard', role: 'supir@hgm.com', viewport: { width: 390, height: 844 } },
      { name: 'Haversine Calculator (Desktop 1440)', url: '/haversine', role: 'admin@hgm.com', viewport: { width: 1440, height: 900 } },
    ];

    for (const t of targets) {
      const ctx = await browser.newContext({ viewport: t.viewport });
      const page = await ctx.newPage();
      if (t.role) {
        await loginAs(page, t.role);
      }
      await page.goto(t.url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);

      const axeResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      resultsSummary.push({
        page: t.name,
        url: t.url,
        viewport: `${t.viewport.width}x${t.viewport.height}`,
        passes: axeResults.passes.length,
        violationsCount: axeResults.violations.length,
        incompleteCount: axeResults.incomplete.length,
        violations: axeResults.violations.map(v => ({
          id: v.id,
          impact: v.impact,
          description: v.description,
          helpUrl: v.helpUrl,
          nodesCount: v.nodes.length,
          sampleTarget: v.nodes[0]?.target?.[0] || '',
        })),
      });

      await ctx.close();
    }

    fs.writeFileSync(path.join(ARTIFACTS_DIR, 'a11y-report.json'), JSON.stringify(resultsSummary, null, 2));
    // Assert audit ran on all 4 pages
    expect(resultsSummary.length).toBe(4);
    // Check that zero critical violations exist (if any exist, test will honestly report them!)
    const totalCritical = resultsSummary.reduce(
      (acc, r) => acc + r.violations.filter((v: any) => v.impact === 'critical').length,
      0
    );
    expect(totalCritical).toBe(0);
  });
});
