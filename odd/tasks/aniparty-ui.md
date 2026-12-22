# aniparty-ui — AniParty rooms in the interface, with fine-grained permissions

Objective: put AniParty (backend shipped in `party-rooms-backend`) in the UI following the approved mockups, and let the host decide what each person can do. Branch: `feat/aniparty-ui`. Mockups: claude.ai Design canvas "AniParty mockups" (private to the user). Gate: `format → check → check:types → test → build`.

## Specs

- S1. "tenemos que implementar la aniparty, que ya esta en la api […] usando el estilo de la demas ui de la app y el sistema de diseño de anidev".
- S2. "me falta la gestion de permisos si x participante pude añadir contenido, si puede dar siguiente anterior,puede cambiar la cola de reproducion, puede pausar o no, mas gestion de permisos".
- S3. Eight permissions: `add`, `order`, `remove`, `play`, `skip`, `pick`, `seek`, `rate`. The host always has all of them. DJ and Listener have a level per permission and room (Allow, Ask, Block: S15); the host can override single permissions per person, and changing a role clears that person's overrides.
- S4. A new room starts as: DJ everything, Listener `add` plus asking for `play` and `skip` ("Bring something"). Presets for listeners: "Just watch" (all blocked), "Ask first" (all ask), "Bring something", "Open floor" (all allowed).
- S5. Anyone may take back what they queued themselves, without `remove`.
- S6. Roles, permissions, removing people, handing over the host and closing the room are host only.
- S7. Where a permission is "Ask", pressing the button sends the request; people who may do it accept (it happens) or dismiss it.
- S8. Data the UI needs: member name and avatar; per listed room the host, how many are inside and what is playing; the same preview for someone holding the code who is not inside yet.
- S9. Screens: lobby `/party`, create dialog, join by code or password, room `/party/:code` (player + queue + people), "Watch together" from any player, room strip while browsing. AniParty enters the header nav and replaces Search in the mobile bar (search stays in the header).
- S10. Player copy is plain product language. Shuffle and repeat do not apply inside a room (the room owns the order).
- S11. The user's own queue is untouched by a room: it comes back, paused, when they leave.
- S12. Out: reactions, polls.
- S13. "un chat en la room para que los que esten en la sala se puedan comunicar, que el creador pueda elegir si todos pueden enviar mensaje, solo el y los usuarios que el elija o desabilitar el chat por completo".
- S14. "como spotify que cada elemento en la lista tiene el icono de quien lo añadio".
- S15. "Permitir / Preguntar / Bloquear" for every permission.

## Tasks

- [x] T1 (be5d6470) · S3 S4 S5 S6 · permissions: columns, migration, policy, per-command check, `addedBy`, role/permission/host/remove API
- [x] T2 (be5d6470) · S7 S8 · asks, member profiles, room previews
- [x] T3 (26828102) · S10 S11 · player hooks: controls and queue can be driven by a room; room dock
- [x] T4 (c26bdb26) · S1 S11 · room session client: events, clock, drift, commands
- [x] T8 (030ec67d) · S13 S14 · chat and queue authorship: API and session
- [x] T9 (d32b92a1) · S7 S15 · allow / ask / block: API and session
- [x] T5 (531ea42b, ead15479) · S9 · lobby, create, join, nav, "Watch together"
- [x] T6 (88340ae6, 66e51f73) · S2 S3 S7 S9 S13 S14 S15 · room page, people, permissions, asks, chat
- [x] T7 (dbc41dc8) · docs, showcase entries, browser spec, gate
- [x] T10 (c19a3894 and the commits after it) · one player at a time, automatic change of the room, screens as in the mockups, kick from the list

## Log

- L1 (2026-12-22) user: "bueno papi ahor tenemos que implementar la aniparty, que ya esta en la api, pero que hagau uno mokups sukulentos usando el estilo de la demas ui de la app y el sistema de diseño de anidev para hacer los mukops"
- L2 (2026-12-22) user: "me falta la gestion de permisos si x participante pude añadir contenido, si puede dar siguiente anterior,puede cambiar la cola de reproducion, puede pausar o no, mas gestion de permisos"
- L3 (2026-12-22) user: "Dale, impleméntalo"
- L4 (2026-12-22) decisions: picking an item (`setCurrent`) and adding to an empty room start playback, because someone may hold `pick` or `add` without `play` and the room would stay stopped. "Play next" needs `order` on top of `add`. A removed person cannot come back to that room (otherwise removing from a public room means nothing).
- L5 (2026-12-22) user: "sabes que falta un chat en la room para que los que esten en la sala se puedan comunicar, que el creador pueda elegir si todos pueden enviar mensaje, solo el y los usuarios que el elija o desabilitar el chat por completo"
- L6 (2026-12-22) user: "tambien me gustaria que fuera como spotify que cada elemento en la lista tiene el icono de quien lo añadio"
- L7 (2026-12-22) user: "que los permisos no sea de esquema permitir bloquer y preguntar, siento que es mejor y mas practico" (asked; answer: "Permitir / Preguntar / Bloquear")
- L8 (2026-12-22) decisions: an ask carries the whole command and the server runs it on a yes, so the asker is the author of what they queued. It lasts 60 s. Skipping, going back and seeking expire when the item changes.
- L9 (2026-12-22) decisions: "Watch together" only offers "Open a room": while a person is in a room the player already belongs to it, so there is no second button to add to it. On phones the song bar has no space for the button; the lobby offers the same through "Start with your player". `e2e/ui/party-room.spec.ts` found the room's cards under the player's click layer; they now sit above it.
- L10 (2026-12-22) user: "ya lo probe y hay poco delay si el host pausa el otro tambien pero nal host no le aparecen loscontroles para gestionar la party no lo detecta el unico que parece en party es el que se une"; "no se parece a en nada al mockup, contrasta todo el codigo al diseño del mockup al pie de la letra"; "en ningun momento deben convivir los dos reproductores, si se da a reproducir a otra cosa se cambia el actual"
- L11 (2026-12-22) user: "ahora al enviar un mensaje te deberia llegar una notificacion para poder leerlo sin salir de fullscreen"
- L12 (2026-12-22) user: "falta que el host pueda expullsar de la party"
- L13 (2026-12-22) user: "todavia esta el bug de los dos reproductores, de forma automatica sin darle a nada si alguien que tiene permisos de cambiar lo que esta sonado que se cambie enseguida el la party y de reprodusca"
- L14 (2026-12-22) decisions: opening the page of an episode, song or chapter puts it on for the whole room when the person may add and pick alone (`position: 'now'`, or `setCurrent` if queued); anybody else keeps a still page and the room's picture hides, so two players never meet. Whoever was watching on the page of the previous item is taken to the room. The queue column of any player page shows the room's panel. Skipping is hidden when it is blocked and crossed out when it has to be asked for.
- L15 (2026-12-22) measured: the same second of an episode is not the same frame in every source. Same picture in every language for Frieren 4; up to 1 s in Evangelion 20 and Ouran 11; 16.6 s between two Japanese servers of One Piece 1100; 21.2 s between Japanese and English in Dragon Ball Z 1; 16.2 s and 28.6 s in Naruto 1. Constant within an episode where two points were read (not in Naruto). The room shares the second, so people on those sources see different scenes.
- L16 (2026-12-22) user: "si al el host se le cae la conexion por un segundo el video sigue corriendo no se si esta bien o deberia ser de otra forma solo es pregunta" (answer: intended, the room's clock is on the server)
- L17 (2026-12-22) user: "la notificacion de cambio de contenido y de que se esta moviendo la fila deberia dar mas detalles como el nombre del anime el artista en la musica y el manga" → notices and asks name the anime and episode, the artist or the manga and chapter; skipping says what it lands on, moving says the new place, and an item that ends announces the next one.
