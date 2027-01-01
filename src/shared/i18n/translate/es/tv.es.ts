/**
 * Spanish texts of TV mode.
 *
 * @module shared/i18n/translate/es/tv
 */
export const TV_ES: Record<string, string> = {
  Position: 'Posición',
  'Airing this season': 'En emisión esta temporada',
  'Most popular': 'Lo más popular',
  'TV navigation': 'Navegación de TV',
  'Exit TV mode': 'Salir del modo TV',
  Romance: 'Romance',
  Comedy: 'Comedia',
  Fantasy: 'Fantasía',
  'Popular right now': 'Popular ahora',
  'Search on TV': 'Buscar en la TV',
  'Find an anime to watch on your TV.': 'Encuentra un anime para ver en tu TV.',
  'AniDev on TV': 'AniDev en la TV',
  'Anime on your TV, with the remote.': 'Anime en tu TV, con el control.',
  'More information': 'Más información',
  'The catalog is not available right now. Try again in a while.':
    'El catálogo no está disponible en este momento. Inténtalo en un rato.',
  'Sign in on TV': 'Iniciar sesión en la TV',
  'Sign in to keep your progress on every screen.':
    'Inicia sesión para guardar tu avance en todas tus pantallas.',
  '{title} on TV': '{title} en la TV',
  'Watch episode {number}': 'Ver episodio {number}',
  'There are no episodes yet.': 'Todavía no hay episodios.',
  'Episode ranges': 'Rangos de episodios',
  'TV mode': 'Modo TV',
  'Watching on a TV?': '¿Estás en una TV?',
  'TV mode is made for the remote: big text and everything with arrows.':
    'El modo TV está hecho para el control: letra grande y todo con las flechas.',
  'Open TV mode': 'Abrir el modo TV',
  'Not now': 'Ahora no',
  'Playback settings': 'Ajustes de reproducción',
  'Previous episode': 'Episodio anterior',
  'Searching…': 'Buscando…',
  'Results for “{term}”': 'Resultados de “{term}”',
  'Nothing found for “{term}”': 'No hay resultados para “{term}”',
  'The search did not answer. Try again.':
    'La búsqueda no respondió. Inténtalo de nuevo.',
  'Continue episode {number}': 'Continuar el episodio {number}',
}

/** Texts of TV mode that browser scripts or islands draw. */
export const TV_CLIENT: string[] = [
  'Position',
  'Playback settings',
  'Previous episode',
  'Searching…',
  'Results for “{term}”',
  'Nothing found for “{term}”',
  'The search did not answer. Try again.',
  'Continue episode {number}',
]
