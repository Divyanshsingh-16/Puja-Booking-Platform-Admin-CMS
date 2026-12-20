import { expect, test } from '@playwright/test';

/**
 * Full booking journey. Requires a seeded super-admin:
 *   E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npx playwright test
 * The test creates an isolated puja, Muhurat date and slot through the API,
 * drives the five-step UI, then cancels the booking as cleanup.
 */
const adminEmail = process.env.E2E_ADMIN_EMAIL;
const adminPassword = process.env.E2E_ADMIN_PASSWORD;

test.skip(!adminEmail || !adminPassword, 'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run the booking journey');

test.describe('booking journey', () => {
  test('devotee books a puja end to end', async ({ page, request }) => {
    test.setTimeout(120_000);
    const API = process.env.E2E_API_URL ?? 'http://localhost:4100/api/v1';

    const login = await request.post(`${API}/auth/login`, {
      data: { email: adminEmail, password: adminPassword, scope: 'admin' },
    });
    expect(login.ok()).toBeTruthy();
    const token = (await login.json()).data.accessToken as string;
    const headers = { Authorization: `Bearer ${token}` };

    const categories = await (await request.get(`${API}/puja-categories`)).json();
    let categoryId: string | undefined = categories.data?.[0]?._id;
    if (!categoryId) {
      const created = await request.post(`${API}/puja-categories`, {
        headers,
        data: { name: { en: 'E2E Category', hi: '' } },
      });
      categoryId = (await created.json()).data._id;
    }

    const stamp = Date.now().toString(36);
    const pujaRes = await request.post(`${API}/pujas`, {
      headers,
      data: {
        name: { en: `E2E Puja ${stamp}`, hi: '' },
        category: categoryId,
        shortDescription: { en: 'E2E sample short description', hi: '' },
        description: { en: 'E2E sample description used only by automated tests.', hi: '' },
        durationMinutes: 60,
        price: 1100,
        advanceAmount: 500,
        isPublished: true,
      },
    });
    expect(pujaRes.ok()).toBeTruthy();
    const puja = (await pujaRes.json()).data;

    let muhurat: { _id: string } | undefined;
    for (let attempt = 0; attempt < 5 && !muhurat; attempt += 1) {
      const date = new Date();
      date.setUTCDate(date.getUTCDate() + 150 + attempt + Math.floor(Math.random() * 60));
      const response = await request.post(`${API}/muhurat`, {
        headers,
        data: {
          date: date.toISOString().slice(0, 10),
          capacity: 5,
          status: 'available',
          isPublished: true,
          supportedPujas: [puja._id],
          muhuratStart: '08:00',
          muhuratEnd: '12:00',
        },
      });
      if (response.ok()) muhurat = (await response.json()).data;
    }
    expect(muhurat?._id).toBeTruthy();

    const slotRes = await request.post(`${API}/time-slots`, {
      headers,
      data: { muhuratDate: muhurat?._id, startTime: '08:00', endTime: '10:00', capacity: 2 },
    });
    expect(slotRes.ok()).toBeTruthy();

    const uniquePhone = `+9198765${String(Date.now()).slice(-5)}`;

    await page.goto(`/en/book-puja?puja=${puja.slug}&date=${muhurat?._id}`);
    await expect(page.getByRole('heading', { name: puja.name.en }).first()).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: 'Next', exact: true }).click();

    await expect(page.getByRole('button', { name: /08:00 – 10:00/ })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: /08:00 – 10:00/ })).toContainText(/seats remaining/i);
    await page.getByRole('button', { name: /08:00 – 10:00/ }).click();
    await page.getByRole('button', { name: 'Next', exact: true }).click();

    await page.getByLabel('Full name').fill('E2E Devotee');
    await page.getByLabel('Mobile number').fill(uniquePhone);
    await page.getByLabel('Email address').fill(`e2e-${stamp}@example.com`);
    await page.getByLabel('City').fill('Nashik');
    await page.getByRole('button', { name: 'Next', exact: true }).click();

    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Next', exact: true }).click();

    await page.getByRole('button', { name: 'Submit booking' }).click();
    await expect(page.getByText('Booking request received')).toBeVisible({ timeout: 30_000 });
    const bookingIdText = await page.getByText(/^PJ-\d{4}-[A-Z0-9]{6}$/).first().textContent();
    const bookingId = bookingIdText?.trim() ?? '';
    expect(bookingId).toMatch(/^PJ-\d{4}-[A-Z0-9]{6}$/);
    await expect(page.getByText(new RegExp(`Your booking ID is ${bookingId}`))).toBeVisible();

    const lookup = await request.post(`${API}/bookings/lookup`, {
      data: { bookingId, phone: uniquePhone },
    });
    expect(lookup.ok()).toBeTruthy();
    const lookedUp = (await lookup.json()).data;

    const cancel = await request.patch(`${API}/bookings/admin/${lookedUp.id}/status`, {
      headers,
      data: { status: 'cancelled', note: 'Automated E2E cleanup' },
    });
    expect(cancel.ok()).toBeTruthy();
  });
});
