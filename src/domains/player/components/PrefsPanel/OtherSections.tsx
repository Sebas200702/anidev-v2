/**
 * Subtitles, Image and Shortcuts sections (FIG. 15, 16-17, 18).
 *
 * @module domains/player/components/PrefsPanel/OtherSections
 */
import { SubtitleStyleFields } from '@player/components/SubtitleStylePanel/SubtitleStyleFields'
import type { BannerState } from '@player/utils/enhance-menu'
import { SHORTCUT_GROUPS } from '@player/utils/prefs-sections'
import { styleToCss } from '@player/utils/subtitle-style'
import type { PrefsSectionProps } from './PlaybackSection'
import { Group, Row } from './rows'

/** Style controls over a live sample line. */
export function SubtitlesSection({
  prefs,
  onChange,
}: Readonly<PrefsSectionProps>) {
  const css = styleToCss(prefs.subtitles)
  return (
    <div className="flex flex-col gap-4 pt-2">
      <div
        data-subtitle-sample
        className="bg-surface-raised relative grid h-24 place-items-end justify-center overflow-hidden rounded-lg border border-neutral-700 pb-3"
      >
        <span
          style={{
            fontFamily: css.fontFamily,
            fontSize: css.fontSize,
            color: css.color,
            backgroundColor: css.backgroundColor,
            textShadow: css.textShadow,
            padding: '0.15em 0.5em',
            lineHeight: 1.25,
          }}
        >
          This is how your subtitles look.
        </span>
      </div>
      <SubtitleStyleFields
        style={prefs.subtitles}
        onChange={(change) =>
          onChange((current) => ({
            ...current,
            subtitles: { ...current.subtitles, ...change },
          }))
        }
      />
      <p className="text-xs text-neutral-300">
        YouTube subtitles are controlled by YouTube: here you can only turn them
        on or change their language.
      </p>
    </div>
  )
}

const BANNER_COPY: Record<BannerState, string> = {
  checking: 'Checking whether your device can apply image filters…',
  ready:
    'Image filters are available. They use your graphics card and apply live. Off by default.',
  unsupported:
    'Your device cannot apply image filters. The video plays unprocessed.',
  remote: 'Filters are paused while the video plays on another screen.',
}

/** Props of {@link ImageSection}. */
export interface ImageSectionProps {
  banner: BannerState
  isEnabled: boolean
  onOpen: () => void
}

/** Entry to the image settings panel, with the device status. */
export function ImageSection({
  banner,
  isEnabled,
  onOpen,
}: Readonly<ImageSectionProps>) {
  return (
    <div className="flex flex-col pt-2">
      <p data-image-banner className="py-3 text-sm text-neutral-100">
        {BANNER_COPY[banner]}
      </p>
      <Row label="Image filters" hint={isEnabled ? 'On now.' : 'Off.'}>
        <button
          type="button"
          onClick={onOpen}
          className="button-secondary focus-visible:outline-focus h-9 cursor-pointer px-3 text-xs focus-visible:outline-2"
        >
          Open image settings
        </button>
      </Row>
    </div>
  )
}

/** Read-only list of the keyboard shortcuts. */
export function ShortcutsSection() {
  return (
    <div className="flex flex-col pt-2">
      <p className="py-2 text-xs text-neutral-300">
        They only work with focus on the player or the shell; never inside text
        fields.
      </p>
      {SHORTCUT_GROUPS.map((group) => (
        <section key={group.title} aria-label={group.title}>
          <Group title={group.title} />
          {group.rows.map((row) => (
            <Row key={row.label} label={row.label}>
              <span className="flex gap-1.5">
                {row.keys.map((key) => (
                  <kbd
                    key={key}
                    className="font-label rounded-editorial border-2 border-b-[3px] border-neutral-600 bg-neutral-800 px-2 py-0.5 text-xs text-neutral-50"
                  >
                    {key}
                  </kbd>
                ))}
              </span>
            </Row>
          ))}
        </section>
      ))}
    </div>
  )
}
