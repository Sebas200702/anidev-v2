# Image search — anime by image, embedding in the browser

Search the catalog with an image: the browser computes the embedding and PostgreSQL (`pgvector`)
finds the nearest media. Strategy and resource budget: `docs/research/image-search.md`. Spans
`anidev-v2` (schema, API, client) and `anime-scraper-v2` (indexing). Not started: T0 is this
documentation, with no behavior delta.

## Specs

- **S1** — L1: "Como podríamos adaptar esa estrategia aqui en este proyecto, teniendo en cuenta que el vps es de 4 núcleos 8 de ram y normalmente la app con todo el stack gasta 20% de cpu y 2.5 GB de ram".
- **S2** — First delivery scope (L2): "Solo anime".
- **S3** — Index (L2): "Para un sistema que pretende crecer y donde la velocidad de búsqueda es importante, mi elección final sería pgvector."
- **S4** — Episodes (L2): "Miniaturas de episode_media".

## Tasks

| ID  | Specs  | Task                                                                                         | Route  | Commit   |
| --- | ------ | -------------------------------------------------------------------------------------------- | ------ | -------- |
| T0  | S1     | Strategy document, this feature document and the roadmap entry                               | inline | f9df175f |
| T1  | S1     | Model evaluation: query set, recall@1 / recall@10 for the candidate models, licence check    | —      | —        |
| T2  | S3     | PostgreSQL image with pgvector (dev, CI, production) and the `vector` extension migration    | —      | —        |
| T3  | S2, S3 | `anime_media_embedding` schema and HNSW index; mirror in the scraper                         | —      | —        |
| T4  | S2     | Scraper `imageEmbedding` source: task generator, ONNX inference on CPU, upsert               | —      | —        |
| T5  | S2, S3 | `POST /api/search/image`: validation, vector query, cards, rate limit, parental floor        | —      | —        |
| T6  | S2     | Client: image panel in search, Web Worker inference, CSP and client-budget changes           | —      | —        |
| T7  | S1     | Gate, parity test, E2E and resource readings on the VPS                                      | —      | —        |
| T8  | S4     | Episodes: index `episode_media` thumbnails with the same pipeline (after T1–T7)              | —      | —        |

## Log

- **L1** (2026-12-15): "Como podríamos adaptar esa estrategia aqui en este proyecto, teniendo en cuenta que el vps es de 4 núcleos 8 de ram y normalmente la app con todo el stack gasta 20% de cpu y 2.5 GB de ram" — attached: "Búsqueda por imagen en catálogo de anime: opciones de bajo coste" (PDF, 2026-12-15).
- **L2** (2026-12-15): decisions answered by the user. Scope of the first delivery: "Solo anime". Index, chosen over `bytea` scanned in the app's memory and over an index downloaded by the browser: "Para un sistema que pretende crecer y donde la velocidad de búsqueda es importante, mi elección final sería pgvector. No sacrificaría el rendimiento futuro únicamente por ahorrar una dependencia." Episodes: "Miniaturas de episode_media (Recomendado)".
- **L3** (2026-12-15): "Recomiendas upgradear el vps ?" — answer recorded in section 2 of the strategy document: not for this delivery (estimated about 3 GB of 8 in normal use); revisit for server-side inference (characters) or a full episode-frame index.
- **L4** (2026-12-15): "Añade la documentación en una nueva rama la estrategia siguiendo las convenciones del repo" — T0.
