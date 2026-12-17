import { beforeEach, describe, expect, test } from 'vitest';

import { ADMIN_INICIAL } from './config';
import { localV3 } from './local';

describe('administradores', () => {
  beforeEach(async () => {
    localStorage.clear();
    await localV3.reset();
  });

  test('arranca con la cuenta administradora inicial', async () => {
    const admins = await localV3.listAdministradores();
    expect(admins).toHaveLength(1);
    expect(admins[0].email).toBe(ADMIN_INICIAL.email);
    expect(admins[0].clave).toBe(ADMIN_INICIAL.clave);
    expect(admins[0].estado).toBe('activo');
  });

  test('crea, edita y suspende administradores', async () => {
    const admin = await localV3.crearAdministrador({
      nombre: 'Marta Admin',
      email: 'Marta@FechaLista.com',
      clave: 'secreto123',
    });
    expect(admin.email).toBe('marta@fechalista.com');
    expect(admin.estado).toBe('activo');

    await expect(
      localV3.crearAdministrador({
        nombre: 'Otra',
        email: 'marta@fechalista.com',
        clave: 'secreto123',
      }),
    ).rejects.toThrow(/email/);

    // El email no se puede repetir con cuentas de otros roles.
    await expect(
      localV3.crearOrganizador({
        nombre: 'Org',
        email: 'marta@fechalista.com',
        dni: '40111222',
        clave: 'secreto123',
        whatsapp: '',
      }),
    ).rejects.toThrow(/email/);

    await localV3.actualizarAdministrador(admin.id, {
      nombre: 'Marta Gómez',
      email: 'marta.gomez@fechalista.com',
      clave: 'nuevaClave1',
    });
    const editado = (await localV3.listAdministradores()).find((item) => item.id === admin.id);
    expect(editado?.nombre).toBe('Marta Gómez');
    expect(editado?.email).toBe('marta.gomez@fechalista.com');
    expect(editado?.clave).toBe('nuevaClave1');

    await localV3.actualizarAdministrador(admin.id, { estado: 'suspendido' });
    expect((await localV3.listAdministradores()).find((item) => item.id === admin.id)?.estado).toBe('suspendido');
    await localV3.actualizarAdministrador(admin.id, { estado: 'activo' });
    expect((await localV3.listAdministradores()).find((item) => item.id === admin.id)?.estado).toBe('activo');
  });

  test('no deja suspender al último administrador activo', async () => {
    const [inicial] = await localV3.listAdministradores();
    const segundo = await localV3.crearAdministrador({
      nombre: 'Segundo Admin',
      email: 'segundo@fechalista.com',
      clave: 'secreto123',
    });

    await localV3.actualizarAdministrador(segundo.id, { estado: 'suspendido' });
    await expect(localV3.actualizarAdministrador(inicial.id, { estado: 'suspendido' })).rejects.toThrow(/al menos un/);
  });
});
