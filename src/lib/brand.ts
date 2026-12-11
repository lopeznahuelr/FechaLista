export const WHATSAPP_NUMBER = '5491167390317';

export const WHATSAPP_MESSAGE = 'Hola, FechaLista. Necesito un árbitro para un partido.';

export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

export const SOS_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  'Hola, FechaLista. Se me cayó el árbitro y necesito un reemplazo urgente.',
)}`;

export const SOCIAL = {
  instagram: 'https://instagram.com/fecha.lista',
  email: 'mailto:fechalistaapp@gmail.com',
  site: 'https://fechalista.netlify.app',
};
