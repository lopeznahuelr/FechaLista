import { expect, test } from '@playwright/test';

test('la landing muestra la propuesta de FechaLista', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('No canceles');
  await expect(page.getByRole('link', { name: 'Necesito un árbitro' }).first()).toBeVisible();
});

test('el panel demo muestra los contadores de la red', async ({ page }) => {
  await page.goto('/demo');
  await expect(page.getByRole('heading', { name: 'Así está la red ahora' })).toBeVisible();
  await expect(page.getByText('árbitros en la red')).toBeVisible();
  await expect(page.getByText('fechas confirmadas')).toBeVisible();
});

test('el organizador elige y el árbitro confirma la fecha', async ({ page }) => {
  await page.goto('/ingresar');
  await page.getByRole('button', { name: 'Entrar como organizador' }).click();
  await expect(page.getByRole('heading', { name: 'Tus próximas fechas' })).toBeVisible();

  await page.getByRole('link', { name: /Liga Castrol/ }).click();
  await expect(page.getByRole('heading', { name: 'Mayores · Fútbol 5' })).toBeVisible();

  await page.getByRole('button', { name: 'Elegir árbitro' }).first().click();
  await expect(page.locator('.asignacion-banner')).toContainText('Árbitro elegido');
  await expect(page.locator('.asignacion-banner')).toContainText('Falta que confirme para cerrar la fecha.');

  await page.goto('/ingresar');
  await page.getByRole('radio', { name: /Camila Duarte/ }).click();
  await page.getByRole('button', { name: 'Entrar como árbitro' }).click();
  await expect(page.getByRole('heading', { name: 'Hola, Camila' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Te eligieron · confirmá la fecha' })).toBeVisible();

  await page.getByRole('button', { name: 'Confirmar asistencia' }).click();
  await expect(page.getByText(/Confirmaste tu asistencia/)).toBeVisible();

  await page.getByRole('link', { name: /Ver como organizador/ }).click();
  await expect(page.getByRole('heading', { name: 'Tus próximas fechas' })).toBeVisible();
  await expect(page.getByText('Árbitro confirmado')).toBeVisible();
});

test('el wizard crea un perfil de árbitro en 5 pasos', async ({ page }) => {
  await page.goto('/registro');

  await page.getByLabel('Nombre y apellido').fill('Test Arbitra');
  await page.getByLabel('WhatsApp').fill('+54 9 11 5555-0199');
  await page.getByLabel('Zona base').selectOption('CABA');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Tu experiencia' })).toBeVisible();

  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Qué y dónde arbitrás' })).toBeVisible();

  await page.getByRole('button', { name: 'Fútbol 5', exact: true }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Tu disponibilidad' })).toBeVisible();

  await page.getByRole('button', { name: 'Sáb', exact: true }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Tu perfil' })).toBeVisible();

  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Crear mi perfil' }).click();

  await expect(page.getByRole('heading', { name: 'Hola, Test' })).toBeVisible();
});

test('el organizador publica un partido nuevo', async ({ page }) => {
  await page.goto('/organizador');
  await page.getByRole('button', { name: '+ Publicar partido' }).click();

  await page.getByLabel('Cancha').fill('Complejo El Potrero — Cancha 3');
  await page.getByLabel('Zona').fill('Villa Crespo, CABA');
  await page.getByRole('button', { name: 'Publicar y buscar árbitro' }).click();

  await expect(page.getByText('Complejo El Potrero — Cancha 3')).toBeVisible();
  await expect(page.locator('.stat-card', { hasText: 'partidos publicados' })).toContainText('3');
});
