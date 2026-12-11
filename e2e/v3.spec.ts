import { expect, test, type Page } from '@playwright/test';

/**
 * Ionic mantiene en el DOM las páginas anteriores y, durante la transición,
 * pueden quedar dos o más visibles un instante. `vista` devuelve la página
 * activa recién cuando la animación terminó.
 */
const vista = async (page: Page) => {
  const activa = page.locator('.v3-page:visible');
  await expect(activa).toHaveCount(1);
  return activa;
};

const salir = async (page: Page) => {
  const ui = await vista(page);
  await ui.getByRole('button', { name: 'Salir' }).click();
  await expect(page.getByRole('heading', { name: /La plataforma que ordena/ })).toBeVisible();
};

const entrarComoAdmin = async (page: Page) => {
  const ui = await vista(page);
  await ui.getByLabel('Código de admin').fill('FL-2026');
  await ui.getByRole('button', { name: 'Entrar al panel' }).click();
  await expect(ui.getByRole('heading', { name: 'Jornadas', exact: true })).toBeVisible();
};

test('el admin crea una propuesta y la organización la califica', async ({ page }) => {
  // Admin: crear la propuesta.
  await page.goto('/v3');
  await entrarComoAdmin(page);

  await page.goto('/v3/admin/nueva');
  let ui = await vista(page);
  await ui.getByLabel('Cancha / lugar').fill('Complejo E2E — Cancha 9');
  await ui.getByLabel('Zona').fill('Villa Crespo, CABA');
  await ui.getByRole('button', { name: 'Crear propuesta' }).click();

  await expect(ui.getByRole('heading', { name: 'Inter School Liniers', exact: true })).toBeVisible();
  await expect(ui.getByText('Complejo E2E — Cancha 9')).toBeVisible();
  const codigo = (await ui.locator('.v3-code').first().innerText()).trim();
  expect(codigo).toMatch(/^FL-[A-Z2-9]{5}$/);
  const urlAdmin = page.url();

  // Árbitro: postularse a la propuesta recién creada.
  await salir(page);
  ui = await vista(page);
  await ui
    .locator('.v3-arbitro-row', { hasText: 'Nicolás Ferrer' })
    .getByRole('button', { name: 'Entrar', exact: true })
    .click();
  await expect(ui.getByRole('heading', { name: /Hola, Nicolás/ })).toBeVisible();
  ui = await vista(page);

  const propuesta = ui.locator('article.v3-card', { hasText: 'Complejo E2E — Cancha 9' });
  await propuesta.getByPlaceholder('Disponible, conozco la cancha…').fill('Puedo cubrirla.');
  await propuesta.getByRole('button', { name: 'Postularme' }).click();
  await expect(ui.getByText('Postulación enviada.')).toBeVisible();

  // Admin: elegir al árbitro.
  await salir(page);
  await entrarComoAdmin(page);
  await page.goto(urlAdmin);

  ui = await vista(page);
  const filaNico = ui.locator('.v3-arbitro-row', { hasText: 'Nicolás Ferrer' });
  await filaNico.getByRole('button', { name: 'Elegir' }).click();
  await expect(ui.getByText('Esperando confirmación')).toBeVisible();

  // Árbitro: confirmar.
  await salir(page);
  ui = await vista(page);
  await ui
    .locator('.v3-arbitro-row', { hasText: 'Nicolás Ferrer' })
    .getByRole('button', { name: 'Entrar', exact: true })
    .click();
  await expect(ui.getByRole('heading', { name: 'Te eligieron · confirmá la jornada' })).toBeVisible();
  ui = await vista(page);
  await ui.getByRole('button', { name: 'Confirmar asistencia' }).click();
  await expect(ui.getByText('Confirmaste tu asistencia.')).toBeVisible();

  // Admin: cerrar el servicio.
  await salir(page);
  await entrarComoAdmin(page);
  await page.goto(urlAdmin);
  ui = await vista(page);
  await ui.getByRole('button', { name: 'Marcar realizada' }).click();
  await expect(ui.getByText('Servicio realizado')).toBeVisible();

  // Organización: entrar con el código y calificar.
  await page.goto(`/v3/j/${codigo}`);
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: 'Inter School Liniers', exact: true })).toBeVisible();
  await expect(ui.getByText('Servicio realizado')).toBeVisible();
  await ui.getByRole('radio', { name: '5 de 5' }).click();
  await ui.getByLabel('Comentario (opcional)').fill('Muy buena predisposición.');
  await ui.getByRole('button', { name: 'Enviar calificación' }).click();
  await expect(ui.getByText('Muy buena predisposición.')).toBeVisible();
  await expect(ui.getByText(/Registrada por/)).toBeVisible();
});

test('el link de la organización muestra una jornada ya realizada', async ({ page }) => {
  await page.goto('/v3/j/FL-PAS9');
  const ui = await vista(page);
  await expect(ui.getByRole('heading', { name: 'Torneo Almafuerte' })).toBeVisible();
  await expect(ui.getByText('Servicio realizado')).toBeVisible();
  await expect(ui.getByText('Muy claro con el reglamento y puntual')).toBeVisible();
  await expect(ui.getByLabel('5.0 de 5').first()).toBeVisible();
});

test('un perfil nuevo queda pendiente de aprobación', async ({ page }) => {
  await page.goto('/v3');
  let ui = await vista(page);
  await ui.getByRole('button', { name: 'Crear mi perfil' }).click();

  ui = await vista(page);
  await ui.getByLabel('Nombre *').fill('Ana');
  await ui.getByLabel('Apellido *').fill('Prueba');
  await ui.getByLabel('WhatsApp *').fill('+54 9 11 5555-0199');
  await ui.getByRole('checkbox', { name: 'Fútbol 5' }).check();
  await ui.getByRole('checkbox', { name: 'Sáb Mañanas' }).check();
  await ui.getByRole('button', { name: 'Crear mi perfil' }).click();

  await expect(ui.getByRole('heading', { name: /Hola, Ana/ })).toBeVisible();
  await expect(ui.getByText('Pendiente de aprobación').first()).toBeVisible();
  await expect(ui.getByRole('button', { name: 'Postularme' }).first()).toBeDisabled();
});
