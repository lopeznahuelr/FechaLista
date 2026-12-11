import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';

import V3Shell from '../../components/v3/V3Shell';
import { Avatar, Pill } from '../../components/v3/ui';
import { useV3 } from '../../context/V3Context';
import { NOMBRES_ESTADO_ARBITRO } from '../../lib/v3/types';

const V3Home: React.FC = () => {
  const { session, arbitros, jornadas, entrarComoAdmin, entrarComoArbitro, remoto, listo, error } = useV3();
  const navigate = useNavigate();

  const [nombreAdmin, setNombreAdmin] = useState('Nahuel');
  const [codigoAdmin, setCodigoAdmin] = useState('');
  const [problemaAdmin, setProblemaAdmin] = useState('');

  const [codigoOrganizacion, setCodigoOrganizacion] = useState('');
  const [problemaOrganizacion, setProblemaOrganizacion] = useState('');

  if (listo && session.rol === 'admin') return <Navigate to="/v3/admin" replace />;
  if (listo && session.rol === 'arbitro') return <Navigate to="/v3/arbitro" replace />;

  const ingresarAdmin = () => {
    setProblemaAdmin('');
    if (!entrarComoAdmin(nombreAdmin, codigoAdmin)) {
      setProblemaAdmin('El código de admin no es correcto.');
      return;
    }
    navigate('/v3/admin');
  };

  const ingresarOrganizacion = () => {
    setProblemaOrganizacion('');
    const codigo = codigoOrganizacion.trim().toUpperCase();
    const jornada = jornadas.find((item) => item.codigo.toUpperCase() === codigo);
    if (!jornada) {
      setProblemaOrganizacion('No encontramos una propuesta con ese código.');
      return;
    }
    navigate(`/v3/j/${jornada.codigo}`);
  };

  const aprobados = arbitros.filter((arbitro) => arbitro.estado === 'aprobado');
  const otros = arbitros.filter((arbitro) => arbitro.estado !== 'aprobado');

  return (
    <V3Shell rol="publico" compacto>
      <section className="v3-hero">
        <h1>La plataforma que ordena la previa, la cancha y el después.</h1>
        <p>
          El admin arma la propuesta, los árbitros se postulan y la organización confirma y califica desde un link. Una
          sola base para torneos, jornadas y servicios.
        </p>
        <div className="v3-hero-tags">
          <span>Propuestas con N partidos</span>
          <span>Postulación y aprobación</span>
          <span>Link para la organización</span>
          <span>Calificación 1 a 5</span>
          <span>{remoto ? 'Supabase compartido' : 'Modo local'}</span>
        </div>
      </section>

      {error ? <div className="v3-alert v3-alert--error v3-mt">{error}</div> : null}

      <div className="v3-ingreso">
        <section className="v3-role-card">
          <Pill tono="info">Admin</Pill>
          <h2>Armar y asignar</h2>
          <p>Creá propuestas, revisá postulaciones, elegí árbitro y cerrá la jornada.</p>
          {problemaAdmin ? <div className="v3-alert v3-alert--error">{problemaAdmin}</div> : null}
          <label className="v3-field">
            <span>Tu nombre</span>
            <input value={nombreAdmin} onChange={(evento) => setNombreAdmin(evento.target.value)} />
          </label>
          <label className="v3-field">
            <span>Código de admin</span>
            <input
              value={codigoAdmin}
              onChange={(evento) => setCodigoAdmin(evento.target.value)}
              placeholder="FL-2026"
              autoComplete="off"
            />
          </label>
          <button type="button" className="v3-btn v3-btn--primary v3-btn--block" onClick={ingresarAdmin}>
            Entrar al panel
          </button>
        </section>

        <section className="v3-role-card">
          <Pill tono="ok">Árbitro</Pill>
          <h2>Ver propuestas y postularte</h2>
          <p>Elegí tu perfil. Si todavía no lo tenés, crealo en dos minutos.</p>
          <div className="v3-stack">
            {[...aprobados, ...otros].slice(0, 5).map((arbitro) => (
              <div key={arbitro.id} className="v3-arbitro-row">
                <Avatar nombre={arbitro.nombre} apellido={arbitro.apellido} />
                <div className="v3-arbitro-info">
                  <strong>
                    {arbitro.nombre} {arbitro.apellido}
                  </strong>
                  <p>
                    {arbitro.zona} · {arbitro.modalidades.slice(0, 2).join(', ') || 'Sin modalidades'}
                  </p>
                </div>
                <div className="v3-arbitro-acciones">
                  {arbitro.estado === 'aprobado' ? (
                    <button
                      type="button"
                      className="v3-btn v3-btn--sm v3-btn--ghost"
                      onClick={() => {
                        entrarComoArbitro(arbitro.id);
                        navigate('/v3/arbitro');
                      }}
                    >
                      Entrar
                    </button>
                  ) : (
                    <Pill tono="wait">{NOMBRES_ESTADO_ARBITRO[arbitro.estado]}</Pill>
                  )}
                </div>
              </div>
            ))}
            {!arbitros.length ? <div className="v3-vacio">Todavía no hay perfiles de árbitro.</div> : null}
          </div>
          <button
            type="button"
            className="v3-btn v3-btn--accent v3-btn--block"
            onClick={() => navigate('/v3/arbitro/perfil?nuevo=1')}
          >
            Crear mi perfil
          </button>
        </section>

        <section className="v3-role-card">
          <Pill tono="neutral">Organización</Pill>
          <h2>Ver la propuesta</h2>
          <p>Ingresá el código que te compartió el admin. No necesitás cuenta ni contraseña.</p>
          {problemaOrganizacion ? <div className="v3-alert v3-alert--error">{problemaOrganizacion}</div> : null}
          <label className="v3-field">
            <span>Código de la propuesta</span>
            <input
              value={codigoOrganizacion}
              onChange={(evento) => setCodigoOrganizacion(evento.target.value.toUpperCase())}
              placeholder="FL-XXXXX"
              autoComplete="off"
            />
          </label>
          <button type="button" className="v3-btn v3-btn--primary v3-btn--block" onClick={ingresarOrganizacion}>
            Ver propuesta
          </button>
          <p className="v3-small v3-muted">
            Link de ejemplo: <strong>FL-ESC5</strong> (Inter School Liniers) o <strong>FL-PAS9</strong> (jornada ya
            realizada, con calificación).
          </p>
        </section>
      </div>

      <div className="v3-alert v3-alert--info v3-mt">
        La POC 2.0 sigue disponible en <strong>/demo</strong> para el pitch. La v3 usa datos separados.
      </div>
    </V3Shell>
  );
};

export default V3Home;
