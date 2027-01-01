/**
 * Writes card titles in the chosen language while the HTML streams.
 *
 * @module middleware/title-language/util
 * @remarks
 * Components always draw Romaji, with the other titles in `data-title-en` /
 * `data-title-ja`. `<html data-served-title>` tells the client which language
 * arrived drawn.
 */
import type { ViewTitleLang } from '@utils/list-size'
import type { RewriterElement } from './types'

export const applyTitleLanguage = <T>(response: T, lang: ViewTitleLang): T => {
  if (lang === 'romaji' || !(response instanceof Response)) return response
  if (!response.headers.get('content-type')?.includes('text/html')) {
    return response
  }
  const attribute = `data-title-${lang}`
  return new HTMLRewriter()
    .on('html', {
      element: (element: RewriterElement) => {
        element.setAttribute('data-served-title', lang)
      },
    })
    .on(`[${attribute}]`, {
      element: (element: RewriterElement) => {
        // The value keeps its entities, so it goes back in as HTML.
        const title = element.getAttribute(attribute)?.replaceAll('<', '&lt;')
        if (title?.trim()) element.setInnerContent(title, { html: true })
      },
    })
    .transform(response) as T
}
