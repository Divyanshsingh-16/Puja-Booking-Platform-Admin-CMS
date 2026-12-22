import { expect, test } from '@playwright/test';

test.describe('admin area', () => {
  test('redirects anonymous visitors to the admin sign-in', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login/, { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: /Administrator sign in/i })).toBeVisible();
  });

  test('rejects anonymous API access', async ({ request }) => {
    const response = await request.get('http://localhost:4100/api/v1/bookings/admin/all');
    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body.success).toBe(false);
  });

  test('shows an error for invalid credentials', async ({ page }) => {
    await page.goto('/admin/login');
    await page.getByLabel('Email').fill('not-an-admin@example.com');
    await page.locator('#admin-password').fill('WrongPassword123');
    await page.getByRole('button', { name: /Sign in to admin/i }).click();
    await expect(page.getByRole('alert')).toBeVisible({ timeout: 30_000 });
  });

  test('validates the login form client-side', async ({ page }) => {
    await page.goto('/admin/login');
    await page.getByRole('button', { name: /Sign in to admin/i }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test('switches the admin interface between English and Hindi', async ({ page }) => {
    await page.goto('/admin/login');
    await page.getByRole('button', { name: 'Language' }).click();
    await page.getByRole('menuitem', { name: 'हिन्दी' }).click();
    await expect(page.getByRole('heading', { name: 'प्रशासक साइन इन' })).toBeVisible();

    await page.getByRole('button', { name: 'भाषा' }).click();
    await page.getByRole('menuitem', { name: 'English' }).click();
    await expect(page.getByRole('heading', { name: 'Administrator sign in' })).toBeVisible();
  });

  test('admin navigation has no payment modules', async ({ page }) => {
    test.skip(
      !process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_PASSWORD,
      'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to verify the signed-in admin navigation',
    );
    await page.goto('/admin/login');
    await page.getByLabel('Email').fill(process.env.E2E_ADMIN_EMAIL as string);
    await page.locator('#admin-password').fill(process.env.E2E_ADMIN_PASSWORD as string);
    await page.getByRole('button', { name: /Sign in to admin/i }).click();
    await page.waitForURL('**/admin', { timeout: 60_000 });
    const sidebar = page.locator('aside').first();
    await expect(sidebar.getByText('Payments', { exact: true })).toHaveCount(0);
    await expect(sidebar.getByText('Refunds', { exact: true })).toHaveCount(0);
    await expect(sidebar.getByText('Coupons', { exact: true })).toHaveCount(0);
  });
});
