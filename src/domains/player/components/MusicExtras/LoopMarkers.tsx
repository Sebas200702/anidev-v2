/**
 * LoopMarkers — the A and B markers and the loop region over the timeline.
 *
 * @module domains/player/components/MusicExtras/LoopMarkers
 * @remarks
 * Rendered inside the timeline's overlay slot, so percentages refer to the
 * track width: `brand-300` markers with their letter and a tinted region
 * between them (music.html FIG. 08).
 */

/** Props of {@link LoopMarkers}. */
export interface LoopMarkersProps {
  a?: number
  b?: number
  duration: number
}

const percent = (seconds: number, duration: number) =>
  `${Math.min(Math.max(seconds / duration, 0), 1) * 100}%`

function Marker(props: Readonly<{ letter: string; left: string }>) {
  return (
    <span
      aria-hidden="true"
      style={{ '--at': props.left } as never}
      className="bg-brand-300 pointer-events-none absolute top-1 bottom-1 left-(--at) w-0.5 -translate-x-1/2"
    >
      <b className="font-label text-brand-300 absolute -top-2.5 left-1/2 -translate-x-1/2 text-[9px] leading-none">
        {props.letter}
      </b>
    </span>
  )
}

/** Markers over a timeline of `duration` seconds. */
export function LoopMarkers({ a, b, duration }: Readonly<LoopMarkersProps>) {
  if (duration <= 0 || a === undefined) return null
  const start = percent(a, duration)
  return (
    <>
      {b === undefined ? null : (
        <span
          aria-hidden="true"
          style={{ '--from': start, '--to': percent(b, duration) } as never}
          className="bg-brand-300/25 pointer-events-none absolute inset-y-2.5 left-(--from) right-[calc(100%-var(--to))]"
        />
      )}
      <Marker letter="A" left={start} />
      {b === undefined ? null : (
        <Marker letter="B" left={percent(b, duration)} />
      )}
    </>
  )
}
