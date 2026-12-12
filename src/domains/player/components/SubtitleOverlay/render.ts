/**
 * Plain-DOM subtitle renderer (E11).
 *
 * @module domains/player/components/SubtitleOverlay/render
 * @remarks
 * Builds nodes with `createElement` and `textContent` only, so cue text never
 * reaches the page as markup. It takes its document from the host, so the same
 * function draws in the page, in the fullscreen layer and in a Document
 * Picture-in-Picture window.
 */
import type { SubtitleStyle } from '@player/types'
import type { CueLayout, LaidOutCues } from '@player/utils/subtitle-cues'
import { type SubtitleCss, styleToCss } from '@player/utils/subtitle-style'

const BOX_PADDING = '0.15em 0.5em'
const STACK_GAP = '0.2em'

const buildBox = (doc: Document, cue: CueLayout, css: SubtitleCss) => {
  const box = doc.createElement('div')
  box.dataset.subtitleCue = ''
  box.style.cssText = [
    `background-color:${css.backgroundColor}`,
    `padding:${BOX_PADDING}`,
    `text-align:${cue.textAlign}`,
    'width:fit-content',
    'max-width:100%',
    'line-height:1.25',
    'white-space:pre-wrap',
  ].join(';')
  cue.lines.forEach((runs, index) => {
    if (index > 0) box.append(doc.createElement('br'))
    for (const run of runs) {
      const span = doc.createElement('span')
      span.textContent = run.text
      if (run.isItalic) span.style.fontStyle = 'italic'
      if (run.isBold) span.style.fontWeight = '700'
      if (run.isUnderline) span.style.textDecoration = 'underline'
      box.append(span)
    }
  })
  return box
}

const stackFlex = (align: CueLayout['textAlign']) =>
  align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center'

/**
 * Draws the cues into `host`, replacing what it held.
 *
 * @param host - Absolutely positioned layer over the video
 * @param cues - Laid-out active cues
 * @param style - Viewer style
 */
export const renderCues = (
  host: HTMLElement,
  cues: LaidOutCues,
  style: SubtitleStyle
): void => {
  const doc = host.ownerDocument
  const css = styleToCss(style)
  host.replaceChildren()
  host.style.containerType = 'inline-size'
  host.style.fontFamily = css.fontFamily
  host.style.fontSize = css.fontSize
  host.style.color = css.color
  host.style.textShadow = css.textShadow
  if (cues.stacked.length > 0) {
    const stack = doc.createElement('div')
    stack.style.cssText = `position:absolute;left:0;right:0;bottom:${css.bottom};display:flex;flex-direction:column;gap:${STACK_GAP};padding:0 4%`
    stack.style.alignItems = stackFlex(cues.stacked[0]?.textAlign ?? 'center')
    for (const cue of cues.stacked) stack.append(buildBox(doc, cue, css))
    host.append(stack)
  }
  for (const cue of cues.placed) {
    const wrapper = doc.createElement('div')
    wrapper.style.cssText = `position:absolute;left:${cue.left}%;width:${cue.width}%;display:flex;flex-direction:column;align-items:${stackFlex(cue.textAlign)}`
    wrapper.style[cue.anchor.edge] = `${cue.anchor.offset}%`
    wrapper.append(buildBox(doc, cue, css))
    host.append(wrapper)
  }
}
