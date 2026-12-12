/**
 * ASS/SSA subtitle conversion to WEBVTT.
 *
 * @module domains/streaming/playlist/ass
 * @remarks
 * Some upstream providers serve Aegisub `.ass` scripts. Browsers only render
 * WEBVTT, so the `Dialogue:` events are converted to cues. Styling, positioning
 * and drawings are dropped; only text, line breaks and italics survive.
 */

const DEFAULT_EVENT_FIELDS = [
  'layer',
  'start',
  'end',
  'style',
  'name',
  'marginl',
  'marginr',
  'marginv',
  'effect',
  'text',
]
const OVERRIDE_BLOCK = /\{[^}]*\}/g
const DRAWING_MODE = /\\p[1-9]/
const ITALIC_TAG = /\\i([01])/g
const ASS_TIMESTAMP = /^(\d+):(\d{2}):(\d{2})[.:](\d{1,2})$/
const MS_PER_CENTISECOND = 10

interface AssCue {
  startMs: number
  start: string
  end: string
  text: string
}

/** Whether a payload is an ASS/SSA script rather than SRT or WEBVTT. */
export const isAssScript = (text: string): boolean =>
  /^\s*\[(Script Info|Events)\]/i.test(text)

const pad = (value: number, width: number): string =>
  String(value).padStart(width, '0')

const toTimestamp = (raw: string): { text: string; ms: number } | undefined => {
  const match = ASS_TIMESTAMP.exec(raw.trim())
  if (!match) return undefined
  const [, hours, minutes, seconds, fraction] = match
  const centiseconds = Number(fraction.padEnd(2, '0'))
  const ms =
    ((Number(hours) * 60 + Number(minutes)) * 60 + Number(seconds)) * 1000 +
    centiseconds * MS_PER_CENTISECOND
  const text = `${pad(Number(hours), 2)}:${minutes}:${seconds}.${pad(centiseconds * MS_PER_CENTISECOND, 3)}`
  return { text, ms }
}

const escapePlain = (segment: string): string =>
  segment
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\\[Nn]/g, '\n')
    .replace(/\\h/g, ' ')

/** Strips override blocks, keeping italics; drops drawing-only events. */
const toCueText = (raw: string): string => {
  if (DRAWING_MODE.test(raw)) return ''
  let italic = false
  let out = ''
  let last = 0
  for (const block of raw.matchAll(OVERRIDE_BLOCK)) {
    out += escapePlain(raw.slice(last, block.index))
    last = block.index + block[0].length
    const states = [...block[0].matchAll(ITALIC_TAG)]
    const wantItalic = states.at(-1)?.[1]
    if (wantItalic === '1' && !italic) out += '<i>'
    if (wantItalic === '0' && italic) out += '</i>'
    if (wantItalic) italic = wantItalic === '1'
  }
  out += escapePlain(raw.slice(last))
  if (italic) out += '</i>'
  return out
    .split('\n')
    .filter((line) => line.trim() !== '')
    .join('\n')
}

const readEventFields = (lines: readonly string[]): string[] => {
  const format = lines.find((line) => /^Format:/i.test(line))
  if (!format) return DEFAULT_EVENT_FIELDS
  return format
    .slice('Format:'.length)
    .split(',')
    .map((field) => field.trim().toLowerCase())
}

const parseDialogue = (
  line: string,
  fields: readonly string[]
): AssCue | undefined => {
  const values = line.slice('Dialogue:'.length).split(',')
  const textIndex = fields.indexOf('text')
  if (textIndex === -1) return undefined
  const start = toTimestamp(values[fields.indexOf('start')] ?? '')
  const end = toTimestamp(values[fields.indexOf('end')] ?? '')
  if (!start || !end) return undefined
  const text = toCueText(values.slice(textIndex).join(',').trim())
  if (text === '') return undefined
  return { startMs: start.ms, start: start.text, end: end.text, text }
}

/**
 * Converts an ASS/SSA script to WEBVTT.
 *
 * @param script - Normalized (LF) ASS text
 * @returns WEBVTT text with cues sorted by start time
 */
export const assToWebVtt = (script: string): string => {
  const lines = script.split('\n')
  const eventsAt = lines.findIndex((line) => /^\[Events\]/i.test(line.trim()))
  const events = eventsAt === -1 ? lines : lines.slice(eventsAt + 1)
  const fields = readEventFields(events)
  const cues = events
    .filter((line) => /^Dialogue:/i.test(line))
    .map((line) => parseDialogue(line, fields))
    .filter((cue): cue is AssCue => cue !== undefined)
    .sort((a, b) => a.startMs - b.startMs)
  const body = cues.map((cue) => `${cue.start} --> ${cue.end}\n${cue.text}\n`)
  return ['WEBVTT', '', ...body].join('\n')
}
