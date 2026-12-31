# Interface translation, Brazilian Portuguese

Second interface language (`pt-BR`, prefix `/pt`), on the base built for Spanish (`i18n-spanish.md`, which holds the specs and scope).

## Specs

- **S1** — "pueno la traduccion a español quedo bien continua con los siguientes ideomas"

## Tasks

- [x] **T1** (S1) — Remove the Spanish-only checks so a language is data: registry, dictionaries, closed phrases, page titles, news dates
- [x] **T2** (S1) — `pt-BR` interface, component dictionaries, closed catalogs, roles and person facts
- [x] **T3** (S1) — Review sample: `docs/i18n/muestra-portugues.xlsx`; marking pending (user)
- [x] **T4** (S1) — Numbers in the page language (`@shared/i18n/format/number`), plus the party and news dates still fixed to Spanish

## Log

- **L1** (2026-12-30): original request, quoted in S1.
- **L2** (2026-12-30): glossary: "você"; mangá; opening → abertura; ending → encerramento; anime, AniDev, AniParty, OVA, ONA, shonen, shojo, seinen, josei kept.
- **L3** (2026-12-30): translations are machine written, not checked by a person. Composed phrases with `{noun}` can disagree in gender.
- **L4** (2026-12-30): checked in a browser: `/pt` and `/pt/anime` only. E2E not run.
- **L5** (2026-12-30): user asked for an outside review with Gemini (Antigravity CLI) of Spanish and Portuguese. 12 of 23 batches done before the quota ran out; 135 corrections applied, 9 rejected. Pending: closed catalogs, person facts, part of library and account.
- **L6** (2026-12-30): glossary lessons for the next languages: count "anime/manga" takes the plural of the language; "play" in party rooms is "reproducir/reproduzir"; `{time}` in party is a clock time; "Now" in year ranges means "present".
