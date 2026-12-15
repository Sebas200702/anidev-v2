# franchise-watch-order — quick access to a franchise's seasons/parts in order

Branch `claude/modest-rubin-lrqpfb` · runner `bun run test` (Vitest) + `anime-watch-order.integration` (real Postgres), gate `format → check → check:types → test → build`

## Specs

- S1 Ordered access to seasons and parts: "debería existir un componente que ordene las diferentes partes y temporadas de manera sencilla para evitar confusiones".
- S2 Quick access that redirects: "debería existir un acceso rápido que muestre el orden y te redirija a la temporada específica".
- S3 Disambiguate same-name parts without remembering names/dates: "Hay dos partes 3 una de 2014 y la de 2015" + "Recordar nombres o fechas es complicado"; streaming services number seasons differently from the catalog ("Netflix maneja las temporadas diferente a el registro que yo uso").

## Tasks

- [x] T1 S1,S3 — `animeWatchOrderRepository.getSequelChain` (recursive CTE over `Sequel`/`Prequel`, both directions, cycle-safe, parental floor, airing order, cap 60) + integration test
- [x] T2 S3 — `mapWatchOrderEntries` (position, premiere label `Spring 2014`, current flag) + `animeWatchOrderService.getWatchOrder` (`[]` for standalone titles) + unit tests
- [x] T3 S1,S2 — `AnimeWatchOrder` component (`section` / `compact` variants) + helpers tests + showcase entry and fixture
- [x] T4 S2 — wired atop the detail-page aside (every tab) and, collapsed, in the episode watch-page aside
- [x] T5 S2 — hero shortcut "Watch order 3/5" → scrolls to the list; current title shown in full (L3)

## Log

- L1 (2026-12-14, verbatim): "Eso es de como manejan las temporadas ejemplo Netflix maneja las temporadas diferente a el registro que yo uso , entonces verifica si no estás en la temporada 3 parte 2 en lugar de la parte 1" / "Hay dos partes 3 una de 2014 y la de 2015" / "Ahora que me dices eso debería existir un componente que ordene las diferentes partes y temporadas de manera sencilla para evitar confusiones" / "Bro un cambio las temporadas son difíciles de seguir debería existir un acceso rápido que muestre el orden y te redirija a la temporada específica" / "Recordar nombres o fechas es complicado"
- L2 Decision: entries are labeled by position + premiere, never "Season N", since that number is exactly what disagrees between services (S3). Only sequel/prequel links are followed; side stories, spin-offs and recaps stay in the Related tab. Entries link to the detail page (episode 1 of another entry may not exist in the catalog).
- L3 (2026-12-14) Review on desktop: the list sits below the fold and the current entry's title was clamped ("…2nd Season" lost). A custom-select redesign was tried and rejected ("Me gusta más la primera opción la de la lista solo corrige los detalles que comentaste"). Fixes: a "Watch order 3/5" shortcut in the hero actions that scrolls to the list (the page scrolls inside `#app` and the client router swallows hash links, so a small script does the scroll and focuses the heading), and the current entry's title is never clamped.
