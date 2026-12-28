/**
 * A person as the entry of an article, under the parental floor of
 * `staff_by_id`: one with nothing outside adult entries does not exist.
 *
 * @module domains/news/services/news-subjects/person
 */
import { personNotFound } from '@people/errors'
import { personService } from '@people/services/person'

export const shownPerson = async (id: number) => {
  const { staffByIdTool } = await import('@people/tools')
  const [, body] = (await staffByIdTool.call({ id })).split('\n')
  const { error } = JSON.parse(body)
  if (error === 'not-found') throw personNotFound(id)
  if (error) throw new Error(`Person not checked: ${error}`)
  return (await personService.getProfile(id)).value
}
