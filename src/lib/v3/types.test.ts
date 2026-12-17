import { describe, expect, test } from 'vitest';

import { perteneceAOrganizacion } from './types';

const org = { id: 'org-1', nombre: 'Amistad test', whatsapp: '1122334455' };

describe('perteneceAOrganizacion', () => {
  test('prioriza el id cuando la jornada está vinculada', () => {
    expect(
      perteneceAOrganizacion({ organizadorId: 'org-1', organizador: 'Otro nombre', organizadorContacto: '999' }, org),
    ).toBe(true);
    expect(
      perteneceAOrganizacion(
        { organizadorId: 'org-2', organizador: 'Amistad test', organizadorContacto: '1122334455' },
        org,
      ),
    ).toBe(false);
  });

  test('reconoce jornadas viejas sin id por nombre o WhatsApp', () => {
    expect(
      perteneceAOrganizacion({ organizadorId: null, organizador: 'amistad test', organizadorContacto: '' }, org),
    ).toBe(true);
    expect(
      perteneceAOrganizacion(
        { organizadorId: null, organizador: 'Organizacion test', organizadorContacto: '1122334455' },
        org,
      ),
    ).toBe(true);
  });

  test('no atribuye jornadas de terceros', () => {
    expect(
      perteneceAOrganizacion({ organizadorId: null, organizador: 'Otro club', organizadorContacto: '999' }, org),
    ).toBe(false);
  });
});
