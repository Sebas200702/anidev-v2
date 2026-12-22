# aniparty-ui — AniParty rooms in the interface, with fine-grained permissions

Objective: put AniParty (backend shipped in `party-rooms-backend`) in the UI following the approved mockups, and let the host decide what each person can do. Branch: `feat/aniparty-ui`. Mockups: claude.ai Design canvas "AniParty mockups" (private to the user). Gate: `format → check → check:types → test → build`.

## Specs

- S1. "tenemos que implementar la aniparty, que ya esta en la api […] usando el estilo de la demas ui de la app y el sistema de diseño de anidev".
- S2. "me falta la gestion de permisos si x participante pude añadir contenido, si puede dar siguiente anterior,puede cambiar la cola de reproducion, puede pausar o no, mas gestion de permisos".
- S3. Eight permissions: `add`, `order`, `remove`, `play`, `skip`, `pick`, `seek`, `rate`. The host always has all of them. DJ and Listener have a set per room; the host can override single permissions per person, and changing a role clears that person's overrides.
- S4. A new room starts as: DJ everything, Listener `add` only ("Bring something"). Presets for listeners: "Just watch" (none), "Bring something" (`add`), "Open floor" (all).
- S5. Anyone may take back what they queued themselves, without `remove`.
- S6. Roles, permissions, removing people, handing over the host and closing the room are host only.
- S7. Someone without `skip` or `play` can ask; people who hold the permission see the request and accept or dismiss it.
- S8. Data the UI needs: member name and avatar; per listed room the host, how many are inside and what is playing; the same preview for someone holding the code who is not inside yet.
- S9. Screens: lobby `/party`, create dialog, join by code or password, room `/party/:code` (player + queue + people), "Watch together" from any player, room strip while browsing. AniParty enters the header nav and replaces Search in the mobile bar (search stays in the header).
- S10. Player copy is plain product language. Shuffle and repeat do not apply inside a room (the room owns the order).
- S11. The user's own queue is untouched by a room: it comes back, paused, when they leave.
- S12. Out: chat, reactions, polls.

## Tasks

- [x] T1 · S3 S4 S5 S6 · permissions: columns, migration, policy, per-command check, `addedBy`, role/permission/host/remove API
- [x] T2 · S7 S8 · asks, member profiles, room previews
- [ ] T3 · S10 S11 · player hooks: controls and queue can be driven by a room; room dock
- [ ] T4 · S1 S11 · room session client: events, clock, drift, commands
- [ ] T5 · S9 · lobby, create, join, nav
- [ ] T6 · S2 S3 S7 S9 · room page, people, permissions, asks, strip
- [ ] T7 · docs, showcase entries, gate

## Log

- L1 (2026-12-22) user: "bueno papi ahor tenemos que implementar la aniparty, que ya esta en la api, pero que hagau uno mokups sukulentos usando el estilo de la demas ui de la app y el sistema de diseño de anidev para hacer los mukops"
- L2 (2026-12-22) user: "me falta la gestion de permisos si x participante pude añadir contenido, si puede dar siguiente anterior,puede cambiar la cola de reproducion, puede pausar o no, mas gestion de permisos"
- L3 (2026-12-22) user: "Dale, impleméntalo"
- L4 (2026-12-22) decisions: picking an item (`setCurrent`) and adding to an empty room start playback, because someone may hold `pick` or `add` without `play` and the room would stay stopped. "Play next" needs `order` on top of `add`. A removed person cannot come back to that room (otherwise removing from a public room means nothing).
