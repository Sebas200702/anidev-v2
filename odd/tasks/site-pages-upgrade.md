# Site pages upgrade

Objective: turn /docs into an interactive API console and lift /faq, /contact, /privacy and /terms from plain prose to finished, designed pages.
Branch: `fix/prod-e2e-bugs` (worktree `../anidev-v2-e2e-fixes`). Delivery: ask-on-risk. Runner: Vitest (`bun run test`), Playwright e2e for page wiring.

## Specs

- S1 (user, verbatim): "la documentacion de la api le podemos meter mas esfuerzo a todas las paginas estan muy basicas estan muy sencillas vamos a darle una mejora exponecial"
- S2 /docs, user choice "Interactive console (Recommended)": "Developer-portal style: sidebar of endpoints grouped by domain, each endpoint with method badge, params table, code samples in curl/JS/Python tabs, a REAL example response fetched from the live API at render, plus a 'Try it' panel (small React island) that sends the request from the browser and shows status, timing and JSON. Endpoint list generated from the real routes/Zod schemas so it can't drift."
- S3 /faq, /contact, /privacy, /terms: no longer a narrow prose column with empty space; each page gets a designed layout consistent with the home and the new /about (same visual language), richer structure and real content where it helps. Assumption: copy stays factually accurate to the code (privacy/terms facts already verified).
- S4 Every new presentational component is registered in /showcase; repo rules from AGENTS.md apply (≤150 lines/file, presentational-container, tokens only, zero-JS except the Try-it island).

## Tasks

- T1 S2,S4 — /docs interactive console — delegated (parallel unit A) — pending
- T2 S3,S4 — content pages redesign (faq, contact, privacy, terms + shared layout) — delegated (parallel unit B) — pending
- T3 S1 — browser review of all pages, full gate, commit — inline — pending

## Log

- L1 (2026-12-16, user): "la documentacion de la api le podemos meter mas esfuerzo a todas las paginas estan muy basicas estan muy sencillas vamos a darle una mejora exponecial"
- L2: /docs direction chosen: Interactive console. Writer reason: two independent units with disjoint surfaces, each several hundred lines.
