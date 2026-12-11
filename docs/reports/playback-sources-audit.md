# Auditoria de fuentes de reproduccion (S1, T0 de `silent-playback`)

Fecha de medicion: 2026-12-11 (UTC, ~14:00-16:00). Todo es medicion en vivo; no se
toco ninguna base de datos ni se corrio el servidor HTTP del scraper.

## 4. Metodo, fecha y commits (resumen primero para poder reproducir)

- Scraper medido: worktree `/home/sebas/Projects/anime-scraper-v2-es-sources`, rama
  `feat/spanish-stream-sources`, commit `6651aa4` (PR #20). Las clases de provider se
  importaron directo desde un script en un directorio scratch (`ProviderRegistry` NO se
  uso; se llamo `resolveEpisode` de cada provider con `db: null`, asi que no hay
  escrituras a ninguna DB). Toko (sidecar de `tatakai`) se levanto con la imagen local
  `toko-api:toko-v4.5.11` en `127.0.0.1:8099` y se elimino al terminar.
- Politica de headers de AniDev: copiada literal de `src/domains/streaming/constants.ts`
  y `hosts/policy.ts` del app en `b2372de` (rama `feat/silent-playback`, con
  `74ea135` ya mergeado: `.mp4upload.com`, `vidcache.net`, `.vidcache.net`, `.uqload.vc`).
  No se ejecuto el proxy completo; el script reproduce su logica
  (`getUpstreamHeaders` + `mergeRowHeaders` con la fila encima + ladder adaptativo de
  Referer para hosts sin entrada + keeply s1->s2 con Referer sellado para los
  proveedores Miruro `sun/hop/bee/knob`).
- Episodios (lookup por `malId`/`anilistId`/titulo): AoT ep7, One Piece ep1100, JJK ep3,
  Frieren ep4, Cowboy Bebop ep5, Dragon Ball Z ep1 (Latino) y Naruto ep1 (7 lookups
  "completos", todos los providers). Segunda tanda solo con los 8 providers espanoles
  (8 lookups): Naruto Shippuden 1, Dragon Ball Super 1, Death Note 1, FMA Brotherhood 1,
  Dr. Stone 1, One Piece 1, JJK 3, Bebop 5. Total espanol: 15 lookups / 92 fuentes.
- Sondeo por fuente, en cuatro modos:
  - `bare`: solo User-Agent, sin Referer/Origin (muestra dependencia de headers).
  - `row` (directo): headers que trae la fila de la fuente.
  - `policy`: solo la politica por host de AniDev, sin headers de la fila (solo 2a tanda).
  - `anidev`: politica + fila encima (como `streaming/service.ts`), keeply para Miruro,
    ladder adaptativo para hosts sin entrada.
  - HLS: manifest -> primera variante -> primer segmento (`Range: bytes=0-2047`).
    mp4: `Range: bytes=0-1023` (esperado 206/200, no `text/html`). No aparecio ninguna
    fuente `embed`/iframe en esta tanda (todas son `hls` o `mp4`).
  - Timeout 20 s por request. Una fuente "reproduce" si llega bytes del primer segmento
    o del rango.
- Limitaciones: no se verifico que el episodio servido sea el correcto (solo que
  reproduce); un sondeo por fuente (sin repeticion), por lo que los timeouts aislados
  pueden ser transitorios; para sub-requests en otro host se uso la politica de ese host
  mas los headers de la fila (aproximacion de `rewriter.ts`).
- Artefactos crudos (JSON, scripts): `/tmp/playback-audit-2wbwRe/`
  (`resolve.json`, `resolve2.json`, `probe.json`, `probe2.json`, `miruro-labels.json`,
  `toko-aot7.json`, scripts `resolve.ts`, `probe.ts`, `analyze.ts`, `agg.ts`).

## 1. Tabla resumen por provider

Latencia = tiempo de `resolveEpisode` (mediana de los 7 lookups). "Reproduce" =
fuentes que pasan el sondeo con la politica AniDev / total. `row` = solo headers de la fila.

| Provider (id scraper)        | Devuelve                                                       | Eps con resultado        | Mediana resolve                    | Reproduce (anidev / row / bare) | Estado                                                   |
| ---------------------------- | -------------------------------------------------------------- | ------------------------ | ---------------------------------- | ------------------------------- | -------------------------------------------------------- |
| miruro `sun` (icarus-*)      | hls, sub+dub (ja/en)                                           | 7/7                      | 1.8 s (los 4 sub-providers juntos) | 14/14 / 14/14 / 0               | OK (necesita Referer; bare 403)                          |
| miruro `bee` (Vidstream-1)   | hls, sub+dub                                                   | 7/7                      | idem                               | 14/14 / 14/14 / 0               | OK (megaplay; bare 403)                                  |
| miruro `hop` (Vid/Cat)       | hls, sub+dub                                                   | 7/7                      | idem                               | 12/12 / 0/12 / 0                | OK solo por AniDev: directo 403 en segmento sin `Origin` |
| miruro `knob` (Vidplay)      | hls, sub+dub                                                   | 5/7                      | idem                               | 1/7 / 0/7 / 0                   | CAIDO en la practica (ver 3.3)                           |
| `jkanime` (Desu, hardsub ES) | hls, solo sub                                                  | 5/7 (faltan JJK3, DBZ1)  | 0.86 s                             | 5/5 / 5/5 / 5/5                 | OK                                                       |
| `tatakai` (Toko)             | 2 filas/episodio: mp4 `nebula-animegg` o hls `nebula-megaplay` | 7/7                      | **79.5 s** (70.8-85.3)             | 6/14 / 6/14 / 0                 | animegg mp4 0/8; megaplay hls 6/6                        |
| `opensubtitles` (subs)       | solo VTT/SRT                                                   | 6/7 (0 en Naruto ep1)    | 0.14-1.95 s                        | n/a (no se sondeo)              | OK                                                       |
| `animeav1`                   | mp4 SUB ES + LAT                                               | 7/7 (15/15 con 2a tanda) | 1.5 s                              | 26/26 / 26/26 / 19              | OK                                                       |
| `tioanime`                   | mp4 SUB ES                                                     | 3/7 (5/15)               | 0.9 s                              | 4/5 / 4/5 / 0                   | OK pero poca cobertura, 1 timeout                        |
| `latanime`                   | mp4/hls LAT                                                    | 3/7 (10/15)              | 0.8 s                              | 10/10 / 10/10 / 10              | OK                                                       |
| `latanime-es`                | mp4/hls CAST                                                   | 2/7 (7/15)               | 0.7 s                              | 7/7 / 7/7 / 7                   | OK                                                       |
| `henaojara`                  | mp4 SUB ES (nunca LAT)                                         | 3/7 (9/15)               | 1.7 s                              | 9/9 / 9/9 / 9                   | OK                                                       |
| `henaojara-es`               | (CAST)                                                         | **0/7 (0/15)**           | 0.5 s                              | n/a                             | Sin resultados en ninguna prueba                         |
| `animegratis`                | mp4 SUB ES + LAT                                               | 7/7 (15/15)              | 1.5 s (max 7.3 s)                  | 28/28 / 28/28 / 18              | OK                                                       |
| `animegratis-es`             | mp4/hls CAST                                                   | 3/7 (7/15)               | 0.65 s                             | 7/7 / 7/7 / 6                   | OK                                                       |

Hallazgos globales:

- Tiempo total de `ProviderRegistry.resolveAll` por episodio = el del provider mas lento:
  **tatakai (Toko) tarda 70-85 s por episodio** (sin cache: dos llamadas seguidas a
  `/api/v3/toko/sources?anilistId=16498&episode=7&stream=0` dieron 83 s y `cached:false`);
  todo lo demas resuelve en 0.3-3 s (miruro 1.8 s, max 3.0 s).
- Miruro sub y dub **siguen en serie**: cada fetch de `/watch/...?audio=sub|dub` toma
  0.61-0.91 s (8 mediciones) y `resolveEpisode` los hace con `for ... await`. Total ~1.5-1.8 s;
  en paralelo seria ~0.9 s.
- Resultado agregado de las 105 fuentes de la tanda 1 (7 episodios): reproducen por
  AniDev 90/105 (86 %) y 77 directas con headers de fila; las 15 que fallan por AniDev son
  `knob` 6, `animegg` 8 y 1 timeout de tioanime; la diferencia
  directo vs AniDev son `hop` (12) y 1 `knob`.

## 2. Providers espanoles en detalle (PR #20)

Todas las fuentes espanolas son `mp4` o `hls`; **ninguna trae pistas de subtitulos**
(el "SUB ES" es hardsub). El idioma solo viaja en `serverName` (`AnimeAV1 (SUB ES)`,
`(LAT)`, `(CAST)`...) y en `audio` = `sub`|`dub`: no hay `audioLanguage` todavia.

### 2.1 Reproduce / total por provider x idioma (15 lookups, 92 fuentes)

| Provider       | Idioma       | Total  | AniDev | row (directo) | bare (sin headers) | Host(s)                                     |
| -------------- | ------------ | ------ | ------ | ------------- | ------------------ | ------------------------------------------- |
| animeav1       | sub (SUB ES) | 13     | 13     | 13            | 9                  | `aN.mp4upload.com:183`, `vidcache.net:8161` |
| animeav1       | lat (LAT)    | 13     | 13     | 13            | 10                 | idem                                        |
| animegratis    | sub          | 14     | 14     | 14            | 7                  | idem                                        |
| animegratis    | lat          | 14     | 14     | 14            | 11                 | idem                                        |
| animegratis-es | cast (CAST)  | 7      | 7      | 7             | 6                  | idem + `strmN.uqload.vc` (hls)              |
| latanime       | lat          | 10     | 10     | 10            | 10                 | `aN.mp4upload.com`, `strmN.uqload.vc` (hls) |
| latanime-es    | cast         | 7      | 7      | 7             | 7                  | idem                                        |
| henaojara      | sub          | 9      | 9      | 9             | 9                  | `aN.mp4upload.com`                          |
| henaojara-es   | cast         | 0      | -      | -             | -                  | sin resultados                              |
| tioanime       | sub          | 5      | 4      | 4             | 0                  | `vidcache.net:8161`                         |
| **Total**      |              | **92** | **91** | **91**        | **69**             | mp4upload 59, vidcache 23, uqload.vc 10     |

Cobertura de idioma (fuentes encontradas): SUB ES 41 (+5 jkanime), LAT 37, CAST 14.
Por lookup (15): animeav1 y animegratis dan resultado siempre; latanime 10/15, latanime-es 7/15,
henaojara 9/15, animegratis-es 7/15, tioanime 5/15, henaojara-es 0/15.
Ejemplos: Dragon Ball Z ep1 -> LAT por animeav1 y animegratis, CAST por animegratis-es,
latanime NO lo encontro; JJK ep3 -> los 7 providers activos dieron resultado.

### 2.2 Fallos y efecto de la politica de headers

- **Unico fallo con politica AniDev: 1 timeout de 20 s en un mp4 de `tioanime` en
  `vidcache.net`** (tanda 1; en la tanda 2 los 2 mp4 de tioanime reproducen). Se ve tambien
  en modo directo: nodo `vidcache.net` lento, no cabecera. Transitorio no confirmado (la
  URL es de un solo uso y no se pudo reintentar).
- **`vidcache.net` (YourUpload) sin Referer responde `500`** en 23/23 intentos `bare`
  (14 en la tanda 1, 9 en la 2). Con Referer reproduce 22/23 (el restante es el timeout de
  arriba): sirven tanto el de la fila `https://yourupload.com` como el de la politica
  `https://www.yourupload.com/`. Modo `policy` (sin headers de fila, tanda 2: 9 mp4 de
  vidcache) = 9/9 -> **la entrada `vidcache.net`/`.vidcache.net` de `74ea135`
  es suficiente y necesaria**. El apex `vidcache.net:8161` responde 206 directo (no se vio
  el 302 a `sNNN.vidcache.net` en esta tanda).
- **`mp4upload.com`**: `aN.mp4upload.com:183` reproduce incluso sin ningun header
  (59/59 `bare`), con la politica `https://www.mp4upload.com/` (59/59) y con la fila
  `https://a1.mp4upload.com`. Soporta seek (`Range: bytes=50000000-...` -> 206 con
  `Content-Range`). Hoy el Referer no es necesario; la entrada es defensiva.
- **`strmN.uqload.vc`** (HLS master + variante + segmentos): 10/10 con `bare`, fila
  (`https://uqload.com/` o `https://uqload.io/`) y politica `https://uqload.com/`.
- Resumen: **un 403 "solo por headers" no ocurre en los providers espanoles con la politica
  actual**; el unico host que exige header es `vidcache.net` (sin Referer = 500, no 403).
  Ningun host espanol necesito el ladder adaptativo (todos tienen entrada en el mapa).
- El Referer de la fila (`https://a1.mp4upload.com`, `https://yourupload.com`) pisa al de la
  politica (`mergeRowHeaders`); ambos valores funcionan, sin riesgo.
- Vida util de las URLs: los tokens `vidcache.net/aYYYYMMDD...` y `mp4upload.com/d/...` se
  volvieron a usar 3-4 veces en la misma hora sin expirar.

### 2.3 Providers no espanoles relevantes al canonico (misma medicion)

- **`jkanime`**: 5/7 episodios, hls `nika.playmudos.com` con Referer+Origin
  `https://jkanime.net` (ya en `.playmudos.com` de la politica); 5/5 reproducen.
- **`tatakai`/Toko**: Toko si devuelve ES-419 (`seriesmetro`, `audioLanguage: es-419`) para
  AoT ep7, pero el provider conserva 1 fila por audio y su `languageRank` solo favorece el
  codigo exacto `es`, asi que nunca sale. Ver 3.2.

## 3. Recomendaciones (cada una con su evidencia)

### 3.1 Miruro

1. **Pedir sub y dub en paralelo** (`Promise.all` sobre `audios` en
   `miruro-provider.ts:resolveEpisode`, hoy `for ... await`): evidencia 0.61-0.91 s por
   fetch, total 1.5-1.8 s en serie -> ~0.9 s.
2. **Bajar prioridad de `knob` (hoy 60) o dejarlo ultimo/deshabilitado**: solo 1 de 7
   fuentes reproduce por AniDev (0/7 directo). Razones por host:
   `st2.roburnt10.store` -> **521 (el origen sigue caido)**, via keeply s2 -> 500;
   `ru-cdn1/ru-cdn2.dragonbyte.cc` -> `ENOTFOUND` (DNS muerto);
   `px.roburnt10.store` / `px.dpopdrop89.store` -> timeout 20 s directo; via keeply el
   manifest y la variante responden pero el segmento da 403/timeout.
3. `hop` (Vid/Cat) ya funciona solo por AniDev: el segmento esta en
   `stN.advancedairesearchlab.xyz` y devuelve **403 con solo Referer `https://krussdomi.com/`,
   206 con Referer + `Origin: https://krussdomi.com`**. La fila de la fuente NO trae
   `Origin`; la entrada `.advancedairesearchlab.xyz` de la politica ya lo agrega.
   Considerar que el scraper escriba `Origin` en `headers` de `hop` (fuente directa).
4. Orden actual de prioridad efectiva (medido): `sun` 10, `hop` 40, `bee` 50, `knob` 60.
   Con 14/14, 12/12 y 14/14 respectivamente, el orden esta bien; solo `knob` debe bajar.

### 3.2 Tatakai / Toko

5. **Descartar `nebula-animegg-*` (mp4)**: 8/8 timeouts a 20 s (con Referer/Origin de la fila
   `https://www.animegg.org/` el socket no responde; sin Referer responde 302 tras 23 s).
   Sigue roto, como en el reporte previo.
6. **Corregir el desempate del provider**: ambas filas Nebula tienen `providerPriority` 2 y la
   misma `quality`; `compareRows` desempata por nombre de servidor (`animegg` < `megaplay`).
   Resultado: en 4 de 7 episodios (AoT, JJK, Frieren, Bebop) tatakai devuelve **solo**
   `animegg` (roto) y no `megaplay` (hls que si reproduce 6/6). Filtrar animegg arriba del
   desempate lo arregla.
7. **Bajar prioridad de tatakai** (hoy `TATAKAI_PRIORITY = 5`, la mas alta de todas): sus
   fuentes buenas (`nebula-megaplay`, host `fetch1.nexabloom.top`) son las mismas que ya da
   miruro `bee`, y las malas quedan primero. Sugerido >= 70 (despues de miruro/espanoles).
8. **Latencia 70-85 s por episodio** (Toko en frio, `cached:false` incluso en la 2a llamada):
   `resolveAll` espera a todos con `Promise.allSettled`; poner un deadline por provider
   (p. ej. 10 s) o sacar tatakai del camino sincrono. Aporta 0 fuentes unicas si se descarta
   animegg.
9. Toko expone ES-419 (`seriesmetro`) que hoy se descarta; para el idioma canonico habria que
   mapear `audioLanguage` real de Toko (`es-419`, `fr`, `hi`, `ja`, `en`, `kn`, `ta`, `te`).

### 3.3 Espanoles

10. **No hay hosts nuevos que agregar** al mapa de `constants.ts`: los 3 observados
    (`vidcache.net`, `aN.mp4upload.com`, `strmN.uqload.vc`) ya estan, y funcionan:
    - `vidcache.net` / `.vidcache.net`: `Referer: https://www.yourupload.com/` (sin Referer = 500).
    - `.mp4upload.com`: `Referer: https://www.mp4upload.com/` (opcional hoy).
    - `.uqload.vc`: `Referer: https://uqload.com/` (opcional hoy; la fila usa `uqload.io` a veces).
      No se probo Origin; no hizo falta.
11. **Prioridades**: no cambiar el orden relativo (todos >=99 % de reproduccion). Para el
    modelo por idioma conviene: LAT -> animeav1 (20) < latanime (24) < animegratis (28);
    CAST -> latanime-es (25) < animegratis-es (29); SUB ES -> animeav1 (20) < tioanime (22)
    < henaojara (26) < animegratis (28) < jkanime (30, hardsub propio).
12. **`henaojara-es`**: 0 resultados en 15/15 lookups (en la misma ejecucion `henaojara`
    encuentra 9/15 de SUB ES). Probablemente el sitio no tiene entradas `-castellano` para
    estos titulos (en una revision rapida de la portada no aparecio ningun slug
    `-latino`/`-castellano`); no verificado exhaustivamente. Candidato a deshabilitar
    (cuesta 0.25-0.9 s por episodio en paralelo, no aporta nada hoy).
13. **`tioanime`**: 5/15 cobertura, solo SUB ES, un timeout en `vidcache.net`;
    mantener, prioridad baja dentro de SUB ES.
14. **Modelo de datos**: los espanoles solo marcan `audio` = sub|dub y el idioma esta en
    `serverName`. Para `audioLanguage`/`hardsub_language` hay que derivarlo por provider id +
    `serverName`: `*-es` y `(CAST)` -> dub `es`; `(LAT)` -> dub `es-419`; `(SUB ES)` ->
    audio `ja` + hardsub `es`. `jkanime` (Desu ES) -> `ja` + hardsub `es`.
15. **Sin subtitulos** en ningun provider espanol: el selector "Subtitulado -> Espanol" solo
    puede salir de hardsub (`hardsub_language = es`) o de pistas de miruro/opensubtitles.

### 3.4 Valores crudos de idioma observados (para la tabla canonica)

Solo hay pistas de subtitulo en miruro, tatakai y opensubtitles. Codigo crudo ->
etiqueta de ejemplo observada (miruro expone `language` y `label`; el scraper hoy solo
guarda `language`).

**miruro `sun`** (21 codigos): `ar` Arabic; `ch` Chinese (simplificado Y tradicional,
mismo codigo); `en` English (+ variantes de fansub: "English (Commie Modified)", "English
(Forced Crunchyroll)", ...); `fi`; `fr` French; `ge` German; `hi` Hindi; `in` Indonesian;
`it` Italian; `ja` Japanese (SDH); `ko`; `ma` Malay; `mi` "Middle English (English
Honorific, MTBB)" (no es maori); `pi` Pilipino; `po` AMBIGUO: "Polish (Polski...)" y
"Portuguese (Brazil, Crunchyroll)" / "Portuguese (Portugues Brasil...)"; `ru` Russian;
`sp` Spanish: "Espanol Latin America" (LAT) y "Espanol Spanish" (Espana) y "Laos, LA"; `ta`; `te`;
`th` Thai; `vi` Vietnamese.

**miruro `bee` y `bun`** (misma lista): `ar`, `de` (aparece 2 veces), `en`, `es`
("Spanish"), `fr`, `ge`, `it`, `po` ("Portuguese (- Portugues(Brasil))"), `pt`
("Portuguese"), `ru`, `sp` ("Spanish (- Espanol)" y "(- Espanol(Espana))"). Notar que
`es` y `sp` conviven en el mismo provider, y `po` (Brasil) vs `pt`. Tambien variantes
"(2)" en la etiqueta (duplicados) y "English 2".

**miruro `hop`**: `ara`, `en`, `eng`, `fre`, `fra`, `ger`, `id`, `ita`, `ms`, `por`, `rus`,
`spa`, `th`, `vi`, `zh-hans`, `zh-hant` (mezcla de ISO 639-2 con ISO 639-1 y BCP-47).

**tatakai** (valor `language` crudo, que es igual a la etiqueta): `English` (el unico en las
filas conservadas); en la respuesta completa de Toko aparecen ademas `English 2`,
`English (- (Crunchyroll))`, `Portuguese`, `Spanish`, `Language (enm) (English [Honorific]
[MTBB])`, y strings tipo `Portuguese (Portuguese (BR) [Crunchyroll])`.
Toko ademas da `audioLanguage` ya canonico: `en`, `ja`, `es-419`, `fr`, `hi`, `kn`, `ta`, `te`.

**opensubtitles** (36 distintos): `ar`, `bn`, `ca`, `de`, `el`, `en`, `es`, `fa`, `fi`, `fr`,
`hr`, `id`, `it`, `ja`, `ko`, `nl`, `pl`, `pt`, `pt-BR`, `ro`, `ru`, `tr`, `vi`, `zh`,
`zh-TW`, y codigos ISO 639-2 / especiales: `bul`, `ces`, `hun`, `mon`, `msa`, `spl`,
`sqi`, `srp`, `swe`, `zhc`.

**Espanoles (`animeav1`, `tioanime`, `latanime*`, `henaojara*`, `animegratis*`) y
`jkanime`**: ninguna pista; solo `serverName` con sufijos `(SUB ES)`, `(LAT)`, `(CAST)`,
`Desu (ES)`.

Ambiguedades que el util canonico debe resolver con la etiqueta: `po` (pl / pt-BR),
`sp` (es-419 / es), `ch` (zh-Hans / zh-Hant), `mi` (no es mi: "Middle English"),
`pt` vs `po` (pt vs pt-BR), `es` vs `sp` conviviendo, `zhc` (zh-Hant en opensubtitles),
`ge`, `in`, `ma`, `pi`, `tu`/`du` (no observados aqui pero estaban en el spec).

### 3.5 Comparacion con el reporte previo

- `knob` origen 521: **confirmado** (`st2.roburnt10.store` -> 521 directo, 500 via keeply).
- `nebula-animegg` mp4: **sigue roto** (timeouts de 20+ s).
- `hop`: directo falla en el segmento (403 sin Origin); por AniDev OK (12/12).
- miruro sub/dub en serie: **confirmado** (0.6-0.9 s cada uno).
- Toko si esta disponible en esta maquina (imagen local); tarda 70-85 s por episodio.
- Providers espanoles: 91/92 (99 %) reproducen por AniDev sin cambios de codigo.
