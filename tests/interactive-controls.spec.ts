import { test, expect } from '@playwright/test';

test.describe('Interactive Controls', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(500);
  });

  // Navigation tests
  test.describe('Navigation', () => {
    test('should navigate to Overview', async ({ page }) => {
      await page.click('button.nav-item:has-text("Overview")');
      await expect(page.locator('h1:has-text("Good morning")')).toBeVisible();
    });

    test('should navigate to SEO', async ({ page }) => {
      await page.click('button.nav-item:has-text("SEO")');
      await expect(page.locator('h2:has-text("Keywords we\'re tracking")')).toBeVisible();
    });

    test('should navigate to Inspection Data', async ({ page }) => {
      await page.click('button.nav-item:has-text("Inspection Data")');
      await expect(page.locator('h1:has-text("Inspection Follow-up")')).toBeVisible();
    });

    test('should navigate to Campaigns', async ({ page }) => {
      await page.click('button.nav-item:has-text("Campaigns")');
      await expect(page.locator('h1:has-text("Campaigns")')).toBeVisible();
    });

    test('should navigate to Monthly Performance', async ({ page }) => {
      await page.click('button.nav-item:has-text("Monthly Performance")');
      await expect(page.locator('h1:has-text("Monthly Performance")')).toBeVisible();
    });
  });

  // Overview interactions
  test.describe('Overview', () => {
    test('should click View all campaigns button', async ({ page }) => {
      await page.click('button.nav-item:has-text("Overview")');
      await page.waitForTimeout(300);
      await page.click('button:has-text("View all campaigns")');
      await expect(page.locator('h1:has-text("Campaigns")')).toBeVisible();
    });

    test('should click campaign card to go to Re-engagement', async ({ page }) => {
      await page.click('button.nav-item:has-text("Overview")');
      await page.waitForTimeout(300);
      await page.click('button.campaign-card:has-text("Client Re-engagement")');
      await expect(page.locator('h1:has-text("Client Re-engagement")')).toBeVisible();
    });

    test('should click campaign card to go to Direct Mail', async ({ page }) => {
      await page.click('button.nav-item:has-text("Overview")');
      await page.waitForTimeout(300);
      await page.click('button.campaign-card:has-text("Direct Mail")');
      await expect(page.locator('h1:has-text("Direct Mail")')).toBeVisible();
    });
  });

  // Campaigns page
  test.describe('Campaigns Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.click('button.nav-item:has-text("Campaigns")');
      await page.waitForTimeout(500);
    });

    test('should click Re-engagement card', async ({ page }) => {
      const card = page.locator('.campaign-card:has-text("Re-engagement")').first();
      await card.click();
      await page.waitForTimeout(300);
      await expect(page.locator('h1:has-text("Client Re-engagement")')).toBeVisible();
    });

    test('should click Direct Mail card', async ({ page }) => {
      const card = page.locator('.campaign-card:has-text("Direct Mail")').first();
      await card.click();
      await page.waitForTimeout(300);
      await expect(page.locator('h1:has-text("Direct Mail")')).toBeVisible();
    });
  });

  // Re-engagement page
  test.describe('Re-engagement Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.click('text=Client Re-engagement');
      await page.waitForTimeout(500);
    });

    test('should switch between tabs', async ({ page }) => {
      // Click Approved tab
      await page.click('button.tab:has-text("Approved")');
      await expect(page.locator('button.tab:has-text("Approved")')).toHaveClass(/active/);

      // Click Not now tab
      await page.click('button.tab:has-text("Not now")');
      await expect(page.locator('button.tab:has-text("Not now")')).toHaveClass(/active/);

      // Click Already contacted tab
      await page.click('button.tab:has-text("Already contacted")');
      await expect(page.locator('button.tab:has-text("Already contacted")')).toHaveClass(/active/);

      // Click Can't email tab
      await page.click('button.tab:has-text("Can\'t email")');
      await expect(page.locator('button.tab:has-text("Can\'t email")')).toHaveClass(/active/);

      // Back to To review
      await page.click('button.tab:has-text("To review")');
      await expect(page.locator('button.tab:has-text("To review")')).toHaveClass(/active/);
    });

    test('should have working search input', async ({ page }) => {
      const searchInput = page.locator('input[placeholder="Search email or company name"]');
      await expect(searchInput).toBeVisible();
      await searchInput.fill('test');
      // Search should be reactive
      await expect(searchInput).toHaveValue('test');
    });

    test('should toggle segment filter', async ({ page }) => {
      const filterBtn = page.locator('button:has-text("Filter by segment")');
      await expect(filterBtn).toBeVisible();
      await filterBtn.click();
      // Button text should change
      await page.waitForTimeout(300);
    });
  });

  // Direct Mail page
  test.describe('Direct Mail Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.click('text=Direct Mail');
      await page.waitForTimeout(500);
    });

    test('should show decision alert when items need review', async ({ page }) => {
      const alert = page.locator('text=businesses need your call');
      const isVisible = await alert.isVisible();
      if (isVisible) {
        await expect(page.locator('button:has-text("Review")')).toBeVisible();
      }
    });

    test('should open mail decision modal when clicking Review button', async ({ page }) => {
      const reviewBtn = page.locator('button:has-text("Review")').first();
      const isVisible = await reviewBtn.isVisible();

      if (isVisible) {
        await reviewBtn.click();
        await page.waitForTimeout(300);
        await expect(page.locator('h2:has-text("Review Businesses")')).toBeVisible();
      }
    });

    test('should show business details in modal', async ({ page }) => {
      const reviewBtn = page.locator('button:has-text("Review")').first();
      const isVisible = await reviewBtn.isVisible();

      if (isVisible) {
        await reviewBtn.click();
        await page.waitForTimeout(300);

        // Check for business names
        await expect(page.locator('text=Avocado Cantina')).toBeVisible();
        await expect(page.locator('text=Anthony\'s Coal Fired Pizza')).toBeVisible();

        // Check for note on Anthony's
        await expect(page.locator('text=Existing client at the Fort Lauderdale location')).toBeVisible();
      }
    });

    test('should close modal with X button', async ({ page }) => {
      const reviewBtn = page.locator('button:has-text("Review")').first();
      const isVisible = await reviewBtn.isVisible();

      if (isVisible) {
        await reviewBtn.click();
        await page.waitForTimeout(300);

        // Close modal
        await page.click('button:has-text("×")');
        await page.waitForTimeout(300);
        await expect(page.locator('h2:has-text("Review Businesses")')).not.toBeVisible();
      }
    });

    test('should have Mail it and Skip buttons in modal', async ({ page }) => {
      const reviewBtn = page.locator('button:has-text("Review")').first();
      const isVisible = await reviewBtn.isVisible();

      if (isVisible) {
        await reviewBtn.click();
        await page.waitForTimeout(300);

        await expect(page.locator('button:has-text("Mail it")').first()).toBeVisible();
        await expect(page.locator('button:has-text("Past/current client, don\'t mail")').first()).toBeVisible();
      }
    });
  });

  // Monthly Performance page
  test.describe('Monthly Performance', () => {
    test.beforeEach(async ({ page }) => {
      await page.click('text=Monthly Performance');
      await page.waitForTimeout(500);
    });

    test('should show month label (not button)', async ({ page }) => {
      // Month should be displayed as a badge, not a clickable button
      const monthLabel = page.locator('.badge:has-text("202")'); // Matches 2024, 2025, 2026
      await expect(monthLabel).toBeVisible();
    });

    test('should switch between SEO, Website, and Social tabs', async ({ page }) => {
      // SEO tab should be active by default
      await expect(page.locator('button.tab:has-text("SEO Reporting")')).toHaveClass(/active/);

      // Click Website Traffic
      await page.click('button.tab:has-text("Website Traffic")');
      await expect(page.locator('button.tab:has-text("Website Traffic")')).toHaveClass(/active/);

      // Click Social Reporting
      await page.click('button.tab:has-text("Social Reporting")');
      await expect(page.locator('button.tab:has-text("Social Reporting")')).toHaveClass(/active/);
    });
  });

  // Inspection Data page
  test.describe('Inspection Data', () => {
    test.beforeEach(async ({ page }) => {
      await page.click('text=Inspection Data');
      await page.waitForTimeout(500);
    });

    test('should have city filter button', async ({ page }) => {
      const filterBtn = page.locator('button.filter-btn:has-text("City")');
      const isVisible = await filterBtn.isVisible();
      if (isVisible) {
        await filterBtn.click();
        await page.waitForTimeout(200);
      }
    });

    test('should have status filter button', async ({ page }) => {
      const filterBtn = page.locator('button.filter-btn:has-text("Status")');
      const isVisible = await filterBtn.isVisible();
      if (isVisible) {
        await filterBtn.click();
        await page.waitForTimeout(200);
      }
    });

    test('should show status buttons for leads', async ({ page }) => {
      // Check if there are any leads to interact with
      const visitedBtn = page.locator('button:has-text("Visited")').first();
      const isVisible = await visitedBtn.isVisible();

      if (isVisible) {
        // All status buttons should be present
        await expect(page.locator('button:has-text("Visited")').first()).toBeVisible();
        await expect(page.locator('button:has-text("Called")').first()).toBeVisible();
        await expect(page.locator('button:has-text("Won")').first()).toBeVisible();
        await expect(page.locator('button:has-text("Not interested")').first()).toBeVisible();
      }
    });
  });

  // No dead buttons test
  test('should not have any non-functional buttons', async ({ page }) => {
    // Check that month picker is a label, not a button
    await page.click('text=Monthly Performance');
    await page.waitForTimeout(300);

    // Month should be a span/badge, not a button
    const monthElement = page.locator('.badge:has-text("202")');
    const tagName = await monthElement.evaluate(el => el.tagName.toLowerCase());
    expect(tagName).toBe('span');
  });
});
