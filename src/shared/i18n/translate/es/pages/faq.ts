/** FAQ page. */
import { CONTACT_EMAIL, ISSUES_URL } from '@shared/content/constants'

const MAIL = `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`

export const FAQ_ES: Record<string, string> = {
  'Frequently asked questions - AniDev': 'Preguntas frecuentes - AniDev',
  'Answers about accounts, playback, sources, adult content and your data on AniDev.':
    'Respuestas sobre cuentas, reproducción, fuentes, contenido para adultos y tus datos en AniDev.',
  'Frequently asked questions': 'Preguntas frecuentes',
  'Quick answers about accounts, playback and your data.':
    'Respuestas rápidas sobre cuentas, reproducción y tus datos.',
  'Question topics': 'Temas de las preguntas',
  question: 'pregunta',
  'Still stuck?': '¿Sigues con dudas?',
  'If the answer is not here, write to us or open an issue. Say which page you were on and what you expected.':
    'Si la respuesta no está aquí, escríbenos o abre un issue. Indica en qué página estabas y qué esperabas.',
  'Contact us': 'Contáctanos',
  'Using AniDev': 'Cómo usar AniDev',
  'No. You can browse the catalog and watch without one, and the player keeps your position in your own browser. An account adds lists, playlists, AniParty rooms and progress that follows you across devices. You can sign up with email and password or with Google.':
    'No. Puedes explorar el catálogo y ver contenido sin una, y el reproductor guarda tu posición en tu propio navegador. Una cuenta añade listas, playlists, salas de AniParty y un progreso que te sigue entre dispositivos. Puedes registrarte con correo y contraseña o con Google.',
  'Does it cost anything?': '¿Cuesta algo?',
  'No. AniDev is free and shows no ads. It is an open source project: the code is public on [GitHub](https://github.com/Sebas200702/anidev-v2).':
    'No. AniDev es gratis y no muestra anuncios. Es un proyecto de código abierto: el código es público en [GitHub](https://github.com/Sebas200702/anidev-v2).',
  'Can I move my list from MyAnimeList or AniList?':
    '¿Puedo traer mi lista de MyAnimeList o AniList?',
  'Yes, if you have an account. The list import reads a **public** MyAnimeList or AniList list by username and adds the matching anime to your list (up to the 5000 most recently updated entries). Re-importing is safe: it updates entries instead of duplicating them, and your favorites are never touched. A private list cannot be imported.':
    'Sí, si tienes una cuenta. La importación lee una lista **pública** de MyAnimeList o AniList por nombre de usuario y añade a tu lista los anime que coincidan (hasta las 5000 entradas actualizadas más recientemente). Volver a importar es seguro: actualiza las entradas en lugar de duplicarlas y nunca toca tus favoritos. Una lista privada no se puede importar.',
  'What is AniParty?': '¿Qué es AniParty?',
  'AniParty rooms let signed-in users watch together: playback and the queue stay synchronized for everyone in the room. See [About](/about) for a look. A room can be public, invite-only (by code) or protected by a password.':
    'Las salas de AniParty permiten que los usuarios con sesión iniciada vean contenido juntos: la reproducción y la cola se mantienen sincronizadas para todos en la sala. Mira [Acerca de](/about) para conocerlas. Una sala puede ser pública, solo por invitación (con código) o estar protegida con contraseña.',
  'Playback and sources': 'Reproducción y fuentes',
  'Why does an episode not play?': '¿Por qué no se reproduce un episodio?',
  'AniDev does not host video. Episodes come from third-party providers, and a provider can be slow, change its files or go offline. The player tries the other available sources when one fails and remembers failing sources for everyone. If an episode still does not play, try again later or [report it](/contact).':
    'AniDev no aloja video. Los episodios vienen de proveedores externos, y un proveedor puede estar lento, cambiar sus archivos o quedar fuera de línea. El reproductor prueba las otras fuentes disponibles cuando una falla y recuerda para todos las fuentes que fallan. Si un episodio sigue sin reproducirse, inténtalo más tarde o [repórtalo](/contact).',
  'Are subtitles and dubs available?': '¿Hay subtítulos y doblaje?',
  'When a source offers them. Each source is marked as subbed or dubbed, and the available subtitle and audio languages depend on the provider, so they vary from one anime and episode to the next.':
    'Cuando una fuente los ofrece. Cada fuente está marcada como subtitulada o doblada, y los idiomas de subtítulos y audio disponibles dependen del proveedor, así que varían de un anime y episodio a otro.',
  'Does AniDev store my playback position?':
    '¿AniDev guarda mi posición de reproducción?',
  'Yes. Without an account it stays in your browser (local storage). With an account it is also saved to our database so you can resume on another device.':
    'Sí. Sin cuenta se queda en tu navegador (almacenamiento local). Con cuenta también se guarda en nuestra base de datos para que puedas continuar en otro dispositivo.',
  'Content and data': 'Contenido y datos',
  'Where does the catalog data come from?':
    '¿De dónde vienen los datos del catálogo?',
  'From MyAnimeList and AniList, with artwork from TheTVDB and fanart.tv. See [About](/about) for details.':
    'De MyAnimeList y AniList, con ilustraciones de TheTVDB y fanart.tv. Consulta [Acerca de](/about) para más detalles.',
  'Is adult content shown?': '¿Se muestra contenido para adultos?',
  'Adult-rated titles are hidden by default from browse and search results.':
    'Los títulos clasificados para adultos se ocultan de forma predeterminada al explorar y en los resultados de búsqueda.',
  'What does AniDev store about me?': '¿Qué guarda AniDev sobre mí?',
  'Only what the features you use need: your account and profile, your lists and progress, your recent searches and any avatar or banner you upload. The [Privacy page](/privacy) lists everything.':
    'Solo lo que necesitan las funciones que usas: tu cuenta y perfil, tus listas y progreso, tus búsquedas recientes y el avatar o banner que subas. La [página de privacidad](/privacy) detalla todo.',
  'How do I delete my account or my data?':
    '¿Cómo elimino mi cuenta o mis datos?',
  [`Write to ${MAIL} from the address of your account and we will remove it. Your search history is capped at your 50 most recent searches.`]: `Escribe a ${MAIL} desde el correo de tu cuenta y la eliminaremos. Tu historial de búsqueda se limita a tus 50 búsquedas más recientes.`,
  'Getting help': 'Obtener ayuda',
  'How do I report a bug or suggest something?':
    '¿Cómo reporto un error o sugiero algo?',
  [`Open an issue on [GitHub](${ISSUES_URL}) or write to ${MAIL}. Say what page you were on and what you expected; screenshots help.`]: `Abre un issue en [GitHub](${ISSUES_URL}) o escribe a ${MAIL}. Indica en qué página estabas y qué esperabas; las capturas de pantalla ayudan.`,
  'Is there an API?': '¿Hay una API?',
  'Yes, a public read-only JSON API for the catalog. See the [docs](/docs).':
    'Sí, una API JSON pública y de solo lectura del catálogo. Consulta la [documentación](/docs).',
}
