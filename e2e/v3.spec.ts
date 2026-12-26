import { expect, test, type Page } from '@playwright/test';

/**
 * Ionic mantiene en el DOM las páginas anteriores y, durante la transición,
 * pueden quedar dos o más visibles un instante. `vista` devuelve la página
 * activa recién cuando la animación terminó.
 */
const vista = async (page: Page) => {
  const activa = page.locator('.v3-page:visible');
  await expect(activa).toHaveCount(1);
  // Dejar que termine la animación de Ionic antes de interactuar.
  await page.waitForTimeout(400);
  return activa;
};

const entrar = async (page: Page, usuario: string, clave: string) => {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(usuario);
  await page.getByLabel('Contraseña', { exact: true }).fill(clave);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await page.waitForTimeout(600);
};

const isoEnDias = (dias: number) => {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
};

const fechaVisible = (iso: string) => {
  const [anio, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${anio}`;
};

test('un árbitro se registra, el admin lo aprueba y después puede ingresar', async ({ page }) => {
  // Alta del perfil.
  await page.goto('/arbitro/perfil?nuevo=1');
  let ui = await vista(page);
  await ui.getByLabel('Nombre *').fill('Ana');
  await ui.getByLabel('Apellido *').fill('Prueba');
  await ui.getByLabel('Email (usuario) *').fill('ana.e2e@fechalista.com');
  await ui.getByLabel('DNI *').fill('30111222');
  await ui.getByLabel('Fecha de nacimiento *').fill('1990-05-10');
  await ui.getByLabel('Contraseña *').fill('secreto123');
  await expect(ui.getByText(/Paso 1 de 5/)).toBeVisible();
  await ui.getByRole('button', { name: /Siguiente/ }).click();

  await expect(ui.getByText(/Paso 2 de 5/)).toBeVisible();
  await expect(ui.getByText(/Años de experiencia/i)).toHaveCount(0);
  await ui.getByLabel('¿Hace cuánto arbitrás?').selectOption('3 a 5 años');
  await ui.getByLabel('Partidos aproximados por mes').selectOption('5 a 8');
  await ui.getByRole('radio', { name: 'Sí', exact: true }).check();
  await ui.getByLabel('¿Con qué torneos, ligas o competencias trabajaste?').fill('Liga E2E');
  await ui.getByRole('button', { name: /Siguiente/ }).click();

  await expect(ui.getByText(/Paso 3 de 5/)).toBeVisible();
  await ui.getByLabel('¿Cómo te movés normalmente? *').selectOption('Auto');
  await ui.getByRole('checkbox', { name: 'Fútbol 5' }).check();
  await ui.getByRole('button', { name: /Siguiente/ }).click();

  await expect(ui.getByText(/Paso 4 de 5/)).toBeVisible();
  await ui.getByRole('button', { name: /Siguiente/ }).click();

  await expect(ui.getByText(/Paso 5 de 5/)).toBeVisible();
  const bio = ui.getByLabel('Bio', { exact: true });
  await expect(bio).toHaveAttribute('maxlength', '500');
  await bio.fill('Árbitro con experiencia en torneos barriales.');
  await expect(ui.getByText('45/500 caracteres')).toBeVisible();
  await ui.getByRole('checkbox', { name: 'Acepto los términos y condiciones' }).check();
  await ui.getByRole('button', { name: 'Crear mi perfil' }).click();

  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: 'Jornadas disponibles' })).toBeVisible();
  await expect(ui.getByText(/pendiente de aprobación/i).first()).toBeVisible();
  await expect(ui.getByRole('navigation', { name: 'Ubicación actual' })).toContainText('Disponibles');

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

  // El admin administra el catálogo de torneos, categorías y tipos de torneo.
  console.log('paso: arbitro aprobado');
  await page.goto('/admin/torneos');
  ui = await vista(page);
  await expect(ui.getByRole('navigation', { name: 'Ubicación actual' })).toContainText('Catálogo');
  await ui.getByLabel('Nombre del torneo *').fill('Liga E2E');
  await ui.getByRole('button', { name: 'Agregar torneo' }).click();
  await expect(ui.locator('.v3-arbitro-row', { hasText: 'Liga E2E' })).toBeVisible();

  await ui.getByRole('button', { name: 'Categorías' }).click();
  await expect(ui.getByRole('heading', { name: 'Categorías disponibles' })).toBeVisible();
  await ui.getByLabel('Nombre de la categoría *').fill('Sub-12 E2E');
  await ui.getByRole('button', { name: 'Agregar categoría' }).click();
  await expect(ui.locator('.v3-arbitro-row', { hasText: 'Sub-12 E2E' })).toBeVisible();

  await ui.getByRole('button', { name: 'Tipos de torneo' }).click();
  await expect(ui.getByRole('heading', { name: 'Tipos de torneo disponibles' })).toBeVisible();
  await ui.getByLabel('Nombre del tipo de torneo *').fill('Senior E2E');
  await ui.getByRole('button', { name: 'Agregar tipo de torneo' }).click();
  await expect(ui.locator('.v3-arbitro-row', { hasText: 'Senior E2E' })).toBeVisible();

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
  await expect(ui.getByRole('heading', { name: 'Jornadas disponibles' })).toBeVisible();
  await expect(ui.getByRole('link', { name: 'Disponibles', exact: true })).toHaveAttribute('aria-current', 'page');
  await ui.getByRole('link', { name: 'Mis jornadas', exact: true }).click();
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
  await page.getByRole('checkbox', { name: 'Acepto los términos y condiciones' }).check();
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

  // La organización edita sus propios datos desde "Mi perfil".
  await panel.getByRole('link', { name: 'Mi perfil' }).click();
  const perfil = await vista(page);
  await expect(perfil.getByRole('heading', { name: 'Mi perfil' })).toBeVisible();
  await expect(perfil.getByRole('navigation', { name: 'Ubicación actual' })).toContainText('Mi perfil');
  await perfil.getByLabel('Nombre de la organización / torneo *').fill('Liga E2E Renovada');
  await perfil.getByLabel('WhatsApp (opcional)').fill('+54 9 11 5555 0000');
  await perfil.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(perfil.getByText('Perfil actualizado.')).toBeVisible();

  await perfil.getByRole('link', { name: 'Mis jornadas', exact: true }).click();
  const panelActualizado = await vista(page);
  await expect(panelActualizado.getByRole('heading', { name: /Hola, Liga E2E Renovada/ })).toBeVisible();
});

test('los términos y condiciones se muestran y son obligatorios al crear una cuenta', async ({ page }) => {
  await page.goto('/terminos');
  await expect(page.getByRole('heading', { name: 'Términos y condiciones' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '1. Objeto y alcance' })).toBeVisible();
  await expect(page.getByText('Documento de ejemplo')).toBeVisible();

  await page.goto('/login');
  await page.getByRole('button', { name: 'Crear cuenta de organización' }).click();
  await expect(page.getByRole('link', { name: 'términos y condiciones' })).toHaveAttribute('href', '/terminos');
  await page.getByLabel('Nombre de la organización / torneo *').fill('Org Sin Aceptar');
  await page.getByLabel('Email (tu usuario) *').fill('sin.aceptar@fechalista.com');
  await page.getByLabel('DNI *').fill('40999888');
  await page.getByLabel('Contraseña *').fill('secreto123');
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page.getByText('Tenés que aceptar los términos y condiciones para crear tu cuenta.')).toBeVisible();
  await expect(page.getByText('Cuenta creada. Queda pendiente')).toHaveCount(0);
});

test('una jornada publicada por una organización aparece en Disponibles, ordenada por fecha, y pasa a Mis jornadas al postularse', async ({
  page,
}) => {
  // 1) Alta y aprobación de un árbitro.
  await page.goto('/arbitro/perfil?nuevo=1');
  let ui = await vista(page);
  await ui.getByLabel('Nombre *').fill('Nico');
  await ui.getByLabel('Apellido *').fill('Disponible');
  await ui.getByLabel('Email (usuario) *').fill('arb.disponible@fechalista.com');
  await ui.getByLabel('DNI *').fill('35111222');
  await ui.getByLabel('Fecha de nacimiento *').fill('1990-05-10');
  await ui.getByLabel('Contraseña *').fill('secreto123');
  await ui.getByRole('button', { name: /Siguiente/ }).click();
  await expect(ui.getByText(/Paso 2 de 5/)).toBeVisible();
  await ui.getByRole('button', { name: /Siguiente/ }).click();
  await expect(ui.getByText(/Paso 3 de 5/)).toBeVisible();
  await ui.getByLabel('¿Cómo te movés normalmente? *').selectOption('Auto');
  await ui.getByRole('checkbox', { name: 'Fútbol 5' }).check();
  await ui.getByRole('button', { name: /Siguiente/ }).click();
  await expect(ui.getByText(/Paso 4 de 5/)).toBeVisible();
  await ui.getByRole('button', { name: /Siguiente/ }).click();
  await expect(ui.getByText(/Paso 5 de 5/)).toBeVisible();
  await ui.getByRole('checkbox', { name: 'Acepto los términos y condiciones' }).check();
  await ui.getByRole('button', { name: 'Crear mi perfil' }).click();
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: 'Jornadas disponibles' })).toBeVisible();
  await ui.getByRole('button', { name: 'Salir' }).first().click();

  await entrar(page, 'Administrador', 'Admin.@1234');
  await page.goto('/admin/usuarios?tipo=arbitros');
  ui = await vista(page);
  const filaArbitro = ui.locator('.v3-registro', { hasText: 'Nico Disponible' });
  await filaArbitro.getByRole('button', { name: 'Aceptar' }).click();
  await ui.getByRole('button', { name: /^Todos/ }).click();
  await expect(filaArbitro.getByRole('button', { name: 'Aceptar' })).toHaveCount(0);
  await ui.getByRole('button', { name: 'Salir' }).first().click();

  // 2) Alta y aprobación de una organización.
  await page.goto('/login');
  await page.getByRole('button', { name: 'Crear cuenta de organización' }).click();
  await page.getByLabel('Nombre de la organización / torneo *').fill('Liga Disponible E2E');
  await page.getByLabel('Email (tu usuario) *').fill('org.disponible@fechalista.com');
  await page.getByLabel('DNI *').fill('43111222');
  await page.getByLabel('Contraseña *').fill('secreto123');
  await page.getByRole('checkbox', { name: 'Acepto los términos y condiciones' }).check();
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page.getByText('Cuenta creada. Queda pendiente')).toBeVisible();

  await entrar(page, 'Administrador', 'Admin.@1234');
  await page.goto('/admin/usuarios?tipo=organizaciones');
  ui = await vista(page);
  const filaOrganizacion = ui.locator('.v3-registro', { hasText: 'Liga Disponible E2E' });
  await filaOrganizacion.getByRole('button', { name: 'Aceptar' }).click();
  await ui.getByRole('button', { name: /^Todos/ }).click();
  await expect(filaOrganizacion.getByRole('button', { name: 'Aceptar' })).toHaveCount(0);
  await ui.getByRole('button', { name: 'Salir' }).first().click();

  // 3) La organización publica primero la jornada más lejana y después la más cercana.
  await entrar(page, 'org.disponible@fechalista.com', 'secreto123');
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: /Hola, Liga Disponible E2E/ })).toBeVisible();
  await page.goto('/organizador/nueva');

  const publicar = async (nombre: string, fecha: string) => {
    const activa = await vista(page);
    await expect(activa.getByRole('heading', { name: 'Publicar una jornada' })).toBeVisible();
    await activa.getByLabel('Torneo organizador *').selectOption({ label: 'Otro (torneo temporal)' });
    await activa.getByLabel('Nombre del torneo temporal *').fill(nombre);
    await activa.getByLabel('Fecha *').fill(fecha);
    await activa.locator('select').filter({ hasText: 'Otra sede (cargar nueva)' }).selectOption({
      label: 'Otra sede (cargar nueva)',
    });
    await activa.getByLabel('Nombre de la sede *').fill('Club Disponible E2E');
    await activa.getByLabel('Dirección de la sede *').fill('Av. Rivadavia 100');
    await activa.getByLabel('Localidad de la sede *').fill('Caballito');
    await activa.getByLabel('Provincia de la sede *').selectOption('Capital Federal');
    await activa.getByLabel('País de la sede *').selectOption('Argentina');
    await activa.getByLabel('Cancha').fill('Cancha 1');
    await activa.getByRole('button', { name: 'Publicar jornada' }).click();
    await expect(activa.getByRole('heading', { name: 'Jornada publicada' })).toBeVisible();
  };

  const fechaCercana = isoEnDias(3);
  const fechaLejana = isoEnDias(10);
  await publicar('Liga Lejana E2E', fechaLejana);
  let publicada = await vista(page);
  await publicada.getByRole('button', { name: 'Publicar otra' }).click();
  await publicar('Liga Cercana E2E', fechaCercana);
  publicada = await vista(page);
  await publicada.getByRole('button', { name: 'Salir' }).first().click();

  // 4) El árbitro aprueba su visión de Disponibles: están las dos y la cercana va primero.
  await entrar(page, 'arb.disponible@fechalista.com', 'secreto123');
  ui = await vista(page);
  await expect(page).toHaveURL(/\/arbitro\/disponibles/);
  await expect(ui.getByRole('heading', { name: 'Jornadas disponibles' })).toBeVisible();
  await expect(ui.getByRole('navigation', { name: 'Ubicación actual' })).toContainText('Disponibles');
  await expect(ui.getByRole('link', { name: 'Disponibles', exact: true })).toHaveAttribute('aria-current', 'page');

  const tarjetas = ui.locator('.v3-disponible');
  await expect(tarjetas).toHaveCount(2);
  await expect(tarjetas.nth(0).getByRole('heading', { name: 'Liga Cercana E2E' })).toBeVisible();
  await expect(tarjetas.nth(0).locator('.v3-fecha-bloque')).toHaveAttribute(
    'aria-label',
    `Fecha: ${fechaVisible(fechaCercana)}`,
  );
  await expect(tarjetas.nth(1).getByRole('heading', { name: 'Liga Lejana E2E' })).toBeVisible();
  await expect(tarjetas.nth(1).locator('.v3-fecha-bloque')).toHaveAttribute(
    'aria-label',
    `Fecha: ${fechaVisible(fechaLejana)}`,
  );

  // 5) Al postularse, desaparece de Disponibles y queda en Mis jornadas.
  const cercana = tarjetas.nth(0);
  await cercana.getByLabel('Mensaje (opcional)').fill('Puedo ir');
  await cercana.getByRole('button', { name: 'Postularme' }).click();
  await expect(ui.getByText('Postulación enviada. La vas a ver en Mis jornadas.')).toBeVisible();
  await expect(ui.locator('.v3-disponible')).toHaveCount(1);
  await expect(ui.locator('.v3-disponible').getByRole('heading', { name: 'Liga Cercana E2E' })).toHaveCount(0);
  await expect(ui.locator('.v3-disponible').getByRole('heading', { name: 'Liga Lejana E2E' })).toBeVisible();

  await ui.getByRole('link', { name: 'Mis jornadas', exact: true }).click();
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: /Hola, Nico/ })).toBeVisible();
  await expect(ui.getByRole('navigation', { name: 'Ubicación actual' })).toContainText('Mis jornadas');
  await expect(ui.getByRole('heading', { name: 'Mis postulaciones' })).toBeVisible();
  const seccionPostulaciones = ui.locator('.v3-card', { hasText: 'Mis postulaciones' });
  await expect(seccionPostulaciones).toContainText('Liga Cercana E2E');
  await expect(seccionPostulaciones).toContainText('Postulación enviada');
  await expect(seccionPostulaciones).toContainText('Puedo ir');
  await expect(ui.getByRole('heading', { name: 'Jornadas abiertas' })).toHaveCount(0);
  await expect(ui.getByText('Liga Lejana E2E')).toHaveCount(0);

  await ui.getByRole('link', { name: 'Disponibles', exact: true }).click();
  ui = await vista(page);
  await expect(ui.locator('.v3-disponible')).toHaveCount(1);
  await expect(ui.locator('.v3-disponible').getByRole('heading', { name: 'Liga Lejana E2E' })).toBeVisible();
});

test('el panel muestra dinero ganado, reseñas recibidas anónimas, oculta años de experiencia y permite suspender', async ({
  page,
}) => {
  const ahora = new Date().toISOString();
  const db = {
    administradores: [
      {
        id: 'admin-inicial',
        nombre: 'Administrador',
        email: 'administrador',
        clave: 'Admin.@1234',
        fotoUrl: '',
        estado: 'activo',
        createdAt: ahora,
      },
    ],
    arbitros: [
      {
        id: 'arb-e2e',
        nombre: 'Sofía',
        apellido: 'Evaluada',
        whatsapp: '+54 9 11 5555 1111',
        email: 'sofia.e2e@fechalista.com',
        dni: '33111222',
        clave: 'secreto123',
        zona: 'CABA',
        zonasCobertura: ['CABA'],
        modalidades: ['Fútbol 5'],
        categorias: ['Mayores'],
        fechaNacimiento: '1990-05-10',
        haceCuantoArbitra: '3 a 5 años',
        tituloArbitro: 'Árbitro nacional',
        torneosTrabajados: 'Liga E2E',
        partidosPorMes: '5 a 8',
        movilidad: 'Auto',
        bio: 'Árbitro de prueba',
        disponibilidad: ['Fines de semana'],
        tarifa: 50000,
        fotoUrl: '',
        estado: 'aprobado',
        createdAt: ahora,
      },
    ],
    organizadores: [
      {
        id: 'org-e2e',
        nombre: 'Liga Evaluada',
        email: 'org.evaluada@fechalista.com',
        dni: '34111222',
        clave: 'secreto123',
        whatsapp: '',
        fotoUrl: '',
        estado: 'aprobado',
        createdAt: ahora,
      },
    ],
    jornadas: [
      {
        id: 'jorn-e2e',
        codigo: 'FLE2E1',
        torneoId: null,
        torneo: 'Liga Evaluada',
        organizadorId: 'org-e2e',
        fecha: isoEnDias(-2),
        hora: '20:00',
        cancha: 'Cancha 1',
        modalidad: 'Fútbol 5',
        tipoTorneo: 'Libre',
        categoria: 'Mayores',
        cantidadPartidos: 1,
        duracionMin: 50,
        sedeId: null,
        sedeNombre: '',
        direccion: 'Av. Siempre Viva 123',
        honorarioArbitro: 75000,
        comisionFechaLisa: 5000,
        urgencia: false,
        observaciones: '',
        estado: 'realizada',
        motivoRechazo: '',
        createdAt: ahora,
      },
      {
        id: 'jorn-pendiente-e2e',
        codigo: 'FLPEND1',
        torneoId: null,
        torneo: 'Liga Pendiente E2E',
        organizadorId: 'org-e2e',
        fecha: isoEnDias(2),
        hora: '21:00',
        cancha: 'Cancha 2',
        modalidad: 'Fútbol 5',
        tipoTorneo: 'Libre',
        categoria: 'Mayores',
        cantidadPartidos: 1,
        duracionMin: 50,
        sedeId: null,
        sedeNombre: 'Club Pendiente',
        direccion: 'Av. Pendiente 456',
        honorarioArbitro: 50000,
        comisionFechaLisa: 4000,
        urgencia: false,
        observaciones: '',
        estado: 'asignada',
        motivoRechazo: '',
        createdAt: ahora,
      },
    ],
    partidos: [],
    sedes: [],
    postulaciones: [],
    asignaciones: [
      {
        id: 'asig-e2e',
        jornadaId: 'jorn-e2e',
        arbitroId: 'arb-e2e',
        estado: 'realizada',
        createdAt: ahora,
      },
      {
        id: 'asig-pendiente-e2e',
        jornadaId: 'jorn-pendiente-e2e',
        arbitroId: 'arb-e2e',
        estado: 'pendiente',
        createdAt: ahora,
      },
    ],
    calificaciones: [
      {
        id: 'cal-recibida',
        jornadaId: 'jorn-e2e',
        autorRol: 'organizador',
        autorNombre: 'Organizacion Secreta',
        receptorRol: 'arbitro',
        receptorId: 'arb-e2e',
        puntaje: 5,
        comentario: 'Excelente arbitraje E2E',
        createdAt: ahora,
      },
      {
        id: 'cal-propia',
        jornadaId: 'jorn-e2e',
        autorRol: 'arbitro',
        autorNombre: 'Sofía Evaluada',
        receptorRol: 'organizador',
        receptorId: 'org:org-e2e',
        puntaje: 4,
        comentario: 'Muy buena organización E2E',
        createdAt: ahora,
      },
    ],
    fijos: [],
    torneos: [],
    categorias: [],
    tiposTorneo: [],
  };

  await page.addInitScript((inicial) => {
    if (!localStorage.getItem('fechalista.v3.db.v1')) {
      localStorage.setItem('fechalista.v3.db.v1', JSON.stringify(inicial));
    }
  }, db);

  // El árbitro ve la elección arriba, dinero y promedio en una fila grande, y el historial compacto.
  await entrar(page, 'sofia.e2e@fechalista.com', 'secreto123');
  await page.goto('/arbitro');
  let ui = await vista(page);
  await expect(ui.getByRole('heading', { name: /Hola, Sofía/ })).toBeVisible();

  const pendiente = ui.locator('section.v3-card', { hasText: 'Te eligieron' });
  await expect(pendiente).toBeVisible();
  await expect(pendiente.getByRole('link', { name: 'Ver jornada' })).toHaveAttribute('href', '/j/FLPEND1');
  const kpiDuo = ui.locator('.v3-kpis--duo');
  await expect(kpiDuo.locator('.v3-kpi')).toHaveCount(2);
  await expect(kpiDuo.locator('.v3-kpi', { hasText: 'Dinero ganado' })).toContainText('75.000');
  const kpiCalificacion = kpiDuo.locator('.v3-kpi', { hasText: 'Calificación' });
  await expect(kpiCalificacion).toContainText('5.0');
  await expect(kpiCalificacion).toContainText('Excelente arbitraje E2E');
  await expect(kpiCalificacion).not.toContainText('Liga Evaluada');
  await expect(kpiCalificacion).toContainText(/de 2026/);
  const yPendiente = (await pendiente.boundingBox())!.y;
  const yDinero = (await kpiDuo.locator('.v3-kpi', { hasText: 'Dinero ganado' }).boundingBox())!.y;
  expect(yPendiente).toBeLessThan(yDinero);
  await expect(ui.locator('.v3-kpis--tres')).toContainText('Servicios');
  await expect(ui.locator('.v3-kpis--tres')).toContainText('Cancelaciones');
  await expect(ui.locator('.v3-kpis--tres')).toContainText('Ausencias');

  // El botón grande de calificaciones abre la pantalla completa, sin nombres ni "anónima".
  await kpiCalificacion.getByRole('link', { name: 'Ver todas las calificaciones' }).click();
  await expect(page).toHaveURL(/\/arbitro\/calificaciones$/);
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: 'Calificaciones', exact: true })).toBeVisible();
  const resenaCalificacion = ui.locator('.v3-resena');
  await expect(resenaCalificacion).toContainText('Excelente arbitraje E2E');
  await expect(resenaCalificacion).toContainText(/de 2026/);
  await expect(resenaCalificacion).not.toContainText('Liga Evaluada');
  await expect(ui.getByText('Anónima', { exact: true })).toHaveCount(0);
  await expect(ui.getByText('Organizacion Secreta')).toHaveCount(0);
  await ui.getByRole('link', { name: '← Volver a mi panel' }).click();
  ui = await vista(page);

  // El historial arranca compacto y se puede desplegar por jornada.
  const historial = ui.locator('.v3-card', { hasText: 'Historial' });
  await expect(historial).not.toContainText('anónima');
  await expect(historial.getByRole('link', { name: 'Ver jornada' })).toHaveAttribute('href', '/j/FLE2E1');
  await expect(historial).not.toContainText('Excelente arbitraje E2E');
  await historial.getByRole('button', { name: 'Detalle' }).click();
  await expect(historial).toContainText('Calificación de la organización');
  await expect(historial).toContainText('Excelente arbitraje E2E');
  await expect(historial).toContainText('Tu calificación a la organización');
  await expect(historial).toContainText('Muy buena organización E2E');
  await expect(historial).not.toContainText('Organizacion Secreta');

  // En una jornada activa, el link le muestra al árbitro solo lo que necesita
  // (sin total ni comisión) y la última reseña dentro de la tarjeta "Árbitro".
  await page.goto('/j/FLPEND1');
  ui = await vista(page);
  await expect(ui.getByText('Honorario del árbitro')).toBeVisible();
  await expect(ui.locator('.v3-dato', { hasText: 'Total' })).toHaveCount(0);
  await expect(ui.getByText(/de gestión/)).toHaveCount(0);
  await expect(ui.getByRole('heading', { name: 'Reseñas del árbitro' })).toHaveCount(0);
  const cardArbitro = ui.locator('section.v3-card', { hasText: 'Última reseña' });
  await expect(cardArbitro.getByRole('heading', { name: 'Árbitro', exact: true })).toBeVisible();
  await expect(cardArbitro.getByRole('heading', { name: 'Última reseña' })).toBeVisible();
  await expect(cardArbitro.locator('.v3-resena')).toHaveCount(1);
  await expect(cardArbitro.locator('.v3-resena')).toContainText('Excelente arbitraje E2E');
  await expect(cardArbitro.locator('.v3-resena')).not.toContainText('Liga Evaluada');
  await expect(cardArbitro.locator('.v3-resena')).toContainText(/de 2026/);
  await expect(cardArbitro).not.toContainText('Anónima');

  // Desde la jornada puede volver a su panel igual que la organización.
  const volverAMisJornadas = ui.getByRole('link', { name: '← Volver a mis jornadas' });
  await expect(volverAMisJornadas).toHaveAttribute('href', '/arbitro');
  await volverAMisJornadas.click();
  await expect(page).toHaveURL(/\/arbitro$/);

  // Cuando la jornada se cierra, el link muestra solo el aviso y la calificación.
  await page.goto('/j/FLE2E1');
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: 'Esta jornada ya finalizó' })).toBeVisible();
  await expect(ui.getByText('Liga Evaluada · Jornada FLE2E1')).toBeVisible();
  await expect(ui.getByText('Calificación del servicio')).toBeVisible();
  await expect(ui.getByText('Excelente arbitraje E2E')).toBeVisible();
  await expect(ui.getByText('Calificación de la organización.')).toBeVisible();
  await expect(ui.getByText('Honorario del árbitro')).toHaveCount(0);
  await expect(ui.getByRole('heading', { name: 'Detalle' })).toHaveCount(0);
  await expect(ui.getByRole('button', { name: 'Enviar calificación' })).toHaveCount(0);
  await expect(ui.getByText('Anónima', { exact: true })).toHaveCount(0);
  await expect(ui.getByRole('link', { name: '← Volver a mis jornadas' })).toHaveAttribute('href', '/arbitro');

  // Su perfil editable ya no pide años de experiencia.
  await page.goto('/arbitro/perfil');
  ui = await vista(page);
  await expect(ui.getByText(/Años de experiencia/i)).toHaveCount(0);
  await expect(ui.getByLabel('¿Hace cuánto arbitrás?')).toHaveValue('3 a 5 años');

  await ui.getByRole('button', { name: 'Salir' }).first().click();

  // El admin ve el dinero ganado, la reseña anónima y puede suspender desde la fila.
  await entrar(page, 'Administrador', 'Admin.@1234');
  await page.goto('/admin/usuarios?tipo=arbitros');
  ui = await vista(page);
  const fila = ui.locator('.v3-registro', { hasText: 'Sofía Evaluada' });
  await expect(fila).toBeVisible();
  await expect(ui.getByText('Años de experiencia', { exact: false })).toHaveCount(0);
  await expect(fila).toContainText('75.000');
  await fila.getByRole('button', { name: 'Ver ficha' }).click();
  await expect(fila).toContainText('¿Hace cuánto arbitra?');
  await expect(fila).toContainText('3 a 5 años');
  await expect(fila).toContainText('Dinero ganado en FechaLista');
  await expect(fila).toContainText('75.000');
  await expect(fila).toContainText('Reseñas recibidas');
  await expect(fila).toContainText('Anónima');
  await expect(fila).toContainText('Excelente arbitraje E2E');
  await expect(fila).not.toContainText('Organizacion Secreta');

  await fila.getByRole('button', { name: 'Suspender' }).click();
  await expect(fila.locator('.v3-arbitro-estado')).toContainText('SUSPENDIDO');
  await expect(fila.getByRole('button', { name: 'Suspender' })).toHaveCount(0);
  await expect(fila.getByRole('button', { name: 'Reactivar' })).toBeVisible();
});

test('la organización gestiona sus torneos, el admin aprueba o asocia por email y un anónimo no usa torneos asociados', async ({
  page,
}) => {
  const ahora = new Date().toISOString();
  const db = {
    administradores: [
      {
        id: 'admin-inicial',
        nombre: 'Administrador',
        email: 'administrador',
        clave: 'Admin.@1234',
        fotoUrl: '',
        estado: 'activo',
        createdAt: ahora,
      },
    ],
    arbitros: [],
    organizadores: [
      {
        id: 'org-uno',
        nombre: 'Organización Uno',
        email: 'org1.e2e@fechalista.com',
        dni: '35111222',
        clave: 'secreto123',
        whatsapp: '',
        fotoUrl: '',
        estado: 'aprobado',
        createdAt: ahora,
      },
      {
        id: 'org-dos',
        nombre: 'Organización Dos',
        email: 'org2.e2e@fechalista.com',
        dni: '35111223',
        clave: 'secreto123',
        whatsapp: '',
        fotoUrl: '',
        estado: 'aprobado',
        createdAt: ahora,
      },
    ],
    jornadas: [],
    partidos: [],
    sedes: [],
    postulaciones: [],
    asignaciones: [],
    calificaciones: [],
    fijos: [],
    torneos: [
      { id: 'tor-amistad', nombre: 'Copa Amistad', organizadorId: 'org-uno', createdAt: ahora },
      { id: 'tor-liga', nombre: 'Liga Nueva', organizadorId: null, createdAt: ahora },
      { id: 'tor-manual', nombre: 'Copa Manual', organizadorId: null, createdAt: ahora },
      { id: 'tor-quitar', nombre: 'Copa Quitar', organizadorId: 'org-uno', createdAt: ahora },
    ],
    solicitudesTorneo: [],
    categorias: [],
    tiposTorneo: [],
    migracionTorneosOrganizacion: true,
  };

  await page.addInitScript((inicial) => {
    if (!localStorage.getItem('fechalista.v3.db.v1')) {
      localStorage.setItem('fechalista.v3.db.v1', JSON.stringify(inicial));
    }
  }, db);

  await entrar(page, 'org1.e2e@fechalista.com', 'secreto123');
  let ui = await vista(page);
  await expect(ui.getByRole('heading', { name: /Hola, Organización Uno/ })).toBeVisible();

  await ui.getByRole('link', { name: 'Mi perfil' }).click();
  ui = await vista(page);
  const misTorneos = ui.locator('section.v3-card', { hasText: 'Mis torneos' });
  await expect(misTorneos.getByText('Copa Amistad')).toBeVisible();
  await expect(misTorneos.getByRole('button', { name: 'Desasociar Copa Amistad' })).toBeVisible();
  await misTorneos.getByLabel('Asociar un torneo del catálogo').selectOption({ label: 'Liga Nueva' });
  await misTorneos.getByRole('button', { name: 'Solicitar asociación' }).click();
  await expect(misTorneos.getByText('Solicitud enviada para Liga Nueva.')).toBeVisible();
  await expect(misTorneos.getByRole('button', { name: 'Cancelar solicitud de Liga Nueva' })).toBeVisible();

  await ui.getByRole('button', { name: 'Salir' }).first().click();
  await entrar(page, 'Administrador', 'Admin.@1234');
  await page.goto('/admin/torneos');
  ui = await vista(page);

  const filaLiga = ui.locator('.v3-arbitro-row', { hasText: 'Liga Nueva' });
  await filaLiga.getByRole('button', { name: 'Aprobar solicitud de Organización Uno para Liga Nueva' }).click();
  await expect(filaLiga.getByText('Organización Uno (org1.e2e@fechalista.com)')).toBeVisible();

  const filaManual = ui.locator('.v3-arbitro-row', { hasText: 'Copa Manual' });
  await filaManual.getByLabel('Email para asociar Copa Manual').fill('org2.e2e@fechalista.com');
  await filaManual.getByRole('button', { name: 'Asociar por email' }).click();
  await expect(filaManual.getByText('Organización Dos (org2.e2e@fechalista.com)')).toBeVisible();

  const filaQuitar = ui.locator('.v3-arbitro-row', { hasText: 'Copa Quitar' });
  await filaQuitar.getByRole('button', { name: 'Desasociar Copa Quitar de org1.e2e@fechalista.com' }).click();
  await expect(filaQuitar.getByText('Sin organización asociada')).toBeVisible();

  await ui.getByRole('button', { name: 'Salir' }).first().click();
  await page.goto('/publicar');
  ui = await vista(page);
  const selectorTorneo = ui.getByLabel('Torneo organizador *');
  await expect(selectorTorneo.locator('option', { hasText: 'Liga Nueva (requiere iniciar sesión)' })).toHaveCount(1);
  await selectorTorneo.selectOption({ label: 'Otro (torneo temporal)' });
  await ui.getByLabel('Nombre del torneo temporal *').fill('Liga Nueva');
  await ui.getByRole('button', { name: 'Publicar jornada' }).click();
  await expect(ui.getByText(/Iniciá sesión para publicar con este torneo organizador/)).toBeVisible();
});

test('la organización ve postulaciones, el admin rechaza jornadas y los volver navegan al panel correcto', async ({
  page,
}) => {
  const ahora = new Date().toISOString();
  const db = {
    administradores: [
      {
        id: 'admin-inicial',
        nombre: 'Administrador',
        email: 'administrador',
        clave: 'Admin.@1234',
        fotoUrl: '',
        estado: 'activo',
        createdAt: ahora,
      },
    ],
    arbitros: [
      {
        id: 'arb-rechazo',
        nombre: 'Ari',
        apellido: 'Rechazo',
        whatsapp: '',
        email: 'ari.rechazo@fechalista.com',
        dni: '35111222',
        clave: 'secreto123',
        zona: 'CABA',
        zonasCobertura: ['CABA'],
        modalidades: ['Fútbol 5'],
        categorias: ['Mayores'],
        fechaNacimiento: '1990-05-10',
        haceCuantoArbitra: '',
        tituloArbitro: '',
        torneosTrabajados: '',
        partidosPorMes: '',
        movilidad: 'Auto',
        bio: '',
        disponibilidad: [],
        tarifa: null,
        fotoUrl: '',
        estado: 'aprobado',
        createdAt: ahora,
      },
    ],
    organizadores: [
      {
        id: 'org-rechazo',
        nombre: 'Organización Rechazo',
        email: 'org.rechazo@fechalista.com',
        dni: '36111222',
        clave: 'secreto123',
        whatsapp: '',
        fotoUrl: '',
        estado: 'aprobado',
        createdAt: ahora,
      },
    ],
    jornadas: [
      {
        id: 'j-rechazar',
        codigo: 'FLRECHA',
        torneoId: null,
        torneo: 'Liga Rechazo E2E',
        organizadorId: 'org-rechazo',
        fecha: isoEnDias(4),
        hora: '20:00',
        cancha: 'Cancha 1',
        modalidad: 'Fútbol 5',
        tipoTorneo: 'Libre',
        categoria: 'Mayores',
        cantidadPartidos: 1,
        duracionMin: 50,
        sedeId: null,
        sedeNombre: 'Club Rechazo',
        direccion: 'Av. Rechazo 123, CABA, CABA, Argentina',
        honorarioArbitro: 50000,
        comisionFechaLisa: 5000,
        urgencia: false,
        observaciones: '',
        estado: 'asignada',
        motivoRechazo: '',
        createdAt: ahora,
      },
      {
        id: 'j-abierta',
        codigo: 'FLABIER',
        torneoId: null,
        torneo: 'Liga Abierta E2E',
        organizadorId: 'org-rechazo',
        fecha: isoEnDias(5),
        hora: '21:00',
        cancha: 'Cancha 2',
        modalidad: 'Fútbol 5',
        tipoTorneo: 'Libre',
        categoria: 'Mayores',
        cantidadPartidos: 1,
        duracionMin: 50,
        sedeId: null,
        sedeNombre: 'Club Abierto',
        direccion: 'Av. Abierta 456, CABA, CABA, Argentina',
        honorarioArbitro: 55000,
        comisionFechaLisa: 5000,
        urgencia: false,
        observaciones: '',
        estado: 'publicada',
        motivoRechazo: '',
        createdAt: ahora,
      },
      {
        id: 'j-publica',
        codigo: 'FLPUBLI',
        torneoId: null,
        torneo: 'Liga Pública E2E',
        organizadorId: 'org-rechazo',
        fecha: isoEnDias(6),
        hora: '22:00',
        cancha: 'Cancha 3',
        modalidad: 'Fútbol 5',
        tipoTorneo: 'Libre',
        categoria: 'Mayores',
        cantidadPartidos: 1,
        duracionMin: 50,
        sedeId: null,
        sedeNombre: 'Club Público',
        direccion: 'Av. Pública 789, CABA, CABA, Argentina',
        honorarioArbitro: 60000,
        comisionFechaLisa: 5000,
        urgencia: false,
        observaciones: '',
        estado: 'publicada',
        motivoRechazo: '',
        createdAt: ahora,
      },
    ],
    partidos: [],
    sedes: [],
    postulaciones: [
      {
        id: 'pos-rechazo',
        jornadaId: 'j-rechazar',
        arbitroId: 'arb-rechazo',
        mensaje: 'Puedo el jueves',
        estado: 'pendiente',
        createdAt: ahora,
      },
      {
        id: 'pos-abierta',
        jornadaId: 'j-abierta',
        arbitroId: 'arb-rechazo',
        mensaje: 'Tengo turno',
        estado: 'pendiente',
        createdAt: ahora,
      },
    ],
    asignaciones: [
      {
        id: 'asig-rechazo',
        jornadaId: 'j-rechazar',
        arbitroId: 'arb-rechazo',
        estado: 'pendiente',
        createdAt: ahora,
      },
    ],
    calificaciones: [],
    fijos: [],
    torneos: [],
    solicitudesTorneo: [],
    categorias: [],
    tiposTorneo: [],
    migracionTorneosOrganizacion: true,
  };

  await page.addInitScript((inicial) => {
    if (!localStorage.getItem('fechalista.v3.db.v1')) {
      localStorage.setItem('fechalista.v3.db.v1', JSON.stringify(inicial));
    }
  }, db);

  // 1) La organización ve las postulaciones recibidas antes de sus jornadas activas.
  await entrar(page, 'org.rechazo@fechalista.com', 'secreto123');
  let ui = await vista(page);
  const recibidas = ui.locator('section.v3-card', { hasText: 'Postulaciones recibidas' });
  await expect(recibidas).toContainText('Ari Rechazo');
  await expect(recibidas).toContainText('Liga Abierta E2E');
  await expect(recibidas).toContainText('Tengo turno');
  await expect(recibidas).toContainText('Liga Rechazo E2E');
  await expect(recibidas).toContainText('Puedo el jueves');
  await expect(ui.getByRole('button', { name: 'Rechazar' })).toHaveCount(0);
  const posicionRecibidas = await recibidas.boundingBox();
  const posicionActivas = await ui.getByRole('heading', { name: 'Jornadas activas' }).boundingBox();
  expect(posicionRecibidas!.y).toBeLessThan(posicionActivas!.y);

  await page.goto('/organizador/nueva');
  ui = await vista(page);
  await expect(ui.getByRole('link', { name: '← Volver' })).toHaveAttribute('href', '/organizador');
  await page.goto('/organizador');
  ui = await vista(page);
  await ui.getByRole('button', { name: 'Salir' }).first().click();

  // 2) El árbitro ve Mis postulaciones después de las asignaciones pendientes y antes del historial.
  await entrar(page, 'ari.rechazo@fechalista.com', 'secreto123');
  await page.goto('/arbitro');
  ui = await vista(page);
  const pendiente = ui.getByRole('heading', { name: 'Te eligieron · confirmá la jornada' });
  const misPostulaciones = ui.getByRole('heading', { name: 'Mis postulaciones' });
  const historial = ui.getByRole('heading', { name: 'Historial' });
  await expect(pendiente).toBeVisible();
  await expect(misPostulaciones).toBeVisible();
  await expect(historial).toBeVisible();
  const yPendiente = (await pendiente.boundingBox())!.y;
  const yPostulaciones = (await misPostulaciones.boundingBox())!.y;
  const yHistorial = (await historial.boundingBox())!.y;
  expect(yPendiente).toBeLessThan(yPostulaciones);
  expect(yPostulaciones).toBeLessThan(yHistorial);
  await expect(ui.locator('.v3-card', { hasText: 'Mis postulaciones' })).toContainText('Liga Abierta E2E');
  await ui.getByRole('button', { name: 'Salir' }).first().click();

  // 3) El admin rechaza la jornada desde la lista y se descartan postulaciones y asignación.
  await entrar(page, 'Administrador', 'Admin.@1234');
  await page.goto('/admin/jornadas');
  ui = await vista(page);
  const cardRechazo = ui.locator('.v3-card', { hasText: 'Liga Rechazo E2E' });
  await cardRechazo.getByRole('button', { name: 'Rechazar' }).click();
  await cardRechazo.getByLabel('Motivo del rechazo (opcional)').fill('Jornada duplicada');
  await cardRechazo.getByRole('button', { name: 'Confirmar rechazo' }).click();
  await expect(ui.locator('.v3-card', { hasText: 'Liga Rechazo E2E' })).toContainText('Jornada rechazada.');
  await expect(ui.locator('.v3-card', { hasText: 'Liga Rechazo E2E' })).toContainText('Motivo: Jornada duplicada');
  await expect(ui.locator('.v3-card', { hasText: 'Liga Rechazo E2E' })).toContainText('Rechazada');

  const estado = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('fechalista.v3.db.v1') ?? '{}');
    return {
      jornada: data.jornadas.find((j: { id: string }) => j.id === 'j-rechazar'),
      postulacion: data.postulaciones.find((p: { id: string }) => p.id === 'pos-rechazo'),
      asignacion: data.asignaciones.find((a: { jornadaId: string }) => a.jornadaId === 'j-rechazar'),
    };
  });
  expect(estado.jornada.estado).toBe('rechazada');
  expect(estado.jornada.motivoRechazo).toBe('Jornada duplicada');
  expect(estado.postulacion.estado).toBe('descartada');
  expect(estado.asignacion).toBeUndefined();

  // Los links de volver del admin apuntan al listado de jornadas.
  await page.goto('/admin/jornada/j-abierta');
  ui = await vista(page);
  await ui.getByRole('link', { name: '← Volver a jornadas' }).click();
  await expect(page).toHaveURL(/\/admin\/jornadas$/);
  await page.goto('/admin/nueva');
  ui = await vista(page);
  await expect(ui.getByRole('link', { name: '← Volver a jornadas' })).toHaveAttribute('href', '/admin/jornadas');
  await ui.getByRole('button', { name: 'Salir' }).first().click();

  // 4) La organización deja de ver la postulación descartada y ve el motivo en la jornada cerrada.
  await entrar(page, 'org.rechazo@fechalista.com', 'secreto123');
  ui = await vista(page);
  const recibidasDespues = ui.locator('section.v3-card', { hasText: 'Postulaciones recibidas' });
  await expect(recibidasDespues).toContainText('Liga Abierta E2E');
  await expect(recibidasDespues).not.toContainText('Liga Rechazo E2E');
  const cerrada = ui.locator('article.v3-card', { hasText: 'Liga Rechazo E2E' });
  await expect(cerrada).toContainText('Rechazada');
  await expect(cerrada).toContainText('Motivo de rechazo: Jornada duplicada');
  await ui.getByRole('button', { name: 'Salir' }).first().click();

  // 5) La jornada rechazada queda oculta al público y no aparece en Disponibles.
  await page.goto('/j/FLRECHA');
  ui = await vista(page);
  await expect(ui.getByText('Jornada no disponible', { exact: true })).toBeVisible();
  await expect(ui.getByText(/Jornada duplicada/)).toBeVisible();
  await expect(ui.getByRole('button', { name: 'Postularme' })).toHaveCount(0);

  await entrar(page, 'ari.rechazo@fechalista.com', 'secreto123');
  await page.goto('/arbitro/disponibles');
  ui = await vista(page);
  await expect(ui.locator('.v3-disponible')).toHaveCount(1);
  await expect(ui.locator('.v3-disponible').getByRole('heading', { name: 'Liga Pública E2E' })).toBeVisible();
  await expect(ui.getByText('Liga Rechazo E2E')).toHaveCount(0);
});

test('el admin asigna a mano, la organización finaliza y califica, y cancela sus jornadas', async ({ page }) => {
  const ahora = new Date().toISOString();
  const arbitroBase = {
    whatsapp: '',
    clave: 'secreto123',
    zona: 'CABA',
    zonasCobertura: ['CABA'],
    modalidades: ['Fútbol 5'],
    categorias: ['Mayores'],
    fechaNacimiento: '1990-05-10',
    haceCuantoArbitra: '',
    tituloArbitro: '',
    torneosTrabajados: '',
    partidosPorMes: '',
    movilidad: 'Auto',
    bio: '',
    disponibilidad: [],
    tarifa: null,
    fotoUrl: '',
    estado: 'aprobado',
    createdAt: ahora,
  };
  const jornadaBase = {
    torneoId: null,
    organizadorId: 'org-gestion',
    hora: '20:00',
    cancha: 'Cancha 1',
    modalidad: 'Fútbol 5',
    tipoTorneo: 'Libre',
    categoria: 'Mayores',
    cantidadPartidos: 1,
    duracionMin: 50,
    sedeId: null,
    direccion: 'Av. Gestión 123, CABA, CABA, Argentina',
    honorarioArbitro: 50000,
    comisionFechaLisa: 5000,
    urgencia: false,
    observaciones: '',
    motivoRechazo: '',
    createdAt: ahora,
  };
  const db = {
    administradores: [
      {
        id: 'admin-inicial',
        nombre: 'Administrador',
        email: 'administrador',
        clave: 'Admin.@1234',
        fotoUrl: '',
        estado: 'activo',
        createdAt: ahora,
      },
    ],
    arbitros: [
      {
        ...arbitroBase,
        id: 'arb-manual-1',
        nombre: 'Ari',
        apellido: 'Postulado',
        email: 'ari.postulado@fechalista.com',
        dni: '39111222',
      },
      {
        ...arbitroBase,
        id: 'arb-manual-2',
        nombre: 'Nico',
        apellido: 'Manual',
        email: 'nico.manual@fechalista.com',
        dni: '39111333',
      },
    ],
    organizadores: [
      {
        id: 'org-gestion',
        nombre: 'Organización Gestión',
        email: 'org.gestion@fechalista.com',
        dni: '39111444',
        clave: 'secreto123',
        whatsapp: '',
        fotoUrl: '',
        estado: 'aprobado',
        createdAt: ahora,
      },
    ],
    jornadas: [
      {
        ...jornadaBase,
        id: 'j-manual',
        codigo: 'FLMANU1',
        torneo: 'Liga Manual E2E',
        fecha: isoEnDias(3),
        sedeNombre: 'Club Manual',
        estado: 'publicada',
      },
      {
        ...jornadaBase,
        id: 'j-cerrar',
        codigo: 'FLCALI1',
        torneo: 'Liga Calificar E2E',
        fecha: isoEnDias(-1),
        sedeNombre: 'Club Calificar',
        estado: 'confirmada',
      },
      {
        ...jornadaBase,
        id: 'j-cancelar',
        codigo: 'FLCANCE',
        torneo: 'Liga Cancelar E2E',
        fecha: isoEnDias(4),
        sedeNombre: 'Club Cancelar',
        estado: 'publicada',
      },
    ],
    partidos: [],
    sedes: [],
    postulaciones: [
      {
        id: 'pos-manual',
        jornadaId: 'j-manual',
        arbitroId: 'arb-manual-1',
        mensaje: 'Me postulo',
        estado: 'pendiente',
        createdAt: ahora,
      },
      {
        id: 'pos-cancelar',
        jornadaId: 'j-cancelar',
        arbitroId: 'arb-manual-1',
        mensaje: 'Puedo ir',
        estado: 'pendiente',
        createdAt: ahora,
      },
    ],
    asignaciones: [
      {
        id: 'asig-cerrar',
        jornadaId: 'j-cerrar',
        arbitroId: 'arb-manual-1',
        estado: 'confirmada',
        createdAt: ahora,
      },
    ],
    calificaciones: [],
    fijos: [],
    torneos: [],
    solicitudesTorneo: [],
    categorias: [],
    tiposTorneo: [],
    migracionTorneosOrganizacion: true,
  };

  await page.addInitScript((inicial) => {
    if (!localStorage.getItem('fechalista.v3.db.v1')) {
      localStorage.setItem('fechalista.v3.db.v1', JSON.stringify(inicial));
    }
  }, db);

  // 1) El admin ve las postulaciones en la columna derecha, debajo del árbitro asignado.
  await entrar(page, 'Administrador', 'Admin.@1234');
  await page.goto('/admin/jornada/j-manual');
  let ui = await vista(page);
  const aside = ui.locator('.v3-split > aside');
  await expect(aside.getByRole('heading', { name: 'Árbitro asignado' })).toBeVisible();
  await expect(aside.getByRole('heading', { name: 'Postulaciones' })).toBeVisible();
  const yAsignado = (await aside.getByRole('heading', { name: 'Árbitro asignado' }).boundingBox())!.y;
  const yPostulaciones = (await aside.getByRole('heading', { name: 'Postulaciones' }).boundingBox())!.y;
  expect(yPostulaciones).toBeGreaterThan(yAsignado);

  // 2) Asigna manualmente a un árbitro aprobado que no se postuló.
  await aside.getByLabel('Asignar árbitro manualmente').selectOption('arb-manual-2');
  await aside.getByRole('button', { name: 'Asignar árbitro', exact: true }).click();
  await expect(aside).toContainText('Nico Manual');
  await expect(aside).toContainText('Esperando confirmación');
  let estado: {
    jornada?: { estado: string };
    asignacion?: { arbitroId?: string; estado: string };
    postulacion?: { estado: string };
    calificacion?: { autorRol: string; puntaje: number };
  } = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('fechalista.v3.db.v1') ?? '{}');
    return {
      jornada: data.jornadas.find((j: { id: string }) => j.id === 'j-manual'),
      asignacion: data.asignaciones.find((a: { jornadaId: string }) => a.jornadaId === 'j-manual'),
    };
  });
  expect(estado.jornada?.estado).toBe('asignada');
  expect(estado.asignacion?.arbitroId).toBe('arb-manual-2');
  expect(estado.asignacion?.estado).toBe('pendiente');

  // 3) Cancelar jornada desde admin funciona (no falla con rechazarJornada).
  await aside.getByRole('button', { name: 'Cancelar jornada' }).click();
  await expect(ui.getByText('Cancelada').first()).toBeVisible();
  estado = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('fechalista.v3.db.v1') ?? '{}');
    return {
      jornada: data.jornadas.find((j: { id: string }) => j.id === 'j-manual'),
      asignacion: data.asignaciones.find((a: { jornadaId: string }) => a.jornadaId === 'j-manual'),
      postulacion: data.postulaciones.find((p: { id: string }) => p.id === 'pos-manual'),
    };
  });
  expect(estado.jornada?.estado).toBe('cancelada');
  expect(estado.asignacion?.estado).toBe('cancelada');
  expect(estado.postulacion?.estado).toBe('descartada');
  await ui.getByRole('button', { name: 'Salir' }).first().click();

  // 4) La organización cancela una de sus jornadas activas.
  await entrar(page, 'org.gestion@fechalista.com', 'secreto123');
  await page.goto('/organizador');
  ui = await vista(page);
  const cardCancelar = ui.locator('article.v3-card', { hasText: 'Liga Cancelar E2E' });
  await cardCancelar.getByRole('button', { name: 'Cancelar jornada' }).click();
  await cardCancelar.getByRole('button', { name: 'Sí, cancelar jornada' }).click();
  await expect(ui.locator('article.v3-card', { hasText: 'Liga Cancelar E2E' })).toContainText('Cancelada');
  estado = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('fechalista.v3.db.v1') ?? '{}');
    return {
      jornada: data.jornadas.find((j: { id: string }) => j.id === 'j-cancelar'),
      postulacion: data.postulaciones.find((p: { id: string }) => p.id === 'pos-cancelar'),
    };
  });
  expect(estado.jornada?.estado).toBe('cancelada');
  expect(estado.postulacion?.estado).toBe('descartada');
  await ui.getByRole('button', { name: 'Salir' }).first().click();

  // Una jornada cancelada sin árbitro muestra el aviso de finalizada y nada más.
  await page.goto('/j/FLCANCE');
  ui = await vista(page);
  await expect(ui.getByRole('heading', { name: 'Esta jornada ya finalizó' })).toBeVisible();
  await expect(ui.getByText('Liga Cancelar E2E · Jornada FLCANCE')).toBeVisible();
  await expect(ui.getByRole('heading', { name: 'Detalle' })).toHaveCount(0);
  await expect(ui.getByRole('button', { name: 'Enviar calificación' })).toHaveCount(0);

  // 5) La organización finaliza el servicio desde el link y luego califica al árbitro.
  await page.goto('/j/FLCALI1');
  ui = await vista(page);
  await ui.getByRole('button', { name: 'Finalizar jornada' }).click();
  await expect(ui.getByRole('heading', { name: 'Esta jornada ya finalizó' })).toBeVisible();
  await expect(ui.getByText('Liga Calificar E2E · Jornada FLCALI1')).toBeVisible();
  await expect(ui.getByRole('heading', { name: 'Detalle' })).toHaveCount(0);
  await expect(ui.getByText('¿Cómo fue el servicio?')).toBeVisible();
  await ui.getByRole('radio', { name: '5 de 5' }).click();
  await ui.getByLabel('Comentario (opcional)').fill('Excelente servicio');
  await ui.getByRole('button', { name: 'Enviar calificación' }).click();
  await expect(ui.getByRole('heading', { name: 'Esta jornada ya finalizó' })).toBeVisible();
  await expect(ui.getByText('Calificación del servicio')).toBeVisible();
  await expect(ui.getByText('Excelente servicio')).toBeVisible();
  await expect(ui.getByText('Calificación de la organización.')).toBeVisible();
  await expect(ui.getByRole('button', { name: 'Enviar calificación' })).toHaveCount(0);
  estado = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('fechalista.v3.db.v1') ?? '{}');
    return {
      jornada: data.jornadas.find((j: { id: string }) => j.id === 'j-cerrar'),
      asignacion: data.asignaciones.find((a: { jornadaId: string }) => a.jornadaId === 'j-cerrar'),
      calificacion: data.calificaciones.find((c: { jornadaId: string }) => c.jornadaId === 'j-cerrar'),
    };
  });
  expect(estado.jornada?.estado).toBe('realizada');
  expect(estado.asignacion?.estado).toBe('realizada');
  expect(estado.calificacion?.autorRol).toBe('organizador');
  expect(estado.calificacion?.puntaje).toBe(5);
});
