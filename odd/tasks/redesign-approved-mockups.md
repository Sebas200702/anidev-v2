# Redesign: approved mockups to code

Bring the mockups approved on 2026-12-27 into the app. Follows `site-redesign.md` (the previous pass, T1-T17 done).
Branch `feat/redesign-approved-mockups` (from `master` v0.89.2), delivery strategy `ask-on-risk`, local commits only: push, PR and merge wait for the user.
Runner: `bun run test`. Gate: `bun run format`, `check`, `check:types`, `test`, `build`. `$PACK` = `/home/sebas2007/Projects/anidev-redesign-handoff/approved-2026-12-27/` (boards as `.dc.html`, renders as `.png`).

## Specs

The board is the source of truth for looks; the live code is the source of truth for behavior and data. Quotes are the user's words.

- **S1 Quiet.** "la idea de anidev es una pagina muy estatica": no looping, entrance or scroll animation, only hover and focus. The home carousel keeps its live autoplay. No white bands, no red, colors only from theme tokens.
- **S2 Blue and diagonals are reserved.** "eso se reserve para los componentes que necesitaan fuerza o que son los mas importantes": only the lead piece of a page, the closing CTA, the AniParty ticket and the landing opening. Everything else is neutral.
- **S3 Square icons.** "colocar los iconos de tabler en corte cuadrado": every Tabler icon has square caps and miter joins, hand-written SVGs included.
- **S4 Section headings.** "solo kanji me gusta mas": title plus small kanji on the same line; no pixel icon, nothing in the left margin. Pixel art stays only where it is large (Discord, CTAs, empty states).
- **S5 Header and footer.** "dale el header y footer c": brand-950 behind the logo that dissolves through pixel squares, no diagonal. The footer has air and no links repeated from the header. Boards: `Header-desktop`, `Footer-desktop`, `Shell-mobile`.
- **S6 Cards.** Vertical: art with pixel corners and the details below, outside the art. The vertical anime card has the title and one line ("TV · Fall 2023"), no episode count ("en la tarjeta de anime queita la tercera linea que dice los capitulos"); the horizontal row keeps the count. Horizontal: neutral row. Characters: character and voice actor split by a neutral diagonal. Staff: the portrait alone fills the art, no anime poster ("porque la tarjeta de staff tiene posters de animes no entiendo"). Artists: the same, portrait alone, no song cover, no top song line, and no preview button in the horizontal row ("en este caso solo impeta el artista"). Character search: the character alone in both views, with the role and the main anime below the name ("el personaje debe segir trallendo su rol"), no voice actor photo or name, and the query stops reading voice actors ("hay que cambia para que solo consulte el personaje"): drop the `va` part of `characterEnrichmentSql` and `voiceActors` from the search card schema, mapper, types, fixture and showcase, after checking the other readers (`search-rows/people.ts`, quick search, top result). Bump the affected `CACHE_VERSIONS`. The "Voiced in" filter stays. The search API loses that field, so T5 names high-risk item 3. The same check applies to `artistEnrichmentSql` once no card shows the top song. Cast cards of the anime and manga pages keep the voice actor. "en la imagenes pequeñas el borde de pixel no se ve bien": small art has plain edges. Horizontal rows that open a page and have nothing at their right end get an arrow, the character-only row included ("me refiero a la que es solo de el personaje"). The character row with the voice actor's photo at the right has no arrow ("esa que tiene el actor esta vien"). Songs: play at the bottom left of the cover, queue and three dots (Spotify, Apple Music, Amazon Music) at the bottom right, text below. Boards: `Cards-final-1` to `Cards-final-5`, `Cards-index`.
- **S7 Cards that do not change.** Search top result ("las de el top result no"), calendar cards, season tiles and every row marked "Se queda igual" in `Cards-index`.
- **S8 View switch.** "lo que tiene que segir esxistiendo es la posibilidad de cambiar entre la vertical y la horizontal" and "la idea es que en todas las secciones puedas elegir como verlo y tambien que todas tenga en cuenta la preferencia". Both views use the new cards. Board: `Cards-view-switch`.
  - Every full list of cards has the switch: the places that have it today, plus the search of characters, staff, artists, studios and magazines, and any other full tab or listing page with cards. It is visible on phone too, search included.
  - The news listing and the AniParty open rooms get it too. Without a switch: calendar (S7), manga chapters, editor review list and media gallery (one layout only), and search "All" (it acts like Overview).
  - One saved preference drives all of them. Today "Show results as" (`search.view`, applied before paint by `settings-boot` through `data-search-view`) reaches only search; it must reach every switch. Same stored key, so nobody loses their choice; the label stops talking only about search. With no preference saved, each place keeps the default it has today.
  - The switch changes the page you are on; the preference is set in Settings.
  - Assumption: Overview sections follow the preference without drawing a switch (they show a few items and "View all"). Carousels and shelves of the home and the landings stay vertical.
  - Catalog HTML is cached at the edge for everyone: the preference is applied on the client, before paint, never on the server.
- **S9 Information card.** One shared component for anime, manga, character, staff, artist, studio and magazine, not for songs. "separa dos scrolls el de la info y el de la secion de la derecha y el de toda la pagina": sticky with its own scroll; the sections scroll with the page. Stacked on phone, no inner scroll. No holes with little data, much data or an empty tab.
- **S10 Detail pages.** "el hero dejalo como lo tiene la app ahora": the live hero does not change. Boards: `Anime-page-*`, `Manga-page-*`, `Character-page-*`. Staff and artist copy the character page; studio and magazine take cards and card. No "Start here", no second season CTA and no closing CTA on any detail page (anime, manga, song, character, staff, artist, studio, magazine), in any tab: "este cta no deberia estar el las paginas de detalles lo mismo los de manga y musica, aqui en estas pestañas tengo pensado otra cosa que por ahora no". The page ends in its last section, then the footer; nothing is built in that place yet.
- **S11 Watch order.** "el time line haslo como esta el reading order [...] el full reading order como esta el timeline ahora [...] deberia llamarse wacth order": the anime section and tab are named "Watch order"; the Overview section looks like the manga "Reading order"; the full page keeps the timeline design. Boards: `Anime-watch-order-desktop`, `Manga-reading-order-desktop`.
- **S12 Song page.** "las letras van incrustadas el el player": no lyrics section and no information card. "falta caratula del anime y boton terciario mejor". Boards: `Song-page-*`.
- **S13 Closing CTAs.** "el ta lo pondria al final en todas las paginas y no en un recuadro sino que ocupen el ancho de la pagina": last section of the page, full width, less than one screen on phone. Only on the home, the anime, manga and music landings, calendar, news and AniParty; never on detail pages (S10). Boards: `Cta-*`.
- **S14 Home.** Order: header, live carousel, first shelf, Continue watching, Spotlight, shelf, Recommended, Discord, Trending now, the other shelves, Latest news, search CTA, footer. Board: `Home-*`. The Spotlight uses clear art when it exists.
- **S15 Anime, manga and music landings.** Boards: `Anime-landing-*`, `Manga-landing-*`, `Music-landing-*`. "episodios recientes" and "los capitulos de hoy" are lists of cards like Continue watching, without progress; in music "this seacons temes lo pondria primero".
- **S16 Product landing.** Boards: `Welcome-*`. "que sea dinamica como la pagina de inicio que cambia cada cierto tiempo en este caso no de orden pero si de info": the content rotates, the section order is fixed. The opening is a carousel of works as anime, manga and songs. The phone board is still being drawn.
- **S17 Out of scope.** Season tiles, calendar cards, player and reader controls, preferences, FAQ, About, Docs, contact, legal and login take only the header, footer and shared parts.

Applies to every task: files up to 150 lines, no `../` imports, components fetch no data, keep SSR streaming, contrast 4.5:1 or better, visible focus, touch targets, phone at 390 and 360, showcase entry updated with the component, `CACHE_VERSIONS` bumped when a cached payload changes.

## Tasks

- [x] T1 (S3, S4) Icons and section headings. Delegated. Commit "put the heading kanji beside the title and square every icon". RED 4 failed, GREEN 5/5; check and check:types exit 0; test 14160 passed, 482 skipped. Real pages not viewed yet. Risk: none.
- [x] T2 (S5) Header and footer. Delegated. Commits "drop the unused emblem props of the section headings" and "rebuild the header, footer and phone tab bar". check and check:types exit 0; test 14168 passed, 482 skipped. Viewed as an isolated render at 1440 and 390; real app, build and e2e pending. The strip date and "Active" status are gone; season and week stay on /anime. Risk: none.
- [x] T3 (S1, S2, S6) Card base: pixel corners, vertical and horizontal patterns, anime and manga cards. Delegated. Commit "add the shared card tile and row and move anime and manga cards to them": `CardTile`, `CardRow`, `card-patterns.css`, `card-row.css`. RED 5 failed, GREEN 5/5; check and check:types exit 0; test 14173 passed, 482 skipped. Isolated renders viewed. Follow-up running: "No image" look and the settings label. The status chip stays on by default ("dejala activa mejor", 2026-12-27), although the boards do not draw it. Risk: none.
- [ ] T4 (S6) Song cards and rows. Delegated, after T3.
- [ ] T5 (S6) People, studio and magazine cards. Delegated, after T3.
- [ ] T6 (S6) Episodes, chapters, continue, related, gallery, news and awards. Delegated, after T3.
- [ ] T7 (S6) Player, reader, onboarding and image search cards. Delegated, after T3.
- [ ] T8 (S6) AniParty ticket, rooms and notices. Delegated, after T3.
- [ ] T9 (S8) View switch in every full list, driven by one preference. Delegated, after T4, T5, T6.
- [ ] T10 (S9) Shared information card. Delegated, after T1.
- [ ] T11 (S10, S11) Anime page and Watch order. After T5, T6, T10. Board approved.
- [ ] T12 (S10, S11) Manga page and reading order. After T5, T6, T10.
- [ ] T13 (S10) Character, staff, artist, studio and magazine pages. After T5, T10.
- [ ] T14 (S12) Song page. After T4.
- [ ] T15 (S13) Closing CTAs. Delegated, after T1.
- [ ] T16 (S14) Home. After T3, T4, T6, T15.
- [ ] T17 (S15) Anime, manga and music landings. After T3, T4, T6, T15.
- [ ] T18 (S16) Product landing. After T3 to T8, T15 and the phone board.
- [ ] T19 (S7, S17) Full pass: e2e, phone and desktop captures against the boards, showcase, docs/specs.

## Log

- L1, 2026-12-27, user request verbatim: "creo que ya podemos ir empezando a implementar".
- L2, approvals on 2026-12-27: CTAs, home, header and footer, anime, manga and music landings, product landing (desktop), cards, song, manga and character pages, information cards. Pending: anime page with the new Watch order, product landing on phone. T11 and T18 wait for them.
- L3, assumption: award, news and article cards count as approved. The user's sentence was ambiguous ("el de premios y las de las noticias, la ficha dentro si como esta ahora"); this reading was stated twice and not corrected.
- L4, two finished fixes live on their own local branches and are not part of this one: `fix/pixel-art-accent` (469b759e4) and `feat/calendar-year-picker` (820581afb).
- L6, 2026-12-27, user correction verbatim: "un unico cambio porque la tarjeta de staff tiene posters de animes no entiendo". S6 changed; only T5 is affected and it has not started. Then, on artist cards, verbatim: "la de artista tambien va solo con la foto en este caso solo impeta el artista y tambien e la horizontal no hay preview".
- L7, 2026-12-27, user correction verbatim, on the table of the `Cards-view-switch` board: "y esto la idea es que en todas las secciones puedas elegir como verlo y tambien que todas tenga en cuenta la preferencia". S8 and T9 widened.
- L8, 2026-12-27, user corrections verbatim: "el el personaje falta la flecha para entrar tambien", then "no esa que tiene el actor esta vien me refiero a la que es solo de el personaje", then "en la vusque de personaje donde solo importa el personaje ahi tambien debe estar solo el personaje, hay que cambia para que solo consulte el personaje". S6 and T5 widened to the search query.
- L9, 2026-12-27, user correction verbatim: "en la tarjeta de anime queita la tercera linea que dice los capitulos". S6 changed, sent to the T3 writer.
- L10, 2026-12-27, user correction verbatim, on the character search card: "el personaje debe segir trallendo su rol". The query keeps the role and the main anime; only the voice actors go.
- L11, 2026-12-27, approval and correction verbatim: "apruebo anime, pero ten algo en cuenta este cta no deberia estar el las paginas de detalles lo mismo los de manga y musica, aqui en estas pestañas tengo pensado otra cosa que por ahora no". The anime page is approved; S10 and S13 changed. Only the product landing on phone is still pending.
- L12, 2026-12-27, user request verbatim: "tambien el cta de discord hazlo mas llamativo". The Discord section of the home (S14, T16) is being redrawn; T16 waits for its approval.
- L5, the machine has about 2.7 GB of memory free: at most two writers at a time, heavy commands once per task.
