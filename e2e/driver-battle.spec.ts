import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Driver Battle E2E (under GitHub Pages base path)', () => {
  test('loads default 2025 comparison, charts, audit table, and verdict with no console errors', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('');

    // Verify default 2025 season & drivers with historical numbers
    await expect(page.getByRole('heading', { name: 'Lando Norris', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Max Verstappen', exact: true })).toBeVisible();
    await expect(page.getByLabel('Driver A: Lando Norris')).toContainText('#4');
    await expect(page.getByLabel('Driver B: Max Verstappen')).toContainText('#1');

    // Verify Verdict Summary renders with 7 categories and overlap disclaimer
    await expect(page.getByRole('heading', { name: /Lando Norris Leads|Max Verstappen Leads|All Square/i })).toBeVisible();
    await expect(page.getByText(/7 categories/i)).toBeVisible();
    await expect(page.getByText(/may overlap/i)).toBeVisible();

    // Verify lazy-loaded Points Progression chart renders with non-zero dimensions
    await expect(page.getByRole('heading', { name: /Progression & Position Charts/i })).toBeVisible();
    const pointsChart = page.getByRole('figure', { name: /Points progression chart/i });
    await expect(pointsChart).toBeVisible();
    const pointsSvg = pointsChart.locator('svg.recharts-surface[role="application"]');
    await expect(pointsSvg).toBeVisible();
    const pointsBox = await pointsSvg.boundingBox();
    expect(pointsBox?.width ?? 0).toBeGreaterThan(200);
    expect(pointsBox?.height ?? 0).toBeGreaterThan(150);

    // Switch to Position Comparison tab and toggle Race -> Qualifying
    await page.getByRole('tab', { name: 'Position Comparison' }).click();
    const racePosChart = page.getByRole('figure', { name: /Race Finish position chart/i });
    await expect(racePosChart).toBeVisible();
    const raceSvgBox = await racePosChart.locator('svg.recharts-surface[role="application"]').boundingBox();
    expect(raceSvgBox?.width ?? 0).toBeGreaterThan(200);
    expect(raceSvgBox?.height ?? 0).toBeGreaterThan(150);

    await page.getByRole('button', { name: 'Qualifying' }).click();
    await expect(
      page.getByRole('figure', { name: /Qualifying Classification position chart/i })
    ).toBeVisible();

    // Verify Round Audit Table tabs and filters
    const auditSection = page.getByLabel('Round-by-round audit table');
    await expect(auditSection.getByRole('heading', { name: 'Round-by-Round Audit' })).toBeVisible();
    await auditSection.getByRole('tab', { name: /Qualifying H2H/i }).click();
    await auditSection.getByRole('button', { name: /Excluded/i }).click();
    await expect(
      auditSection.locator('table').or(auditSection.getByText('No Rounds Match This Filter'))
    ).toBeVisible();
    await auditSection.getByRole('button', { name: /All \(/i }).click();

    // No horizontal overflow at 1440px
    const overflowDesktop = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowDesktop).toBeLessThanOrEqual(1);

    // Verify no critical/serious axe-core accessibility violations
    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    const blockingViolations = axeResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(
      blockingViolations,
      JSON.stringify(
        blockingViolations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length })),
        null,
        2
      )
    ).toEqual([]);

    // No critical console or runtime errors
    expect(consoleErrors).toEqual([]);
  });

  test('switches seasons (2024/2025), changes drivers, swaps them, and syncs URL params', async ({
    page,
  }) => {
    await page.goto('');
    await expect(page.getByRole('heading', { name: 'Lando Norris', exact: true })).toBeVisible();

    // Swap drivers
    await page.getByRole('button', { name: /Swap Driver A and Driver B/i }).click();
    await expect(page).toHaveURL(/a=max_verstappen/);
    await expect(page).toHaveURL(/b=norris/);

    // Change Driver B to Piastri
    await page.getByLabel('Driver B (Silver)').selectOption('piastri');
    await expect(page.getByRole('heading', { name: 'Oscar Piastri', exact: true })).toBeVisible();
    await expect(page).toHaveURL(/b=piastri/);

    // Switch season to 2024 (lazy loads 2024 snapshot chunk under /Driver-Battle/)
    await page.getByLabel('Season', { exact: true }).selectOption('2024');
    await expect(page).toHaveURL(/season=2024/);
    await expect(page.getByRole('heading', { name: 'Max Verstappen', exact: true })).toBeVisible();
    await expect(page.getByLabel('Season statistics comparison')).toContainText('437');
  });

  test('renders cleanly at 360px mobile viewport without page-level horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('');

    await expect(page.getByRole('heading', { name: 'Lando Norris', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Progression & Position Charts/i })).toBeVisible();

    const overflowMobile = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowMobile).toBeLessThanOrEqual(1);

    // Chart remains non-zero on mobile
    const svgBox = await page
      .getByRole('figure', { name: /Points progression chart/i })
      .locator('svg.recharts-surface[role="application"]')
      .boundingBox();
    expect(svgBox?.width ?? 0).toBeGreaterThan(200);
    expect(svgBox?.height ?? 0).toBeGreaterThan(150);
  });

  test('recovers cleanly from invalid URL params preserving valid Driver B', async ({ page }) => {
    await page.goto('?season=2025&a=ricciardo&b=norris');

    await expect(page.getByLabel('Driver B: Lando Norris')).toBeVisible();
    await expect(page.getByRole('status')).toContainText(/ricciardo/i);
    await expect(page.getByRole('status')).not.toContainText(/same driver/i);
  });
});
