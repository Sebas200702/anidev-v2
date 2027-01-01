/**
 * Narrows a master playlist to one quality and one audio language.
 *
 * @module domains/streaming/playlist/rendition-choice
 * @remarks
 * A Cast receiver plays the manifest it is given and offers the page no way
 * to pick a level or an audio track, so the choice travels in the stream URL
 * (`?height=720&audio=es`) and the proxy drops what was not chosen. A choice
 * the manifest cannot satisfy is ignored: the episode always plays.
 */
import { pickAudioRendition } from '@streaming/languages/audio-rendition'

/** What the viewer picked; absent fields leave the manifest as it is. */
export interface RenditionChoice {
  /** Height of the video variant. */
  height?: number
  /** Language tag of the audio (`ja`, `es-419`). */
  audio?: string
}

const AUDIO_TAG = /^#EXT-X-MEDIA:.*\bTYPE=AUDIO\b/
const VARIANT_TAG = '#EXT-X-STREAM-INF:'
const FLAGS = /,?\b(?:DEFAULT|AUTOSELECT)=(?:YES|NO)/g

const attribute = (line: string, name: string): string | undefined =>
  new RegExp(`[:,]${name}="([^"]*)"`).exec(line)?.[1]

const heightOf = (line: string): number =>
  Number(/[:,]RESOLUTION=\d+x(\d+)/.exec(line)?.[1])

const asDefault = (line: string): string =>
  `${line.replace(FLAGS, '')},DEFAULT=YES,AUTOSELECT=YES`

/** In every audio group with a match, only the match stays. */
const withAudio = (lines: string[], wanted: string): string[] => {
  const groups = new Map<string | undefined, string[]>()
  for (const line of lines.filter((candidate) => AUDIO_TAG.test(candidate))) {
    const id = attribute(line, 'GROUP-ID')
    groups.set(id, [...(groups.get(id) ?? []), line])
  }
  const replaced = new Map<string, string | undefined>()
  for (const group of groups.values()) {
    const picked = pickAudioRendition(
      group.map((line) => ({
        lang: attribute(line, 'LANGUAGE'),
        name: attribute(line, 'NAME'),
        default: line.includes('DEFAULT=YES'),
      })),
      wanted
    )
    if (picked < 0) continue
    group.forEach((line, index) =>
      replaced.set(line, index === picked ? asDefault(line) : undefined)
    )
  }
  return lines.flatMap((line) =>
    replaced.has(line) ? (replaced.get(line) ?? []) : line
  )
}

/** Drops the variants of other heights together with their URI line. */
const withHeight = (lines: string[], height: number): string[] => {
  const isVariant = (line: string) => line.startsWith(VARIANT_TAG)
  if (!lines.some((line) => isVariant(line) && heightOf(line) === height))
    return lines
  let isDropping = false
  return lines.filter((line) => {
    if (isVariant(line)) {
      isDropping = heightOf(line) !== height
      return !isDropping
    }
    if (!isDropping || line === '' || line.startsWith('#')) return true
    isDropping = false
    return false
  })
}

/**
 * Applies a choice to a playlist.
 *
 * @param text - Master or media playlist (a media playlist is returned as is)
 * @param choice - Height and audio language the viewer picked
 */
export const applyRenditionChoice = (
  text: string,
  { height, audio }: RenditionChoice
): string => {
  if (!text.includes(VARIANT_TAG) || (!height && !audio)) return text
  const lines = text.split(/\r?\n/)
  const heard = audio ? withAudio(lines, audio) : lines
  return (height ? withHeight(heard, height) : heard).join('\n')
}
