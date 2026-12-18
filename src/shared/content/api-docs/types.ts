/**
 * Types of the API documentation model.
 *
 * @module shared/content/api-docs/types
 */

/** Where a request parameter travels. */
export type ParamLocation = 'path' | 'query'

/** One request parameter, as derived from the route's Zod schema. */
export interface ParamDoc {
  name: string
  in: ParamLocation
  /** Human type: `integer`, `number`, `string`, `enum`, `string | string[]`. */
  type: string
  required: boolean
  /** Printable default, when the schema declares one. */
  defaultValue?: string
  /** Bounds such as `1 to 100` or `max 100 chars`. */
  constraints?: string
  /** Allowed values of an enum. */
  options?: readonly string[]
}

/** A parameter with its prose, ready to render. */
export interface DocumentedParam extends ParamDoc {
  description: string
}

/** Values the examples, samples and the Try-it panel start from. */
export interface ExampleValues {
  path: Readonly<Record<string, string>>
  query: Readonly<Record<string, string>>
}

/** One documented endpoint (view model: no Zod, no domain code). */
export interface EndpointDoc {
  /** Anchor id, e.g. `get-anime-malid`. */
  id: string
  group: string
  method: 'GET'
  /** Path relative to `/api`, with `:param` segments. */
  path: string
  summary: string
  params: readonly DocumentedParam[]
  example: ExampleValues
  /** Edge cache profile of the route, or `none`. */
  cache: 'SHORT' | 'LONG' | 'none'
}

/** Language tabs of the code samples. */
export type SampleLanguage = 'curl' | 'javascript' | 'python'

/** One generated sample. */
export interface CodeSample {
  language: SampleLanguage
  label: string
  code: string
}
