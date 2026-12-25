# Feedback toaster and confirmation

Objective: one toaster (with undo) and one confirmation for the whole app, replacing every ad-hoc one.
Branch `feat/feedback-toaster` (worktree `anidev-v2-wt/feedback-toaster`, from `origin/master` b0a2bee8). Delivery: `ask-on-risk`. RDD: off.
Runner: `bunx vitest run <paths>`; gate: `format → check → check:types → test → build`.

## Specs

Design source: canvas https://claude.ai/artifact/EYt8wwKwDRn8kdE5SkGooY. User's choice: "toast b y confirmation c".

- **S1 Toaster (variant B, Ticket).** The user asked to replace every notification with "uncustom toaster que te notifique y que en los lugares que sea necesario tenga la posibilidad de desacer los cambios y que aparezca en el toaster".
  - Bottom right on desktop; full width above the mobile player bar and bottom nav on phones. Left slot: artwork or icon; title, detail line; dashed stub with the action (`Undo`, `Retry`).
  - Kinds: success, removed, added, info, error, working. Every toast has a close button, the ones with an action included.
  - No action: 4 s. With `Undo`: 8 s and a countdown line. Error: stays until closed, or until its action is pressed. Working: stays until it is updated in place. Hover and focus pause the timers.
  - At most 3 visible; the oldest leaves first. Same `id` replaces the toast in place.
  - One polite live region; errors are announced assertively. Reduced motion respected. A toast never takes the focus.
- **S2 Confirmation (variant C).** The user asked: "tambien hay muchas formas de pedir confirmacion y la idea tambien es que las normalice de una sola forma".
  - Popover anchored to the trigger on desktop, kept inside the viewport and flipping when there is no room; bottom sheet on phones; centered box on desktop when there is no visible trigger.
  - Title, one body line, cancel, confirm, and an optional middle action. Tones: `danger` (red) and `default` (brand).
  - The focus starts on cancel; Escape, a press outside and a page swap cancel it; the focus returns to the trigger. One question at a time: a new one cancels the one before it.
- **S3 Both run in plain TypeScript in `src/shared/components/`** (usable from `.astro` scripts and React islands, no React), are drawn above the fullscreen player, and survive view transitions. A toast can be left for after a full page reload.
- **S4 Rule.** Small and reversible: toast with `Undo` only. Reversible but costly: confirmation and `Undo`. Irreversible or affecting others: confirmation, no `Undo`. The row in the lists wins over the rule.
- **S5 Undo is real.** It restores exactly what was removed (order, position, scores, favorites included) and reports a failure with its own error toast. Success is said only after the server accepted, except optimistic changes, which are rolled back on failure with an error toast.
- **S6 Toaster list** (rows T1 to T45 below): every row notifies through S1 with the listed text and undo.
- **S7 Confirmation list** (rows C1 to C27 below): every row follows its "Propuesta".
- **S8 Defects found on the way:** hosts leaving from the mini player, the mobile X or a swipe get the same leave question as the header; quick-search `Clear` empties the list at once (its 60 s cache is invalidated); adding to the queue in a room reports the room's real result; the clear, list and continue calls check `response.ok`.
- **S9 Stay inline:** field errors, `FormAlert` on blocking forms, chat input errors, picker errors inside an open dialog, loading, buffering and empty states, stage cards, resume and next-episode cards, crash notice, enhancement notices, `DirectionToast`.
- **S10 Cleanup:** remove the replaced mechanisms: settings `announce` pill, `confirmPress`, `ConfirmButton`, `ChoiceDialog`/`askChoice` UI, `QueueAddToast`, party `NoticeChip`, `FrameNotice` where the toaster covers it, and copy label swaps. Living docs (`/showcase` entries, `docs/specs/`, `AGENTS.md`) describe the new ones.

## Tasks

- [x] T1 Toaster + confirmation foundation, mounted in the shell, with showcase entries and tests. S1, S2, S3. Delegated. Commit `feat(feedback): add the shared toaster and confirmation`; RED 7 files, GREEN 1245 tests.
- [x] T2 Continue shelf end to end: confirm, toast, undo endpoint, failure rollback. S4, S5, T23, C9. Delegated. Commit `feat(continue): confirm a removal and offer undo`; RED 29 failed, GREEN 1897. Pending in T6: `continue.integration.test.ts` against a migrated Postgres.
- [x] T3 Own queue, player and manga reader. S4, S5, S8, S10. Delegated. Commit `feat(player): report queue and player actions in the toaster`; RED 16 failed, GREEN 4728. `ChoiceDialog` (3+ options) moves to T5. T28 needs nothing: a local reorder cannot fail.
- [x] T4 Settings, account, my list, theme, search, share, downloads. S4, S5, S8, S10. Delegated. Commit `feat(settings): report account and settings actions in the toaster`; GREEN 3964 tests. `PUT /api/user/lists` takes optional `addedAt`/`updatedAt` for undo.
- [x] T5 AniParty, and `ChoiceDialog` replaced by several alternatives in the confirmation. S4, S5, S8, S10. Delegated, after T3 (shares the queue add path and `closePlayer`). Commit `feat(party): ask and report through the shared feedback`; RED 27 failed, GREEN 3576.
- [x] T6 Cleanup of leftovers, docs, full gate, integration and e2e, independent verification. S10. Delegated. Commits bb66fcb4, 692c186a, 809f87ee.

Order: T1, then T2 with T3, then T4, then T5, then T6. At most two writers at once (machine memory); heavy suites run once, in one worker.

## Lists

<!-- lists:start -->

### Lista del toaster

#### Ya avisan, cada una a su manera (22)

| ID  | Acción                                   | Dónde                                    | Hoy                            | Toaster                           | Deshacer            |
| --- | ---------------------------------------- | ---------------------------------------- | ------------------------------ | --------------------------------- | ------------------- |
| T1  | Agregar a la cola (uno o varios)         | player/QueueAddPicker                    | Toast propio, 3,2 s            | 12 songs added to the queue       | Sí                  |
| T2  | Guardar la cola como playlist            | player/QueueColumn                       | Solo lector de pantalla        | Queue saved as a playlist         | Por validar         |
| T3  | Cambiar estado en mi lista               | user/add-to-list                         | Texto en el formulario         | Moved to Completed                | Sí                  |
| T4  | Quitar de mi lista                       | user/add-to-list                         | Texto en el formulario         | Removed from your list            | Sí, validar puntaje |
| T5  | Cambiar un ajuste o un atajo             | settings/settings-page                   | Píldora “Saved”                | Saved                             | Sí                  |
| T6  | Volver un ajuste a su valor inicial      | settings/settings-page                   | Píldora “Back to default”      | Back to default                   | Sí                  |
| T7  | Importar preferencias                    | settings/data-panel                      | Píldora “Preferences imported” | Preferences imported              | Sí                  |
| T8  | Restablecer títulos o todo               | settings/data-panel                      | Píldora “Back to default”      | Settings reset                    | Sí                  |
| T9  | Borrar episodios, capítulos o búsquedas  | settings/privacy-panel                   | Píldora “Cleared”              | Episode progress cleared          | No                  |
| T10 | Cambiar tema, modo o acento              | settings/theme-panel                     | Píldora “Saved”                | Theme saved                       | Sí                  |
| T11 | Editar perfil, avatar o banner           | settings/profile-panel                   | Píldora “Saved”                | Profile saved                     | Parcial             |
| T12 | Cambiar contraseña                       | settings/security-panel                  | Píldora “Password saved”       | Password saved                    | No                  |
| T13 | Fallo al cerrar sesión                   | shared/account-menu                      | Texto del botón                | Could not sign out + Retry        | No                  |
| T14 | Compartir un título                      | shared/share-button                      | Solo lector de pantalla        | Link copied                       | No                  |
| T15 | Copiar curl en la documentación          | shared/api-docs                          | Texto del botón “Copied”       | Copied                            | No                  |
| T16 | Opinar sobre una búsqueda por imagen     | search/image-search                      | Texto en lugar de los botones  | Thanks for the feedback           | No                  |
| T17 | Copiar la invitación a una sala          | party/PeopleTab, RoomHeader, room-ticket | Tres variantes: texto o icono  | Invite link copied                | No                  |
| T18 | Fallo al cambiar permisos o rol          | party/session/manage                     | Aviso propio de la sala        | That did not go through + Retry   | No                  |
| T19 | Pedir algo en la sala y su respuesta     | party/session/asks                       | Aviso propio de la sala        | Ana said yes                      | No                  |
| T20 | Lo que hacen otros en la sala            | party/session/feed                       | Aviso propio, 4,5 s            | Ana cleared the queue             | No                  |
| T21 | Fallo al cambiar audio, video o servidor | player/FrameNotice                       | Aviso sobre el video           | Could not switch to Server 2      | No                  |
| T22 | Idioma no disponible en un capítulo      | player/manga-session                     | Aviso sobre el lector          | Chapter 12 is not available in ES | No                  |

#### No avisan, o esconden el error (23)

| ID  | Acción                                  | Dónde                             | Hoy                              | Toaster                               | Deshacer           |
| --- | --------------------------------------- | --------------------------------- | -------------------------------- | ------------------------------------- | ------------------ |
| T23 | Quitar de “Continue where you left off” | search/continue-shelf (master)    | Nada; el error se calla          | Harbor Lights removed from the list   | Sí, falta endpoint |
| T24 | Quitar una canción de la cola           | player/QueueColumn                | Nada                             | Removed from the queue                | Sí                 |
| T25 | Vaciar “Up next”                        | player/QueueColumn                | Nada                             | Queue cleared                         | Sí                 |
| T26 | Vaciar el historial de la cola          | player/QueueColumn                | Nada                             | History cleared                       | Sí                 |
| T27 | Cerrar el reproductor                   | player/close-player               | Nada; vacía la cola              | Player closed                         | Sí, por construir  |
| T28 | Reordenar arrastrando                   | player/QueueColumn                | Nada (con teclado sí se anuncia) | Solo si falla                         | No                 |
| T29 | Acciones de sala que fallan             | party/session/commands            | Error callado, salvo permisos    | Could not reach the room + Retry      | No                 |
| T30 | Agregar a la cola dentro de una sala    | party/session/actions             | Dice “Added” aunque falle        | Resultado real de la sala             | Sí                 |
| T31 | Quitar o vaciar en la cola de la sala   | party/RoomQueue                   | Nada a quien lo hace             | Room queue cleared                    | Sí, por construir  |
| T32 | Abrir sala con mi cola                  | party/session/start               | Error callado                    | Your queue did not come along + Retry | No                 |
| T33 | Cambio de rol o permisos correcto       | party/session/manage              | Nada a quien lo hace             | Ana is a DJ now                       | Sí                 |
| T34 | Sacar a alguien de la sala              | party/session/manage              | Nada a quien lo hace             | Ana was removed                       | No                 |
| T35 | Fallo al copiar la invitación           | party/RoomHeader                  | Error callado                    | Could not copy the link               | No                 |
| T36 | Fallo al conectar con la TV             | player/cast                       | Error callado                    | Could not connect to the TV + Retry   | No                 |
| T37 | Vaciar búsquedas recientes              | search/quick-search               | Nada                             | Recent searches cleared               | No                 |
| T38 | Fallo al sincronizar ajustes            | settings/account-sync             | Error callado; dice “Saved”      | Saved on this device only + Retry     | No                 |
| T39 | Desvincular proveedor                   | settings/security-panel           | Solo recarga la página           | Google unlinked                       | No                 |
| T40 | Cerrar una sesión o las demás           | settings/security-panel           | Solo recarga la página           | Signed out of the other devices       | No                 |
| T41 | Fallo al vincular proveedor             | settings/security-panel           | Nadie muestra el error           | Could not link Google                 | No                 |
| T42 | Eliminar un tema propio                 | user/theme-editor                 | “Saved” genérico                 | Theme deleted                         | Sí                 |
| T43 | Exportar preferencias                   | settings/data-panel               | Nada                             | Preferences exported                  | No                 |
| T44 | Descargar imagen                        | shared/image-viewer               | Nada                             | Image saved                           | No                 |
| T45 | Restablecer imagen o estilo de letra    | player/SettingsAside, LyricsStage | Nada                             | Back to default                       | Sí                 |

### Lista de confirmaciones

#### Ya piden confirmación (8)

| ID  | Acción                                  | Dónde                  | Hoy                                  | Propuesta                  | Por qué                      |
| --- | --------------------------------------- | ---------------------- | ------------------------------------ | -------------------------- | ---------------------------- |
| C1  | Borrar episodios, capítulos o búsquedas | settings/privacy-panel | Doble clic “Press again”             | Confirmar                  | No se recupera               |
| C2  | Restablecer títulos o todo              | settings/data-panel    | Doble clic “Press again”             | Confirmar + deshacer       | Pierde muchos ajustes        |
| C3  | Cerrar la sala para todos               | party/PeopleTab        | Doble clic “Press again to close it” | Confirmar                  | Saca a todos                 |
| C4  | Ceder el rol de anfitrión               | party/PersonPanel      | Doble clic “Hand the room to…?”      | Confirmar                  | Solo vuelve si lo devuelven  |
| C5  | Sacar a alguien de la sala              | party/PersonPanel      | Doble clic “Remove … for good?”      | Confirmar                  | Es definitivo                |
| C6  | Salir siendo anfitrión                  | party/leave-room       | Ventana propia                       | Confirmar, varias opciones | Cambia de anfitrión o cierra |
| C7  | Reproducir encima de mi cola            | player/prepare-to-play | ChoiceDialog                         | Confirmar, tres opciones   | Reemplaza la cola            |
| C8  | Reproducir encima de la cola de la sala | party/settle-queue     | ChoiceDialog                         | Confirmar, tres opciones   | Afecta a todos               |

#### No la piden y deberían (14)

| ID  | Acción                                     | Dónde                          | Hoy                                 | Propuesta                         | Por qué                               |
| --- | ------------------------------------------ | ------------------------------ | ----------------------------------- | --------------------------------- | ------------------------------------- |
| C9  | Quitar de “Continue where you left off”    | search/continue-shelf (master) | Nada                                | Confirmar + deshacer              | Lo pediste; el progreso se conserva   |
| C10 | Vaciar búsquedas recientes                 | search/quick-search            | Nada                                | Confirmar                         | No se recupera; en ajustes sí se pide |
| C11 | Eliminar un tema propio                    | user/theme-editor              | Nada                                | Confirmar + deshacer              | Se pierde el diseño                   |
| C12 | Importar preferencias                      | settings/data-panel            | Nada                                | Confirmar + deshacer              | Sobrescribe los ajustes               |
| C13 | Quitar de mi lista                         | user/add-to-list               | Nada                                | Confirmar + deshacer              | Pierde el estado del título           |
| C14 | Desvincular proveedor                      | settings/security-panel        | Nada                                | Confirmar                         | Cambia cómo entras                    |
| C15 | Cerrar una sesión o las demás              | settings/security-panel        | Nada                                | Confirmar                         | Saca otros dispositivos               |
| C16 | Vaciar “Up next” o el historial            | player/QueueColumn             | Nada                                | Confirmar + deshacer              | Pierde toda la cola                   |
| C17 | Cerrar el reproductor con cola             | player/close-player            | Nada, también al deslizar           | Confirmar + deshacer              | Vacía cola e historial                |
| C18 | Salir de la sala desde el mini reproductor | player/close-player            | Nada; el anfitrión salta la ventana | Misma ventana que el encabezado   | Puede cerrar la sala                  |
| C19 | Vaciar la cola de la sala                  | party/RoomQueue                | Nada                                | Confirmar                         | Afecta a todos                        |
| C20 | Quitar de la cola algo de otra persona     | party/RoomQueue                | Nada                                | Confirmar                         | Lo agregó alguien más                 |
| C21 | Cambiar el rol o restablecer permisos      | party/PersonPanel              | Nada                                | Confirmar si hay permisos propios | Borra lo personalizado                |
| C22 | Aplicar un preset a los oyentes            | party/RoomRules                | Nada                                | Confirmar si hay permisos propios | Sobrescribe los niveles               |

#### Mejor sin confirmar (5)

| ID  | Acción                               | Dónde                             | Hoy  | Propuesta     | Por qué                      |
| --- | ------------------------------------ | --------------------------------- | ---- | ------------- | ---------------------------- |
| C23 | Cerrar sesión                        | shared/account-menu               | Nada | Sin confirmar | Basta con volver a entrar    |
| C24 | Quitar una canción de mi cola        | player/QueueColumn                | Nada | Solo deshacer | Frecuente y reversible       |
| C25 | Salir de una sala como invitado      | party/RoomHeader                  | Nada | Sin confirmar | Se puede volver a entrar     |
| C26 | Empezar el episodio desde cero       | player/EpisodeOverlay             | Nada | Solo deshacer | Guardar la posición anterior |
| C27 | Restablecer imagen o estilo de letra | player/SettingsAside, LyricsStage | Nada | Solo deshacer | Se restaura con un clic      |

<!-- lists:end -->

## Log

- L1 (2026-12-25, user, verbatim): "hola bro necesito normalizar toda la ux de la aplicaion para ello necesito 2 consas principales la numero 1 es normalizar los mensajes de feedback hay muchas formas de notificar en toda la aplicacion lo que genera mucha divergencia asi que necesito que la localicess toda y las remplaces con uncustom toaster que te notifique y que en los lugares que sea necesario tenga la posibilidad de desacer los cambios y que aparezca en el toaster, y la segunda es que hay acciones como el eliminar de seguir viendo y otras que necesitan verificaion y no la tiene y tambien hay muchas formas de pedir confirmacion y la idea tambien es que las normalice de una sola forma , loq ue me debes entregar ahora es la lista de cosa que requieren toater, tanto las que ya tiene como las que les falta, lista de lo que necesita confirmacion tanto las que tiene como las que no lo tiene, y un mockup de el toaster y la confirmacion con tres variantes y varios ejemplos de cada variante"
- L2 (2026-12-25, user, verbatim): "toast b y confirmation c"
- L3 (2026-12-25, user, verbatim): "si, arranca con la implementacion" (to the six-step plan and the lists of the canvas).
- L4 Decision: no React in the foundation, because half of the callers are plain `.astro` scripts. A `popover="manual"` container and a modal `<dialog>` live in the top layer, so both show above a fullscreen element.
- L5 Verification (2026-12-25): at 809f87ee the unit suite (12146 passed, 397 skipped), `check`, `check:types` and `build` pass, and 25 e2e of party, continue, player, reader and profile pass. The full integration (390 passed, 1 failed) and e2e (142 passed, 2 failed) runs were on 692c186a; the 3 failures are image storage with MinIO off.
- L6 Independent verification: 9 findings, then 3 regressions of their fixes, all corrected and rechecked. Not seen on screen: the language question, the manga reader and casting.
- L7 Limits accepted: a room undo re-adds items as added by whoever pressed it (no protocol change); without a profile, settings stay pending on the device and a theme cannot be saved.
