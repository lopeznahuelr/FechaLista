import { useId, useRef, useState } from 'react';

interface FotoPickerProps {
  valor: string;
  nombre: string;
  apellido?: string;
  onChange: (valor: string) => void;
}

const LADO_FOTO = 256;

async function procesarImagen(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Elegí un archivo de imagen.');
  if (file.size > 8 * 1024 * 1024) throw new Error('La imagen es muy grande (máximo 8 MB).');

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(String(lector.result));
    lector.onerror = () => reject(new Error('No pudimos leer la imagen.'));
    lector.readAsDataURL(file);
  });

  const imagen = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('El archivo no parece una imagen válida.'));
    img.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = LADO_FOTO;
  canvas.height = LADO_FOTO;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  const escala = Math.max(LADO_FOTO / imagen.width, LADO_FOTO / imagen.height);
  const ancho = imagen.width * escala;
  const alto = imagen.height * escala;
  ctx.drawImage(imagen, (LADO_FOTO - ancho) / 2, (LADO_FOTO - alto) / 2, ancho, alto);
  return canvas.toDataURL('image/jpeg', 0.82);
}

const FotoPicker: React.FC<FotoPickerProps> = ({ valor, nombre, apellido = '', onChange }) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const iniciales = `${nombre.charAt(0)}${apellido.charAt(0)}`.toUpperCase() || '?';

  const elegir = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setGuardando(true);
    try {
      onChange(await procesarImagen(file));
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : 'No pudimos procesar la imagen.');
    } finally {
      setGuardando(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="v3-foto-picker">
      <div className="v3-foto-preview" aria-hidden="true">
        {valor ? <img src={valor} alt="" /> : <span>{iniciales}</span>}
      </div>
      <div className="v3-stack v3-foto-acciones">
        <strong>{valor ? 'Foto cargada' : 'Foto de perfil'}</strong>
        <p className="v3-small v3-muted">Se recorta en cuadrado y se achica automáticamente. JPG, PNG o WebP.</p>
        {error ? <div className="v3-alert v3-alert--error">{error}</div> : null}
        <div className="v3-copy">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="image/*"
            className="v3-visually-hidden"
            onChange={(evento) => void elegir(evento.target.files?.[0])}
          />
          <button
            type="button"
            className="v3-btn v3-btn--sm v3-btn--ghost"
            onClick={() => inputRef.current?.click()}
            disabled={guardando}
          >
            {guardando ? 'Procesando…' : valor ? 'Cambiar foto' : 'Subir foto'}
          </button>
          {valor ? (
            <button type="button" className="v3-btn v3-btn--sm v3-btn--ghost" onClick={() => onChange('')}>
              Quitar foto
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default FotoPicker;
