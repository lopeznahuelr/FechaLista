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
  await page.getByLabel('Email', { exact: true }).fill(usuario);
  await page.getByLabel('Contraseña', { exact: true }).fill(clave);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await page.waitForTimeout(600);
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

  // El admin aprueba el perfil desde Usuarios.
  console.log('paso: perfil creado');
  await ui.getByRole('button', { name: 'Salir' }).first().click();
  await entrar(page, 'Administrador', 'Admin.@1234');
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: 'Panel', exact: true })).toBeVisible();

  await page.goto('/admin/usuarios?tipo=arbitros');
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: 'Usuarios' })).toBeVisible();
  const filaAna = ui.locator('.v3-registro', { hasText: 'Ana Prueba' });
  await filaAna.getByRole('button', { name: 'Aceptar' }).click();
  await ui.getByRole('button', { name: /^Todos/ }).click();
  await expect(filaAna).toBeVisible();
  await expect(filaAna.getByRole('button', { name: 'Aceptar' })).toHaveCount(0);

  // El admin administra el catálogo de torneos.
  console.log('paso: arbitro aprobado');
  await page.goto('/admin/torneos');
  ui = await vista(page);
  await ui.getByLabel('Nombre del torneo *').fill('Liga E2E');
  await ui.getByRole('button', { name: 'Agregar torneo' }).click();
  await expect(ui.locator('.v3-arbitro-row', { hasText: 'Liga E2E' })).toBeVisible();

  // Navegación interna del panel (sin recargar la página).
  console.log('paso: torneo agregado');
  await ui.getByRole('link', { name: 'Panel' }).click();
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: 'Panel', exact: true })).toBeVisible();
  await ui.getByRole('link', { name: 'Usuarios' }).first().click();
  ui = await vista(page);
  await expect(page).toHaveURL(/\/admin\/usuarios/);
  await expect(ui.getByRole('heading', { name: 'Usuarios' })).toBeVisible();

  // El árbitro ya puede ingresar con su cuenta.
  console.log('paso: nav interna ok');
  await ui.getByRole('button', { name: 'Salir' }).first().click();
  await entrar(page, 'ana.e2e@fechalista.com', 'secreto123');
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: /Hola, Ana/ })).toBeVisible();
  await expect(ui.getByText('Aprobado').first()).toBeVisible();
});

test('una organización queda pendiente hasta que el admin la aprueba', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Crear cuenta de organización' }).click();
  await page.getByLabel('Nombre de la organización / torneo *').fill('Liga E2E');
  await page.getByLabel('Email (tu usuario) *').fill('org.e2e@fechalista.com');
  await page.getByLabel('DNI *').fill('40111222');
  await page.getByLabel('Contraseña *').fill('secreto123');
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page.getByText('Cuenta creada. Queda pendiente')).toBeVisible();

  // Sin aprobación no puede ingresar.
  await page.getByLabel('Email', { exact: true }).fill('org.e2e@fechalista.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('secreto123');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page.getByText('pendiente de aprobación').first()).toBeVisible();

  // El admin la aprueba.
  await entrar(page, 'Administrador', 'Admin.@1234');
  await page.goto('/admin/usuarios?tipo=organizaciones');
  const ui = await vista(page);
  const fila = ui.locator('.v3-registro', { hasText: 'Liga E2E' });
  await expect(fila).toBeVisible();
  await fila.getByRole('button', { name: 'Aceptar' }).click();
  await ui.getByRole('button', { name: /^Todos/ }).click();
  await expect(fila.getByRole('button', { name: 'Aceptar' })).toHaveCount(0);

  // Ahora sí puede ingresar a su panel.
  await ui.getByRole('button', { name: 'Salir' }).first().click();
  await entrar(page, 'org.e2e@fechalista.com', 'secreto123');
  const panel = await vista(page);
  await expect(panel.getByRole('heading', { name: /Hola, Liga E2E/ })).toBeVisible();
});
