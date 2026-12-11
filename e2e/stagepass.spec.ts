import { expect, test } from '@playwright/test';

test.describe('Stagepass E2E Smoke Suite', () => {
  test('renders marketplace homepage, search controls, and auth navigation', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('link', { name: 'Stagepass' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /reserve verified seats for upcoming live events/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('searchbox', { name: /search events by name, venue, or code/i }),
    ).toBeVisible();

    await page.getByRole('link', { name: /sign in/i }).click();
    await expect(
      page.getByRole('heading', { name: /sign in to stagepass/i }),
    ).toBeVisible();
  });
});
