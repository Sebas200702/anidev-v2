/**
 * What a reader of the page does not see, or is not the article.
 *
 * @module domains/news/mappers/source-page/hidden
 */
const ATTRIBUTE =
  /([^\s"'=<>/`]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`]+)))?/g
/** Longest tag whose attributes are read. */
const MAX_TAG = 4000

const TAGS = new Set(
  'aside nav form footer figcaption iframe svg button select object audio video canvas map dialog'.split(
    ' '
  )
)
const CLASSES =
  /related|author|comment|share|social|newsletter|advert|\bbio\b|table-contents|sr-only|screen-reader|visually-hidden|\bhidden\b/i
const STYLES =
  /display:none|visibility:(?:hidden|collapse)|opacity:0?(?:\.0+)?(?:;|$)|font-size:0|(?:left|top|right|text-indent):-\d{3,}|(?:^|;)(?:height|width):0|clip:rect|color:transparent/

export const attributesOf = (raw: string): Map<string, string> =>
  new Map(
    [...raw.slice(0, MAX_TAG).matchAll(ATTRIBUTE)].map(
      ([, key, double, single, bare]) => [
        key.toLowerCase(),
        double ?? single ?? bare ?? '',
      ]
    )
  )

export const isHidden = (name: string, attributes: Map<string, string>) =>
  TAGS.has(name) ||
  attributes.has('hidden') ||
  attributes.get('aria-hidden') === 'true' ||
  CLASSES.test(attributes.get('class') ?? '') ||
  STYLES.test((attributes.get('style') ?? '').toLowerCase().replace(/\s+/g, ''))
