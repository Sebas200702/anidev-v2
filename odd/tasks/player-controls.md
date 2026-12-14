# Player controls — shared control bar, meta line and settings aside

Phases 2 and 3 of the player overhaul (phase 1 is `player-page-layout.md`):
every player gets the same control bar and meta line, and one navigable
settings aside opened by the gear replaces every floating dropdown. Branch
`feat/player-controls`, stacked on `feat/player-layout`.

## Specs

- **S1** — L1: "vamos ahora con el layout interno del reproductor y las configuraciones".
- **S2** — Shared bar (mockup Anatomía, FIG D): hero on the left (play + time, or "next page · pages" for manga), the kind's own icons, then on the fixed right "propios, separador, tuerca, pantalla completa". Icon rule: "Va en la barra lo que se toca mientras se ve o se escucha. Lo que se configura una vez (idioma, calidad, versión, lectura, fondo) va al panel."
- **S3** — Own icons per kind (mockup table): Episodio "Anterior, siguiente, volumen, enviar, imagen en imagen"; Tráiler "Volumen, abrir en YouTube"; Música audio/video "Anterior, siguiente, volumen, letra, cola"; Manga "Página anterior, miniaturas, inmersivo".
- **S4** — Meta line under the bar: left the item line ("S01 · E07 — Título", "Tráiler 1 — Serie", "Artista — Tema", "Cap. 118 — Serie"), right "resumen de lo elegido" (e.g. "Audio JA / Sub ES / 1080p / 1×").
- **S5** — Settings aside (mockup Patrones): "Todo ajuste del reproductor vive en el mismo panel y se construye con estas cuatro piezas. Nada flota sobre la barra." Pieces: section row (icon, label, current value, ›), option (chosen = brand-950 background, brand-700 border, check; disabled stays visible and says why), segmented (2–4 short options) and switch (36×20, square knob).
- **S6** — Behaviour (Patrones FIG D): "Tuerca / S Abre en la raíz", "Pausa Guarda si sonaba", "Navega Sección › detalle · ← vuelve", "Esc / ✕ Reanuda solo si sonaba". Changes apply at once; focus enters the panel on open and returns to the gear on close.
- **S7** — Placement (Patrones FIG E): "Desde 768 px: aside de 360 px sobre el video, a la derecha"; "Móvil: hoja bajo el video, el video queda a la vista"; "Pantalla completa: mismo aside, sobre la imagen".
- **S8** — It replaces "Los menús desplegables de Idioma, Calidad, Mejora y Velocidad, y el panel aparte de Estilo de subtítulos. Reproducción y atajos también viven aquí".
- **S9** — Language model (earlier decision, memory `player-language-two-choices`): the user picks only audio language and subtitle language; subtitles are bound to the source; a dub has no subtitles.
- **S10** — Sections per kind as in the SettingsPanel mockup (episode: Audio y subtítulos, Calidad, Mejora de imagen, Velocidad · Reproducción · Avanzado: Servidor de video; trailer, music and manga with their own groups), with "Avanzado" visible in the root.

## Tasks

| ID | Specs | Task | Route | Commit |
| --- | --- | --- | --- | --- |
| T1 | S2, S4 | Shared `ControlBar` frame (hero · own · gear · fullscreen) and `MetaLine` | inline | |
| T2 | S3 | Episode, trailer, music and manga bars on the shared frame | inline | |
| T3 | S5 | Settings pieces: section row, option, segmented, switch | inline | |
| T4 | S6, S7 | `SettingsAside` shell: navigation stack, pause/resume, focus, placement | inline | |
| T5 | S8, S9, S10 | Episode sections wired to the existing settings state | inline | |
| T6 | S10 | Trailer, music and manga sections | inline | |
| T7 | S8 | Remove the replaced dropdowns and panels | inline | |
| T8 | — | Gate + browser check at 1440 and 390 | inline | |

## Log

- **L1** (2026-12-14): "vamos ahora con el layout interno del reproductor y las configuraciones".
