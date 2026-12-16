# Auditoria de fuentes de manga y estrategia on-demand multi-idioma

Fecha de medicion: 2026-12-12 (UTC). Medicion en vivo desde una IP residencial,
solo GET publico (mas POST de busqueda), sin login. Insumo para disenar el
patch del scraper (`anime-scraper-v2`) y el esquema de capitulos en anidev.
Cinco auditores independientes con el mismo protocolo (8 titulos de prueba:
One Piece, Chainsaw Man, Solo Leveling, Berserk, Kaguya-sama, Dr. Stone,
The Beginning After the End, 1 obscuro). Los datos crudos no se versionan.

## 0. Correcciones a mediciones previas de esta misma sesion

1. **MangaDex SI sirve paginas.** La primera auditoria dijo "0 capitulos
   alojados"; fue un bug de la sonda (`includeExternalUrl=1` devuelve _solo_
   externos). Con `includeExternalUrl=0&includeEmptyPages=0` hay miles de
   capitulos alojados. Los titulos licenciados (One Piece, Dr. Stone, Solo
   Leveling) si son casi todos externos.
2. **Comick NO sirve como fuente de paginas.** `get_images` devuelve `[]` en 28
   capitulos de 7 idiomas (anonimo). Sus listas de capitulos son excelentes, el
   contenido no es accesible. Pasa de "primaria candidata" a "solo metadatos".
3. **Bato.to esta cerrada** por copyright (redirige a una pagina de cierre).

## 1. Ranking global

Puntaje 0-100 = suma ponderada de seis criterios (0-5): **Imagenes 25 %**
(acceso real, hotlink, firma), **Idiomas 20 %**, **Catalogo/completitud 20 %**
(titulos hallados y capitulos vs referencia), **Costo 10 %** (requests por
capitulo), **Estabilidad 15 %** (anti-bot, rate limit, latencia), **Legal/robots
10 %**. Es un juicio razonado, no una metrica objetiva: los sub-puntajes estan
en la tabla para poder discutirlos.

| #   | Fuente                                  | Idiomas con capitulos reales                | Pts    | Img | Idi | Cat | Cos | Est | Leg |
| --- | --------------------------------------- | ------------------------------------------- | ------ | --- | --- | --- | --- | --- | --- |
| 1   | **MangaDex** (API)                      | en, es, es-la, pt-br, fr, id, it (+ muchos) | **81** | 5   | 5   | 3   | 4   | 4   | 2   |
| 2   | **MangaLivre.blog**                     | pt-br                                       | **77** | 5   | 2   | 4   | 5   | 4   | 3   |
| 3   | **WeebCentral**                         | en                                          | **74** | 5   | 1   | 5   | 5   | 3   | 3   |
| 4   | **ManhwaWeb** (API)                     | es                                          | **72** | 4   | 2   | 4   | 5   | 4   | 3   |
| 5   | **MangaOni**                            | en, es, fr                                  | **68** | 3   | 3   | 4   | 5   | 3   | 3   |
| 6   | **NovelCool**                           | en, es, pt-br, fr, it (de pobre)            | **67** | 4   | 4   | 3   | 2   | 3   | 3   |
| 7   | **MangaFlix** (API no oficial)          | pt-br                                       | **64** | 5   | 1   | 3   | 5   | 3   | 2   |
| 8   | **InManga**                             | es                                          | **63** | 5   | 1   | 2   | 4   | 4   | 3   |
| 9   | **MangaRead**                           | en                                          | **63** | 3   | 1   | 4   | 5   | 4   | 3   |
| 10  | **Olympus** (API)                       | es (solo manhwa)                            | **61** | 5   | 1   | 1   | 5   | 4   | 3   |
| 11  | **Mangapill**                           | en                                          | **60** | 3   | 1   | 4   | 5   | 3   | 3   |
| 12  | **Manganato.gg** (familia Nato/Kakalot) | en                                          | **57** | 3   | 1   | 5   | 4   | 2   | 2   |
| 13  | **MangaKatana**                         | en                                          | **56** | 4   | 1   | 3   | 4   | 2   | 3   |
| 14  | **MangaHub**                            | en                                          | **55** | 2   | 1   | 5   | 3   | 3   | 3   |
| 15  | **Asura** (API)                         | en (solo manhwa)                            | **53** | 4   | 1   | 1   | 5   | 3   | 3   |
| 16  | **Vegitoons** (ex SussyToons)           | pt-br (solo manhwa)                         | **51** | 4   | 1   | 1   | 5   | 3   | 2   |

Fuera del ranking (no son fuente de paginas utilizable): **Comick** (solo
metadatos), **Tatakai** (agregador, ver 4), **Cubari** (lector de JSON ajeno).

### 1.1 Estadisticas medidas (las que sostienen el puntaje)

| Fuente          | Titulos hallados /8                                                                                            | Chainsaw Man (ref. 232)                       | One Piece (ref ~1201)                  | Req/capitulo                         | Imagenes                                                             | Latencia                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | -------------------------------------- | ------------------------------------ | -------------------------------------------------------------------- | ----------------------------------------- |
| MangaDex        | alojados: Berserk 2529 filas, Kaguya 1550, Eleceed 1105, CSM 1263, TBATE 757; OP/DrStone/Solo ~0 (licenciados) | pt-br 228, it 235, es-la 233, id 142, en 97   | pt-br 62 filas alojadas, resto externo | 1 `at-home` + N imagenes             | sin Referer, sin hotlink, sin firma (nodo vence ~15 min, inferido)   | busqueda/feed ~530 ms; at-home 460-660 ms |
| MangaLivre.blog | 6                                                                                                              | 232                                           | 1201                                   | 1 (HTML completo)                    | webp 245-545 KB, sin hotlink, estaticas                              | busqueda 410 ms, TTFB img 170-360 ms      |
| WeebCentral     | 8                                                                                                              | 232                                           | 1201                                   | 1                                    | png ~200 KB, sin hotlink                                             | busqueda 350-530 ms                       |
| ManhwaWeb       | 6                                                                                                              | 232 (244 filas)                               | 1201                                   | 1 (+1 lista por serie)               | jpg 157-607 KB, **403 sin Referer**                                  | busqueda 230 ms, img 140-160 ms           |
| MangaOni        | 7                                                                                                              | en 232 / es 234 / fr 233                      | 1207 (en)                              | 1                                    | jpeg 195-213 KB; Referer ajeno = 403                                 | pagina 1-3 s; img 1.2-2.1 s fria          |
| NovelCool       | 6-7 segun idioma                                                                                               | es 221 / pt-br 228 / it 228 / fr 150 / en 210 | es 1201 / en 1197                      | **N+1** (una pagina HTML por imagen) | webp, firma **48 h**, sin Referer                                    | pagina ~650 ms; imagen fria 1.3-24 s      |
| MangaFlix       | 6 (faltan Solo Leveling, Berserk)                                                                              | 232 (+extras)                                 | rango no verificado                    | 1                                    | jpg/png hasta 3.3 MB, sin hotlink                                    | busqueda 400 ms                           |
| InManga         | 4 de 7                                                                                                         | 230                                           | 1200                                   | 1                                    | sin Referer, estaticas                                               | busqueda 600 ms                           |
| MangaRead       | 7                                                                                                              | 232                                           | n/d                                    | 1                                    | **con Referer ajeno devuelve imagen de reemplazo de 819 KB con 200** | n/d                                       |
| Mangapill       | 6                                                                                                              | 232                                           | 1217                                   | 1                                    | 403 sin Referer propio                                               | n/d                                       |

## 2. Hallazgos por fuente (comentarios)

- **MangaDex — la columna vertebral multi-idioma.** Unica fuente medida con
  paginas reales en 7 idiomas. Matices: (a) licenciados = enlaces externos,
  hay que detectarlo y dejar el capitulo sin fuente; (b) pide **User-Agent
  propio**: un UA de navegador recibe un desafio, uno honesto funciona; (c)
  limite `x-ratelimit-limit: 40`/min en `at-home`; (d) **`robots.txt` de la API
  tiene `Disallow: /at-home/`** — es el endpoint de las imagenes. Decision de
  riesgo para el dueno, ver 6.
- **MangaLivre.blog — mejor pt-br.** WordPress con REST de busqueda, lista de
  capitulos completa en un HTML y paginas en otro. Cobertura completa de One
  Piece y Chainsaw Man. Faltan Dr. Stone y el obscuro.
- **WeebCentral — mejor ingles.** 8/8 titulos, listas completas, 1 request por
  capitulo. `Crawl-delay: 10` en robots. Mostraba marcador de Cloudflare en el
  primer barrido pero sirvio contenido en todos los intentos.
- **ManhwaWeb — mejor es.** API JSON abierta, descubierta en el bundle de su
  JS. Catalogo agregado enorme (incluye manga espejado de otros sitios).
  Obliga a poner `Referer` en el servidor. Tiene `Content-Signal: ai-train=no`
  (no afecta a leer, si a cualquier uso de entrenamiento). Mezcla contenido
  +18; filtrar.
- **MangaOni — multi (en/es/fr) con numeracion limpia**, la mejor para fr
  completo (233 capitulos de CSM). Pero `Crawl-delay: 10` y respuestas lentas.
- **NovelCool — la unica con 6 idiomas de un solo backend**, a costa de
  calidad: listas incompletas y con huecos (CSM nunca llega a 232),
  numeracion heterogenea (`Ch.210`, `Capitulo 100 : ...`, `3 VF`, `TAL 63.5`),
  busqueda ruidosa (hay que probar el slug directo), y un truco: con
  `Accept: */*` la lista se llena de 273 enlaces publicitarios; sin cabecera
  `Accept` salen los reales. Util como respaldo, fragil como primaria.
- **MangaFlix / InManga / Olympus**: APIs JSON limpias y sin hotlink; catalogos
  parciales. MangaFlix es no oficial y reempaqueta de otros scans.
- **MangaRead**: cuidado con la trampa de la imagen de reemplazo (200 con
  contenido falso si el Referer es ajeno): validar tamano/hash conocido.
- **Descartadas con motivo medido:**

| Fuente                                                                            | Motivo                                                                                                                      |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Bato.to                                                                           | cerrada por copyright                                                                                                       |
| MangaFire                                                                         | token + Turnstile en toda su API                                                                                            |
| Mangago                                                                           | desafio Cloudflare + lista de imagenes cifrada en JS                                                                        |
| TuManga.org                                                                       | busca bien (7/7) pero las imagenes van cifradas (XOR con clave en JS ofuscado): control anti-scraping, **no se decodifico** |
| M440                                                                              | 429 con 5 req/5 s + lista de capitulos cifrada                                                                              |
| TomosManga                                                                        | blog de descargas CBR, sin lector                                                                                           |
| LeerManga (.online)                                                               | dominio estacionado                                                                                                         |
| MangasChan, Union Mangas, MangaLivre.to                                           | muertos / 500 / pagina de venta                                                                                             |
| Familia TuMangaOnline (lectortmo, visortmo, tumangaonline, tmomanga, zonatmo.com) | caida; `zonatmo.net` responde pero sin API ni capitulos verificables                                                        |
| Natomanga / Mangakakalot.gg                                                       | desafio Cloudflare en las paginas de manga (misma red que Manganato.gg)                                                     |
| Webtoons / MangaPlus                                                              | oficiales con licencia; solo via integracion autorizada; Webtoons ademas prohibe `/search`                                  |
| Kagane, Manhuarm, Sushi-Scan, Hunters Scan, Mangas No Sekai, Manhwa-Latino        | desafio Cloudflare (se detuvo la medicion)                                                                                  |
| Remanga, MangaLib, MangaBuff                                                      | DDoS-Guard / 403 (y ruso fuera de alcance)                                                                                  |

## 3. Tatakai (https://tatakai.me/manga/30013)

No es una fuente: es un **agregador sin backend propio de capitulos**.

- `GET tatakai.me/api/v3/manga/{anilistId}` (publico, ~0.5 s, 30 KB) devuelve
  solo metadatos espejo de AniList + mapeo de ids (`anilist_id`, `mal_id`,
  `mangaupdates_id`, `mangadex_slug`; los dos ultimos nulos para One Piece).
- Capitulos y paginas se resuelven en el navegador (runtime de extensiones tipo
  Mihon) o en un sidecar Toko autohospedado (`manga/chapters`, `manga/pages`).
  `toko/sources` y `extensions/manifests` del host publico devuelven vacio.
- Su orden de proveedores (del bundle): justmanga, mangadex, mangapill,
  mangakatana, weebcentral, nelomanga, comick, atsu, webtoons, demonicscans:
  casi todo ingles. Confirma nuestra lectura: **MangaDex es lo unico
  multi-idioma relevante**.
- **No medido:** las rutas `manga/*` del sidecar Toko (habria que levantar el
  sidecar local). No aporta idiomas nuevos; su valor seria como segunda via de
  scraping y no como catalogo.

## 4. Fuentes descubiertas, sin validar (backlog)

Del indice publico de extensiones de Keiyoushi (1732 extensiones; 837 URLs base
en idiomas objetivo tras filtrar NSFW). Solo se midio la home (una request).

| Candidata                                                                        | Idiomas segun indice           | Home                 | Por que mirarla                                               |
| -------------------------------------------------------------------------------- | ------------------------------ | -------------------- | ------------------------------------------------------------- |
| **Manga Ball** `mangaball.net`                                                   | ~40                            | 200, sin desafio     | un parser para muchos idiomas                                 |
| **MangaDot** `mangadot.to`                                                       | 100+                           | 200, sin desafio     | idem; ver cuantos idiomas tienen capitulos reales             |
| **NamiComi** `namicomi.com`                                                      | 28                             | 200, servidor propio | plataforma con licencia (riesgo legal bajo)                   |
| **Manga Club / Manga Multi**                                                     | 7-8 c/u (es, fr, pt-br, ru...) | 200                  | WordPress con rutas por idioma, facil de parsear              |
| **Comikey / GlobalComix**                                                        | en, es, id, pt-br / 37         | 200                  | plataformas con licencia; validar si las paginas son legibles |
| **Mangaworld** (it), **Japscan / Mangakawaii** (fr)                              | it / fr                        | 200                  | mejores candidatas para it y fr                               |
| Taurus Fansub (es), Little Tyrant (pt-br), Manga-Scantrad y Mangas-Origines (fr) | 1 c/u                          | 200                  | sitios Madara: **un solo parser (inferido)** cubre varios     |

Los idiomas por agregador salen del indice, no de capitulos reales: pueden
anunciar 100 y tener 5. No se les debe prometer nada hasta medirlas.

## 5. Estrategia propuesta

### 5.1 Prioridad por idioma (cadena de fallback)

| Idioma         | 1.a                | 2.a                              | 3.a                     | 4.a / nicho                                 |
| -------------- | ------------------ | -------------------------------- | ----------------------- | ------------------------------------------- |
| **en**         | WeebCentral        | MangaDex (no licenciados)        | Mangapill (con Referer) | MangaRead, MangaOni                         |
| **es**         | ManhwaWeb          | MangaDex (`es`)                  | InManga                 | NovelCool es, MangaOni es; Olympus (manhwa) |
| **es-la**      | MangaDex (`es-la`) | ManhwaWeb (sin etiqueta, asumir) | NovelCool               | —                                           |
| **pt-br**      | MangaLivre.blog    | MangaDex (`pt-br`)               | MangaFlix               | NovelCool br; Vegitoons (manhwa)            |
| **fr**         | MangaDex (`fr`)    | MangaOni fr                      | NovelCool fr            | backlog: Japscan, Mangakawaii               |
| **it**         | MangaDex (`it`)    | NovelCool it                     | —                       | backlog: Mangaworld                         |
| **id**         | MangaDex (`id`)    | —                                | —                       | backlog: Manga Ball/MangaDot                |
| **de / otros** | MangaDex           | NovelCool de (pobre)             | —                       | backlog agregadores                         |

Regla: **un capitulo se sirve por idioma desde la primera fuente que lo tenga**;
el lector ofrece cambiar de idioma/fuente (como el selector sub/dub del
player). Ninguna fuente sola cubre los idiomas; **MangaDex es el unico hilo
comun**.

### 5.2 Arquitectura del patch (espejo de `video-providers`)

1. **Scraper**: `libs/manga-providers/` con `registry` + un provider por sitio.
   Contrato: `search(titles[]) -> candidates`, `listChapters(candidate, lang)`,
   `getPages(chapterRef)`. Endpoints on-demand: `POST /v1/manga/chapters` y
   `POST /v1/manga/pages`, con `mode: 'first' | 'all'` como en `/v1/resolve`.
2. **anidev** (dueno del esquema): `manga_chapter` (manga_id, numero
   normalizado, idioma, titulo) y `manga_chapter_source` (provider, referencia
   opaca del proveedor, `page_count`, `expires_at` nullable, prioridad). **No
   persistir URLs de imagen firmadas ni de nodo MangaDex**: guardar la
   referencia y re-resolver las paginas al abrir el lector.
3. **On-demand en dos niveles:** abrir la ficha -> solo lista de capitulos
   (barata, cacheable horas); abrir el lector -> paginas (1 request, cache
   corto en Redis). Cooldown y estado `pending` + polling, reutilizando el
   patron `src-pending` / `src-refresh-cd` del player.
4. **Proxy de imagenes** (reutilizar `streaming/hosts` + sellado): tabla de
   politica por host con el `Referer` correcto (`manhwaweb.com`, `mangapill`,
   `mangaoni`), sin Referer para MangaDex/NovelCool/MangaLivre. Validar que la
   respuesta sea imagen real (tamano/hash) por la trampa de MangaRead.
5. **Limites por proveedor** (token bucket en Redis): MangaDex 40 `at-home`/min,
   `Crawl-delay: 10` en WeebCentral y MangaOni, 429 observado en M440.
6. **Emparejado de titulos:** ids de AniList/MAL + sinonimos del catalogo;
   busqueda por titulo con match exacto (filtrar doujin, "Digital Colored",
   spin-offs). Enriquecimiento opcional con el mapeo de Tatakai
   (`/api/v3/manga/{anilistId}`), tratandolo como dato no contractual.
7. **Normalizacion de numero de capitulo** por proveedor (regex por idioma:
   decimales, extras, volumenes, duplicados de varios grupos); deduplicar por
   (numero, idioma) priorizando alojado sobre externo.
8. **Canary diario** por proveedor con un titulo conocido (como el canary de
   Toko), y marcar la fuente `degraded` tras N fallos para saltarla en la
   cadena.

## 6. Riesgos y decisiones que son del dueno

1. **MangaDex `robots.txt` prohibe `/at-home/`** y exige no suplantar un
   navegador. Usarlo para servir imagenes desde el servidor es el riesgo legal
   y de bloqueo mas alto de la columna vertebral. Alternativas: respetar y
   limitar a metadatos + enlaces, pedir una excepcion, o que el cliente (no el
   servidor) pida las imagenes. **Decision pendiente.**
2. Casi todas son **agregadores de scanlation sin licencia**; solo NamiComi,
   Comikey, GlobalComix y MangaPlus/Webtoons son plataformas licenciadas.
3. **Dependencia de IP:** todas las mediciones son desde IP residencial. Un
   VPS puede recibir desafios Cloudflare que aca no aparecieron (WeebCentral,
   MangaOni, Olympus, NovelCool estan detras de Cloudflare). Re-medir desde el
   VPS antes de comprometer prioridades.
4. **Volatilidad de dominios:** 14 dominios de la lista inicial estaban
   muertos; el host de cada proveedor debe ser configurable por env, con
   mirrors y health check.
5. **No se midio:** TTL real del nodo MangaDex, comportamiento por encima de 40
   `at-home`/min, rutas `manga/*` de Toko, imagenes de TuManga/Mangago
   (cifradas a proposito), y cobertura real de los agregadores del backlog.
6. Un solo muestreo por fuente: fallos aislados pueden ser transitorios.

## 7. Siguiente paso

1. Decidir el riesgo de MangaDex (6.1).
2. Re-medir las 6 primeras desde el VPS.
3. Validar en el backlog: Manga Ball, MangaDot, Manga Club/Multi (idiomas
   reales) y Mangaworld/Japscan (it/fr).
4. Escribir `odd/tasks/manga-sources.md` y el patch del scraper empezando por
   MangaDex + MangaLivre + WeebCentral + ManhwaWeb (cubren en, es, es-la, pt-br,
   fr, it, id).
