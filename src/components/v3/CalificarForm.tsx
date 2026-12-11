import { useId, useState } from 'react';

import { PuntajeInput } from './ui';

interface CalificarFormProps {
  titulo: string;
  descripcion?: string;
  onEnviar: (puntaje: number, comentario: string) => Promise<void>;
}

const CalificarForm: React.FC<CalificarFormProps> = ({ titulo, descripcion, onEnviar }) => {
  const comentarioId = useId();
  const [puntaje, setPuntaje] = useState(0);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [problema, setProblema] = useState('');
  const [enviado, setEnviado] = useState(false);

  const enviar = async () => {
    if (!puntaje) {
      setProblema('Elegí un puntaje de 1 a 5.');
      return;
    }
    setEnviando(true);
    setProblema('');
    try {
      await onEnviar(puntaje, comentario);
      setEnviado(true);
    } catch (error) {
      setProblema(error instanceof Error ? error.message : 'No pudimos enviar la calificación.');
    } finally {
      setEnviando(false);
    }
  };

  if (enviado) {
    return <div className="v3-alert v3-alert--ok">¡Gracias! Tu calificación quedó registrada.</div>;
  }

  return (
    <div>
      <h3 className="v3-card-title">{titulo}</h3>
      {descripcion ? <p className="v3-card-sub">{descripcion}</p> : null}
      {problema ? <div className="v3-alert v3-alert--error">{problema}</div> : null}
      <div className="v3-field v3-mt">
        <span>Puntaje</span>
        <PuntajeInput valor={puntaje} onChange={setPuntaje} />
      </div>
      <label className="v3-field v3-mt" htmlFor={comentarioId}>
        <span>Comentario (opcional)</span>
        <textarea
          id={comentarioId}
          value={comentario}
          onChange={(evento) => setComentario(evento.target.value)}
          placeholder="Contá cómo fue la experiencia. Esto ayuda a mejorar la red."
        />
      </label>
      <button type="button" className="v3-btn v3-btn--primary v3-mt" onClick={enviar} disabled={enviando}>
        {enviando ? 'Enviando…' : 'Enviar calificación'}
      </button>
    </div>
  );
};

export default CalificarForm;
