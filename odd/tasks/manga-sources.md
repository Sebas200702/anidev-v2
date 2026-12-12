# manga-sources — fuentes de manga on-demand, multi-idioma y silenciosas

Branch: anidev `feat/manga-sources` · scraper `feat/manga-providers` (worktree nuevo, base main de `anime-scraper-v2`). Strategy: `ask-on-risk` · Runners: anidev `bun run test` (Vitest), scraper `bun test` + `tsc -p tsconfig.test.json`.
Insumo: `docs/reports/manga-sources-audit.md` (ranking, estadisticas, cadena por idioma).

## Specs

- **S1** — Pedido del dueno (L1): "vamos a diseñar el sistema de fuentes de los mangas vamos hacer el parche para el scraper y va a se on deman".
- **S2** — "la idea es que sean multi idiomas".
- **S3** — "el vps tiene un vpn de warp y resuelve como un residencial y tambien tiene las 500 proxies que de webshare no me preocupa el bloque cra esa estrategia" → Cloudflare/IP **no** es criterio de descarte de fuentes; los proveedores salen por `PROVIDER_PROXY_URL` (WARP) y, si hace falta, el pool de proxies.
- **S4** — "recuerda que debe ser silencioso asi como el player de musica" → sin spinners, toasts ni listas de fuentes; un fallo es `[]`/vacio y se absorbe en el servidor (patron `musicProviderClient` + `src-pending` + cooldown).
- **S5** — "no nos vamos a enforcar mucho en el front solo enfocate en que sea funcional y que siga la etetica" → UI minima y funcional, estetica existente.
- **S6** — "para el detalle de manga te vas a reutilizar el layout de anime" → la pagina de detalle de manga reutiliza `AnimeDetails`/layout de anime (generalizando lo acoplado a tipos de anime).
- **S7 (diseno, supuesto del agente)** — Cadena por idioma del reporte: en WeebCentral→MangaDex→Mangapill; es ManhwaWeb→MangaDex→InManga; es-la MangaDex; pt-br MangaLivre.blog→MangaDex→MangaFlix; fr MangaDex→MangaOni→NovelCool; it MangaDex→NovelCool; id MangaDex. Primer slice: **MangaDex + MangaLivre.blog + WeebCentral + ManhwaWeb**; el resto queda en backlog.
- **S8 (diseno, supuesto)** — Datos: `manga_chapter` (manga_id, numero normalizado decimal, idioma BCP-47, titulo) y `manga_chapter_source` (chapter_id, provider, referencia opaca del proveedor, `page_count`, grupo, `priority`, unico `(chapter_id, provider)`). **No** se persisten URLs de imagen firmadas ni de nodo; las paginas se resuelven en vivo al abrir el lector y se cachean en Redis (TTL corto). El DDL lo posee anidev; el scraper solo hace upsert via el mirror.
- **S9 (diseno, supuesto)** — Scraper: `libs/manga-providers/` con el mismo patron que video/music (contrato `search`/`listChapters`/`getPages`, deadline por proveedor, nunca lanza). Endpoints `POST /v1/resolve-manga` (lista de capitulos, promueve a DB, `mode: first|all`, `complete`/`pendingProviders`) y `POST /v1/resolve-manga-pages` (paginas de un capitulo, no persiste). Registrar en la allowlist de `server.ts` Y en `providerServer.ts`.
- **S10 (diseno, supuesto)** — anidev: `mangaProviderClient` (plantilla music client, nunca lanza), refresher con `manga-pending:{mangaId}:{lang}` y cooldown `manga-refresh-cd:*` (SET NX EX 300), rutas `GET /api/manga/:malId/chapters` (hidratacion con `pending`) y `GET /api/manga/:malId/chapters/:chapterId/pages`; imagenes via el proxy firmado existente con un nuevo `kind` imagen y Referer por host en `streaming/constants.ts`. Salud de fuente por `(chapter, provider)` que reordena sin descartar.
- **S11 (diseno, supuesto)** — Riesgo MangaDex: el dueno acepto servir desde el servidor ("no me preocupa el bloque") y la politica de `robots` de `/at-home/` queda **anotada como riesgo conocido**, no como bloqueo. Debe usar User-Agent propio (un UA de navegador recibe desafio) y token bucket de 40 `at-home`/min.

## Tasks

| ID  | Specs   | Ruta                               | Estado                           | Commit / evidencia |
| --- | ------- | ---------------------------------- | -------------------------------- | ------------------ |
| T1  | S8      | inline (anidev)                    | pendiente                        | —                  |
| T2  | S9, S3  | por decidir (scraper, repo aparte) | hecho (scraper bun test 1448 ok) | `ef4c951`          |
| T3  | S7, S9  | por decidir (scraper)              | hecho (3 proveedores live)       | `5d31912`          |
| T4  | S4, S10 | inline (anidev)                    | pendiente                        | —                  |
| T5  | S5, S6  | inline (anidev)                    | hecho                            | `09cf8f09`         |
| T6  | S4, S5  | inline (anidev)                    | hecho (minimo)                   | `09cf8f09`         |
| T7  | S1-S11  | verificacion                       | pendiente                        | —                  |

- **T1** esquema + migracion `0028` (`manga-chapter.ts`, `manga-chapter-source.ts`, barrel) y mirror en el scraper (`bun run schema:mirror`). Aviso: otra rama (`feat/image-coverage`) puede traer su propia `0028`; quien aterriza segundo renumera.
- **T2** scraper: contrato + registro + store + endpoints + auth + dedupe/negative cache + proveedor **MangaDex** (UA propio, rate limit, `includeExternalUrl=0&includeEmptyPages=0`).
- **T3** scraper: proveedores MangaLivre.blog, WeebCentral, ManhwaWeb con fixtures HTML/JSON.
- **T4** anidev: cliente, refresher, servicio de capitulos y paginas, rutas API, politica de hosts/Referer.
- **T5** anidev: pagina `src/pages/manga/[malId]/[slug]/[...tab].astro` con el layout de anime generalizado + tab de capitulos.
- **T6** anidev: lector funcional (`/manga/[malId]/chapter/[chapterId]`) con prev/next y cambio de idioma silencioso.
- **T7** gate completo (`format → check → check:types → test → build`), scraper `bun test` + `tsc`, e integracion extremo a extremo con proveedor real.

## Log

- **L1** (2026-12-12) — "Listo ahora vamos a diseñar el sistema de fuentes de los mangas vamos hacer el parche para el scraper y va a se on deman"
- **L2** (2026-12-12) — "Vamos hacer auditoria de fuentes para saber cuales son intersantes y cuales no y la idea es que sean multi idiomas"
- **L3** (2026-12-12) — "validemos todas las opciones que medimos y busca nuevas y has un ranking con estadisticas y comentarios para definir todo" → `docs/reports/manga-sources-audit.md`.
- **L4** (2026-12-12) — "el vps tiene un vpn de warp y resuelve como un residencial y tambien tiene las 500 proxies que de webshare no me preocupa el bloque cra esa estrategia y recuerda que debe ser silencioso asi como el player de musica no nos vamos a enforcar mucho en el front solo enfocate en que sea funcional y que siga la etetica para el detalle de manga te vas a reutilizar el layout de anime"
- **L5** — Exploracion anidev: patron silencioso = `providerClient` `mode:'first'` + `src-pending` (30 s) + `src-refresh-cd` (300 s) + endpoint de hidratacion + `source-health`; plantilla mas cercana `musicProviderClient`. Proxy de imagenes reutilizable: `signing/`, `crypto/seal`, `hosts/policy`, `upstream-fetch/pinned-fetch`; `/media` es solo para portadas. Manga hoy: sin tabla de capitulos, sin paginas de detalle ni lector. `AnimeDetails` acoplado a tipos de anime; el detalle de anime no tiene lista de episodios. Migracion siguiente: `0028`.
- **L6** — Exploracion scraper: contrato `VideoSourceProvider`, `ProviderRegistry` (deadline 12 s, `startResolveAndPromote` → `{first, full}`), servidor por pathname exacto (allowlist en `server.ts:208-214` + handler en `providerServer.ts`), validacion manual sin zod, auth Bearer `PROVIDER_SERVICE_SECRET`, proxy via `PROVIDER_PROXY_URL` + `createProviderFetch()` (WARP/wireproxy en `127.0.0.1:1081`), `store` desacoplado de la DB como en music, mirror de schema `bun run schema:mirror`. `pickSeries` esta orientado a anime (temporadas/pelicula): revisar `SPECIAL_WORDS`/`splitSeason` para titulos de manga con numerales.
- **L7** — T1 commiteado (`ed8c376f`, docs `7592f3f0`). Worktree scraper `/home/sebas2007/Projects/anime-scraper-v2-manga` (base `origin/main@8550f8f`). Route declaration: T2+T3 delegados porque son una unidad grande en otro repo con superficie disjunta (Writer trigger a: paralelismo); T4-T6 inline.
- **L8** — T4 hecho en dos commits. Contrato anidev→scraper implementado: `POST /v1/resolve-manga` (`{malId,title?,synonyms?,languages?,forceRefresh?,mode:'first'}` → `{resolved,complete}`) y `POST /v1/resolve-manga-pages` (`{provider,ref,language?}` → `{resolved,pages:[{url}],headers?}`). Hallazgo: el limite general del API es 60/min/IP; un capitulo son decenas de imagenes, asi que `/api/manga/image/*` tiene bucket propio `rl:manga-img` (600/min), con test que fija que el resto de `/api/manga/*` sigue en el general. Token de imagen propio (HMAC con `STREAM_SIGNING_SECRET`, TTL 6 h) porque el sellado de crypto/ es especifico de Miruro. Tests de rutas escritos despues del codigo (no RED-primero).
- **L9** — T5/T6 hechos en `09cf8f09`: detalle `/manga/:malId/:slug` (hero + sinopsis de anime reutilizada + lista de capitulos con hidratacion silenciosa + aside) y lector minimo `/manga/:malId/chapter/:chapterId`. Gate: check 34 warnings (baseline), types limpio, build ok; unit suite con 5 fallas PREEXISTENTES en search/filter-collapse-script (verificado contra stash del baseline).
- **L10** — Scraper T2/T3 terminados en `feat/manga-providers` (`ef4c951`, `5d31912`; spot check `bun test tests/mangaRoutes.test.ts` 29/29). Contrato real: `/v1/resolve-manga` y `/v1/resolve-manga-pages` como en L8. Desviaciones a decidir: (1) el mirror de schema arrastro drift ajeno (anime, animeRelations, artist, episode, music, manga) por regenerar los 27; (2) WeebCentral espacia 2 s en vez de los 10 s de robots Crawl-delay; (3) sin probar contra Postgres real ni egress WARP/proxy.
- **Next** — T7 integracion real. T5 (detalle de manga con layout de anime) mientras el writer termina T2/T3.
