import { expect, test } from '@playwright/test';

test.describe('public website', () => {
  test('home page renders the hero, navigation and footer', async ({ page }) => {
    await page.goto('/en');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Sacred pujas/i);
    await expect(page.getByRole('link', { name: /Puja Services/i }).first()).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();
  });

  test('switches the interface language to Hindi', async ({ page }) => {
    await page.goto('/en');
    await page.getByRole('button', { name: 'Language' }).click();
    await page.getByRole('menuitem', { name: 'हिन्दी' }).click();
    await expect(page).toHaveURL(/\/hi$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('श्रद्धा');
  });

  test('toggles the dark theme', async ({ page }) => {
    await page.goto('/en');
    await page.getByRole('button', { name: 'Theme' }).click();
    await page.getByRole('menuitem', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
  });

  test('browses puja services and opens a detail page', async ({ page }) => {
    await page.goto('/en/puja-services');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Puja Services');
    const firstCard = page.locator('article').first();
    await expect(firstCard).toBeVisible();
    await firstCard.getByRole('link').first().click();
    await expect(page).toHaveURL(/\/en\/puja-services\/.+/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('renders the Muhurat calendar page', async ({ page }) => {
    await page.goto('/en/puja-dates');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Puja Dates');
    await expect(page.getByRole('button', { name: 'Next month' })).toBeVisible();
  });

  test('shows the localized 404 page', async ({ page }) => {
    await page.goto('/en/this-page-does-not-exist');
    await expect(page.getByText(/Page not found/i)).toBeVisible();
  });

  test('booking page has no online payment UI', async ({ page }) => {
    await page.goto('/en/book-puja');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Book a Puja');
    await expect(page.getByText(/razorpay|pay now|checkout|net banking/i)).toHaveCount(0);
    await expect(page.locator('ol[aria-label="Booking progress"] > li')).toHaveCount(4);
  });
});
