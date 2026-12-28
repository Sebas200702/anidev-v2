# Muestreo de traducción al español (es-419)

Hoja para revisar las traducciones. Marca **OK** o **Mal** en cada fila y, si está mal, escribe la corrección.

- Textos traducidos en total: 4083 (más los diccionarios cerrados: géneros, estados, temporadas, roles).
- Muestra: 200 textos repartidos por zona (mínimo 10 por zona), 20 párrafos y 170 textos sensibles (borrar, cuenta, contraseña, privacidad), que van completos.
- Semilla fija: 20261228.

## Regla de aceptación

Error grave = cambia el sentido, confunde una acción o queda sin traducir. Si una zona supera el 2 % de errores graves, se vuelve a traducir la zona completa y se saca una muestra nueva.

## Para verlo en pantalla

Abre `http://127.0.0.1:4321/es` con la app corriendo desde esta rama. La columna Contexto es el archivo (dentro de `src/`) donde se usa el texto.

## Dudas que ya conozco

| Inglés | Traducción actual | Duda |
|---|---|---|
| (pie de privacidad y términos) | Esta es una traducción: en caso de discrepancia, prevalece la versión en inglés. | Frase añadida: ¿la quieres? |
| Playlist | playlist | ¿«lista de reproducción»? |
| Showcase / Catalog | Catálogo de componentes | ¿nombre correcto? |
| In shell | En el armazón | Término interno, suena raro |
| Fixture | Datos de prueba | Término interno |
| Crossfade between tracks | Fundido entre pistas | |
| Debanding | Antibandas | Término técnico |
| Reading | Lectura | La misma clave sirve de título y de insignia |
| Admit / you | Entras / tú | Texto de un boleto decorativo |
| Cocreator and developer | Cocreador y desarrollador | Género masculino |

## Muestra por zona

| Zona | Textos cortos | En la muestra |
|---|---|---|
| Música y personas | 271 | 15 |
| Reproductor | 586 | 21 |
| Búsqueda y bienvenida | 264 | 15 |
| Noticias | 242 | 14 |
| Privacidad, términos, FAQ, docs | 369 | 17 |
| AniParty | 436 | 18 |
| Compartido y showcase | 744 | 24 |
| Manga y calendario | 278 | 15 |
| Cuenta y preferencias | 522 | 20 |
| Inicio | 36 | 10 |
| Acciones | 43 | 11 |
| Portadas | 28 | 10 |
| Anime | 33 | 10 |

| Zona | Pantalla | Inglés | Traducción | Contexto | OK/Mal | Corrección |
|---|---|---|---|---|---|---|
| Música y personas | /showcase | About section of a studio; a trailing credit line is split off. | Sección Acerca de de un estudio; la línea final de crédito va aparte. | `domains/producer/showcase/entries.ts` |  |  |
| Música y personas | producer › studio-page | Anime per year | Anime por año | `domains/producer/components/studio-page/studio-page.astro` |  |  |
| Música y personas | music › artist-details | Group | Grupo | `domains/music/components/artist-details/profile-rows.ts` |  |  |
| Música y personas | anime › calendar-week | Kind | Clase | `domains/anime/components/calendar-week/week-bar.astro` |  |  |
| Música y personas | producer › magazine-page | Most popular series | Series más populares | `domains/producer/components/magazine-page/magazine-page.astro` |  |  |
| Música y personas | people › entity-links | Official website | Sitio oficial | `domains/people/components/entity-links/links.ts` |  |  |
| Música y personas | people › person-details | Person | Persona | `domains/people/components/person-details/person-details.astro` |  |  |
| Música y personas | people › person-details | Person information | Información de la persona | `domains/people/components/person-details/person-details.astro` |  |  |
| Música y personas | /showcase | Segments (JSON) | Segmentos (JSON) | `domains/producer/showcase/entries.ts` |  |  |
| Música y personas | people › tmdb-credit | Some details from | Algunos datos de | `domains/people/components/tmdb-credit/tmdb-credit.astro` |  |  |
| Música y personas | music › music-cta | Stop clip | Detener fragmento | `domains/music/components/music-cta/clip.ts` |  |  |
| Música y personas | /showcase | The grid view of a credit: poster, positions and year. | La vista de cuadrícula de un crédito: póster, cargos y año. | `domains/people/showcase/entries-credits.ts` |  |  |
| Música y personas | music › music-cta | This clip did not load. Try again. | El fragmento no cargó. Inténtalo de nuevo. | `domains/music/components/music-cta/music-cta.astro` |  |  |
| Música y personas | /showcase | Works | Obras | `domains/people/showcase/entries-works.ts` |  |  |
| Música y personas | music › song-page | {title} on {name} (opens in a new tab) | {title} en {name} (se abre en una pestaña nueva) | `domains/music/components/song-page/song-stores.astro` |  |  |
| Reproductor | player › PrefsPanel | Button | Botón | `domains/player/components/PrefsPanel/constants.ts` |  |  |
| Reproductor | player › SettingsAside | Chapter language | Idioma del capítulo | `domains/player/components/SettingsAside/trees/manga-views.tsx` |  |  |
| Reproductor | player › MangaReader | Close tap zone help | Cerrar ayuda de zonas táctiles | `domains/player/components/MangaReader/TapZoneHelp.tsx` |  |  |
| Reproductor | player › SettingsAside | Direction | Dirección | `domains/player/components/SettingsAside/trees/manga-views.tsx` |  |  |
| Reproductor | player › SubtitleStylePanel | Edge | Borde | `domains/player/components/SubtitleStylePanel/EdgeFields.tsx` |  |  |
| Reproductor | player › enhance-settings | Heavy | Pesado | `domains/player/components/enhance-settings/constants.ts` |  |  |
| Reproductor | player › QueueColumn | No crossfade | Sin fundido | `domains/player/components/QueueColumn/QueueControls.tsx` |  |  |
| Reproductor | player › SettingsAside | None | Ninguno | `domains/player/components/SettingsAside/trees/trailer.tsx` |  |  |
| Reproductor | player | Not aired yet | Aún no emitido | `domains/player/utils/episode-bar/util.ts` |  |  |
| Reproductor | player › SettingsAside | Preset | Preajuste | `domains/player/components/SettingsAside/views/EnhanceTuneView.tsx` |  |  |
| Reproductor | player | Replace your queue with this? | ¿Reemplazar tu cola con esto? | `domains/player/commands/prepare-to-play.ts` |  |  |
| Reproductor | player › SettingsAside | Show performance | Mostrar rendimiento | `domains/player/components/SettingsAside/views/EnhanceTuneGroups.tsx` |  |  |
| Reproductor | player › SettingsAside | Subtitles | Subtítulos | `domains/player/components/SettingsAside/trees/episode-views.tsx` |  |  |
| Reproductor | player › QueueAddPicker | Unwatched episodes | Episodios sin ver | `domains/player/components/QueueAddPicker/PickerRoot.tsx` |  |  |
| Reproductor | player › SettingsAside | Version | Versión | `domains/player/components/SettingsAside/trees/music-views.tsx` |  |  |
| Reproductor | player › MusicFullscreenBar | Volume | Volumen | `domains/player/components/MusicFullscreenBar/FullscreenVolume.tsx` |  |  |
| Reproductor | player › SettingsAside | YouTube picks the quality for your connection; it cannot be changed from here. | YouTube elige la calidad según tu conexión; no se puede cambiar desde aquí. | `domains/player/components/SettingsAside/trees/trailer.tsx` |  |  |
| Reproductor | sin ubicar | {count} trailers | {count} tráilers | — |  |  |
| Reproductor | player › MangaReader | {done} / {total} pages | {done} / {total} páginas | `domains/player/components/MangaReader/ChapterEndCard.tsx` |  |  |
| Reproductor | player | {label} · skip to {time} | {label} · saltar a {time} | `domains/player/utils/episode-bar/util.ts` |  |  |
| Reproductor | player › MangaReader | ← Prev. ch. | ← Cap. ant. | `domains/player/components/MangaReader/EmptyChapter.tsx` |  |  |
| Búsqueda y bienvenida | search | #{rank} RANKED | PUESTO #{rank} | `domains/search/utils/localize-row/util.ts` |  |  |
| Búsqueda y bienvenida | search › welcome | Friday room · Public | Sala del viernes · Pública | `domains/search/components/welcome/party.astro` |  |  |
| Búsqueda y bienvenida | search › search-bar | JPEG, PNG, or WebP | JPEG, PNG o WebP | `domains/search/components/search-bar/image-search/image-search-dropzone.tsx` |  |  |
| Búsqueda y bienvenida | search › welcome | Listen. | Escucha. | `domains/search/components/welcome/opening.astro` |  |  |
| Búsqueda y bienvenida | search › quick-search | MAGAZINE | REVISTA | `domains/search/components/quick-search/preview/hero-plate.ts` |  |  |
| Búsqueda y bienvenida | search › search-empty | Nothing here yet | Todavía no hay nada aquí | `domains/search/components/search-empty/view.ts` |  |  |
| Búsqueda y bienvenida | search › search-bar | Search by image | Buscar por imagen | `domains/search/components/search-bar/image-search/image-search-panel.tsx` |  |  |
| Búsqueda y bienvenida | search › search-image-fact | This search expired. Upload the image again. | Esta búsqueda expiró. Vuelve a subir la imagen. | `domains/search/components/search-image-fact/view.ts` |  |  |
| Búsqueda y bienvenida | search › search-bar | Try “frieren”, “madhouse” or “yoasobi”… | Prueba “frieren”, “madhouse” o “yoasobi”… | `domains/search/components/search-bar/search-bar.astro` |  |  |
| Búsqueda y bienvenida | search › welcome | Watch, read and sing in your language. | Mira, lee y canta en tu idioma. | `domains/search/components/welcome/languages.astro` |  |  |
| Búsqueda y bienvenida | search › welcome | episode {number} | episodio {number} | `domains/search/components/welcome/party.astro` |  |  |
| Búsqueda y bienvenida | /es/search/[...slug] | leads these filters | encabeza estos filtros | `pages/search/[...slug].astro` |  |  |
| Búsqueda y bienvenida | /showcase | studios | estudios | `domains/anime/showcase/entries-landing.ts` |  |  |
| Búsqueda y bienvenida | search | {count} ch | {count} cap. | `domains/search/utils/localize-row/facts.ts` |  |  |
| Búsqueda y bienvenida | search › search-toolbar | {count} results | {count} resultados | `domains/search/components/search-toolbar/search-toolbar.astro` |  |  |
| Noticias | news | A name only the source headline gives | Un nombre que solo da el titular de la fuente | `domains/news/utils/news-doubts/labels.ts` |  |  |
| Noticias | news | A person edited this text. Rewriting replaces it. | Una persona editó este texto. Al reescribir se reemplaza. | `domains/news/services/review/refuse.ts` |  |  |
| Noticias | news | A story about an adult entry cannot be published. | No se puede publicar una nota sobre una entrada para adultos. | `domains/news/services/review/refuse.ts` |  |  |
| Noticias | news | Interview: confirm it | Entrevista: confírmala | `domains/news/utils/review-doubts/util.ts` |  |  |
| Noticias | news | Names somebody who died | Nombra a alguien que murió | `domains/news/utils/review-doubts/util.ts` |  |  |
| Noticias | /es/news/[id]/[...slug] | Related news | Noticias relacionadas | `pages/news/[id]/[...slug].astro` |  |  |
| Noticias | news › review-bar | Rewrite with AI | Reescribir con IA | `domains/news/components/review-bar/review-bar.astro` |  |  |
| Noticias | news › news-empty | See all news | Ver todas las noticias | `domains/news/components/news-empty/news-empty.astro` |  |  |
| Noticias | news | Text missing | Falta texto | `domains/news/utils/review-doubts/util.ts` |  |  |
| Noticias | news | That catalog entry is not one of this story. | Esa entrada del catálogo no es de esta nota. | `domains/news/services/review/refuse.ts` |  |  |
| Noticias | news | The automatic publications of today are used up | Se agotaron las publicaciones automáticas de hoy | `domains/news/utils/news-doubts/labels.ts` |  |  |
| Noticias | news › review-screen | Too many AI requests. Wait a minute. | Demasiadas solicitudes a la IA. Espera un minuto. | `domains/news/components/review-screen/send.ts` |  |  |
| Noticias | news › review-bar | View on site | Ver en el sitio | `domains/news/components/review-bar/review-bar.astro` |  |  |
| Noticias | news › news-cta | {title} opening | Opening de {title} | `domains/news/components/news-cta/picks.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Data | Datos | `shared/content/privacy-collect-services.ts` |  |  |
| Privacidad, términos, FAQ, docs | /es/design-system | Design system | Sistema de diseño | `pages/design-system.astro` |  |  |
| Privacidad, términos, FAQ, docs | api-docs | Errors | Errores | `shared/components/api-docs/docs-intro.astro` |  |  |
| Privacidad, términos, FAQ, docs | about | FAQ | Preguntas frecuentes | `shared/components/about/about-sources.astro` |  |  |
| Privacidad, términos, FAQ, docs | general | Filter by playlist name. | Filtra por nombre de playlist. | `pages/_docs-registry/people.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Free-text title or artist search. | Búsqueda libre por título o artista. | `pages/_docs-registry/catalog.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | How do I report a bug or suggest something? | ¿Cómo reporto un error o sugiero algo? | `shared/content/faq.ts` |  |  |
| Privacidad, términos, FAQ, docs | search › quick-search | In | En | `domains/search/components/quick-search/messages.en.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Last release year of a range. | Último año de estreno de un rango. | `pages/_docs-registry/anime.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Profile: name, last name, avatar, banner and the optional preferences you fill in (birthday, gender, favorites, viewing habits) | Perfil: nombre, apellido, avatar, banner y las preferencias opcionales que completes (cumpleaños, género, favoritos, hábitos de visualización) | `shared/content/privacy-collect-services.ts` |  |  |
| Privacidad, términos, FAQ, docs | api-docs | Rate limits | Límites de solicitudes | `shared/components/api-docs/docs-intro.astro` |  |  |
| Privacidad, términos, FAQ, docs | content-blocks | Terms | Términos | `shared/components/content-blocks/related-pages/pages.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Use it in good faith | Úsalo de buena fe | `shared/content/terms.ts` |  |  |
| Privacidad, términos, FAQ, docs | about | We never sell or share what you do on the site. | Nunca vendemos ni compartimos lo que haces en el sitio. | `shared/components/about/constants.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | We use only what the site needs to work; there are no advertising or cross-site tracking cookies. | Usamos solo lo que el sitio necesita para funcionar; no hay cookies de publicidad ni de rastreo entre sitios. | `shared/content/privacy-collect-services.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Yes, a public read-only JSON API for the catalog. See the [docs](/docs). | Sí, una API JSON pública y de solo lectura del catálogo. Consulta la [documentación](/docs). | `shared/content/faq.ts` |  |  |
| Privacidad, términos, FAQ, docs | about | by Streamline, under | de Streamline, bajo licencia | `shared/components/about/about-creators.astro` |  |  |
| AniParty | party | Add content | Añadir contenido | `domains/party/utils/permission-copy.ts` |  |  |
| AniParty | party › room-door | AniDev, back to AniParty | AniDev, volver a AniParty | `domains/party/components/room-door/room-door.astro` |  |  |
| AniParty | party | Leave and close it | Salir y cerrarla | `domains/party/session/ask-leave.ts` |  |  |
| AniParty | party | Next and previous | Siguiente y anterior | `domains/party/utils/permission-copy.ts` |  |  |
| AniParty | /es/party | No room has that code. Check it with whoever sent it. | Ninguna sala tiene ese código. Confírmalo con quien te lo envió. | `pages/party/index.astro` |  |  |
| AniParty | player › SettingsAside | Playback | Reproducción | `domains/player/components/SettingsAside/trees/episode-view-map.tsx` |  |  |
| AniParty | anime | Rank #{rank} | Puesto n.º {rank} | `domains/anime/mappers/episode-page-blocks/helpers.ts` |  |  |
| AniParty | party › party-hero | Same frame, | La misma escena, | `domains/party/components/party-hero/party-hero.astro` |  |  |
| AniParty | party › create-room | Set up your AniParty | Configura tu AniParty | `domains/party/components/create-room/create-room.astro` |  |  |
| AniParty | party | Take out | Quitar | `domains/party/session/room-removal.ts` |  |  |
| AniParty | /showcase | Typed | Escrito | `domains/party/showcase/entries-room.ts` |  |  |
| AniParty | party › PeopleTab | Undo the changes of {name} | Deshacer los cambios de {name} | `domains/party/components/PeopleTab/PersonPanel.tsx` |  |  |
| AniParty | party › RoomStage | You left the room | Saliste de la sala | `domains/party/components/RoomStage/endings.ts` |  |  |
| AniParty | party › party-ticket | ticket. | boleto. | `domains/party/components/party-ticket/party-ticket.astro` |  |  |
| AniParty | party | to play next | para que vaya después | `domains/party/session/describe.ts` |  |  |
| AniParty | party › PeopleTab | {count} change from the role | {count} cambio respecto al rol | `domains/party/components/PeopleTab/PersonPanel.tsx` |  |  |
| AniParty | party | {count} listening | {count} escuchando | `domains/party/utils/describe-room.ts` |  |  |
| AniParty | party | {title} and {count} more | {title} y {count} más | `domains/party/utils/localize-item-name.ts` |  |  |
| Compartido y showcase | /showcase | 16x16 pixel emblem in brand and neutral tones; no heading draws it now. | Emblema pixelado de 16x16 en tonos de marca y neutros; ya ningún encabezado lo dibuja. | `shared/components/showcase/entries-pixel-art.ts` |  |  |
| Compartido y showcase | sin ubicar | 2 portraits | 2 retratos | — |  |  |
| Compartido y showcase | /showcase | A row with its state and what can be done. | Una fila con su estado y lo que se puede hacer. | `domains/settings/showcase/entries.ts` |  |  |
| Compartido y showcase | /showcase | Artwork badge | Insignia de la imagen | `domains/player/showcase/page-entries.ts` |  |  |
| Compartido y showcase | /showcase | Cards (JSON) | Tarjetas (JSON) | `domains/search/showcase/entries-home.ts` |  |  |
| Compartido y showcase | /showcase | Editorial poster card; the status dot pulses only while airing. | Tarjeta de póster editorial; el punto de estado parpadea solo durante la emisión. | `domains/anime/showcase/entries.ts` |  |  |
| Compartido y showcase | design-system | Japanese word: small, brand-300, beside the title at every width. | Palabra japonesa: pequeña, brand-300, junto al título en todos los anchos. | `shared/components/design-system/sections/ds-header.astro` |  |  |
| Compartido y showcase | /showcase | Keyboard shortcuts of the app with their current keys. | Atajos de teclado de la app con sus teclas actuales. | `domains/settings/showcase/entries-panels.ts` |  |  |
| Compartido y showcase | image-viewer | Loading image… | Cargando imagen… | `shared/components/image-viewer/constants.ts` |  |  |
| Compartido y showcase | /showcase | Opening of a long-form page: kicker, display title, lede, meta chips. | Inicio de una página de texto largo: antetítulo, título grande, entradilla y etiquetas de datos. | `shared/components/showcase/entries-content-blocks.ts` |  |  |
| Compartido y showcase | /showcase | Outlined rank | Puesto en contorno | `domains/search/showcase/entries-rows.ts` |  |  |
| Compartido y showcase | /showcase | Primary link | Enlace principal | `shared/components/showcase/entries-content-blocks.ts` |  |  |
| Compartido y showcase | /showcase | Query | Búsqueda | `domains/search/showcase/entries-page.ts` |  |  |
| Compartido y showcase | /showcase | Registry order | Orden del registro | `shared/components/showcase/showcase-browse.astro` |  |  |
| Compartido y showcase | /showcase | Related (JSON) | Relacionados (JSON) | `domains/anime/showcase/entries-detail-media.ts` |  |  |
| Compartido y showcase | /showcase | Score of a cover: stepped corner or square chip. | Puntuación de una portada: esquina escalonada o etiqueta cuadrada. | `shared/components/showcase/entries-cards.ts` |  |  |
| Compartido y showcase | /showcase | Season tabs over a shelf of cards. | Pestañas de temporada sobre un estante de tarjetas. | `domains/anime/showcase/entries-landing.ts` |  |  |
| Compartido y showcase | /showcase | Tabs | Pestañas | `domains/anime/showcase/entries-landing.ts` |  |  |
| Compartido y showcase | /showcase | Total episodes | Total de episodios | `domains/anime/showcase/entries-detail-parts.ts` |  |  |
| Compartido y showcase | design-system | Trending | Tendencias | `shared/components/design-system/ds-follow.astro` |  |  |
| Compartido y showcase | design-system | View all: .button-rule, underline on the line. Phones: below the cards, right aligned. | Ver todo: .button-rule, subrayado sobre la línea. En teléfonos: bajo las tarjetas, alineado a la derecha. | `shared/components/design-system/sections/ds-header.astro` |  |  |
| Compartido y showcase | sin ubicar | destructive | destructivo | — |  |  |
| Compartido y showcase | /showcase | line highlight | resaltado de línea | `domains/player/showcase/lyrics-stage-entry.ts` |  |  |
| Compartido y showcase | party › ChatTab | picked | elegido | `domains/party/components/ChatTab/ChatRules.tsx` |  |  |
| Manga y calendario | anime | Airs in {minutes} min | Se emite en {minutes} min | `domains/anime/utils/calendar-time/labels.ts` |  |  |
| Manga y calendario | manga › manga-chapter-list | Chapters load in the background. | Los capítulos cargan en segundo plano. | `domains/manga/components/manga-chapter-list/chapter-loader.astro` |  |  |
| Manga y calendario | anime › calendar-season | Filters | Filtros | `domains/anime/components/calendar-season/season-filters.astro` |  |  |
| Manga y calendario | seo | Manga, manhwa and manhua you can read, finished series, the best rated, manga behind popular anime and the catalog by reader and magazine. | Manga, manhwa y manhua para leer, series terminadas, los mejor puntuados, el manga detrás de anime popular y el catálogo por público y revista. | `domains/seo/utils/landing-metadata/util.ts` |  |  |
| Manga y calendario | anime › anime-info-aside | May | mayo | `domains/anime/components/anime-info-aside/constants.ts` |  |  |
| Manga y calendario | anime | Premiere date | Fecha de estreno | `domains/anime/utils/calendar-season/constants.ts` |  |  |
| Manga y calendario | anime › calendar-season | Previous year | Año anterior | `domains/anime/components/calendar-season/year-tiles.astro` |  |  |
| Manga y calendario | anime | September | septiembre | `domains/anime/utils/calendar-time/labels.ts` |  |  |
| Manga y calendario | anime › calendar-cta | Sun | Dom | `domains/anime/components/calendar-cta/week.ts` |  |  |
| Manga y calendario | manga › manga-page | There is nothing more about this manga yet. | Todavía no hay nada más sobre este manga. | `domains/manga/components/manga-page/manga-overview-lead.astro` |  |  |
| Manga y calendario | /showcase | page 2 | página 2 | `domains/manga/showcase/entries-chapters.ts` |  |  |
| Manga y calendario | anime | {count} eps | {count} eps. | `domains/anime/mappers/episode-page-blocks/helpers.ts` |  |  |
| Manga y calendario | manga | {count} pages | {count} páginas | `domains/manga/mappers/chapter-page-blocks/mapper.ts` |  |  |
| Manga y calendario | manga | {count} votes | {count} votos | `domains/manga/utils/manga-page/helpers.ts` |  |  |
| Manga y calendario | anime | {weekday} {day} {month} | {weekday} {day} de {month} | `domains/anime/utils/calendar-time/format.ts` |  |  |
| Cuenta y preferencias | settings | After 3 episodes | Tras 3 episodios | `domains/settings/catalog/pages/player.ts` |  |  |
| Cuenta y preferencias | auth › auth-artwork | Artwork from {title}. Open its page | Ilustración de {title}. Abrir su página | `domains/auth/components/auth-artwork/artwork-card.astro` |  |  |
| Cuenta y preferencias | settings › settings-preview | Audio in {language} | Audio en {language} | `domains/settings/components/settings-preview/draw-language.ts` |  |  |
| Cuenta y preferencias | settings › settings-preview | Episodes, songs and chapters in one line | Episodios, canciones y capítulos en una sola cola | `domains/settings/components/settings-preview/queue-preview.astro` |  |  |
| Cuenta y preferencias | auth › auth-form | How we should call you | Cómo quieres que te llamemos | `domains/auth/components/auth-form/auth-form.astro` |  |  |
| Cuenta y preferencias | settings | Multiplies the three below. Above 100 % boosts the sound. | Multiplica los tres de abajo. Sobre 100 % amplifica el sonido. | `domains/settings/catalog/pages/sound-volume.ts` |  |  |
| Cuenta y preferencias | settings | Replaces the queue | Reemplaza la cola | `domains/settings/catalog/pages/player.ts` |  |  |
| Cuenta y preferencias | settings › data-panel | Reset choices in each title? | ¿Restablecer las elecciones de cada título? | `domains/settings/components/data-panel/reset.ts` |  |  |
| Cuenta y preferencias | user › onboarding-favorites | Search anime | Buscar anime | `domains/user/components/onboarding-favorites/constants.ts` |  |  |
| Cuenta y preferencias | user › onboarding-theme | See it in | Verlo en | `domains/user/components/onboarding-theme/theme-editor.astro` |  |  |
| Cuenta y preferencias | settings | Show | Mostrar | `domains/settings/catalog/pages/manga.ts` |  |  |
| Cuenta y preferencias | /es/login | Sign in to AniDev to keep your anime and manga lists, progress and playlists. | Inicia sesión en AniDev para guardar tus listas de anime y manga, tu progreso y tus playlists. | `pages/login.astro` |  |  |
| Cuenta y preferencias | auth › auth-form | Something went wrong on our side. Try again in a moment. | Algo salió mal de nuestro lado. Vuelve a intentarlo en un momento. | `domains/auth/components/auth-form/helpers.ts` |  |  |
| Cuenta y preferencias | settings › settings-preview | Starts from the beginning | Empieza desde el principio | `domains/settings/components/settings-preview/script.ts` |  |  |
| Cuenta y preferencias | user › onboarding-favorites | TV Special | Especial de TV | `domains/user/components/onboarding-favorites/helpers.ts` |  |  |
| Cuenta y preferencias | /showcase | Thumbnail | Miniatura | `domains/player/showcase/surface-entries.ts` |  |  |
| Cuenta y preferencias | user › onboarding-taste | What do you like? | ¿Qué te gusta? | `domains/user/components/onboarding-taste/onboarding-taste.astro` |  |  |
| Cuenta y preferencias | settings | What plays first when both exist. | Qué se reproduce primero cuando hay ambos. | `domains/settings/catalog/pages/language.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | You can no longer sign in with {name} until you link it again. | Ya no podrás iniciar sesión con {name} hasta que lo vincules de nuevo. | `domains/settings/components/security-panel/actions.ts` |  |  |
| Cuenta y preferencias | settings | Your picture, banner and who you are. | Tu foto, tu banner y quién eres. | `domains/settings/catalog/pages/site.ts` |  |  |
| Inicio | search › home-search-cta | Anime, manga or song | Anime, manga o canción | `domains/search/components/home-search-cta/home-search-cta.astro` |  |  |
| Inicio | music › artist-details | Artist | Artista | `domains/music/components/artist-details/artist-details.astro` |  |  |
| Inicio | search › home-dossier | Catalog | Catálogo | `domains/search/components/home-dossier/home-dossier.astro` |  |  |
| Inicio | search › continue-shelf | Continue where you left off | Sigue donde quedaste | `domains/search/components/continue-shelf/continue-shelf.astro` |  |  |
| Inicio | /es/ | Discover anime, manga and anime music on AniDev. Watch episodes, read manga, track your lists and listen to openings and endings. | Descubre anime, manga y música de anime en AniDev. Mira episodios, lee manga, sigue tus listas y escucha openings y endings. | `pages/index.astro` |  |  |
| Inicio | search › home-search-cta | Find that | Encuentra | `domains/search/components/home-search-cta/home-search-cta.astro` |  |  |
| Inicio | anime › anime-cta | Genres | Géneros | `domains/anime/components/anime-cta/anime-cta-card.astro` |  |  |
| Inicio | player › SettingsAside | Recommended | Recomendado | `domains/player/components/SettingsAside/trees/episode-views.tsx` |  |  |
| Inicio | producer › studio-page | Studio | Estudio | `domains/producer/components/studio-page/studio-page.astro` |  |  |
| Inicio | anime › anime-carousel | {index} of {total} | {index} de {total} | `domains/anime/components/anime-carousel/anime-carousel.astro` |  |  |
| Acciones | sin ubicar | Add to list (sign in first) | Añadir a la lista (inicia sesión) | — |  |  |
| Acciones | user › add-to-list | Moved to {status} | Movido a {status} | `domains/user/components/add-to-list/actions.ts` |  |  |
| Acciones | anime › anime-carousel | Next | Siguiente | `domains/anime/components/anime-carousel/carousel-rail.astro` |  |  |
| Acciones | anime › anime-cast | Next → | Siguiente → | `domains/anime/components/anime-cast/cast-pagination.astro` |  |  |
| Acciones | search › welcome | On hold | En pausa | `domains/search/components/welcome/lists.astro` |  |  |
| Acciones | search › welcome | Plan to watch | Pendiente | `domains/search/components/welcome/lists.astro` |  |  |
| Acciones | user › add-to-list | Saved to your list | Guardado en tu lista | `domains/user/components/add-to-list/actions.ts` |  |  |
| Acciones | search › search-landing | View all | Ver todo | `domains/search/components/search-landing/landing-top.astro` |  |  |
| Acciones | search › welcome | Watching | Viendo | `domains/search/components/welcome/lists.astro` |  |  |
| Acciones | search › continue-shelf | Your place is kept | Se guarda por dónde vas | `domains/search/components/continue-shelf/remove-title.ts` |  |  |
| Acciones | search › continue-shelf | Your place is kept. The title comes back when you watch more of it. | Se guarda por dónde vas. El título vuelve cuando veas más. | `domains/search/components/continue-shelf/removal.ts` |  |  |
| Portadas | anime › anime-landing | All genres | Todos los géneros | `domains/anime/components/anime-landing/anime-genres.astro` |  |  |
| Portadas | anime › anime-cta | Browse anime | Explorar anime | `domains/anime/components/anime-cta/anime-cta.astro` |  |  |
| Portadas | anime › anime-landing | Browse by decade | Explorar por década | `domains/anime/components/anime-landing/anime-decades.astro` |  |  |
| Portadas | anime › anime-landing | Full calendar | Calendario completo | `domains/anime/components/anime-landing/airing-next.astro` |  |  |
| Portadas | anime › anime-card | MyAnimeList rank | Puesto en MyAnimeList | `domains/anime/components/anime-card/anime-card.astro` |  |  |
| Portadas | anime › anime-landing | Recent episodes | Episodios recientes | `domains/anime/components/anime-landing/recent-episodes.astro` |  |  |
| Portadas | anime › anime-cta | Score | Puntuación | `domains/anime/components/anime-cta/anime-cta-card.astro` |  |  |
| Portadas | anime › anime-cta | Turn one over. | Voltea una. | `domains/anime/components/anime-cta/anime-cta.astro` |  |  |
| Portadas | anime › anime-media-gallery | View {kind} of {title} | Ver {kind} de {title} | `domains/anime/components/anime-media-gallery/media-tile.astro` |  |  |
| Portadas | anime › anime-cta | tonight | esta noche | `domains/anime/components/anime-cta/anime-cta-card.astro` |  |  |
| Anime | anime › anime-media-gallery | Art & logos | Arte y logos | `domains/anime/components/anime-media-gallery/constants.ts` |  |  |
| Anime | /showcase | Characters | Personajes | `domains/anime/showcase/entries-detail-parts.ts` |  |  |
| Anime | anime › anime-media-gallery | Clear art | Arte sin fondo | `domains/anime/components/anime-media-gallery/constants.ts` |  |  |
| Anime | anime › anime-media-gallery | Filter media | Filtrar galería | `domains/anime/components/anime-media-gallery/anime-media-gallery.astro` |  |  |
| Anime | anime › anime-timeline-summary | Full watch order · {count} | Orden completo · {count} | `domains/anime/components/anime-timeline-summary/anime-timeline-summary.astro` |  |  |
| Anime | producer | Media | Multimedia | `domains/producer/utils/magazine-page/helpers.ts` |  |  |
| Anime | anime › anime-media-gallery | Open on YouTube | Abrir en YouTube | `domains/anime/components/anime-media-gallery/media-tile.astro` |  |  |
| Anime | anime › anime-cast | Page {page} | Página {page} | `domains/anime/components/anime-cast/cast-pagination.astro` |  |  |
| Anime | anime › anime-related | Side story | Historia paralela | `domains/anime/components/anime-related/anime-related.astro` |  |  |
| Anime | anime › anime-synopsis | Synopsis | Sinopsis | `domains/anime/components/anime-synopsis/anime-synopsis.astro` |  |  |

## Párrafos

| Zona | Pantalla | Inglés | Traducción | Contexto | OK/Mal | Corrección |
|---|---|---|---|---|---|---|
| Compartido y showcase | /showcase | Mute button with a volume slider that expands on hover or keyboard focus. Touch devices keep Mute only. Used by the docked and fullscreen episode bars, the docked audio bar and the music fullscreen bar. | Botón de silencio con un control de volumen que se expande al pasar el cursor o con el foco del teclado. En dispositivos táctiles solo queda Silenciar. Lo usan las barras de episodio acoplada y de pantalla completa, la barra de audio acoplada y la barra de música a pantalla completa. | `domains/player/showcase/volume-entries.ts` |  |  |
| Compartido y showcase | design-system | Kode Mono 700, 18px, tracking 0.14em, brand-300. Vertical beside a header from 1100px, small under the title below that. Decorative: always aria-hidden. | Kode Mono 700, 18px, tracking 0.14em, brand-300. Vertical junto a un encabezado desde 1100px; por debajo, pequeña bajo el título. Decorativa: siempre aria-hidden. | `shared/components/design-system/sections/ds-type.astro` |  |  |
| Compartido y showcase | /showcase | The one notification: ticket with artwork or icon, title, detail and an optional Undo or Retry stub. 4 s, 8 s with an action, errors stay; at most 3. | La única notificación: boleto con imagen o icono, título, detalle y un talón opcional de Deshacer o Reintentar. 4 s, 8 s con una acción, los errores se quedan; máximo 3. | `shared/components/showcase/entries-feedback.ts` |  |  |
| Compartido y showcase | /showcase | Compact control row over a fullscreen trailer: play, mute, time, "Open on YouTube" and leaving fullscreen. It fades after 3 s without movement while playing. | Fila compacta de controles sobre un tráiler a pantalla completa: reproducir, silenciar, tiempo, «Abrir en YouTube» y salir de pantalla completa. Se desvanece tras 3 s sin movimiento durante la reproducción. | `domains/player/showcase/trailer-entries.ts` |  |  |
| Compartido y showcase | /showcase | Asks which episodes or chapters of an anime or manga to queue: all, unwatched (locked until there is a watch history) or a checklist with shift-click ranges. A modal dialog from md up, a bottom sheet below; the shared toaster confirms each add. | Pregunta qué episodios o capítulos de un anime o manga poner en cola: todos, los no vistos (bloqueado hasta que haya historial) o una lista de casillas con rangos usando Shift. Diálogo modal desde md, hoja inferior por debajo; el aviso compartido confirma cada vez que agregas. | `domains/player/showcase/surface-entries.ts` |  |  |
| Compartido y showcase | /showcase | Floating card: clean artwork, title row and transport row. The live card is draggable, resizable from its corner (double click on the media toggles small / large) and snaps per preference. | Tarjeta flotante: imagen limpia, fila de título y fila de controles. La tarjeta real se puede arrastrar, redimensionar desde su esquina (doble clic en el video alterna pequeño/grande) y se ajusta según tu preferencia. | `domains/player/showcase/entries.ts` |  |  |
| Compartido y showcase | /showcase | Add to queue for a song, anime, manga, episode or chapter. Songs, episodes and chapters are added at once; anime and manga open the player picker. Looks: hero (beside Watch / Read now), overlay (poster corner, shown on hover with a mouse) and row (icon). | Añadir a la cola una canción, anime, manga, episodio o capítulo. Las canciones, episodios y capítulos se añaden al instante; anime y manga abren el selector del reproductor. Variantes: hero (junto a Ver / Leer ahora), overlay (esquina del póster, visible al pasar el mouse) y row (icono). | `shared/components/showcase/entries-queue.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Use it for yourself and in good faith: do not break the site, overload it, scrape it beyond the documented [API](/docs) and its [rate limits](/docs#rate-limits), probe it for weaknesses without asking, or use it to harm others. | Úsalo para ti y de buena fe: no dañes el sitio, no lo sobrecargues, no extraigas sus datos más allá de la [API](/docs) documentada y sus [límites de solicitudes](/docs#rate-limits), no busques vulnerabilidades sin pedir permiso ni lo uses para perjudicar a otras personas. | `shared/content/terms.ts` |  |  |
| Compartido y showcase | /showcase | Docked episode bar: hero play, sectioned timeline with the opening tinted, metadata line and the SUB · ES / QUALITY / ENHANCE / SPEED tickets. | Barra de episodio acoplada: botón principal de reproducción, línea de tiempo por secciones con el opening teñido, línea de datos y los boletos SUB · ES / CALIDAD / MEJORA / VELOCIDAD. | `domains/player/showcase/episode-entries.ts` |  |  |
| Compartido y showcase | /showcase | Fullscreen controls for touch screens: transport at the center, timeline at the bottom, exit and panels at the top. A tap shows or hides them, a double tap on a side seeks 10 s. | Controles de pantalla completa para pantallas táctiles: controles al centro, línea de tiempo abajo, salir y paneles arriba. Un toque los muestra u oculta y un doble toque a un lado salta 10 s. | `domains/player/showcase/episode-entries.ts` |  |  |
| Privacidad, términos, FAQ, docs | sin ubicar | When this policy changes, the date at the top changes with it. Questions about it go to the [contact page](/contact) or [contact@anidev.app](mailto:contact@anidev.app). | Cuando esta política cambia, también cambia la fecha que aparece arriba. Las preguntas sobre ella van a la [página de contacto](/contact) o a [contact@anidev.app](mailto:contact@anidev.app). | — |  |  |
| Compartido y showcase | /showcase | Docked manga reader: tall reading frame plus the page bar. Open a chapter, turn pages, switch language; navigate away and the cover with the current page floats in the mini-player. | Lector de manga acoplado: marco de lectura alto más la barra de páginas. Abre un capítulo, pasa páginas, cambia de idioma; al salir, la portada con la página actual flota en el minirreproductor. | `domains/player/showcase/manga-entries.ts` |  |  |
| Compartido y showcase | /showcase | Dock a page offers to the persistent player: artwork frame, audio bar slot and queue column. Press play, navigate away and the mini-player takes over. | Base que una página ofrece al reproductor persistente: marco de imagen, espacio de la barra de audio y columna de cola. Presiona reproducir, cambia de página y el minirreproductor toma el control. | `domains/player/showcase/entries.ts` |  |  |
| Compartido y showcase | /showcase | Docked music bar on the shared ControlBar: hero play, mono times, timeline, meta line with the settings summary, and the song icons (previous, next, volume, lyrics, audio/video, queue) before the gear. | Barra de música acoplada sobre la ControlBar compartida: botón principal de reproducción, tiempos, línea de tiempo, línea de datos con el resumen de ajustes y los iconos de la canción (anterior, siguiente, volumen, letra, audio/video, cola) antes del engranaje. | `domains/player/showcase/entries.ts` |  |  |
| Privacidad, términos, FAQ, docs | sin ubicar | Open an issue on [GitHub](https://github.com/Sebas200702/anidev-v2/issues) or write to [contact@anidev.app](mailto:contact@anidev.app). Say what page you were on and what you expected; screenshots help. | Abre un issue en [GitHub](https://github.com/Sebas200702/anidev-v2/issues) o escribe a [contact@anidev.app](mailto:contact@anidev.app). Indica en qué página estabas y qué esperabas; las capturas de pantalla ayudan. | — |  |  |
| Compartido y showcase | /showcase | Chapter-end card, thumbnail tray and the settings sheet (page animation, background, brightness, margin crop, night filter) over the reading surface. | Tarjeta de fin de capítulo, bandeja de miniaturas y hoja de ajustes (animación de página, fondo, brillo, recorte de márgenes, filtro nocturno) sobre la superficie de lectura. | `domains/player/showcase/manga-entries.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Your browser connects to them directly when you play theme songs and videos (AnimeThemes) or watch trailers and see their thumbnails (YouTube). They see your IP address and handle it under their own policies. | Tu navegador se conecta directamente con ellos cuando reproduces canciones y videos de openings y endings (AnimeThemes) o ves tráileres y sus miniaturas (YouTube). Ven tu dirección IP y la tratan según sus propias políticas. | `shared/content/privacy-use.ts` |  |  |
| Compartido y showcase | /showcase | Dock of an episode page: the persistent player plays the episode over the frame, the bar sits below and navigating away keeps it in the mini-player. | Base de una página de episodio: el reproductor persistente reproduce el episodio sobre el marco, la barra queda debajo y al cambiar de página sigue en el minirreproductor. | `domains/player/showcase/episode-entries.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | When you search by image, we may send that image to third-party AI services that identify the anime. Some of them may use it to improve their models. | Cuando buscas con una imagen, podemos enviarla a servicios de IA de terceros que identifican el anime. Algunos de ellos pueden usarla para mejorar sus modelos. | `shared/content/privacy-image-search.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | AniDev does not host video. Episodes come from third-party providers, and a provider can be slow, change its files or go offline. The player tries the other available sources when one fails and remembers failing sources for everyone. If an episode still does not play, try again later or [report it](/contact). | AniDev no aloja video. Los episodios vienen de proveedores externos, y un proveedor puede estar lento, cambiar sus archivos o quedar fuera de línea. El reproductor prueba las otras fuentes disponibles cuando una falla y recuerda las fuentes que fallan para todos. Si un episodio sigue sin reproducirse, inténtalo más tarde o [repórtalo](/contact). | `shared/content/faq.ts` |  |  |

## Textos sensibles (completos)

| Zona | Pantalla | Inglés | Traducción | Contexto | OK/Mal | Corrección |
|---|---|---|---|---|---|---|
| Cuenta y preferencias | user › onboarding-theme | "{name}" is removed from your themes. | "{name}" se quitará de tus temas. | `domains/user/components/onboarding-theme/delete-theme.ts` |  |  |
| Cuenta y preferencias | settings | Account | Cuenta | `domains/settings/catalog/index.ts` |  |  |
| Cuenta y preferencias | auth › auth-screen | Account access | Acceso a la cuenta | `domains/auth/components/auth-screen/auth-screen.astro` |  |  |
| Privacidad, términos, FAQ, docs | general | Account data | Datos de la cuenta | `shared/content/privacy-use-retention.ts` |  |  |
| Privacidad, términos, FAQ, docs | sin ubicar | Account data stays while your account exists. To delete your account or any of its data, write to [contact@anidev.app](mailto:contact@anidev.app) from the address of the account. Deleting an account also removes its profile, lists, progress, playlists and search history. | Los datos de la cuenta se conservan mientras la cuenta exista. Para eliminar tu cuenta o cualquiera de sus datos, escribe a [contact@anidev.app](mailto:contact@anidev.app) desde el correo de la cuenta. Al eliminar una cuenta también se eliminan su perfil, listas, progreso, playlists e historial de búsqueda. | — |  |  |
| Privacidad, términos, FAQ, docs | general | An account is optional and personal. Give accurate details and keep your password safe; you are responsible for what happens under your account. | La cuenta es opcional y personal. Proporciona datos correctos y protege tu contraseña; eres responsable de lo que ocurra en tu cuenta. | `shared/content/terms-rules.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | An account is optional. Keep your password safe and your content respectful; you can ask to delete it any time. | La cuenta es opcional. Protege tu contraseña y mantén tu contenido respetuoso; puedes pedir que se elimine en cualquier momento. | `shared/content/terms.ts` |  |  |
| Privacidad, términos, FAQ, docs | sin ubicar | AniDev is made by volunteers, so replies are not instant. Bugs and ideas are best opened as a public [GitHub issue](https://github.com/Sebas200702/anidev-v2/issues) so they can be tracked and answered once; anything private, like an account or data request, goes by email. | AniDev lo hacen voluntarios, así que las respuestas no son inmediatas. Lo mejor es abrir los errores e ideas como un [issue público en GitHub](https://github.com/Sebas200702/anidev-v2/issues) para darles seguimiento y responderlos una sola vez; todo lo privado, como una solicitud sobre tu cuenta o tus datos, va por correo. | — |  |  |
| Privacidad, términos, FAQ, docs | general | AniParty rooms let signed-in users watch together: playback and the queue stay synchronized for everyone in the room. See [About](/about) for a look. A room can be public, invite-only (by code) or protected by a password. | Las salas de AniParty permiten que usuarios con sesión iniciada vean juntos: la reproducción y la cola se mantienen sincronizadas para todos en la sala. Mira [Acerca de](/about) para conocerlas. Una sala puede ser pública, solo por invitación (con código) o estar protegida con contraseña. | `shared/content/faq.ts` |  |  |
| AniParty | party › RoomRules | Applies right away. People you set up one by one keep their own permissions. Roles, removing people and closing the room stay with the host. | Se aplica al instante. Quienes configuraste uno por uno conservan sus permisos. Los roles, sacar gente y cerrar la sala quedan para el anfitrión. | `domains/party/components/RoomRules/RoomRules.tsx` |  |  |
| Cuenta y preferencias | auth › auth-form | Confirm password | Confirmar contraseña | `domains/auth/components/auth-form/auth-form.astro` |  |  |
| Cuenta y preferencias | /es/onboarding/verify-email | Confirm the email of your AniDev account. | Confirma el correo de tu cuenta de AniDev. | `pages/onboarding/verify-email.astro` |  |  |
| Reproductor | player | Could not delete the playlist | No se pudo eliminar la playlist | `domains/player/services/queue-playlist/feedback.ts` |  |  |
| Acciones | sin ubicar | Could not remove {title} | No se pudo quitar {title} | — |  |  |
| Cuenta y preferencias | settings › security-panel | Could not sign out | No se pudo cerrar la sesión | `domains/settings/components/security-panel/actions.ts` |  |  |
| AniParty | party › create-room | Create account | Crear cuenta | `domains/party/components/create-room/sign-in-first.astro` |  |  |
| Cuenta y preferencias | /es/register | Create account - AniDev | Crear cuenta - AniDev | `pages/register.astro` |  |  |
| Cuenta y preferencias | /es/register | Create an AniDev account to track anime, read manga and save your music. | Crea una cuenta de AniDev para seguir anime, leer manga y guardar tu música. | `pages/register.astro` |  |  |
| Cuenta y preferencias | auth › auth-form | Creating account | Creando cuenta | `domains/auth/components/auth-form/constants.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | Current password | Contraseña actual | `domains/settings/components/security-panel/password-form.astro` |  |  |
| Cuenta y preferencias | user › onboarding-theme | Delete | Eliminar | `domains/user/components/onboarding-theme/delete-theme.ts` |  |  |
| Cuenta y preferencias | user › onboarding-theme | Delete theme | Eliminar tema | `domains/user/components/onboarding-theme/theme-editor.astro` |  |  |
| Cuenta y preferencias | user › onboarding-theme | Delete theme? | ¿Eliminar el tema? | `domains/user/components/onboarding-theme/delete-theme.ts` |  |  |
| Compartido y showcase | design-system | Deletes or resets something. | Elimina o restablece algo. | `shared/components/design-system/sections/ds-buttons.astro` |  |  |
| Noticias | news › review-bar | Discard | Descartar | `domains/news/components/review-bar/review-bar.astro` |  |  |
| Noticias | news › review-screen | Discarded | Descartada | `domains/news/components/review-screen/done.ts` |  |  |
| Noticias | news › review-notice | Discarded. | Descartada. | `domains/news/components/review-notice/review-notice.astro` |  |  |
| AniParty | party › party-faq | Do I need an account? | ¿Necesito una cuenta? | `domains/party/components/party-faq/party-faq.astro` |  |  |
| Privacidad, términos, FAQ, docs | general | Email, name and sign-in credentials (the password is stored as a hash; with Google, the provider tokens) | Correo, nombre y credenciales de inicio de sesión (la contraseña se guarda como hash; con Google, los tokens del proveedor) | `shared/content/privacy-collect-services.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | Enter a new password. | Escribe una contraseña nueva. | `domains/settings/components/security-panel/password.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | Enter your current password. | Escribe tu contraseña actual. | `domains/settings/components/security-panel/password.ts` |  |  |
| Cuenta y preferencias | auth › auth-form | Enter your password. | Escribe tu contraseña. | `domains/auth/components/auth-form/constants.ts` |  |  |
| Búsqueda y bienvenida | search › welcome | Five statuses for your anime, with a free account. | Cinco estados para tu anime, con una cuenta gratuita. | `domains/search/components/welcome/lists.astro` |  |  |
| AniParty | party › party-ticket | Free account to go in | Cuenta gratis para entrar | `domains/party/components/party-ticket/ticket-face.astro` |  |  |
| Privacidad, términos, FAQ, docs | general | General questions, account or data requests and anything private. | Preguntas generales, solicitudes sobre tu cuenta o tus datos y cualquier asunto privado. | `shared/content/contact.ts` |  |  |
| Compartido y showcase | text-field | Hide password | Ocultar contraseña | `shared/components/text-field/script.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | How do I delete my account or my data? | ¿Cómo elimino mi cuenta o mis datos? | `shared/content/faq.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | How long data is kept and how to remove it | Cuánto tiempo se conservan los datos y cómo eliminarlos | `shared/content/privacy-use-retention.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | How to remove it | Cómo eliminarlos | `shared/content/privacy-use-retention.ts` |  |  |
| Privacidad, términos, FAQ, docs | sin ubicar | If you own rights to something linked from AniDev and want it removed, write to [contact@anidev.app](mailto:contact@anidev.app) with the page and what you want removed. | Si tienes derechos sobre algo enlazado desde AniDev y quieres que se retire, escribe a [contact@anidev.app](mailto:contact@anidev.app) indicando la página y lo que quieres que se retire. | — |  |  |
| Cuenta y preferencias | sin ubicar | If you use this password elsewhere, you should change it. | Si usas esta contraseña en otro sitio, deberías cambiarla. | — |  |  |
| Cuenta y preferencias | auth › auth-form | Invalid email or password. Try again. | Correo o contraseña incorrectos. Vuelve a intentarlo. | `domains/auth/components/auth-form/helpers.ts` |  |  |
| AniParty | party › room-door | It takes an account to go in. It is free, and you come right back to this room. | Se necesita una cuenta para entrar. Es gratis y vuelves a esta sala enseguida. | `domains/party/components/room-door/room-door.astro` |  |  |
| Acciones | user › add-to-list | Its status, score, favorite mark and episode count are removed. | Se borran su estado, puntuación, favorito y episodios vistos. | `domains/user/components/add-to-list/script.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Keep your profile images and names lawful and respectful. We may remove content or close an account that abuses the service or other people. | Tus imágenes y nombres de perfil deben ser legales y respetuosos. Podemos eliminar contenido o cerrar una cuenta que abuse del servicio o de otras personas. | `shared/content/terms-rules.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Keeping and deleting data | Conservación y eliminación de datos | `shared/content/privacy-use-retention.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Kept in the search index once verified; discarded if rejected. | Se conservan en el índice de búsqueda una vez verificadas; se descartan si se rechazan. | `shared/content/privacy-use-retention.ts` |  |  |
| Cuenta y preferencias | settings › privacy-panel | Kept in your account | Guardado en tu cuenta | `domains/settings/components/privacy-panel/privacy-panel.astro` |  |  |
| AniParty | party › how-it-works | Name it and choose who finds it: public, invite or password. | Ponle nombre y elige quién la encuentra: pública, por invitación o con contraseña. | `domains/party/components/how-it-works/how-it-works.astro` |  |  |
| Cuenta y preferencias | settings › setting-row | Needs an account | Requiere una cuenta | `domains/settings/components/setting-row/setting-row.astro` |  |  |
| AniParty | party › invite-friends | Needs this code and the password | Pide este código y la contraseña | `domains/party/components/invite-friends/invite-card.astro` |  |  |
| Privacidad, términos, FAQ, docs | design-system | Never put a password or any other secret in an email or a public issue. | Nunca pongas una contraseña ni ningún otro secreto en un correo o en un issue público. | `shared/components/design-system/sections/ds-colors.astro` |  |  |
| Cuenta y preferencias | settings › security-panel | New password | Contraseña nueva | `domains/settings/components/security-panel/password-form.astro` |  |  |
| Privacidad, términos, FAQ, docs | about | No account needed | No necesitas cuenta | `shared/components/about/constants.ts` |  |  |
| Privacidad, términos, FAQ, docs | api-docs | No key. No account. | Sin clave. Sin cuenta. | `shared/components/api-docs/docs-header.astro` |  |  |
| Privacidad, términos, FAQ, docs | general | No. You can browse the catalog and watch without one, and the player keeps your position in your own browser. An account adds lists, playlists, AniParty rooms and progress that follows you across devices. You can sign up with email and password or with Google. | No. Puedes explorar el catálogo y ver sin una, y el reproductor guarda tu posición en tu propio navegador. Una cuenta añade listas, playlists, salas de AniParty y un progreso que te sigue entre dispositivos. Puedes registrarte con correo y contraseña o con Google. | `shared/content/faq.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Only what the features you use need: your account and profile, your lists and progress, your recent searches and any avatar or banner you upload. The [Privacy page](/privacy) lists everything. | Solo lo que necesitan las funciones que usas: tu cuenta y perfil, tus listas y progreso, tus búsquedas recientes y el avatar o banner que subas. La [página de privacidad](/privacy) detalla todo. | `shared/content/faq.ts` |  |  |
| AniParty | party › party-ticket | Opening a room needs a free account. So does going in. | Para abrir una sala necesitas una cuenta gratis. Para entrar, también. | `domains/party/components/party-ticket/party-ticket.astro` |  |  |
| AniParty | auth › auth-form | Password | Contraseña | `domains/auth/components/auth-form/auth-form.astro` |  |  |
| Cuenta y preferencias | settings › security-panel | Password saved | Contraseña guardada | `domains/settings/components/security-panel/password.ts` |  |  |
| AniParty | party › room-door | Password · you need this code and the password | Con contraseña · necesitas este código y la contraseña | `domains/party/components/room-door/access.ts` |  |  |
| Reproductor | player | Playlist deleted | Playlist eliminada | `domains/player/services/queue-playlist/feedback.ts` |  |  |
| Privacidad, términos, FAQ, docs | settings | Privacy | Privacidad | `domains/settings/catalog/pages/site.ts` |  |  |
| Privacidad, términos, FAQ, docs | /es/privacy | Privacy policy | Política de privacidad | `pages/privacy.astro` |  |  |
| Privacidad, términos, FAQ, docs | /es/privacy | Privacy policy - AniDev | Política de privacidad - AniDev | `pages/privacy.astro` |  |  |
| Compartido y showcase | design-system | Privacy: the safe | Privacidad: la caja fuerte | `shared/components/design-system/sections/ds-pixel.astro` |  |  |
| Privacidad, términos, FAQ, docs | api-docs | Public and read-only. No key, no account. Provided as is, without an uptime guarantee; cache what you fetch and stay inside the rate limit. | Pública y de solo lectura. Sin clave ni cuenta. Se ofrece tal cual, sin garantía de disponibilidad; guarda en caché lo que consultes y respeta el límite de solicitudes. | `shared/components/api-docs/docs-intro.astro` |  |  |
| Búsqueda y bienvenida | search › welcome | Public, invite only or password rooms. Free account needed. | Salas públicas, solo con invitación o con contraseña. Requiere cuenta gratuita. | `domains/search/components/welcome/party.astro` |  |  |
| Acciones | party › role-guide | Remove | Quitar | `domains/party/components/role-guide/role-guide.astro` |  |  |
| Noticias | news | Remove a contact | Quita un contacto | `domains/news/utils/review-doubts/util.ts` |  |  |
| Búsqueda y bienvenida | search › search-image-fact | Remove a filter or two to see every match for this image. | Quita uno o dos filtros para ver todas las coincidencias de esta imagen. | `domains/search/components/search-image-fact/view.ts` |  |  |
| Búsqueda y bienvenida | search › search-empty | Remove a filter or two, or widen the search to every catalog. | Quita uno o dos filtros, o amplía la búsqueda a todos los catálogos. | `domains/search/components/search-empty/view.ts` |  |  |
| Búsqueda y bienvenida | search › search-chips | Remove filter {label} | Quitar filtro {label} | `domains/search/components/search-chips/search-chips.astro` |  |  |
| Música y personas | people › credit-filter-bar | Remove filter: {filter} | Quitar filtro: {filter} | `domains/people/components/credit-filter-bar/credit-filter-bar.astro` |  |  |
| AniParty | party › PeopleTab | Remove from room | Sacar de la sala | `domains/party/components/PeopleTab/PersonPanel.tsx` |  |  |
| Compartido y showcase | continue-card | Remove from the list | Quitar de la lista | `shared/components/continue-card/continue-card.astro` |  |  |
| AniParty | party | Remove from the queue | Quitar de la cola | `domains/party/utils/permission-copy.ts` |  |  |
| AniParty | party › PeopleTab | Remove from the room | Sacar de la sala | `domains/party/components/PeopleTab/PersonControls.tsx` |  |  |
| Acciones | user › add-to-list | Remove from your list? | ¿Quitar de tu lista? | `domains/user/components/add-to-list/script.ts` |  |  |
| Búsqueda y bienvenida | search › search-filters | Remove {label} | Quitar {label} | `domains/search/components/search-filters/filter-group.astro` |  |  |
| AniParty | party | Remove {name} for good? | ¿Sacar a {name} definitivamente? | `domains/party/session/manage-ask.ts` |  |  |
| AniParty | party › PeopleTab | Remove {name} from the room | Sacar a {name} de la sala | `domains/party/components/PeopleTab/PersonControls.tsx` |  |  |
| Cuenta y preferencias | user › onboarding-favorites | Remove {title} | Quitar {title} | `domains/user/components/onboarding-favorites/favorites-tray.astro` |  |  |
| Reproductor | player › QueueColumn | Remove {title} from queue | Quitar {title} de la cola | `domains/player/components/QueueColumn/QueueRowActions.tsx` |  |  |
| Búsqueda y bienvenida | search › continue-shelf | Remove {title} from the list | Quitar {title} de la lista | `domains/search/components/continue-shelf/render.ts` |  |  |
| Acciones | search › continue-shelf | Remove {title} from the list? | ¿Quitar {title} de la lista? | `domains/search/components/continue-shelf/removal.ts` |  |  |
| AniParty | party | Removed from the queue | Quitado de la cola | `domains/party/session/room-removal.ts` |  |  |
| Acciones | user › add-to-list | Removed from your list | Quitado de tu lista | `domains/user/components/add-to-list/actions.ts` |  |  |
| Acciones | user › add-to-list | Removed from your list. | Quitado de tu lista. | `domains/user/components/add-to-list/constants.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Removed with your account. | Se eliminan junto con tu cuenta. | `shared/content/privacy-use-retention.ts` |  |  |
| Reproductor | player › SettingsAside | Removes film grain. Too much erases texture. | Quita el grano. En exceso borra la textura. | `domains/player/components/SettingsAside/views/enhance-strengths.ts` |  |  |
| Reproductor | player › MangaReader | Removes the white border from each page | Quita el borde blanco de cada página | `domains/player/components/MangaReader/SettingsDisplayGroups.tsx` |  |  |
| AniParty | party › create-room | Rooms are for people with an account, so everyone knows who is in. It is free, and you come right back here. | Las salas son para personas con cuenta, así todos saben quién está. Es gratis y vuelves aquí enseguida. | `domains/party/components/create-room/sign-in-first.astro` |  |  |
| Cuenta y preferencias | settings › security-panel | Save password | Guardar contraseña | `domains/settings/components/security-panel/password-form.astro` |  |  |
| Manga y calendario | anime › calendar-cta | Saved as plan to watch. No account needed. | Se guarda como pendiente. No necesitas cuenta. | `domains/anime/components/calendar-cta/calendar-cta.astro` |  |  |
| Compartido y showcase | text-field | Show password | Mostrar contraseña | `shared/components/text-field/script.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | Sign out | Cerrar sesión | `domains/settings/components/security-panel/actions.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | Sign out and in again to set a password. | Cierra sesión y vuelve a entrar para crear una contraseña. | `domains/settings/components/security-panel/password.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | Sign out everywhere else | Cerrar las demás sesiones | `domains/settings/components/security-panel/security-panel.astro` |  |  |
| Cuenta y preferencias | settings › security-panel | Sign out everywhere else? | ¿Cerrar las demás sesiones? | `domains/settings/components/security-panel/actions.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | Sign out of this device? | ¿Cerrar la sesión de este dispositivo? | `domains/settings/components/security-panel/actions.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | Signed out of that device | Se cerró la sesión de ese dispositivo | `domains/settings/components/security-panel/actions.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | Signed out of the other devices | Se cerraron las demás sesiones | `domains/settings/components/security-panel/actions.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Technical error reports go to a self-hosted tracker we operate when it is enabled; credentials are removed from them. | Cuando está activado, los informes técnicos de errores van a un sistema de seguimiento autoalojado que operamos; se eliminan de ellos las credenciales. | `shared/content/privacy-use.ts` |  |  |
| Cuenta y preferencias | auth › auth-form | That account did not share an email. Add one to it, or use another way to sign in. | Esa cuenta no compartió un correo. Agrégale uno o usa otra forma de iniciar sesión. | `domains/auth/components/auth-form/constants.ts` |  |  |
| AniParty | party › room-door | That is not the password. Ask whoever invited you. | Esa no es la contraseña. Pídesela a quien te invitó. | `domains/party/components/room-door/script.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | That is not your password. | Esa no es tu contraseña. | `domains/settings/components/security-panel/password.ts` |  |  |
| Privacidad, términos, FAQ, docs | /es/404 | The link may be broken or the anime may have been removed. | Puede que el enlace esté roto o que el anime se haya eliminado. | `pages/404.astro` |  |  |
| Cuenta y preferencias | user › onboarding-theme | Theme deleted | Tema eliminado | `domains/user/components/onboarding-theme/delete-theme.ts` |  |  |
| AniParty | party › create-room | They need the code and a password. | Necesitan el código y una contraseña. | `domains/party/components/create-room/access-options.astro` |  |  |
| Cuenta y preferencias | auth › auth-form | This email already has an account. Sign in the way you did before. | Este correo ya tiene una cuenta. Inicia sesión como lo hiciste antes. | `domains/auth/components/auth-form/constants.ts` |  |  |
| Cuenta y preferencias | sin ubicar | This is a commonly used password. | Es una contraseña común. | — |  |  |
| Cuenta y preferencias | sin ubicar | This is a frequently used password. | Es una contraseña muy usada. | — |  |  |
| Cuenta y preferencias | sin ubicar | This is a heavily used password. | Es una contraseña usadísima. | — |  |  |
| Cuenta y preferencias | sin ubicar | This is similar to a commonly used password. | Se parece a una contraseña común. | — |  |  |
| Cuenta y preferencias | settings › settings-page | This page appears with your account. | Esta página aparece con tu cuenta. | `domains/settings/components/settings-page/settings-page.astro` |  |  |
| Cuenta y preferencias | auth › auth-form | This password appeared in a data breach of another site. Choose a different one. | Esta contraseña apareció en una filtración de datos de otro sitio. Elige otra. | `domains/auth/components/auth-form/constants.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | This password is easy to guess. | Esta contraseña es fácil de adivinar. | `domains/settings/components/security-panel/password.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | This password was leaked from another site. Choose a different one. | Esta contraseña se filtró de otro sitio. Elige otra. | `domains/settings/components/security-panel/password.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | To create your account and sign you in. | Para crear tu cuenta e iniciar tu sesión. | `shared/content/privacy-collect-services.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | To remove data kept in your browser (player settings, queue, local positions, cookies), clear the site data in your browser settings. | Para eliminar los datos guardados en tu navegador (configuración del reproductor, cola, posiciones locales, cookies), borra los datos del sitio en la configuración de tu navegador. | `shared/content/privacy-use-retention.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | To request your data or its removal, write from the email address of your account. | Para pedir tus datos o su eliminación, escribe desde el correo de tu cuenta. | `shared/content/contact.ts` |  |  |
| Privacidad, términos, FAQ, docs | /es/about | Track what you watch and read with a free account, or import a public MyAnimeList or AniList list. | Lleva el registro de lo que ves y lees con una cuenta gratuita, o importa una lista pública de MyAnimeList o AniList. | `pages/about.astro` |  |  |
| Privacidad, términos, FAQ, docs | general | Turn off Help improve image search in Settings → Privacy. | Desactiva Ayudar a mejorar la búsqueda por imagen en Preferencias → Privacidad. | `shared/content/privacy-use-retention.ts` |  |  |
| Noticias | news › review-bar | Unpublish | Despublicar | `domains/news/components/review-bar/review-bar.astro` |  |  |
| Noticias | news › review-screen | Unpublished | Despublicada | `domains/news/components/review-screen/done.ts` |  |  |
| Búsqueda y bienvenida | search › welcome | Watching needs no account. | Para ver no necesitas cuenta. | `domains/search/components/welcome/closing.astro` |  |  |
| Cuenta y preferencias | auth › auth-form | We could not create the account. If you have used AniDev before, sign in instead. | No pudimos crear la cuenta. Si ya usaste AniDev, inicia sesión. | `domains/auth/components/auth-form/helpers.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | We could not save your password. Try again in a moment. | No pudimos guardar tu contraseña. Vuelve a intentarlo en un momento. | `domains/settings/components/security-panel/password.ts` |  |  |
| Privacidad, términos, FAQ, docs | /es/privacy | What AniDev stores, why, who else is involved and how to delete your data. | Qué guarda AniDev, por qué, quién más interviene y cómo eliminar tus datos. | `pages/privacy.astro` |  |  |
| Privacidad, términos, FAQ, docs | general | What an account stores | Qué guarda una cuenta | `shared/content/privacy-collect.ts` |  |  |
| Cuenta y preferencias | settings › privacy-panel | Where you stopped in each chapter is removed from this browser. Progress saved in your account stays. | Se borrará de este navegador dónde quedaste en cada capítulo. El progreso guardado en tu cuenta se queda. | `domains/settings/components/privacy-panel/script.ts` |  |  |
| Cuenta y preferencias | settings › privacy-panel | Where you stopped in each chapter is removed from this browser. This cannot be undone. | Se borrará de este navegador dónde quedaste en cada capítulo. No se puede deshacer. | `domains/settings/components/privacy-panel/script.ts` |  |  |
| Cuenta y preferencias | settings › privacy-panel | Where you stopped in every episode is removed from this browser. This cannot be undone. | Se borrará de este navegador dónde quedaste en cada episodio. No se puede deshacer. | `domains/settings/components/privacy-panel/script.ts` |  |  |
| Cuenta y preferencias | settings › privacy-panel | Where you stopped in every episode is removed from this device and your account. This cannot be undone. | Se borrará de este dispositivo y de tu cuenta dónde quedaste en cada episodio. No se puede deshacer. | `domains/settings/components/privacy-panel/script.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | While you watch an episode, your browser computes perceptual fingerprints (short numeric hashes) of a few video frames per second and sends them to AniDev together with the episode and the timestamps, so image search can learn which scene is where. We send no images and no account data; your IP address is only used hashed, to apply abuse limits. Fingerprints accepted after verification are kept as part of the search index; rejected ones are discarded. It is on by default and works with or without an account. Turn it off any time with **Help improve image search** in Settings → Privacy. | Mientras ves un episodio, tu navegador calcula huellas perceptuales (hashes numéricos cortos) de unos pocos fotogramas de video por segundo y las envía a AniDev junto con el episodio y las marcas de tiempo, para que la búsqueda por imagen aprenda dónde está cada escena. No enviamos imágenes ni datos de la cuenta; tu dirección IP solo se usa convertida en hash, para aplicar límites contra abusos. Las huellas aceptadas tras la verificación se conservan como parte del índice de búsqueda; las rechazadas se descartan. Está activado de forma predeterminada y funciona con o sin cuenta. Puedes desactivarlo en cualquier momento con **Ayudar a mejorar la búsqueda por imagen** en Preferencias → Privacidad. | `shared/content/privacy-image-search.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | While your account exists. | Mientras exista tu cuenta. | `shared/content/privacy-use-retention.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | With an account | Con una cuenta | `shared/content/privacy-collect-services.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | With an account we store what its features need: your profile, lists, progress, recent searches and uploaded images. | Con una cuenta guardamos lo que sus funciones necesitan: tu perfil, listas, progreso, búsquedas recientes e imágenes subidas. | `shared/content/privacy-collect.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | Without an account | Sin una cuenta | `shared/content/privacy-collect-services.ts` |  |  |
| Privacidad, términos, FAQ, docs | sin ubicar | Write to [contact@anidev.app](mailto:contact@anidev.app) from the address of the account. | Escribe a [contact@anidev.app](mailto:contact@anidev.app) desde el correo de la cuenta. | — |  |  |
| Privacidad, términos, FAQ, docs | sin ubicar | Write to [contact@anidev.app](mailto:contact@anidev.app) from the address of your account and we will remove it. Your search history is capped at your 50 most recent searches. | Escribe a [contact@anidev.app](mailto:contact@anidev.app) desde el correo de tu cuenta y la eliminaremos. Tu historial de búsqueda se limita a tus 50 búsquedas más recientes. | — |  |  |
| Privacidad, términos, FAQ, docs | general | Yes, if you have an account. The list import reads a **public** MyAnimeList or AniList list by username and adds the matching anime to your list (up to the 5000 most recently updated entries). Re-importing is safe: it updates entries instead of duplicating them, and your favorites are never touched. A private list cannot be imported. | Sí, si tienes una cuenta. La importación lee una lista **pública** de MyAnimeList o AniList por nombre de usuario y añade a tu lista los anime que coincidan (hasta las 5000 entradas actualizadas más recientemente). Volver a importar es seguro: actualiza las entradas en lugar de duplicarlas y nunca toca tus favoritos. Una lista privada no se puede importar. | `shared/content/faq.ts` |  |  |
| AniParty | party › party-faq | Yes. An invite room is reached by its code only, and a password room asks for the password as well. Public rooms are listed here. | Sí. A una sala por invitación se llega solo con su código, y una con contraseña además la pide. Las salas públicas aparecen aquí. | `domains/party/components/party-faq/party-faq.astro` |  |  |
| AniParty | party › party-faq | Yes. Rooms are for people with an account, so everyone knows who is in. It is free, and you come back to the room after creating it. | Sí. Las salas son para personas con cuenta, así todos saben quién está. Es gratis y vuelves a la sala después de crearla. | `domains/party/components/party-faq/party-faq.astro` |  |  |
| Privacidad, términos, FAQ, docs | general | Yes. Without an account it stays in your browser (local storage). With an account it is also saved to our database so you can resume on another device. | Sí. Sin cuenta se queda en tu navegador (almacenamiento local). Con cuenta también se guarda en nuestra base de datos para que puedas continuar en otro dispositivo. | `shared/content/faq.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | You can ask to delete your account at any time by writing to the address on the [contact page](/contact). See the [privacy policy](/privacy) for what is removed. | Puedes pedir que se elimine tu cuenta en cualquier momento escribiendo a la dirección de la [página de contacto](/contact). Consulta la [política de privacidad](/privacy) para saber qué se elimina. | `shared/content/terms-rules.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | You can browse and watch without an account. | Puedes explorar y ver sin una cuenta. | `shared/content/privacy-collect.ts` |  |  |
| Cuenta y preferencias | user › onboarding-favorites | You can pick up to {count} of each. Remove one first. | Puedes elegir hasta {count} de cada uno. Quita uno primero. | `domains/user/components/onboarding-favorites/script.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | You can use AniDev without an account, block cookies (you will not be able to sign in), and ask for a copy, correction or deletion of your data by email. The preference fields on your profile are optional. | Puedes usar AniDev sin una cuenta, bloquear las cookies (no podrás iniciar sesión) y pedir por correo una copia, corrección o eliminación de tus datos. Los campos de preferencias de tu perfil son opcionales. | `shared/content/privacy-use-retention.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | You sign in with a linked account | Inicias sesión con una cuenta vinculada | `domains/settings/components/security-panel/password-form.astro` |  |  |
| Cuenta y preferencias | settings | Your account did not get the change | El cambio no llegó a tu cuenta | `domains/settings/utils/account-sync/util.ts` |  |  |
| Cuenta y preferencias | settings › profile-panel | Your own photos, birthday and gender need an account. | Para tus propias fotos, fecha de nacimiento y género necesitas una cuenta. | `domains/settings/components/profile-panel/profile-panel.astro` |  |  |
| Cuenta y preferencias | auth › auth-form | Your password | Tu contraseña | `domains/auth/components/auth-form/auth-form.astro` |  |  |
| Cuenta y preferencias | sin ubicar | Your password was exposed by a data breach on the Internet. | Tu contraseña quedó expuesta en una filtración de datos en internet. | — |  |  |
| Cuenta y preferencias | settings › privacy-panel | Your recent searches are removed from your account. This cannot be undone. | Se borrarán de tu cuenta tus búsquedas recientes. No se puede deshacer. | `domains/settings/components/privacy-panel/script.ts` |  |  |
| Noticias | news › review-screen | Your unsaved changes will be lost. | Se perderán tus cambios sin guardar. | `domains/news/components/review-screen/actions.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | [Privacy policy](https://policies.google.com/privacy) | [Política de privacidad](https://policies.google.com/privacy) | `shared/content/privacy-use.ts` |  |  |
| Privacidad, términos, FAQ, docs | general | [Privacy policy](https://www.cloudflare.com/privacypolicy/) | [Política de privacidad](https://www.cloudflare.com/privacypolicy/) | `shared/content/privacy-use.ts` |  |  |
| AniParty | party | lost the connection | perdió la conexión | `domains/party/session/describe.ts` |  |  |
| Compartido y showcase | settings | privacy | privacidad | `domains/settings/catalog/pages/site.ts` |  |  |
| Compartido y showcase | news › review-screen | removed | quitado | `domains/news/components/review-screen/done.ts` |  |  |
| AniParty | party | was removed | quedó fuera de la sala | `domains/party/session/describe.ts` |  |  |
| Cuenta y preferencias | settings › security-panel | your account | tu cuenta | `domains/settings/components/security-panel/link-result.ts` |  |  |
| AniParty | party | {count} permission of their own will be lost. | Se perderá {count} permiso propio. | `domains/party/session/manage-ask.ts` |  |  |
| AniParty | party | {count} permissions of their own will be lost. | Se perderán {count} permisos propios. | `domains/party/session/manage-ask.ts` |  |  |
| Cuenta y preferencias | settings › privacy-panel | {count} search in your account | {count} búsqueda en tu cuenta | `domains/settings/components/privacy-panel/privacy-panel.astro` |  |  |
| Cuenta y preferencias | settings › privacy-panel | {count} searches in your account | {count} búsquedas en tu cuenta | `domains/settings/components/privacy-panel/privacy-panel.astro` |  |  |
| AniParty | party | {name} was removed | {name} quedó fuera de la sala | `domains/party/session/manage.ts` |  |  |
| Acciones | search › continue-shelf | {title} removed from the list | {title} quitado de la lista | `domains/search/components/continue-shelf/remove-title.ts` |  |  |
