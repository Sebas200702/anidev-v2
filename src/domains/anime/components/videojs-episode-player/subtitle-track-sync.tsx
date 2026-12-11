/**
 * Keeps the player's active text track on the chosen subtitle language.
 *
 * @module anime/components/videojs-episode-player/subtitle-track-sync
 * @remarks
 * Render inside the player. Switching between softsub languages of the same
 * source only changes the text track; no remount, no reload. Renders nothing.
 */
import { useCaptionsOptions } from '@videojs/react'
import { useEffect, useRef } from 'react'

interface Props {
  /** Label of the track to show, or `null` to hide subtitles. */
  trackLabel: string | null
}

const CAPTIONS_OFF = 'off'

export const SubtitleTrackSync = ({ trackLabel }: Props) => {
  const captions = useCaptionsOptions()
  const latest = useRef(captions)
  latest.current = captions
  // Option identity changes every render; the content decides when to sync.
  const signature = captions?.options
    .map(({ value, label }) => `${value}:${label}`)
    .join('|')

  // biome-ignore lint/correctness/useExhaustiveDependencies: `signature` re-syncs when tracks load
  useEffect(() => {
    const current = latest.current
    if (!current) return
    const target = trackLabel
      ? current.options.find(({ label }) => label === trackLabel)
      : undefined
    current.setValue(target?.value ?? CAPTIONS_OFF)
  }, [trackLabel, signature])

  return null
}
