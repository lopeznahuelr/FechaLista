import { expect, test } from '@playwright/test';

test('el home público muestra el llamado a la acción y el ingreso', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('No canceles');
  await expect(page.getByRole('link', { name: 'Iniciar sesión' }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Empezá' })).toBeVisible();
});

test('cualquier persona publica una jornada sin cuenta y recibe un código', async ({ page }) => {
  await page.goto('/publicar');
  await expect(page.getByRole('heading', { name: 'Publicar una jornada' })).toBeVisible();

  await page.getByLabel('Organización *').fill('Club E2E');
  await page.getByLabel('Torneo *').selectOption({ label: 'Otro (torneo temporal)' });
  await page.getByLabel('Nombre del torneo temporal *').fill('Liga del barrio E2E');
  await page.getByLabel('Cancha / lugar *').fill('Complejo E2E — Cancha 9');
  await page.getByLabel('Zona *').fill('Villa Crespo, CABA');
  await page.getByRole('button', { name: 'Publicar jornada' }).click();

  await expect(page.getByRole('heading', { name: 'Jornada publicada' })).toBeVisible();
  const codigo = (await page.locator('.v3-code').first().innerText()).trim();
  expect(codigo).toMatch(/^FL-[A-Z2-9]{5}$/);

  await page.getByRole('button', { name: 'Ver la jornada' }).click();
  await expect(page.getByRole('heading', { name: 'Liga del barrio E2E' })).toBeVisible();
  await expect(page.getByText('Club E2E')).toBeVisible();
});
