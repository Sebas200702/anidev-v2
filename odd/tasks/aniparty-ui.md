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
