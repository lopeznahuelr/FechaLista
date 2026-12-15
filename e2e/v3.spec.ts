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

const entrar = async (page: Page, usuario: string, clave: string) => {
  await page.goto('/login');
  const ui = await vista(page);
  await ui.getByLabel('Email', { exact: true }).fill(usuario);
  await ui.getByLabel('Contraseña', { exact: true }).fill(clave);
  await ui.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
};

test('un árbitro se registra, el admin lo aprueba y después puede ingresar', async ({ page }) => {
  // Alta del perfil.
  await page.goto('/arbitro/perfil?nuevo=1');
  let ui = await vista(page);
  await ui.getByLabel('Nombre *').fill('Ana');
  await ui.getByLabel('Apellido *').fill('Prueba');
  await ui.getByLabel('Email (usuario) *').fill('ana.e2e@fechalista.com');
  await ui.getByLabel('DNI *').fill('30111222');
  await ui.getByLabel('Contraseña *').fill('secreto123');
  await ui.getByRole('checkbox', { name: 'Fútbol 5' }).check();
  await ui.getByRole('button', { name: 'Crear mi perfil' }).click();

  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: /Hola, Ana/ })).toBeVisible();
  await expect(ui.getByText('Pendiente de aprobación').first()).toBeVisible();

  // El admin aprueba el perfil.
  await ui.getByRole('button', { name: 'Salir' }).first().click();
  await entrar(page, 'Administrador', 'Admin.@1234');
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: 'Jornadas', exact: true })).toBeVisible();

  await page.goto('/admin/arbitros');
  ui = await vista(page);
  const filaAna = ui.locator('.v3-registro', { hasText: 'Ana Prueba' });
  await filaAna.getByRole('button', { name: 'Aceptar' }).click();
  await ui.getByRole('button', { name: /^Todos/ }).click();
  await expect(filaAna).toBeVisible();
  await expect(filaAna.getByRole('button', { name: 'Aceptar' })).toHaveCount(0);

  // El admin administra el catálogo de torneos.
  await page.goto('/admin/torneos');
  ui = await vista(page);
  await ui.getByLabel('Nombre del torneo *').fill('Liga E2E');
  await ui.getByRole('button', { name: 'Agregar torneo' }).click();
  await expect(ui.locator('.v3-arbitro-row', { hasText: 'Liga E2E' })).toBeVisible();

  // El árbitro ya puede ingresar con su cuenta.
  await ui.getByRole('button', { name: 'Salir' }).first().click();
  await entrar(page, 'ana.e2e@fechalista.com', 'secreto123');
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: /Hola, Ana/ })).toBeVisible();
  await expect(ui.getByText('Aprobado').first()).toBeVisible();
});
