/**
 * MusicExtrasChips — what is active on the bar: sleep, loop and the warning.
 *
 * @module domains/player/components/MusicExtras/MusicExtrasChips
 * @remarks
 * "Activo en la barra" of music.html FIG. 08: a chip per active extra with a
 * clear button, and, in the last 30 s of a timed sleep, the "Pausando en N s ·
 * Cancelar" notice.
 */
import { IconMoon, IconRepeat, IconX } from '@tabler/icons-react'

/** Props of {@link MusicExtrasChips}. */
export interface MusicExtrasChipsProps {
  /** Chip text of a running sleep (`Sueño 24:10`); `undefined` when off. */
  sleepText?: string
  /** Chip text of a loop (`A 0:42 – B 1:10`); `undefined` when off. */
  loopText?: string
  /** Seconds left while the sleep warns; `undefined` otherwise. */
  warningSeconds?: number
  onCancelSleep: () => void
  onClearLoop: () => void
}

const CHIP =
  'font-label border-brand-300 bg-brand-950 text-editorial-ink inline-flex h-7 items-center gap-1.5 rounded-editorial border pr-1 pl-2 text-[10px] tracking-[0.14em] uppercase tabular-nums'

const CLEAR =
  'focus-visible:outline-focus grid size-5 cursor-pointer place-items-center rounded-editorial hover:bg-white/10 focus-visible:outline-2'

function Chip(props: {
  icon: 'sleep' | 'loop'
  text: string
  clearLabel: string
  onClear: () => void
}) {
  const Icon = props.icon === 'sleep' ? IconMoon : IconRepeat
  return (
    <span className={CHIP}>
      <Icon aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
      {props.text}
      <button
        type="button"
        aria-label={props.clearLabel}
        className={CLEAR}
        onClick={props.onClear}
      >
        <IconX aria-hidden="true" className="size-3.5" strokeWidth={2} />
      </button>
    </span>
  )
}

/** Chips of the active extras. Renders nothing when none is active. */
export function MusicExtrasChips(props: MusicExtrasChipsProps) {
  const { sleepText, loopText, warningSeconds } = props
  if (!sleepText && !loopText) return null
  return (
    <>
      {sleepText ? (
        <Chip
          icon="sleep"
          text={sleepText}
          clearLabel="Cancelar el sueño"
          onClear={props.onCancelSleep}
        />
      ) : null}
      {loopText ? (
        <Chip
          icon="loop"
          text={loopText}
          clearLabel="Quitar el bucle"
          onClear={props.onClearLoop}
        />
      ) : null}
      {warningSeconds === undefined ? null : (
        <p
          role="status"
          className="font-label bg-surface-raised flex basis-full items-center gap-2 rounded-editorial border-2 border-neutral-500 px-3 py-2 text-[11px] tracking-[0.14em] text-neutral-50 uppercase"
        >
          <IconMoon aria-hidden="true" className="size-4" strokeWidth={1.75} />
          Pausando en {warningSeconds} s ·
          <button
            type="button"
            onClick={props.onCancelSleep}
            className="focus-visible:outline-focus text-editorial-ink cursor-pointer underline focus-visible:outline-2"
          >
            Cancelar
          </button>
        </p>
      )}
    </>
  )
}
