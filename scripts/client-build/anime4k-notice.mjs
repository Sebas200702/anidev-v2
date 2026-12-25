// Every vendored Anime4K shader opens with the same MIT notice, and each one
// is its own lazy chunk, so the client carried six copies of it. This plugin
// keeps one copy in a shared module and joins it back in front of each shader:
// the shipped text is byte for byte the vendored file, notice included.
import { readFileSync } from 'node:fs'

const NOTICE_ID = 'virtual:anime4k-notice'
const SHADER = /[\\/]anime4k[\\/]vendor[\\/][^\\/?]+\.glsl\?raw$/
const FIRST_PASS = '//!DESC'

export const anime4kNotice = () => {
  // Filled by the first shader load, which always precedes the notice's.
  let notice = ''

  return {
    name: 'anime4k-notice',
    enforce: /** @type {const} */ ('pre'),
    /** @param {string} id */
    resolveId: (id) => (id === NOTICE_ID ? `\0${NOTICE_ID}` : null),
    /** @param {string} id */
    load(id) {
      if (id === `\0${NOTICE_ID}`)
        return `export default ${JSON.stringify(notice)}`
      if (!SHADER.test(id)) return null

      const text = readFileSync(id.slice(0, id.lastIndexOf('?')), 'utf8')
      const header = text.slice(0, text.indexOf(FIRST_PASS))
      if (notice && header !== notice) {
        throw new Error(`Anime4K notice differs in ${id}`)
      }
      notice = header

      return [
        `import notice from ${JSON.stringify(NOTICE_ID)}`,
        `export default notice + ${JSON.stringify(text.slice(header.length))}`,
      ].join('\n')
    },
  }
}
