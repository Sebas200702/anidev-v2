/**
 * On-screen log of the Google Cast session, for phones without devtools.
 *
 * @module domains/player/cast/backends/debug-log
 * @remarks
 * Off by default. Opening any page with `?castdebug=1` turns it on (and
 * remembers it on the device); `?castdebug=0` turns it off. While on, every
 * line is drawn in a panel over the page, including the receiver's own
 * error messages, which a phone has no other way to show.
 */

const STORAGE_KEY = 'anidev:castdebug'
const MAX_LINES = 80
const PANEL_ID = 'cast-debug-log'

const lines: string[] = []

const readFlag = (): boolean => {
  if (typeof window === 'undefined') return false
  try {
    const param = new URLSearchParams(window.location.search).get('castdebug')
    if (param === '1') window.localStorage.setItem(STORAGE_KEY, '1')
    if (param === '0') window.localStorage.removeItem(STORAGE_KEY)
    return window.localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

/** `true` when the on-screen cast log is on for this device. */
export const isCastDebugOn = (): boolean => readFlag()

const panel = (): HTMLElement => {
  const existing = document.getElementById(PANEL_ID)
  if (existing) return existing
  const element = document.createElement('pre')
  element.id = PANEL_ID
  element.setAttribute(
    'style',
    [
      'position:fixed',
      'left:0',
      'right:0',
      'top:0',
      'max-height:45vh',
      'overflow:auto',
      'margin:0',
      'padding:6px 8px',
      'z-index:2147483647',
      'background:rgba(0,0,0,.85)',
      'color:#7CFC00',
      'font:11px/1.35 monospace',
      'white-space:pre-wrap',
      'word-break:break-all',
    ].join(';')
  )
  document.body.append(element)
  return element
}

const stamp = () => new Date().toISOString().slice(11, 23)

const stringify = (value: unknown): string => {
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

/** Records one line of the cast log; draws it when the log is on. */
export const castLog = (message: string, detail?: unknown): void => {
  if (!isCastDebugOn()) return
  const line = `${stamp()} ${message}${detail === undefined ? '' : ` ${stringify(detail)}`}`
  lines.push(line)
  if (lines.length > MAX_LINES) lines.shift()
  const element = panel()
  element.textContent = lines.join('\n')
  element.scrollTop = element.scrollHeight
}
