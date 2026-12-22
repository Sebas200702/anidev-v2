/**
 * Goes into the room from its door.
 *
 * @module domains/party/components/room-door/script
 * @remarks
 * The page answers members with the room itself, so going in is joining and
 * loading the same address again. The press also lets the browser play sound.
 */
import { callParty, type PartyAnswer } from '@party/session/api'
import { ensureSession } from '@utils/ensure-session'
import { navigate } from 'astro:transitions/client'

const explain = ({ status, code }: PartyAnswer, hasPassword: boolean) => {
  if (code === 'PARTY_ROOM_CLOSED' || status === 404)
    return 'This room just closed.'
  if (status === 429) return 'Too many tries. Wait a few minutes.'
  if (status === 403)
    return hasPassword
      ? 'That is not the password. Ask whoever invited you.'
      : 'You cannot go into this room.'
  return 'That did not work. Try again.'
}

export const initRoomDoor = (): (() => void) | undefined => {
  const form = document.querySelector<HTMLFormElement>('[data-room-door]')
  const { code } = form?.dataset ?? {}
  if (!form || !code) return undefined
  const button = form.querySelector('button')
  const error = form.querySelector<HTMLElement>('[data-door-error]')
  const input = form.querySelector('input')

  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (button) button.disabled = true
    await ensureSession()
    const body = input ? { password: input.value } : {}
    const answer = await callParty('POST', `/${code}/join`, body)
    if (answer.isOk) {
      await navigate(`/party/${code}`, { history: 'replace' })
      return
    }
    if (button) button.disabled = false
    if (error) {
      error.textContent = explain(answer, input !== null)
      error.hidden = false
    }
    input?.select()
  }
  form.addEventListener('submit', onSubmit)
  return () => form.removeEventListener('submit', onSubmit)
}
