/**
 * SettingsSheet — page animation and visual settings of the reader.
 *
 * @module domains/player/components/MangaReader/SettingsSheet
 * @remarks
 * Presentational right drawer (318px, mockup FIG. 21): header with a bottom
 * rule, groups separated by hairlines, segmented choices with an inset
 * `brand-700` underline and switch toggles. Under reduced motion the
 * animation choice is shown but ignored, and the sheet says so.
 */
import type { PageAnimation } from '@player/utils/manga-animation'
import type {
  ReaderBackground,
  VisualSettings,
} from '@player/utils/manga-visual'
import { IconX } from '@tabler/icons-react'
import { AnimationPicker } from './AnimationPicker'
import { SettingsDisplayGroups } from './SettingsDisplayGroups'
import { SettingsImageGroup } from './SettingsImageGroup'
import { GROUP, LABEL, SEGMENT } from './settings-styles'

const BACKGROUNDS: ReadonlyArray<[ReaderBackground, string, string]> = [
  ['black', 'Black', 'bg-surface'],
  ['white', 'White', 'bg-neutral-50'],
  ['sepia', 'Sepia', 'bg-paper'],
]

/** Props of {@link SettingsSheet}. */
export interface SettingsSheetProps {
  visual: VisualSettings
  animation: PageAnimation
  isReducedMotion: boolean
  onVisual: (change: Partial<VisualSettings>) => void
  onAnimation: (animation: PageAnimation) => void
  /** Image enhancement switch; the row is hidden without it. */
  isEnhanced?: boolean
  onEnhance?: (isOn: boolean) => void
  onOpenImagePrefs?: () => void
  onClose: () => void
}

/** Side sheet with the reader's visual settings. */
export function SettingsSheet(props: Readonly<SettingsSheetProps>) {
  const { visual } = props
  return (
    <>
      <div
        aria-hidden="true"
        onClick={props.onClose}
        className="bg-surface/55 absolute inset-0 z-20 sm:hidden"
      />
      <div
        role="dialog"
        aria-label="Reading settings"
        data-manga-settings
        onKeyDown={(event) => event.key === 'Escape' && props.onClose()}
        className="border-border-strong bg-surface-raised shadow-lift-lg rounded-t-editorial absolute inset-y-0 right-0 z-20 flex w-[318px] max-w-full flex-col overflow-y-auto border-l-2 max-sm:inset-y-auto max-sm:bottom-0 max-sm:w-full max-sm:max-h-[78%] max-sm:border-t-2 max-sm:border-l-0"
      >
        <div className="mx-auto mt-2.5 h-[3px] w-8 shrink-0 bg-neutral-600 sm:hidden" />
        <div className="border-border flex items-center justify-between border-b px-4 py-3.5">
          <h3 className="font-label text-sm font-bold tracking-[0.14em] text-neutral-50 uppercase">
            Reader settings
          </h3>
          <button
            type="button"
            aria-label="Close settings"
            onClick={props.onClose}
            className="focus-visible:outline-focus rounded-editorial grid size-8 cursor-pointer place-items-center text-neutral-300 hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2"
          >
            <IconX aria-hidden="true" className="size-4" />
          </button>
        </div>
        <div className="px-4">
          <fieldset className={GROUP}>
            <legend className="sr-only">Background</legend>
            <span aria-hidden="true" className={LABEL}>
              Background
            </span>
            <div className="border-border-strong rounded-editorial flex overflow-hidden border">
              {BACKGROUNDS.map(([value, label, swatch]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={visual.background === value}
                  className={`${SEGMENT} flex-col gap-1.5`}
                  onClick={() => props.onVisual({ background: value })}
                >
                  <i
                    aria-hidden="true"
                    className={`${swatch} rounded-editorial h-7 w-full border border-neutral-600 max-sm:h-[18px]`}
                  />
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className={GROUP}>
            <legend className="sr-only">Page animation</legend>
            <span aria-hidden="true" className={LABEL}>
              Page animation
            </span>
            <AnimationPicker
              value={props.animation}
              isReducedMotion={props.isReducedMotion}
              onChange={props.onAnimation}
            />
            {props.isReducedMotion ? (
              <p className="text-xs text-neutral-400">
                Animations are turned off by your system.
              </p>
            ) : null}
          </fieldset>
          <SettingsDisplayGroups visual={visual} onVisual={props.onVisual} />
          <SettingsImageGroup
            isOn={props.isEnhanced}
            onToggle={props.onEnhance}
            onOpenPrefs={props.onOpenImagePrefs}
          />
        </div>
      </div>
    </>
  )
}
