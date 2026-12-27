/**
 * Spanish words written without their accent or ñ: a model did this in a live
 * trial. Only forms that are wrong in every sentence are listed.
 *
 * @module domains/ai/agents/news-writer/check-draft/spelling
 */
const MISSPELLED =
  /(?<!\p{L})(?:\p{L}+[cs]ion|anos?|tambien|despues|segun|ademas|estara|tendra|sera|llegara|estrenara|pelicula|capitulos?|musica)(?!\p{L})/giu

/** @param known - Words of the input: a name is spelled as it was given */
export const misspelled = (text: string, known: ReadonlySet<string>) =>
  [...text.matchAll(MISSPELLED)]
    .map(([word]) => word)
    .filter((word) => !known.has(word.toLowerCase()))
