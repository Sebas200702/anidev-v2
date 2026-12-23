/**
 * Loads zxcvbn with its dictionaries, once.
 *
 * @module domains/auth/services/password-policy/zxcvbn
 * @remarks
 * Server only: the dictionaries weigh over a megabyte, so the browser asks
 * `POST /api/auth/password-strength` instead. Package roots are imported,
 * never `dist/*.esm.js`: Node would load those as CommonJS.
 */
type Zxcvbn = import('@zxcvbn-ts/core').ZxcvbnFactory['check']

const load = async (): Promise<Zxcvbn> => {
  const [{ ZxcvbnFactory }, common, en, es] = await Promise.all([
    import('@zxcvbn-ts/core'),
    import('@zxcvbn-ts/language-common'),
    import('@zxcvbn-ts/language-en'),
    import('@zxcvbn-ts/language-es-es'),
  ])
  const factory = new ZxcvbnFactory({
    dictionary: {
      ...common.dictionary,
      ...en.dictionary,
      'commonWords-es-es': es.dictionary['commonWords-es-es'],
      'firstnames-es-es': es.dictionary['firstnames-es-es'],
      'lastnames-es-es': es.dictionary['lastnames-es-es'],
    },
    graphs: common.adjacencyGraphs,
    translations: en.translations,
  })
  return (password, userInputs) => factory.check(password, userInputs)
}

let loaded: Promise<Zxcvbn> | undefined

export const getZxcvbn = (): Promise<Zxcvbn> => {
  loaded ??= load()
  return loaded
}
