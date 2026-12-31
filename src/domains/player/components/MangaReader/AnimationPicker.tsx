/**
 * AnimationPicker — the four page animations with a looping preview each.
 *
 * @module domains/player/components/MangaReader/AnimationPicker
 * @remarks
 * Mockup FIG. 17: option cards over a black stage, the chosen one outlined
 * `brand-700` with a check. Previews loop with the Web Animations API and
 * stay on their first frame under reduced motion.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  PAGE_ANIMATIONS,
  type PageAnimation,
} from '@player/utils/manga-animation'
import { IconCheck } from '@tabler/icons-react'
import { useEffect, useRef } from 'react'

const LABELS: Record<PageAnimation, string> = {
  none: 'None',
  slide: 'Slide',
  fade: 'Fade',
  curl: 'Page turn',
}

const KEYFRAMES: Record<PageAnimation, Keyframe[]> = {
  none: [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }],
  slide: [
    { transform: 'translateX(120px)' },
    { transform: 'translateX(120px)', offset: 0.15 },
    { transform: 'translateX(0)', offset: 0.55 },
    { transform: 'translateX(0)' },
  ],
  fade: [
    { opacity: 0 },
    { opacity: 0, offset: 0.15 },
    { opacity: 1, offset: 0.55 },
    { opacity: 1 },
  ],
  curl: [
    { transform: 'rotateY(-110deg)', opacity: 0.2 },
    { transform: 'rotateY(-110deg)', opacity: 0.2, offset: 0.15 },
    { transform: 'rotateY(0)', opacity: 1, offset: 0.55 },
    { transform: 'rotateY(0)', opacity: 1 },
  ],
}

const PAGE =
  'bg-paper absolute top-2 left-1/2 -ml-8 grid h-20 w-16 grid-rows-[1fr_1.6fr] gap-1 p-1.5'
const PANEL = 'border border-neutral-600'

/** Looping preview of one animation. */
function Preview(
  props: Readonly<{ animation: PageAnimation; isStill: boolean }>
) {
  const incoming = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = incoming.current
    if (!element || props.isStill || typeof element.animate !== 'function')
      return
    const run = element.animate(KEYFRAMES[props.animation], {
      duration: 2400,
      iterations: Number.POSITIVE_INFINITY,
      easing: props.animation === 'none' ? 'steps(1)' : 'ease-in-out',
    })
    return () => run.cancel()
  }, [props.animation, props.isStill])
  return (
    <div
      aria-hidden="true"
      className="bg-surface relative h-24 overflow-hidden border border-neutral-700 [perspective:600px]"
    >
      <div className={PAGE}>
        <i className={PANEL} />
        <i className={PANEL} />
      </div>
      <div
        ref={incoming}
        className={`${PAGE} ${props.animation === 'curl' ? 'origin-left' : ''}`}
      >
        <i className={PANEL} />
        <i className={PANEL} />
      </div>
    </div>
  )
}

/** Props of {@link AnimationPicker}. */
export interface AnimationPickerProps {
  value: PageAnimation
  isReducedMotion: boolean
  onChange: (animation: Readonly<PageAnimation>) => void
}

/** Option cards of the page animation. */
export function AnimationPicker(props: Readonly<AnimationPickerProps>) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {PAGE_ANIMATIONS.map((value) => {
        const isOn = props.value === value
        return (
          <button
            key={value}
            type="button"
            aria-pressed={isOn}
            onClick={() => props.onChange(value)}
            className="bg-surface-raised focus-visible:outline-focus rounded-editorial aria-pressed:border-brand-700 cursor-pointer border border-neutral-700 p-2 text-left focus-visible:outline-2 aria-pressed:border-2 aria-pressed:shadow-[inset_0_0_0_1px_var(--color-brand-300)]"
          >
            <Preview animation={value} isStill={props.isReducedMotion} />
            <span className="font-label text-11 flex items-center justify-between px-0.5 pt-2 tracking-[0.14em] text-neutral-50 uppercase">
              {clientText(LABELS[value])}
              {isOn ? (
                <IconCheck
                  aria-hidden="true"
                  className="text-brand-300 size-3.5"
                />
              ) : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}
