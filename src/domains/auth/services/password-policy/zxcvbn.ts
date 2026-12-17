/**
 * Loads zxcvbn with its dictionaries, once.
 *
 * @module domains/auth/services/password-policy/zxcvbn
 * @remarks
 * Server only: the dictionaries weigh over a megabyte, so the browser asks
 * `POST /api/auth/password-strength` instead. Package roots are imported,
 * never `dist/*.esm.js`: Node would load those as CommonJS.
 */
type Zxcvbn = typeof import('@zxcvbn-ts/core').zxcvbn

const load = async (): Promise<Zxcvbn> => {
  const [{ zxcvbn, zxcvbnOptions }, common, en, es] = await Promise.all([
    import('@zxcvbn-ts/core'),
    import('@zxcvbn-ts/language-common'),
    import('@zxcvbn-ts/language-en'),
    import('@zxcvbn-ts/language-es-es'),
  ])
  zxcvbnOptions.setOptions({
    dictionary: {
      ...common.dictionary,
      ...en.dictionary,
      'commonWords-es': es.dictionary.commonWords,
      'firstnames-es': es.dictionary.firstnames,
      'lastnames-es': es.dictionary.lastnames,
    },
    graphs: common.adjacencyGraphs,
    translations: en.translations,
  })
  return zxcvbn
}

let loaded: Promise<Zxcvbn> | undefined

export const getZxcvbn = (): Promise<Zxcvbn> => {
  loaded ??= load()
  return loaded
}
