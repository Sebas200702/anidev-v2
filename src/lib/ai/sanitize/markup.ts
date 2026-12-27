/**
 * Removes HTML, in time linear in the text.
 *
 * @module lib/ai/sanitize/markup
 */

/** Only these are markup: `<harmony/>` or `<TV Limited>` is a title. */
const TAGS = (
  'a abbr acronym address applet area article aside audio b base bdi bdo ' +
  'big blockquote body br button canvas caption center cite code col ' +
  'colgroup data datalist dd del details dfn dialog div dl dt em embed ' +
  'fieldset figcaption figure font footer form frame frameset h1 h2 h3 h4 ' +
  'h5 h6 head header hgroup hr html i iframe img input ins kbd label legend ' +
  'li link main map mark marquee menu meta meter nav noframes noscript ' +
  'object ol optgroup option output p param picture pre progress q rp rt ' +
  'ruby s samp script search section select slot small source span strike ' +
  'strong style sub summary sup svg table tbody td template textarea tfoot ' +
  'th thead time title tr track tt u ul var video wbr math'
).split(' ')

const TAG = new RegExp(`^</?(?:${TAGS.join('|')})(?=[\\s/>])[^<>]*>$`, 'i')

const stripComments = (text: string): string => {
  let kept = ''
  let from = 0
  for (;;) {
    const start = text.indexOf('<!--', from)
    const end = start < 0 ? -1 : text.indexOf('-->', start + 4)
    if (end < 0) return kept + text.slice(from)
    kept += text.slice(from, start)
    from = end + 3
  }
}

/** One pass: a removed tag lets the pieces around it form the next one. */
const stripTags = (text: string): string => {
  const kept: string[] = []
  const opens: number[] = []
  for (const part of text.split(/([<>])/)) {
    if (part === '<') opens.push(kept.length)
    const at = opens.at(-1)
    if (part === '>' && at !== undefined) {
      if (TAG.test(`${kept.slice(at).join('')}>`)) {
        kept.length = at
        opens.pop()
        continue
      }
      // A `>` stands between any earlier `<` and what follows.
      opens.length = 0
    }
    kept.push(part)
  }
  return kept.join('')
}

export const stripMarkup = (text: string): string =>
  stripTags(stripComments(text))
