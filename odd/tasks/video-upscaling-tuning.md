# Video upscaling tuning

Sharper and smoother upscaling in the player, above all for old SD anime, at a lower GPU cost.
Measurements and decisions: `docs/research/player-upscalers.md`, section 6.

## Specs

- S1: "suavice mucho mejor los bordes y de la sensacion de mas resolucion sobre todo en animes algo antiguos"
- S2: "mejorar el rendimiento al mismo tiempo"
- S3: "primero provemos y optimisemos al maximo las que tenemos y luego buscamos otras"
- S4: "el fsr casi no hace nada no se puede mejorar mas?"
- S5: "no hay filtros que suavicen mas los bordes?"
- S6: "crea mas presest de calidad performance, medium, high quality, ultra quality, rtx+ ultra quality, y la posibilidad de mover todos los parametros"
- S7: "en ves de decir cuantos fotogramas se pieden muestren los fps en tiempo real, la latencia y eso"
- S8: "y si descarga esos shaders tambien"
- S9: "si ¿Añado Restore Soft como opción "líneas suaves"?"
- S10: "corrige que al cambiar de capitulo o fuente sale que no se puede procesar y el bug que no puedo darle click a ninguna de esos elemento ya que el click lo agarra el video"

## Tasks

- [x] T1 (S3) Real-GPU bench: `scripts/bench-player-filters.mjs`
- [x] T2 (S2) Shared texture reads, `shader-f16`, output capped to the box, GPU-aware frame time
- [x] T3 (S1) EASU fit, second restore for SD, denoise before the CNN, new presets
- [x] T4 (S4) Light restore in the FSR mode
- [x] T5 (S5) Edge smoothing pass and setting
- [x] T8 (S6) Five presets, stored-preference migration, sliders and network controls
- [x] T9 (S7) Live readout: FPS, latency, load, resolutions
- [x] T10 (S8) ArtCNN (not adopted) and Restore Soft measured
- [x] T12 (S9) "Soft lines" switch, off by default
- [x] T13 (S10) No failure when the source changes; overlays above the click area
- [x] T11 (S3) Shrink first when the box is smaller than the video
- [x] T6 (S1) The user checked real episodes: Ultra+ at 1080p and Medium at 4K hold 24 fps

## Log

- L1: "siento que se puede mejorara las tecnologia de rescalado para los videos [...] primero provemos y optimisemos al maximo las que tenemos y luego buscamos otras"
- L2: FSR 2-4 and DLSS (including its unofficial ports) rejected: they need game-engine inputs.
- L3: the top preset is named "Ultra+", with "For RTX-class graphics cards" as its hint: no RTX technology runs in it.
- L4: T13 cause: a new source reports its size before its first frame (`readyState` 1) and the GPU copy threw. Checked live on WebGPU and WebGL2: next episode, other server, notice clicks docked and fullscreen.
- L5: "subelo asi despues no preocupamos por chromecast". Filters on Chromecast are out of scope here.
