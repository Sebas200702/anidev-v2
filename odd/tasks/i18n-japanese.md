# Interface translation, Japanese

Seventh added interface language (`ja`, prefix `/ja`), on the same base as the other `i18n-*.md` documents.

## Specs

- **S1** — "Seguir con japonés — Lo traduzco y lo cruzo con los otros siete; sin subir"

## Tasks

- [x] **T1** (S1) — `ja` interface, component dictionaries, closed catalogs, roles, person facts and number style
- [x] **T2** (S1) — Cross review of en and the seven translations: interface and catalogs
- [x] **T3** (S1) — Review sample: `docs/i18n/muestra-japones.xlsx`; marking pending (user)

## Log

- **L1** (2026-12-30): request quoted in S1.
- **L2** (2026-12-30): glossary: です/ます in sentences; アニメ, マンガ, 第{n}話, 主題歌, ルーム, 声優, 制作会社.
- **L3** (2026-12-30): person facts not cross reviewed. No native review. E2E not run.
- **L4** (2026-12-30): a few composed sentences keep a Latin space or period (party notices, lyrics notice, calendar time zone, about sources); the code joins them, not the dictionary.
