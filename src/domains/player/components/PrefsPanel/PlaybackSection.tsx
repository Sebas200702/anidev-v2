/**
 * Reproducción section (FIG. 14).
 *
 * @module domains/player/components/PrefsPanel/PlaybackSection
 */
import {
  CROSSFADE_CHOICES,
  MINI_MAX_WIDTH_PX,
  MINI_MIN_WIDTH_PX,
} from '@player/constants'
import type { PlayerPrefs } from '@player/types'
import {
  RESUME_LABEL,
  RESUME_OPTIONS,
  SKIP_LABEL,
  SKIP_OPTIONS,
  SNAP_LABEL,
  SNAP_OPTIONS,
} from './constants'
import { Group, Row, Segmented, Slider, Toggle } from './rows'

/** Props shared by the sections that edit {@link PlayerPrefs}. */
export interface PrefsSectionProps {
  prefs: PlayerPrefs
  onChange: (change: (prefs: PlayerPrefs) => PlayerPrefs) => void
}

/** Video, music and mini-player preferences. */
export function PlaybackSection({ prefs, onChange }: PrefsSectionProps) {
  const setVideo = (change: Partial<PlayerPrefs['video']>) =>
    onChange((current) => ({
      ...current,
      video: { ...current.video, ...change },
    }))
  const setMini = (change: Partial<PlayerPrefs['mini']>) =>
    onChange((current) => ({
      ...current,
      mini: { ...current.mini, ...change },
    }))
  return (
    <div className="flex flex-col">
      <Group title="General" />
      <Row
        label="Siguiente automático"
        hint="Añade el siguiente episodio a la cola al empezar uno."
      >
        <Toggle
          label="Siguiente automático"
          isOn={prefs.video.autoEnqueueNext}
          onChange={(autoEnqueueNext) => setVideo({ autoEnqueueNext })}
        />
      </Row>
      <Row
        label="Omitir opening / ending"
        hint="Muestra el botón «Omitir» o salta solo."
      >
        <Segmented
          label="Omitir opening / ending"
          options={SKIP_OPTIONS}
          value={prefs.video.skipSegments}
          text={SKIP_LABEL}
          onSelect={(skipSegments) => setVideo({ skipSegments })}
        />
      </Row>
      <Row label="Al volver a un episodio">
        <Segmented
          label="Al volver a un episodio"
          options={RESUME_OPTIONS}
          value={prefs.video.resume}
          text={RESUME_LABEL}
          onSelect={(resume) => setVideo({ resume })}
        />
      </Row>
      <Row
        label="Vista previa al pasar el cursor"
        hint="Muestra una vista previa al mantener el cursor sobre una canción o tema."
      >
        <Toggle
          label="Vista previa al pasar el cursor"
          isOn={prefs.previewOnHover}
          onChange={(previewOnHover) =>
            onChange((current) => ({ ...current, previewOnHover }))
          }
        />
      </Row>
      <Row label="Fundido entre pistas" hint="Solo música.">
        <Slider
          label="Fundido entre pistas"
          value={prefs.crossfadeSeconds}
          min={0}
          max={Math.max(...CROSSFADE_CHOICES)}
          step={1}
          unit="s"
          onChange={(crossfadeSeconds) =>
            onChange((current) => ({ ...current, crossfadeSeconds }))
          }
        />
      </Row>
      <Group title="Mini-reproductor" />
      <Row
        label="Flotar al hacer scroll"
        hint="Al bajar por la página, el video pasa a un mini-reproductor."
      >
        <Toggle
          label="Flotar al hacer scroll"
          isOn={prefs.floatOnScroll}
          onChange={(floatOnScroll) =>
            onChange((current) => ({ ...current, floatOnScroll }))
          }
        />
      </Row>
      <Row label="Posiciones del mini">
        <Segmented
          label="Posiciones del mini"
          options={SNAP_OPTIONS}
          value={prefs.mini.snap}
          text={SNAP_LABEL}
          onSelect={(snap) => setMini({ snap })}
        />
      </Row>
      <Row label="Tamaño del mini">
        <Slider
          label="Tamaño del mini"
          value={prefs.mini.width}
          min={MINI_MIN_WIDTH_PX}
          max={MINI_MAX_WIDTH_PX}
          step={20}
          unit="px"
          onChange={(width) => setMini({ width })}
        />
      </Row>
    </div>
  )
}
