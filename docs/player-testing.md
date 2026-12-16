# Guía de pruebas manuales del reproductor unificado

Rama a probar: `S-kun-2007/player-integration` (más las ramas de las tareas sueltas
cuando se integren). Esta guía sirve para probar a mano **todas** las funciones antes de
abrir PRs. Fuente de verdad de lo construido: `odd/tasks/unified-media-player.md`
(Specs S1-S10 y Log L24-L45). Donde una función no esté verificada en este equipo
(GPU real, Chromecast, PiP de documento, pantalla táctil real) la guía lo dice.

**Servidor de pruebas actual:** `http://localhost:4323`, arrancado desde el worktree de
`S-kun-2007/player-integration` (no lo detengas; HMR recoge los cambios). Los pasos de la
sección 1 son para levantar una copia propia.

## 1. Levantar la rama en local

### 1.1 Variables de entorno

La app lee `.env` en la raíz del worktree (está en `.gitignore`; un worktree nuevo **no**
lo trae). Cópialo del checkout principal:

```bash
cp ../anidev-v2/.env .env          # o crea uno desde .env.local.example
```

Valores locales que importan (los mismos de `docker-compose.yml`):

| Variable                                           | Valor local                                                                                           |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                     | `postgres://anidev:anidev@localhost:5432/anidev`                                                      |
| `REDIS_URL`                                        | `redis://localhost:6379`                                                                              |
| `APP_BASE_URL`                                     | `http://localhost:4321`                                                                               |
| `PROVIDER_SERVICE_URL` / `PROVIDER_SERVICE_SECRET` | scraper local (`http://127.0.0.1:8098`), necesario para fuentes de episodios y de música bajo demanda |

> Si `DATABASE_URL` apunta a tu base `anidev` (clon de producción + reconcile), la
> rama escribe en ella solo lo que ya escribía la app (progreso, plays, sesiones). Para
> pruebas destructivas usa una base desechable (sección 1.4).

### 1.2 Servicios

```bash
docker compose up -d          # postgres 16, dragonfly, rustrak (y minio con --profile storage)
docker ps                     # postgres y dragonfly deben salir "healthy"
```

El scraper local (puerto 8098) ejecuta `anime-scraper-v2` en `main`; resuelve fuentes de
episodios y de música, y también los capítulos de manga bajo demanda (MAL 126287 → 147
capítulos). `toko-api` (8099) es un contenedor aparte. Si están caídos, los episodios se
quedan en "Cargando…".

### 1.3 Migraciones (y por qué `bun run db:migrate` salía con código 1 sin decir nada)

```bash
bun install --frozen-lockfile
bun run db:migrate
```

**Causa encontrada.** `drizzle-kit migrate` imprime solo el spinner `[⣷] applying
migrations...` y sale con código 1 **sin mostrar el error** cuando no consigue
conectar: contraseña mala, base inexistente, puerto equivocado o Postgres sin arrancar.
Si falta `DATABASE_URL` (worktree nuevo sin `.env`) sí avisa (`url: ''`). Lo comprobé
contra el Postgres local con estos casos: credenciales erróneas, puerto cerrado y base
inexistente dan exactamente `exited with code 1` sin más texto; con una base existente y
credenciales correctas termina con `migrations applied successfully` (exit 0).

Diagnóstico en 10 segundos:

```bash
docker exec anidev-v2-postgres-1 psql -U anidev -d postgres -c "\l"        # ¿existe la base?
docker exec anidev-v2-postgres-1 psql "postgres://anidev:anidev@localhost:5432/anidev" -c "select 1"
echo $DATABASE_URL                                                         # ¿vacía? ¿otra base?
```

Otras causas que hacen fallar workers recién creados: la base nueva no estaba creada
(`create database ...`), o el `.env` apunta al host `postgres`/`dragonfly` (nombres de la
red de Docker) en vez de `localhost`.

**Qué debe tener tu base.** Las tablas de manga `manga_chapter` y `manga_chapter_source`
las crea la migración **0028** (`drizzle/0028_easy_storm.sql`). Comprobación:

```bash
docker exec anidev-v2-postgres-1 psql -U anidev -d anidev -c "\dt manga_chapter*"
docker exec anidev-v2-postgres-1 psql -U anidev -d anidev -At -c "select count(*) from drizzle.__drizzle_migrations"   # 29+ (0000-0028)
```

En tu base `anidev` ya existen (0 filas). Si en otra base faltan, `bun run db:migrate`
las crea.

**Alternativa con `psql`** (solo para una base desechable y vacía; no mezcles con
`db:migrate` después, porque no rellena `drizzle.__drizzle_migrations` y el siguiente
`db:migrate` intentaría repetirlas todas):

```bash
docker exec anidev-v2-postgres-1 psql -U anidev -d postgres -c "create database anidev_prueba"
for f in drizzle/*.sql; do
  docker exec -i anidev-v2-postgres-1 psql -U anidev -d anidev_prueba -v ON_ERROR_STOP=1 < "$f" || break
done
```

(`--> statement-breakpoint` es un comentario SQL válido, `psql` lo ignora.)

### 1.4 Base desechable con datos mínimos (opcional)

```bash
DATABASE_URL=postgres://anidev:anidev@localhost:5432/anidev_prueba bun run db:seed:e2e
```

Crea 4 animes, 3 episodios, 1 tema, 1 manga y 1 productora (ids `99900000x`). Sirve para
la parte visual; para reproducir de verdad usa tu base `anidev` (sección 2).

### 1.5 Arrancar

```bash
bun run dev          # http://localhost:4321 (usa --port 4400 si el 4321 está ocupado)
```

La primera carga tarda (Vite optimiza dependencias). Para probar como producción:
`bun run build` y `bun run dev` no es lo mismo; el build solo se necesita para E2E
(`bun run test:e2e`, ya verde en CI).

Atajo útil: **`/showcase`** lista cada componente del reproductor con datos de ejemplo
(`/showcase?component=<slug>`): `player-dock`, `mini-player`, `audio-dock-bar`,
`queue-column`, `queue-drawer`, `mobile-bar`, `episode-dock`, `episode-dock-bar`,
`episode-overlay`, `episode-fullscreen-bar`, `subtitle-style-panel`, `timeline-preview`,
`manga-dock`, `manga-dock-bar`, `manga-reader-parts`, `lyrics-stage`, `music-tickets`,
`trailer-dock`, `trailer-dock-bar`, `trailer-fullscreen-bar`, `trailer-stage`,
`trailer-link-panel`, `cast-button`, `cast-stage`, `enhance-ticket`, `enhance-settings`,
`enhance-overlays`.

## 2. Qué datos necesita cada reproductor y cómo conseguirlos

Estado real de tu base `anidev` (consulta de solo lectura, 2026-12-12):

| Dato                 | Estado                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Animes               | 31 330; con `trailer_youtube_id`: 7 909                                                                                   |
| Episodios            | 458 906 filas; **sin tablas de fuentes**: salen de la caché de reproducción de Dragonfly (24 h)                           |
| Subtítulos guardados | 50 (anime 16498 ep 1 y anime 52991 ep 1)                                                                                  |
| Música               | 28 518 temas; 17 045 versiones; 19 822 resoluciones; portadas en `music_media`; **0 vídeos propios y 0 letras guardadas** |
| Manga                | 87 076 obras; **0 capítulos** (`manga_chapter`, `manga_chapter_source`)                                                   |

### Episodios (requiere fuentes)

- **Cómo salen las fuentes:** los episodios vienen de la caché de reproducción de
  Dragonfly de `master` (las tablas `episode_source` y `episode_subtitle` ya no existen:
  la migración 0029 las elimina). Cada fuente se identifica con una referencia compuesta
  `{episodeId}.{proveedor}.{audio}` y las URLs firmadas son `/api/stream/{ref}/...`. La
  primera vez que abres un episodio el servidor pide las fuentes al scraper y el
  reproductor consulta cada pocos segundos mientras dice "Cargando…"; después se sirven
  desde la caché y se renuevan en silencio. URL de ejemplo: `/anime/52991/episode/1`.
- Necesita el scraper en `:8098` sano. Si tras ~1 minuto sigue cargando, mira sus logs.
- Para probar modo DUB/HARDSUB hacen falta fuentes con `audio` = `dub`/`hardsub` (el
  episodio 1 de Frieren y de Shingeki tiene `dub`).
- Para probar previsualización del timeline con sprites hace falta `thumbnailsUrl` en la
  fuente (**no existe en ningún dato hoy**, L38/E10): sin él se usa el vídeo oculto.

### Música (temas con audio, vídeo y letras)

- Abre un anime con openings/endings, pestaña **Music** (`/anime/52991/sousou-no-frieren/music`)
  y pulsa el botón de un tema: el audio llega por `/media/music/{id}/audio` (usa
  `music_resolution` o pide al scraper en `/api/music/:id/sources`).
- **Vídeo:** el modo VIDEO solo se habilita si el tema tiene archivo de vídeo
  (`/media/music/{id}/video`). Tu base no guarda vídeos propios; depende de lo que
  resuelva el scraper (`POST /v1/resolve-music`). Un tema sin vídeo muestra VIDEO
  deshabilitado con motivo: eso también es un resultado válido de la prueba.
- **Letras:** `GET /api/music/:id/lyrics`. Hay 0 filas guardadas; se resuelven la primera
  vez que se piden (requiere el scraper) y quedan guardadas. Si el cut aún no está
  alineado se ve "Sincronizando letras…" y se reintenta hasta 3 veces cada 30 s.
- Para varias versiones de un tema usa uno con más de una fila en `music_version`:

```sql
select music_id, count(*) from music_version group by 1 having count(*) > 1 limit 5;
```

### Tráiler

- Anime con `trailer_youtube_id` (7 909 en tu base; Frieren: `tR8YH0G67Rk`).
  Se muestra en **Overview** (`/anime/:malId/:slug`, sección "Trailer"), y también en la
  pestaña **Media** (casilla "Trailer"). Requiere Internet (el vídeo es de YouTube).
- Si un anime no tiene trailer, la sección no aparece.
- Enlaces pegados: cualquier `youtu.be/…`, `youtube.com/watch?v=…` o `shorts/…`. Se
  pegan en el campo de enlace bajo el reproductor del tráiler del `/showcase`
  (`?component=trailer-dock`; en la página del anime la cola es el cajón, no hay
  campo de enlace).

### Manga (capítulos)

El scraper local en `:8098` resuelve los capítulos **bajo demanda** (por ejemplo, MAL
126287 devuelve 147 capítulos): no hace falta insertar filas a mano para probar el lector
real. Las opciones siguientes quedan para el caso sin scraper. Las páginas de un capítulo
se resuelven por el scraper
(`GET /api/manga/:malId/chapters/:chapterId/pages`, URLs firmadas por
`/api/manga/image/:token`, nunca se llega a un proveedor desde el navegador). Opciones:

1. **Sin scraper, lo más práctico:** probar el lector real con la API simulada, igual que
   el e2e: `bunx playwright test e2e/ui/manga-reader.spec.ts --headed` (abre
   `/showcase?component=manga-dock`, simula dos idiomas y 8 páginas SVG). Para mirarlo a
   mano, ejecuta esa spec con `--debug` y pausa tras abrir el dock.
2. **Con scraper:** inserta el capítulo y una fuente de un proveedor que el scraper
   local conozca (pregunta cuál: el nombre va en `provider` y la referencia del
   capítulo en `ref`):

```sql
insert into manga_chapter (manga_id, language, number, title)
  values (<mal_id>, 'es', 1, 'Prueba') returning id;
insert into manga_chapter_source (chapter_id, provider, ref, page_count)
  values (<id>, '<proveedor>', '<ref>', 20);
```

3. **Estado vacío:** un capítulo insertado con un proveedor que no resuelve páginas
   devuelve `pages: []` y el lector muestra "Este capítulo no está disponible por ahora"
   sobre la portada (también es parte de la prueba).

## 3. Listas de comprobación por reproductor

Convención: **[ ]** cada punto; "Esperado" va después de `→`. Navegador recomendado:
Chrome o Edge reciente. Haz cada lista a 1280 px y repite lo marcado con 📱 a 390 px
(DevTools → modo dispositivo). Los atajos solo actúan con el foco dentro del
reproductor y nunca dentro de un campo de texto.

### 3.1 Reproductor de episodios (`/anime/52991/episode/1`)

Specs S3 (L33, L36, L38).

- [ ] Abrir la página → el vídeo queda acoplado en el marco con la barra debajo (botón
      hero, tiempos, línea de tiempo con sección de apertura, tickets `SUB · ES`, `CALIDAD`,
      `MEJORA`, `VEL`); nada de insignias sobre el vídeo.
- [ ] Pulsar el botón hero / Espacio → reproduce HLS (hls.js) o mp4 según la fuente.
- [ ] Fuente que falla → pasa sola a la siguiente en el mismo segundo; solo si fallan
      todas aparece el error con "Reintentar" (la carátula queda detrás de un velo oscuro).
- [ ] Menú `CALIDAD` → Auto, alturas disponibles y "Máx"; al elegir 720p queda
      recordado (modo + altura) para el siguiente episodio.
- [ ] Menú `VEL` → 0.25×…2×; la velocidad se mantiene al cambiar de episodio.
- [ ] Botón "Omitir apertura" → aparece en la apertura, se oculta a los 5 s y vuelve al
      mover el ratón; al pulsarlo salta al final de la apertura.
- [ ] Reanudar → al volver al episodio empieza donde lo dejaste con el ticket "Desde el
      inicio" (5 s); con la preferencia "preguntar" retiene el vídeo hasta elegir.
- [ ] Menú `SUB · ES` (matriz de idioma, L38): pestañas SUB / HARDSUB / DUB; una entrada
      incompatible queda visible, deshabilitada y con motivo ("Requiere modo DUB", "Sin
      hardsub en este episodio.", "El doblaje no incluye subtítulos"). Elegir DUB y recargar
      → se mantiene (se recuerda por anime).
- [ ] Subtítulos → se dibujan con el renderizador propio sobre el vídeo, también en el
      mini y en pantalla completa.
- [ ] Ticket `Subtítulos · Estilo` (FIG. 19) → cambiar fuente, tamaño y color se ve al
      instante sobre una frase de muestra y persiste.
- [ ] Previsualización: pasar el ratón por la línea de tiempo → burbuja con tiempo,
      capítulo y miniatura (vídeo oculto si no hay sprites; ninguna con "ahorro de datos").
- [ ] Imagen en imagen (icono PiP): PiP nativo; en Chromium con Document PiP la ventana
      lleva sus subtítulos y una barra mínima (−10 s, play, +10 s, volver). _No verificado en
  navegador real por el equipo (L38)_.
- [ ] Siguiente episodio: al terminar aparece la tarjeta con cuenta atrás (8 s) y
      navega; "Reproducir ya" la adelanta; el siguiente episodio queda encolado (E14).
- [ ] Mini-player: navegar a otra página con el episodio sonando → flota en el mini sin
      cortarse; volver al episodio → se acopla de nuevo. 📱 barra móvil inferior.
- [ ] 📱 A 390 px: barra con hero 48 px, tickets `SUB · ES` y `VEL`, el resto en `⋯`.

### 3.2 MEJORA (filtros de imagen, F9)

Specs S4 (L30-L32, L36). Ticket `MEJORA` del episodio y del manga.

- [ ] Estado inicial `MEJORA · NO` (apagado por defecto).
- [ ] Menú → "Ajuste rápido": Ahorro, Equilibrado, Máxima calidad. Al activar,
      aparece el ticket resaltado (`MEJORA · ANIME4K` o FSR) y el vídeo pasa por un canvas.
- [ ] "Máxima calidad" → Anime4K Calidad (CNN real de bloc97); en un dispositivo sin
      soporte baja a FSR 1.0 y lo dice con motivo, sin nombres de APIs de GPU.
- [ ] "Ajustes de imagen ›" abre el panel (FIG. 16/17): preajuste, escalador, deblock,
      denoise, deband, nitidez, resolución de salida; cambios en vivo.
- [ ] Lectura de rendimiento: opción "mostrar tiempo por fotograma" y aviso de fotogramas
      lentos; "desactivar automáticamente" (opt-in) apaga tras tres ventanas lentas.
- [ ] Con MEJORA activa los subtítulos siguen visibles sobre el canvas.
- [ ] Al transmitir (cast / Remote Playback) los filtros se apagan solos y el panel lo
      explica; al parar vuelven.
- [ ] Vídeo de baja resolución (<1080p) → sugerencia de mejora en el menú.
- [ ] Manga: activar MEJORA mejora la página mostrada y recuerda el resultado; si falla,
      se queda con la original. _No verificado con GPU real ni con CDN sin CORS (L36)_.

### 3.3 Reproductor de música (audio, vídeo, karaoke)

Specs S5 (L24, L37). Pulsa un tema en la pestaña Music de un anime, o usa el buscador.

- [ ] Pulsar un tema → suena en el mini-player (`<audio>` único, sigue al navegar).
      Pulsar el mismo tema alterna reproducir/pausar; Shift+clic lo añade a la cola.
- [ ] Se registra un play (`POST /api/music/:id/play`) una vez por inicio (pestaña Red).
- [ ] `AUDIO | VIDEO`: cambiar de modo mantiene la posición (transferencia de 150 ms).
      Sin archivo de vídeo → VIDEO deshabilitado con motivo.
- [ ] `VERSIÓN` y `CALIDAD` (modo vídeo) → cambiar de versión recarga en la misma
      posición (`?version=2` en la petición); si falla, el reproductor no se interrumpe.
- [ ] `LETRA` (modo audio) → vista de letra: capas Original, Romaji, Español, English,
      desfase ±0.1 s, autodesplazamiento que se pausa 3 s tras desplazar a mano, clic en una
      línea salta a ese punto; letra sin sincronizar se muestra como texto plano; sin letra:
      estado vacío; error: "Reintentar".
- [ ] Pantalla completa en audio → vista karaoke (lyric-first); en vídeo, pantalla
      completa normal.
- [ ] `FUNDIDO` (0, 2, 4, 6, 8, 12 s) y `NORMALIZAR` (mide ~10 s y ajusta el volumen por
      tema). El ajuste persiste (`anidev:player:music-prefs`).
- [ ] Crossfade entre dos temas de la cola → solapamiento audible, nunca más de dos
      instancias sonando.
- [ ] En modo vídeo, el icono de cast aparece junto a los iconos tranquilos (solo con
      dispositivo disponible).
- [ ] Temporizador de sueño y bucle A-B (L43): se activan desde el menú del reproductor
      y la música se detiene o repite el tramo marcado.
- [ ] Letra en una línea en el mini-player y hoja karaoke en móvil.
- [ ] Previsualizaciones: al mantener el cursor sobre una tarjeta de canción, un tema de
      anime, una fila de la búsqueda rápida o de la cola suena un fragmento (pulsación
      larga en táctil). Se desactiva con «Vista previa al pasar el cursor» en
      Preferencias → Reproducción.

### 3.4 Tráiler

Specs S6 (L25, L26, este cambio). Página del anime, pestaña Overview.

- [ ] Overview de un anime con trailer → sección "Trailer" (misma cabecera que
      "Synopsis", kanji 予告編) con el banner del anime como fachada y la barra debajo.
- [ ] **Privacidad:** con DevTools → Red abierto y la página recién cargada **no** hay
      ninguna petición a youtube, google ni ytimg; la barra dice "Privado: sin conexión con
      YouTube hasta que pulses reproducir".
- [ ] Pulsar reproducir → recién entonces aparece `youtube-nocookie.com/embed/<id>`;
      el iframe no recibe clics (los controles son los nuestros).
- [ ] Barra: hero, tiempo, línea de tiempo lisa, `Subs · …` (deshabilitado con motivo si
      YouTube no ofrece pistas), `Vel 1×` (solo velocidades que YouTube ofrece), chip
      informativo `YouTube · 720p` (línea discontinua: no es selector, T4), `Abrir en
  YouTube`, anterior/siguiente, silencio, cola, pantalla completa (última).
- [ ] Cola → abre el cajón de la cola (la página no tiene columna de cola).
- [ ] Pantalla completa (botón o tecla del navegador) → barra compacta sobre el vídeo
      (play, silencio, tiempo, abrir en YouTube, salir); se oculta tras 3 s sin mover el
      ratón mientras reproduce y vuelve al mover.
- [ ] Pausa / final / error → el póster (artwork propio) cubre las superficies de YouTube;
      el final dice "Fin del tráiler" y ofrece "Ver otra vez" y "Siguiente en la cola"; el error dice "Este vídeo no se puede reproducir aquí" y ofrece "Abrir en YouTube".
- [ ] 📱 A 390 px: los tickets se reúnen en **Más** (subtítulos, velocidad, calidad como
      texto, Abrir en YouTube); se cierra con Escape o tocando fuera.
- [ ] Pestaña Media → clic en la casilla de tráiler lo reproduce en el reproductor
      (Shift lo encola); "Abrir en YouTube" sigue como enlace secundario.
- [ ] Cambiar de pestaña (Overview → Staff → Overview) con el tráiler sonando → pasa al
      mini y vuelve a acoplarse (la página reanuda su marco).
- [ ] **Enlace pegado** (en `/showcase?component=trailer-dock`): pegar
      `https://youtu.be/tR8YH0G67Rk?t=15` → "Empezar en 0:15"; un Short avisa del formato
      vertical; una lista solo añade el vídeo; `vimeo.com` da error. Ninguna de estas acciones
      hace peticiones a YouTube.
- [ ] Reproducir el enlace pegado → solo tras pulsar reproducir se hace una petición a
      `youtube.com/oembed` y el título y canal reales sustituyen a "Vídeo de YouTube" en la
      barra (la cola y el mini conservan el título genérico). La miniatura sale de
      `i.ytimg.com` solo después de pulsar.

### 3.5 Lector de manga

Specs S7 (L28, L29, este cambio). Capítulo: `/manga/:malId/chapter/:chapterId`, o
`/showcase?component=manga-dock`.

- [ ] Abrir un capítulo → marco alto con la página; barra con botón hero (sigue la
      dirección RTL/LTR), contador `001 / 048`, pista por secciones, tickets ES / RTL / ALTO
      / zoom / MEJORA.
- [ ] Modos de lectura: una página, doble (portada sola, páginas anchas solas),
      vertical continuo, horizontal continuo; dirección según el tipo (manga RTL,
      manhwa/manhua/webtoon vertical).
- [ ] Teclado (foco en el lector): flechas según la dirección, Espacio / Mayús+Espacio,
      `W`/`H`/`1` ajuste, `+`/`-` zoom, `T` miniaturas, `F` pantalla completa, Esc cierra.
- [ ] Zonas de toque 30/40/30 (invertidas en RTL): izquierda/derecha cambian de página,
      centro muestra u oculta la barra.
- [ ] Zoom: Ctrl+rueda, pellizco, doble toque (×2 → ×3 → restablece), arrastrar para
      mover; el ticket de zoom lo restablece. Se reinicia al pasar de página.
- [ ] Animación de página (hoja de ajustes, icono de ajustes): ninguna, deslizar,
      fundido, "Pasar página" (curl). Con "reducir movimiento" del sistema no anima.
      _Antes de este cambio la página saltaba a la esquina durante la animación_
      (corregido en esta rama, ver el Log).
- [ ] Hoja de ajustes: brillo, filtro nocturno, fondo, recorte de márgenes.
- [ ] Miniaturas (`T` o icono) → bandeja; elegir salta a esa página.
- [ ] Idioma: ticket `ES` → cambiar a otro idioma mantiene la página (cambio silencioso).
- [ ] Fin de capítulo → tarjeta con "Siguiente · Cap. N" y "Volver a empezar"; el
      siguiente navega con el dock ya activo.
- [ ] Capítulo sin páginas → "Este capítulo no está disponible por ahora" sobre la portada.
- [ ] Inmersivo (icono pantalla completa o `F`) → la capa entera pasa a pantalla
      completa, la barra aparece sobre las páginas; tocar el centro la oculta y la muestra;
      Esc sale.
- [ ] 📱 Táctil (emulación o dispositivo): toques por zonas, pellizco y doble toque
      funcionan; la barra se ve completa en inmersivo.
- [ ] Mini-player con la página actual sobre la portada; el mini pasa de página.
- Fuera de alcance hoy: archivos locales, CBZ y PDF (R2/R3).

### 3.6 Cola (queue)

Specs S2 (L27). Cola columna en páginas con dock de música/tráiler; cajón en el resto.

- [ ] Añadir dos temas (Shift+clic) → aparecen en la cola; "Vaciar" y "Limpiar" (historial).
- [ ] Reordenar arrastrando (con autodesplazamiento) y con Alt+↑/↓ (anuncia el cambio).
- [ ] Quitar, "Reproducir a continuación", aleatorio (semilla reproducible), repetir
      (ninguno / cola / uno), historial: "anterior" tras 3 s reinicia el actual.
- [ ] Deslizador de fundido visible solo cuando la cola tiene música.
- [ ] Cajón de cola: 400 px no modal; en móvil, hoja inferior.
- [ ] Cola persistida: recargar la página restaura la cola **en pausa** (nunca
      autoplay). Clave `anidev:player:queue`.
- [ ] Un ítem que falla se salta; si fallan todos en fila, se detiene.
- Pendiente (L27): "Guardar como playlist" y playlists/mixes a la cola.

### 3.7 Mini-player

- [ ] Aparece al salir de una página con dock; arrastrable (libre, con imán opcional),
      posición recordada; esquina inferior derecha redimensiona 240-560 px (16:9),
      doble clic alterna pequeño / grande.
- [ ] Botones: expandir (episodio y manga abren su página), cola, anterior/siguiente,
      cerrar (limpia la cola).
- [ ] 📱 A <768 px: barra inferior de 56 px; deslizar abajo la cierra, arriba abre la
      página; la barra del sitio sube sobre ella.
- [ ] `floatOnScroll` (por defecto apagado, sin pantalla de ajustes aún): para probarlo,
      en consola `localStorage` → `anidev:player:prefs` → `"floatOnScroll":true` y recarga;
      al sacar el dock de la vista, el medio flota al mini.

### 3.8 Transmitir (cast, F7)

_Sin dispositivos reales en el equipo de desarrollo (L35): estas pruebas son tuyas._
Necesita HTTPS (o dispositivo en la red) y una TV/Chromecast/Apple TV.

- [ ] El icono de transmitir solo aparece si hay un destino (en `localhost` suele no
      aparecer; Google Cast lo mantiene visible hasta que el SDK responde sin dispositivos).
- [ ] Antes de la primera pulsación **no** hay peticiones a `gstatic.com`.
- [ ] Elegir la TV → "Reproduciendo en tu TV" sobre la carátula; pausa, salto, volumen y
      siguiente episodio desde la página gobiernan el receptor; "Dejar de transmitir" y parar
      desde la TV devuelven el vídeo local en su punto.
- [ ] Con MEJORA activa, los filtros se suspenden durante la transmisión.
- [ ] Safari + Apple TV (AirPlay) y Edge: repetir.

### 3.9 Atajos de teclado

Episodio (E12; foco dentro del reproductor, nunca en un campo de texto; un control que
usa la tecla —botón con Espacio, deslizador con flechas— la conserva):

| Tecla           | Acción                         |
| --------------- | ------------------------------ |
| Espacio / `K`   | reproducir / pausar            |
| `J` / `L`       | −10 s / +10 s                  |
| ← / →           | −5 s / +5 s                    |
| ↑ / ↓           | volumen ±5 %                   |
| `0`-`9`         | saltar a 0-90 %                |
| `M`             | silencio                       |
| `F`             | pantalla completa              |
| `P`             | imagen en imagen               |
| `C`             | subtítulos on/off              |
| `<` / `>`       | velocidad anterior / siguiente |
| `N` / `Mayús+N` | siguiente / anterior episodio  |
| `S`             | omitir apertura/ending         |

- [ ] Cada fila funciona con el foco dentro del reproductor y no hace nada fuera ni con
      un input enfocado (prueba escribir en el buscador).
- [ ] Teclas multimedia del teclado/auriculares (Media Session): play/pausa, anterior,
      siguiente y la tarjeta del sistema con título y carátula.
- [ ] Manga: ver 3.5 (teclado del lector). Cola: Alt+↑/↓ (3.6).

### 3.10 Preferencias y persistencia

No existe aún una página de Preferencias general (el ticket "Preferencias" del mockup
llega con una fase posterior). Hoy se prueban estas:

- [ ] Volumen y silencio persisten entre páginas y recargas (`anidev:player:prefs`).
- [ ] Calidad (modo + altura), velocidad y resolución preferida persisten.
- [ ] Estilo de subtítulos (panel FIG. 19) persiste.
- [ ] Ajustes de imagen / MEJORA (panel FIG. 16-17) persisten; empiezan apagados.
- [ ] Tamaño y posición del mini persisten; si borras la clave vuelven al valor por defecto.
- [ ] Idioma/modo del episodio por anime (`anidev:player:episode-language:<malId>`).
- [ ] Ajustes de música (`anidev:player:music-prefs`, `anidev:player:lyrics-prefs`) y de
      manga (`anidev:manga:reader-prefs`).
- [ ] Progreso: episodios con cuenta (cuenta iniciada) en servidor; anónimo en
      `anidev:player:progress` (máximo 200).
- [ ] Sin `localStorage` (ventana privada con datos bloqueados): todo sigue funcionando
      con los valores por defecto.
- Sin interfaz todavía: reanudar (`auto`/`ask`/`start`), cola automática del siguiente
  episodio (`autoEnqueueNext`), `floatOnScroll`. Se cambian editando `anidev:player:prefs`.

## 4. Si algo falla

- Primero DevTools → Consola y Red. Un vídeo que no carga suele ser fuente caída
  (revisa `docker logs anime-scraper-provider`), no el reproductor.
- La página del anime no muestra el tráiler: el payload `full` se cachea en Dragonfly bajo
  `anime:full:v5:<id>|http://localhost:4321`. La versión `v5` ya incluye el id del tráiler, así
  que las entradas antiguas (`v3`) no se usan; si aun así sospechas caché, borra esa clave con
  `docker exec anidev-v2-dragonfly-1 redis-cli del "anime:full:v5:<id>|http://localhost:4321"`.
- Anota el paso, la URL, la consola y si pasa a 390 px; con eso se reproduce.
