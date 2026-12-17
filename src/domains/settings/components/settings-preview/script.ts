/**
 * Draws the preview of the page from what is stored.
 *
 * @module domains/settings/components/settings-preview/script
 * @remarks
 * It reads with the functions of the player and the reader, so it shows the
 * same values and defaults they will use.
 */
import { readPrefs as readLyrics } from '@player/services/lyrics/prefs-storage'
import { getLyricsStyleVars } from '@player/services/lyrics/style'
import { loadPrefs } from '@player/services/manga-session/prefs'
import { readPrefs } from '@player/services/persistence'
import { styleToCss } from '@player/utils/subtitle-style'
import { buildVisualFilter } from '@player/utils/manga-visual'

const RESUME = {
  auto: 'Continues at 12:40',
  start: 'Starts from the beginning',
  ask: 'Asks where to start',
}
const BACKDROP = { off: '0', subtle: '0.25', vivid: '0.6' }
/** Width of the screen the mini preview stands for. */
const SCREEN_PX = 1300

type Find = <T extends Element = HTMLElement>(name: string) => T | null

const setText = (element: Element | null, text: string) => {
  if (element) element.textContent = text
}

const drawEpisode = (find: Find) => {
  const { resume, quality, skipSegments } = readPrefs().video
  setText(find('resume'), RESUME[resume])
  const names = { auto: 'Auto', max: 'Highest', fixed: `${quality.height}p` }
  setText(find('quality'), names[quality.mode])
  find('skip')?.toggleAttribute('hidden', skipSegments === 'never')
  setText(
    find('skip-text'),
    skipSegments === 'auto' ? 'Opening skipped' : 'Skip opening'
  )
}

const drawSubtitle = (find: Find) => {
  const text = find('subtitle')
  if (!text) return
  const css = styleToCss(readPrefs().subtitles)
  text.style.bottom = css.bottom
  text.style.fontFamily = css.fontFamily
  text.style.fontSize = `calc(${css.fontSize} * 1.25)`
  text.style.color = css.color
  for (const line of text.querySelectorAll('span')) {
    line.style.backgroundColor = css.backgroundColor
    line.style.textShadow = css.strokeWidth === '0' ? css.textShadow : 'none'
    line.style.setProperty(
      '-webkit-text-stroke',
      `${css.strokeWidth} ${css.strokeColor}`
    )
    line.style.paintOrder = 'stroke fill'
  }
}

const drawCrossfade = (find: Find) => {
  const seconds = readPrefs().crossfadeSeconds
  const half = seconds * 5.5
  find<SVGPathElement>('fade="out"')?.setAttribute(
    'd',
    `M0 4H${160 - half}L${160 + half} 54H0Z`
  )
  find<SVGPathElement>('fade="in"')?.setAttribute(
    'd',
    `M320 4H${160 + half}L${160 - half} 54H320Z`
  )
  setText(
    find('fade-text'),
    seconds ? `${seconds} s with both songs` : 'One right after the other'
  )
}

const drawLyrics = (find: Find) => {
  const { isVisible, layers, style } = readLyrics(localStorage)
  const root = find('lyrics')
  for (const [name, value] of Object.entries(getLyricsStyleVars(style))) {
    root?.style.setProperty(name, value)
  }
  find('lines')?.toggleAttribute('hidden', !isVisible)
  find('no-lyrics')?.toggleAttribute('hidden', isVisible)
  for (const line of root?.querySelectorAll<HTMLElement>(
    '[data-preview-layer]'
  ) ?? []) {
    line.hidden = !layers.includes(line.dataset.previewLayer ?? '')
  }
  const backdrop = find('backdrop')
  if (backdrop) backdrop.style.opacity = BACKDROP[style.background]
}

const drawReader = (find: Find) => {
  const { visual, reading } = loadPrefs(localStorage)
  const { mode, direction } = reading ?? { mode: 'single', direction: 'rtl' }
  const root = find('reader')
  const pages = find('pages')
  if (!root || !pages) return
  root.dataset.background = visual.background
  const flow = mode === 'vertical' ? 'vertical' : direction
  for (const arrow of root.querySelectorAll<HTMLElement>(
    '[data-preview-turn]'
  )) {
    arrow.hidden = arrow.dataset.previewTurn !== flow
  }
  pages.style.flexDirection = flow === 'rtl' ? 'row-reverse' : 'row'
  pages.style.filter = buildVisualFilter(visual)
  pages.lastElementChild?.toggleAttribute(
    'hidden',
    mode === 'single' || mode === 'vertical'
  )
}

const drawMini = (find: Find) => {
  const mini = find('mini')
  const { isEnabled, width } = readPrefs().mini
  if (!mini) return
  mini.hidden = !isEnabled
  mini.style.width = `${(width / SCREEN_PX) * 100}%`
}

/** Redraws the preview on the page, if it has one. */
export const drawPreview = () => {
  const root = document.querySelector('[data-settings-preview]')
  if (!root) return
  const find: Find = (name) => root.querySelector(`[data-preview-${name}]`)
  if (find('skip')) drawEpisode(find)
  if (find('subtitle')) drawSubtitle(find)
  if (find('fade-text')) drawCrossfade(find)
  if (find('lyrics')) drawLyrics(find)
  if (find('reader')) drawReader(find)
  if (find('mini')) drawMini(find)
}
