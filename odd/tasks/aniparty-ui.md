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
- S16. "que la fuente se escoja enseguida y las que tiene ideomas o servers con la misma duracion se pueden cambiar y las otras no".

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
- [x] T11 (d2c05606, 6a2c4241, 8a74be68) · playback pages go to the room, host queue preferences, closing the floating player leaves, people who are gone, starting together
- [x] T12 (9c1931db) · presence from the open streams, one membership write for everybody
- [x] T13 (63439e73, 89e875fa, c0cb2bae, b2fcf4ba) · S16 · one cut of the episode per room: lengths of the sources, the host's version, the others off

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
- L18 (2026-12-22) user: "ahora introduciste otro bug mira te voy a explicar como deberia funcionar, 1 hay algo reproduciendo actualmente , le doy click en play, y eso hace una peticion a la pagina de reproduccion ya sea anime musica manga entonces antes de pintar la pagina el sevidor deberia preguntarse este we esta en una party,si no, en este caso si entonce no lo dirije a la pagina de reproduccion sino a la de la parti, pero con el payload de lo que le dio click y antes de pintar la pagina de la party le manda al servidor que es lo que puso a reproducir y que ganas con esto 1 nunca conviven los dos reproductores, dos se corrige el bug de que me abre episodo y no la party 3la respuesta a el cambio de media es mas rapido segundo corriges el bug de que no sigue las preferencias de la cola del host, y tambien al estar en reproductor miniatura no puede cerrar el player, si lo cierras obviamente sales de la party"
- L19 (2026-12-22) user: "tambien debe haber un timer de cuando se guarda la conecion de alguien que abandono la pagina si cierro el app, se mantendria una seccion abierta consumiendo recuros el el servidor, y tambien busca una forma de diferir costos de cpu de forma gratis para esto manda a un subagente que lo investigue"
- L20 (2026-12-22) user: "optra cosa el reloj empieza antes de que los usuarios ni que el anfitrion cargue el video"
- L21 (2026-12-22) decisions: replaces L14. The question "is this person in a party?" is answered in the tab, before the page is requested, not by the server: playback HTML is public and edge-cached, and a room belongs to one tab. The host's "playing something else" preference may empty the room's queue only on the host's own plays; "when nothing is left" runs on the host's device and "exit" just stops. Grace for people who are gone: 120 s, host 240 s, 40 s after the page said it closed. A new item waits for every device, at most 8 s after the first one.
- L22 (2026-12-22) user: "ya hiciste que se requiera secionreal iniciada para poder unirce y crear parties?" → creating and joining need a real account; guests see the lobby and the door, with "Sign in" where the button was.
- L23 (2026-12-22) user: "unirse que lo mande a crear o registrar cuenta tambien" → the door offers both, and both come back to the room.
- L24 (2026-12-22) user: "tanto por codigo como dandole click a una sal publica" → from the lobby a guest goes straight to creating an account and then into the room.
- L25 (2026-12-22) user: "Sí, aplícalas" (the two free CPU savings) → an open stream counts as being in the room, saved for everybody in one write every 30 s, which also ends the streams of people no longer inside. Pages confirm themselves every 4 minutes and sync the clock every 15.
- L26 (2026-12-24) user: "no se no me convence esa solucion" (a notice, then an automatic correction); "no seria mejor que la fuente se escoja enseguida y las que tiene ideomas o servers con la misma duracion se pueden cambiar y las otras no"; "sí, haz la comprobación y si acierta impleméntalo"
- L27 (2026-12-24) measured: length against the real shift of the picture, in 11 episodes. Every pair of sources within 2 s of each other showed the same picture (at most 1 s apart), dubs and servers alike. Different lengths meant a shift in Dragon Ball Z 1 (20 s longer, 21.2 s off), One Piece 1100 (19 s, 25.4 s), Fullmetal Alchemist: Brotherhood 10 (35 s; aligned at minute 3 and 3 s off at minute 18, so comparing one picture would not do) and one server of episode 5 of Death Note (13 s, 7.2 s). It errs on the safe side: the Latin dub of Ouran 11 is 7 s longer and aligned, and it is switched off too. → length alone decides, 2 s of tolerance.
- L28 (2026-12-24) decisions: the server measures (a playlist, or a few bytes of an mp4) once per source and day, only for rooms. Only the host's device may change a version already set; a guest left without sources of that cut plays another one and is told. A WebSocket nobody answers (`astro dev`) now gives way to SSE after 5 s; it used to leave the room on "Going in".
