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
  await expect(page.getByRole('link', { name: '← Volver' })).toHaveAttribute('href', '/');

  await page.getByLabel('Torneo organizador *').selectOption({ label: 'Otro (torneo temporal)' });
  await page.getByLabel('Nombre del torneo temporal *').fill('Liga del barrio E2E');
  await page
    .locator('select')
    .filter({ hasText: 'Otra sede (cargar nueva)' })
    .selectOption({ label: 'Otra sede (cargar nueva)' });
  await page.getByLabel('Nombre de la sede *').fill('Complejo E2E');
  await page.getByLabel('Dirección de la sede *').fill('Av. Corrientes 1234');
  await page.getByLabel('Localidad de la sede *').fill('Villa Crespo');
  await page.getByLabel('Provincia de la sede *').selectOption('Capital Federal');
  await page.getByLabel('País de la sede *').selectOption('Argentina');
  await expect(page.getByLabel('Nombre de la sede *')).toHaveValue('Complejo E2E');
  await expect(page.getByLabel('Dirección de la sede *')).toHaveValue('Av. Corrientes 1234');
  await expect(page.getByLabel('Localidad de la sede *')).toHaveValue('Villa Crespo');
  await page.getByLabel('Cancha').fill('Cancha 9');
  await page.getByRole('button', { name: 'Publicar jornada' }).click();

  await expect(page.getByRole('heading', { name: 'Jornada publicada' })).toBeVisible();
  const codigo = (await page.locator('.v3-code').first().innerText()).trim();
  expect(codigo).toMatch(/^FL-[A-Z2-9]{5}$/);

  // La sede efímera quedó solo en la jornada: no se agregó al catálogo de sedes.
  const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem('fechalista.v3.db.v1') ?? '{}'));
  expect(guardado.sedes).toHaveLength(0);
  expect(guardado.jornadas[0].sedeId).toBeNull();
  expect(guardado.jornadas[0].sedeNombre).toBe('Complejo E2E');
  expect(guardado.jornadas[0].direccion).toBe('Av. Corrientes 1234, Villa Crespo, Capital Federal, Argentina');

  await page.getByRole('button', { name: 'Ver la jornada' }).click();
  const ficha = page.locator('.v3-page:visible');
  await expect(ficha).toHaveCount(1);
  await expect(ficha.getByRole('heading', { level: 1, name: 'Liga del barrio E2E' })).toBeVisible();
  await expect(ficha.getByText(`Jornada ${codigo}`)).toBeVisible();
  // Sin sesión, la ficha pública no muestra los menús de navegación.
  await expect(page.locator('nav:visible')).toHaveCount(0);
});
