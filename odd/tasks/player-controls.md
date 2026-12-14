# Player controls — shared control bar, meta line and settings aside

Phases 2 and 3 of the player overhaul (phase 1 is `player-page-layout.md`):
every player gets the same control bar and meta line, and one navigable
settings aside opened by the gear replaces every floating dropdown. Branch
`feat/player-controls`, stacked on `feat/player-layout`.

## Specs

- **S1** — L1: "vamos ahora con el layout interno del reproductor y las configuraciones".
- **S2** — Shared bar, one row, as drawn in each kind's figure (Main, Trailer, MusicAudio, MusicVideo, Manga, MobilePage): hero, time, timeline, time, then the kind's icons with a separator after the playback controls, the gear among the icons where the figure puts it, fullscreen last; the meta line below. Phone (MobilePage): one row "play, 12:48 / 24:00, icons │ gear, fullscreen", the timeline a thin bar above. The open gear has the brand border and fill and turns 30°. Notices are a dashed chip on the frame ("Aviso · en pausa"), not text in the meta line. (L2: the figures win over the written Anatomía rule.)
- **S3** — Icons per kind, in the figures' order: Episode "Episodio anterior, Episodio siguiente, Volumen │ Ajustes, Enviar a pantalla, Imagen en imagen, Pantalla completa"; Trailer "Volumen │ Ajustes, Abrir en YouTube, Pantalla completa"; Music audio and video "Tema anterior, Tema siguiente, Volumen │ Letra, Cola, Ajustes, Pantalla completa"; Manga "Página anterior, Miniaturas │ Ajustes, Modo inmersivo, Pantalla completa".
- **S4** — Meta line under the bar: left the item line ("S01 · E07 — Like a Fairy Tale", "Tráiler 1 — Sousou no Frieren", "YOASOBI — Idol", "Cap. 118 — Sousou no Frieren"), right as drawn: episode "Audio JA / Sub ES / 1080p / 1×"; trailer "YouTube · 720p / Sub ES / 1×"; music audio "OP · [Oshi no Ko] / Siguiente · Ziyoou-vachi — Mephisto", music video "Video · 1080p / TV size / Siguiente · Ziyoou-vachi"; manga "ES / Doble página / Der. a izq. / Ancho".
- **S5** — Settings aside (mockup Patrones): "Todo ajuste del reproductor vive en el mismo panel y se construye con estas cuatro piezas. Nada flota sobre la barra." Pieces: section row (icon, label, current value, ›), option (chosen = brand-950 background, brand-700 border, check; disabled stays visible and says why), segmented (2–4 short options) and switch (36×20, square knob).
- **S6** — Behaviour (Patrones FIG D): "Tuerca / S Abre en la raíz", "Pausa Guarda si sonaba", "Navega Sección › detalle · ← vuelve", "Esc / ✕ Reanuda solo si sonaba". Changes apply at once; focus enters the panel on open and returns to the gear on close.
- **S7** — Placement (Patrones FIG E): "Desde 768 px: aside de 360 px sobre el video, a la derecha"; "Móvil: hoja bajo el video, el video queda a la vista"; "Pantalla completa: mismo aside, sobre la imagen".
- **S8** — It replaces "Los menús desplegables de Idioma, Calidad, Mejora y Velocidad, y el panel aparte de Estilo de subtítulos. Reproducción y atajos también viven aquí".
- **S9** — Language model (earlier decision, memory `player-language-two-choices`): the user picks only audio language and subtitle language; subtitles are bound to the source; a dub has no subtitles.
- **S10** — Sections per kind as in the SettingsPanel mockup (episode: Audio y subtítulos, Calidad, Mejora de imagen, Velocidad · Reproducción · Avanzado: Servidor de video; trailer, music and manga with their own groups), with "Avanzado" visible in the root.

## Tasks

| ID  | Specs       | Task                                                                      | Route  | Commit |
| --- | ----------- | ------------------------------------------------------------------------- | ------ | ------ |
| T1  | S2, S4      | Shared `ControlBar` frame (hero · own · gear · fullscreen) and `MetaLine` | inline |        |
| T2  | S3          | Episode, trailer, music and manga bars on the shared frame                | inline |        |
| T3  | S5          | Settings pieces: section row, option, segmented, switch                   | inline |        |
| T4  | S6, S7      | `SettingsAside` shell: navigation stack, pause/resume, focus, placement   | inline |        |
| T5  | S8, S9, S10 | Episode sections wired to the existing settings state                     | inline |        |
| T6  | S10         | Trailer, music and manga sections                                         | inline |        |
| T7  | S8          | Remove the replaced dropdowns and panels                                  | inline |        |
| T8  | —           | Gate + browser check at 1440 and 390                                      | inline |        |

## Log

- **L1** (2026-12-14): "vamos ahora con el layout interno del reproductor y las configuraciones".
- **L2** (2026-12-14): the user asked "verifica el diseño donde ivan ubicados los botones comparados con el mockup, los que quedaron por fuera del menu de configuracion". The comparison found a three-row bar instead of one row, icons in another order than each figure, extra manga chapter buttons and music chips, notices in the meta line, and a different right side of the meta line for music, trailer and manga. The user chose "Yes, match the figures": S2, S3 and S4 rewritten from the figures; T1, T2 reopened.
- **L3** (2026-12-14): the user added "algo que quito elmockup y si debe estar todos ecepto el trailer son compatibles con chromecast". Cast sits after the gear (as in the episode figure) on episode, music (audio and video) and manga; the trailer has none. Music now casts its audio track too (`format: 'audio'`, `audio/mpeg`). Manga has no cast target yet, so its button stays hidden until the reader can cast pages. The manga figure's "Modo inmersivo" and "Pantalla completa" are one action in the app (the immersive reader is the fullscreen reader), so the bar shows one button labelled "Immersive mode".
