import { test, expect } from '@playwright/test';

const catalog = {
  categories: [
    {
      id: 'test-pothole',
      code: 'pothole',
      name: 'Pothole'
    }
  ]
};

async function respond(route, status, body) {
  const origin = route.request().headers().origin;

  await route.fulfill({
    status,
    contentType: 'application/json',
    headers: origin ? {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true'
    } : {},
    body: JSON.stringify(body)
  });
}

test('guest form recovers from catalog failure', async ({ page }) => {
  let unavailable = true;

  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;

    if (path.endsWith('/auth/me')) {
      return respond(route, 401, {
        detail: 'Please sign in.'
      });
    }

    if (path.endsWith('/guest/catalog')) {
      return unavailable
        ? respond(route, 503, {
            detail: 'Service temporarily unavailable.'
          })
        : respond(route, 200, catalog);
    }

    return respond(route, 404, {
      detail: 'Mocked test endpoint.'
    });
  });

  await page.goto('/report');

  const retry = page.getByRole('button', {
    name: 'Try again',
    exact: true
  });

  await expect(retry).toBeVisible();

  unavailable = false;

  await retry.click();

  await expect(
    page.getByRole('button', { name: 'Submit Report' })
  ).toBeVisible();

  await expect(retry).toHaveCount(0);
});

test('corrupted photo is rejected before API upload', async ({ page }) => {
  let analysisRequests = 0;

  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;

    if (path.endsWith('/auth/me')) {
      return respond(route, 401, {
        detail: 'Please sign in.'
      });
    }

    if (path.endsWith('/guest/catalog')) {
      return respond(route, 200, catalog);
    }

    if (path.endsWith('/guest/analysis')) {
      analysisRequests++;
    }

    return respond(route, 400, {
      detail: 'Unexpected test request.'
    });
  });

  await page.goto('/report');

  await page.getByLabel('Issue photo', {
    exact: true
  }).setInputFiles({
    name: 'corrupted.png',
    mimeType: 'image/png',
    buffer: Buffer.from([0])
  });

  await page.getByRole('button', {
    name: 'Suggest a category'
  }).click();

  await expect(
    page.getByText(
      'The selected photo is incomplete or corrupted.',
      { exact: false }
    )
  ).toBeVisible();

  expect(analysisRequests).toBe(0);
});
