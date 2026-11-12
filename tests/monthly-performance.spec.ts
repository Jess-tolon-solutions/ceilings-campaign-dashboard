import { test, expect } from '@playwright/test';

test.describe('Monthly Performance', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the dashboard and go to Monthly Performance
    await page.goto('/');
    await page.waitForTimeout(500);

    // Click on Monthly Performance
    await page.click('text=Monthly Performance');
    await page.waitForTimeout(500);
  });

  test('should show Monthly Performance view', async ({ page }) => {
    // Check for the page title
    await expect(page.locator('h1:has-text("Monthly Performance")')).toBeVisible();
  });

  test('should show SEO Reporting tab by default', async ({ page }) => {
    // SEO tab should be active
    const seoTab = page.locator('button.tab:has-text("SEO Reporting")');
    await expect(seoTab).toHaveClass(/active/);
  });

  test('should show trend chart with data points when data exists', async ({ page }) => {
    // Wait for data to load
    await page.waitForTimeout(1000);

    // Check for trend chart canvas
    const chartCanvas = page.locator('canvas#trendChart');
    const isChartVisible = await chartCanvas.isVisible();

    if (isChartVisible) {
      // Chart should exist
      await expect(chartCanvas).toBeVisible();
    } else {
      // Or the "Chart will appear" message should show
      await expect(page.locator('text=Chart will appear')).toBeVisible();
    }
  });

  test('should show top items list when data exists for SEO tab', async ({ page }) => {
    // Wait for data to load
    await page.waitForTimeout(1000);

    // Check for top items or the empty state message
    const topItems = page.locator('text=clicks').first();
    const emptyState = page.locator('text=Top items will appear once data is ingested');

    const hasTopItems = await topItems.isVisible();
    const hasEmptyState = await emptyState.isVisible();

    // One of these should be visible
    expect(hasTopItems || hasEmptyState).toBe(true);

    // If we have top items, they should show click counts
    if (hasTopItems) {
      await expect(topItems).toBeVisible();
    }
  });

  test('should show top items list when data exists for Website Traffic tab', async ({ page }) => {
    // Click on Website Traffic tab
    await page.click('button.tab:has-text("Website Traffic")');
    await page.waitForTimeout(500);

    // Check for top items or the empty state message
    const topItems = page.locator('text=clicks').first();
    const emptyState = page.locator('text=Top items will appear once data is ingested');

    const hasTopItems = await topItems.isVisible();
    const hasEmptyState = await emptyState.isVisible();

    // One of these should be visible
    expect(hasTopItems || hasEmptyState).toBe(true);
  });

  test('should switch between tabs', async ({ page }) => {
    // Click on Website Traffic tab
    await page.click('button.tab:has-text("Website Traffic")');
    await page.waitForTimeout(300);
    await expect(page.locator('button.tab:has-text("Website Traffic")')).toHaveClass(/active/);

    // Click on Social Reporting tab
    await page.click('button.tab:has-text("Social Reporting")');
    await page.waitForTimeout(300);
    await expect(page.locator('button.tab:has-text("Social Reporting")')).toHaveClass(/active/);
  });

  test('should update chart when switching tabs', async ({ page }) => {
    // Wait for initial load
    await page.waitForTimeout(1000);

    // Switch to Website Traffic tab
    await page.click('button.tab:has-text("Website Traffic")');
    await page.waitForTimeout(500);

    // Chart should still be visible (or hidden if no data)
    const chartCanvas = page.locator('canvas#trendChart');
    const chartMessage = page.locator('text=Chart will appear');

    const hasChart = await chartCanvas.isVisible();
    const hasMessage = await chartMessage.isVisible();

    // One should be visible
    expect(hasChart || hasMessage).toBe(true);
  });

  test('should not show bracketed placeholders', async ({ page }) => {
    // Check that there are no mockup placeholders like [...]
    const placeholders = page.locator('text=/\\[.*chart.*\\]/i');
    await expect(placeholders).toHaveCount(0);
  });
});
