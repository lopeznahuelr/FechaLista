import { Link } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { useV3 } from '../../context/V3Context';

const SECCIONES = [
  {
    id: 'objeto',
    titulo: '1. Objeto y alcance',
    parrafos: [
      'Estos términos regulan el acceso y uso de la plataforma FechaLista, que conecta organizaciones y torneos con árbitros para cubrir partidos, reemplazos y convocatorias.',
      'Al crear una cuenta o utilizar la plataforma, la persona usuaria declara haber leído y aceptado estas condiciones. Si no está de acuerdo, debe abstenerse de registrarse o utilizar el servicio.',
    ],
  },
  {
    id: 'registro',
    titulo: '2. Registro y cuenta',
    parrafos: [
      'Para crear una cuenta de organización o de árbitro es necesario completar los datos solicitados de forma veraz, actualizada y completa, y aceptar estos términos.',
      'La cuenta es personal e intransferible. Cada persona es responsable de mantener la confidencialidad de su contraseña y de toda actividad realizada desde su cuenta.',
      'Las cuentas nuevas pueden quedar pendientes de revisión y aprobación por parte de un administrador de la plataforma. La aprobación no implica una recomendación ni garantiza la contratación de un servicio.',
    ],
  },
  {
    id: 'uso',
    titulo: '3. Uso de la plataforma',
    parrafos: [
      'Las organizaciones pueden publicar jornadas con la información de fecha, sede, partidos, categorías, tipo de torneo y honorarios.',
      'Los árbitros pueden completar su perfil, indicar zonas, modalidades, categorías y disponibilidad, y postularse a las jornadas publicadas.',
      'Queda prohibido publicar información falsa, suplantar identidades, acosar a otras personas usuarias, manipular calificaciones o utilizar la plataforma para fines ilícitos.',
    ],
  },
  {
    id: 'condiciones-economicas',
    titulo: '4. Condiciones económicas',
    parrafos: [
      'Los honorarios, la comisión de gestión de FechaLista y cualquier otro importe informado en una jornada son los que surgen de la publicación aceptada por las partes.',
      'FechaLista actúa como intermediario tecnológico entre organizaciones y árbitros. El pago del servicio arbitral y el cumplimiento de las obligaciones fiscales corresponden a quienes participan de cada jornada, salvo que se indique expresamente lo contrario.',
      'La plataforma puede ofrecer herramientas de pago o facturación a futuro. Hasta que estén disponibles, las partes deberán acordar el medio y el plazo de pago directamente.',
    ],
  },
  {
    id: 'cancelaciones',
    titulo: '5. Cancelaciones, reprogramaciones y ausencias',
    parrafos: [
      'Organizaciones y árbitros deben avisar con la mayor antelación posible cualquier cancelación o reprogramación.',
      'Una ausencia injustificada, una cancelación reiterada o una conducta que afecte el servicio puede derivar en una suspensión temporal o definitiva de la cuenta.',
      'Las calificaciones y reseñas deben reflejar la experiencia real de la jornada y no pueden contener insultos, discriminación ni datos sensibles de terceros.',
    ],
  },
  {
    id: 'datos-personales',
    titulo: '6. Datos personales y privacidad',
    parrafos: [
      'Los datos personales solicitados se utilizan para gestionar la cuenta, permitir la coordinación entre las partes y brindar soporte.',
      'De acuerdo con la Ley 25.326 de Protección de los Datos Personales de la República Argentina, las personas usuarias pueden solicitar el acceso, la rectificación o la supresión de sus datos escribiendo al canal de contacto de la plataforma.',
      'La información de contacto vinculada a una jornada puede ser visible para las personas que participan de esa jornada. No se publican datos sensibles ni documentación de identidad.',
    ],
  },
  {
    id: 'propiedad-intelectual',
    titulo: '7. Propiedad intelectual',
    parrafos: [
      'El nombre, la marca, el diseño, el código y los contenidos propios de FechaLista pertenecen a sus titulares. No se permite su copia, reproducción o uso no autorizado.',
      'Cada persona usuaria conserva la titularidad sobre los contenidos que sube, como su foto de perfil o textos de presentación, y autoriza a la plataforma a mostrarlos únicamente para el funcionamiento del servicio.',
    ],
  },
  {
    id: 'responsabilidad',
    titulo: '8. Responsabilidad',
    parrafos: [
      'La plataforma se ofrece “tal cual está” y puede tener interrupciones, errores o demoras. FechaLista no garantiza que una jornada consiga árbitro ni la disponibilidad permanente del servicio.',
      'FechaLista no responde por incumplimientos entre organizaciones y árbitros, lesiones, daños materiales ni por la exactitud de la información que cada persona usuaria publica.',
    ],
  },
  {
    id: 'baja',
    titulo: '9. Baja y suspensión',
    parrafos: [
      'La persona usuaria puede solicitar la baja de su cuenta en cualquier momento. La baja no exime del cumplimiento de obligaciones ya asumidas por jornadas en curso.',
      'La plataforma puede suspender o dar de baja una cuenta ante el incumplimiento de estos términos, ante un uso fraudulento o cuando resulte necesario para proteger a la comunidad.',
    ],
  },
  {
    id: 'modificaciones',
    titulo: '10. Modificaciones de los términos',
    parrafos: [
      'FechaLista puede actualizar estos términos para reflejar cambios en el servicio o en la normativa aplicable. La versión vigente estará siempre publicada en esta pantalla.',
      'Si los cambios son sustanciales, se avisará a las personas usuarias por los medios de contacto disponibles antes de que comiencen a regir.',
    ],
  },
  {
    id: 'legislacion',
    titulo: '11. Legislación aplicable y jurisdicción',
    parrafos: [
      'Estos términos se rigen por las leyes de la República Argentina. Cualquier controversia se someterá a los tribunales ordinarios competentes de la Ciudad Autónoma de Buenos Aires.',
      'Si alguna cláusula resultara inválida, las restantes continuarán vigentes.',
    ],
  },
  {
    id: 'contacto',
    titulo: '12. Contacto',
    parrafos: [
      'Por consultas sobre estos términos o sobre el tratamiento de datos personales, escribinos desde el canal de contacto publicado en el sitio o por WhatsApp al número de atención de FechaLista.',
    ],
  },
];

const Terminos: React.FC = () => {
  const { session } = useV3();
  const rolShell =
    session.rol === 'admin' || session.rol === 'arbitro' || session.rol === 'organizador' ? session.rol : 'publico';
  const volver =
    rolShell === 'admin'
      ? '/admin'
      : rolShell === 'arbitro'
        ? '/arbitro'
        : rolShell === 'organizador'
          ? '/organizador'
          : '/login';

  return (
    <V3Shell rol={rolShell} compacto>
      <Link to={volver} className="v3-link">
        ← {rolShell === 'publico' ? 'Volver al inicio de sesión' : 'Volver a mi panel'}
      </Link>

      <div className="v3-actions v3-mt">
        <div>
          <p className="v3-pill v3-pill--info">Documento de ejemplo</p>
          <h1 className="v3-card-title v3-mt">Términos y condiciones</h1>
          <p className="v3-card-sub">
            Versión de ejemplo 1.0 · Última actualización: diciembre de 2026. Este texto es una muestra de formato y no
            constituye un documento legal definitivo.
          </p>
        </div>
      </div>

      <div className="v3-alert v3-alert--info">
        <strong>Importante:</strong> estos términos son un ejemplo ilustrativo para la etapa de prueba. Antes de
        publicar la plataforma, deben ser revisados y redactados por un asesor legal con los datos reales de la empresa.
      </div>

      <div className="v3-split">
        <article className="v3-card v3-terminos">
          <p className="v3-card-sub">
            Bienvenido/a a FechaLista. Estos términos describen las reglas básicas para usar la plataforma, crear una
            cuenta y participar en jornadas.
          </p>

          {SECCIONES.map((seccion) => (
            <section key={seccion.id} id={seccion.id} className="v3-terminos-seccion">
              <h2>{seccion.titulo}</h2>
              {seccion.parrafos.map((parrafo) => (
                <p key={parrafo}>{parrafo}</p>
              ))}
            </section>
          ))}
        </article>

        <aside className="v3-card v3-terminos-indice">
          <h2 className="v3-card-title">Contenido</h2>
          <nav aria-label="Secciones de los términos y condiciones">
            <ul className="v3-stack v3-mt">
              {SECCIONES.map((seccion) => (
                <li key={seccion.id}>
                  <a href={`#${seccion.id}`} className="v3-link">
                    {seccion.titulo}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <Link to={volver} className="v3-btn v3-btn--primary v3-btn--block v3-mt">
            {rolShell === 'publico' ? 'Volver para crear mi cuenta' : 'Volver a mi panel'}
          </Link>
        </aside>
      </div>
    </V3Shell>
  );
};

export default Terminos;
