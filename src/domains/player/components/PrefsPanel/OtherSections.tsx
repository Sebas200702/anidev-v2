/**
 * Subtitle style and keyboard shortcuts sections, shown as settings aside
 * levels.
 *
 * @module domains/player/components/PrefsPanel/OtherSections
 */
import { clientText } from '@shared/i18n/translate/client'
import { SubtitleStyleFields } from '@player/components/SubtitleStylePanel/SubtitleStyleFields'
import { usePlayerStore } from '@player/stores/use-player-store'
import { getRowKeys, SHORTCUT_GROUPS } from '@player/utils/prefs-sections'
import { styleToCss } from '@player/utils/subtitle-style'
import type { PrefsViewProps as PrefsSectionProps } from '@player/components/SettingsAside/views/PlaybackView'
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
          {clientText('This is how your subtitles look.')}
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
        {clientText(
          'YouTube subtitles are controlled by YouTube: here you can only turn them on or change their language.'
        )}
      </p>
    </div>
  )
}

/** Read-only list of the keyboard shortcuts. */
export function ShortcutsSection() {
  const keys = usePlayerStore((state) => state.prefs.controls.keys)
  return (
    <div className="flex flex-col pt-2">
      <p className="py-2 text-xs text-neutral-300">
        {clientText(
          'They only work with focus on the player or the shell; never inside text fields.'
        )}
      </p>
      {SHORTCUT_GROUPS.map((group) => (
        <section key={group.title} aria-label={clientText(group.title)}>
          <Group title={clientText(group.title)} />
          {group.rows.map((row) => (
            <Row key={row.label} label={clientText(row.label)}>
              <span className="flex gap-1.5">
                {getRowKeys(row, keys).map((key) => (
                  <kbd
                    key={key}
                    className="font-label rounded-editorial border-2 border-b-[3px] border-neutral-600 bg-neutral-800 px-2 py-0.5 text-xs text-neutral-50"
                  >
                    {clientText(key)}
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
