/** Privacy page: retention, choices and contact. */
import { CONTACT_EMAIL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const PRIVACY_RETENTION_ES: Record<string, string> = {
  'Keeping and deleting data': 'Conservación y eliminación de datos',
  'How long data is kept and how to remove it':
    'Cuánto tiempo se conservan los datos y cómo eliminarlos',
  'How long': 'Cuánto tiempo',
  'How to remove it': 'Cómo eliminarlos',
  'Account data': 'Datos de la cuenta',
  'While your account exists.': 'Mientras exista tu cuenta.',
  [`Write to ${MAIL} from the address of the account.`]: `Escribe a ${MAIL} desde el correo de la cuenta.`,
  'Recent searches': 'Búsquedas recientes',
  'Only your 50 latest are kept.': 'Solo se conservan las últimas 50.',
  'Removed with your account.': 'Se eliminan junto con tu cuenta.',
  'Your IP address for rate limits':
    'Tu dirección IP para los límites de solicitudes',
  'About a minute, in the cache.': 'Alrededor de un minuto, en la caché.',
  'Nothing to do; it is only used to apply rate limits.':
    'No tienes que hacer nada; solo se usa para aplicar los límites de solicitudes.',
  'Image-search fingerprints (if you leave the contributor on)':
    'Huellas de la búsqueda por imagen (si dejas activada la contribución)',
  'Kept in the search index once verified; discarded if rejected.':
    'Se conservan en el índice de búsqueda una vez verificadas; se descartan si se rechazan.',
  'Turn off Help improve image search in Settings → Privacy.':
    'Desactiva Ayudar a mejorar la búsqueda por imagen en Preferencias → Privacidad.',
  'Player settings, queue, positions and cookies in your browser':
    'Configuración del reproductor, cola, posiciones y cookies en tu navegador',
  'Until you clear them.': 'Hasta que los borres.',
  'Clear the site data in your browser settings.':
    'Borra los datos del sitio en la configuración de tu navegador.',
  [`Account data stays while your account exists. To delete your account or any of its data, write to ${MAIL} from the address of the account. Deleting an account also removes its profile, lists, progress, playlists and search history.`]: `Los datos de la cuenta se conservan mientras la cuenta exista. Para eliminar tu cuenta o cualquiera de sus datos, escribe a ${MAIL} desde el correo de la cuenta. Al eliminar una cuenta también se eliminan su perfil, listas, progreso, playlists e historial de búsqueda.`,
  'To remove data kept in your browser (player settings, queue, local positions, cookies), clear the site data in your browser settings.':
    'Para eliminar los datos guardados en tu navegador (configuración del reproductor, cola, posiciones locales, cookies), borra los datos del sitio en la configuración de tu navegador.',
  'Your choices': 'Tus opciones',
  'You can use AniDev without an account, block cookies (you will not be able to sign in), and ask for a copy, correction or deletion of your data by email. The preference fields on your profile are optional.':
    'Puedes usar AniDev sin una cuenta, bloquear las cookies (no podrás iniciar sesión) y pedir por correo una copia, corrección o eliminación de tus datos. Los campos de preferencias de tu perfil son opcionales.',
  'Changes and contact': 'Cambios y contacto',
  [`When this policy changes, the date at the top changes with it. Questions about it go to the [contact page](/contact) or ${MAIL}.`]: `Cuando esta política cambia, también cambia la fecha que aparece arriba. Las preguntas sobre ella van a la [página de contacto](/contact) o a ${MAIL}.`,
}
