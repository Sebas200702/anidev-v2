/**
 * Behaviour of the create dialog.
 *
 * @module domains/party/components/create-room/script
 */
import { openModal } from '@components/modal'
import { PARTY_PERMISSIONS, MAX_ACTIVE_ROOMS_PER_USER } from '@party/constants'
import { LISTENER_PRESETS, matchPreset } from '@party/policies/presets'
import { callParty } from '@party/session/api'
import { navigate } from 'astro:transitions/client'
import { CREATE_ROOM_HASH, CREATE_ROOM_MODAL_ID } from './constants'
import { syncCreateGate } from './gate'
import { readPlayerStart, showPlayerStart } from './player-start'
import { findProblems, readLevels, readRoomForm } from './read-form'
import { openStartPath } from './start-path'
import { clientText } from '@shared/i18n/translate/client'

const check = (form: HTMLFormElement, name: string, value: string) => {
  const radio = form.querySelector<HTMLInputElement>(
    `input[name="${name}"][value="${value}"]`
  )
  if (radio) radio.checked = true
}

/** The quick setup and the table always say the same. */
const syncPreset = (form: HTMLFormElement, changed: HTMLInputElement) => {
  if (changed.name === 'preset') {
    const preset = LISTENER_PRESETS.find(({ id }) => id === changed.value)
    for (const name of PARTY_PERMISSIONS)
      check(form, `listener.${name}`, preset?.levels[name] ?? 'block')
  } else if (changed.name.startsWith('listener.')) {
    const id = matchPreset(readLevels(new FormData(form), 'listener'))
    for (const radio of form.querySelectorAll<HTMLInputElement>(
      'input[name="preset"]'
    ))
      radio.checked = radio.value === id
  }
}

const showProblem = (form: HTMLFormElement, name: string, text?: string) => {
  const field = form.querySelector<HTMLElement>(`[data-field="${name}"]`)
  if (!field) return
  field.dataset.state = text ? 'error' : 'idle'
  const line = field.querySelector('[data-field-error]')
  if (line) line.textContent = text ?? ''
}

const openRoom = async (form: HTMLFormElement): Promise<string | null> => {
  const data = new FormData(form)
  const { startPath } = form.dataset
  const start = !startPath && data.get('bringQueue') ? readPlayerStart() : null
  const { askToSwitch } = await import('@party/session')
  // Before the room exists: staying must not leave an empty one behind.
  const departure = await askToSwitch()
  if (!departure) return null
  const answer = await callParty<{ code: string }>(
    'POST',
    '',
    readRoomForm(data)
  )
  if (answer.code === 'PARTY_ROOM_LIMIT_EXCEEDED')
    return clientText('You already have {count} rooms open. Close one first.', {
      count: MAX_ACTIVE_ROOMS_PER_USER,
    })
  if (answer.status === 401) return clientText('Sign in to open a room.')
  if (!answer.data)
    return clientText('The room could not be opened. Try again.')
  const { code } = answer.data
  if (startPath) await openStartPath(code, startPath, departure)
  else if (start || departure !== 'none') {
    const [{ startParty }] = await Promise.all([
      import('@party/session'),
      import('@party/components/room-surfaces'),
    ])
    await startParty(code, start ?? { items: [], position: 0 }, departure)
  }
  await navigate(`/party/${code}`)
  return null
}

/** "Watch together" on a player page leads here with the dialog open. */
export const openFromAddress = (): undefined => {
  const dialog = document.getElementById(CREATE_ROOM_MODAL_ID)
  if (location.hash === CREATE_ROOM_HASH && dialog instanceof HTMLDialogElement)
    openModal(dialog)
}

export const initCreateRoom = (): (() => void) | undefined => {
  const form = document.querySelector<HTMLFormElement>('[data-create-room]')
  const dialog = document.getElementById(CREATE_ROOM_MODAL_ID)
  if (!form || !(dialog instanceof HTMLDialogElement)) return undefined
  const password = form.querySelector<HTMLElement>('[data-password-field]')
  const error = form.querySelector<HTMLElement>('[data-create-error]')
  const submit = form.querySelector<HTMLButtonElement>('[type="submit"]')

  const onChange = ({ target }: Event) => {
    if (!(target instanceof HTMLInputElement)) return
    if (target.name === 'accessType' && password)
      password.hidden = target.value !== 'password'
    syncPreset(form, target)
  }
  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    const problems = findProblems(readRoomForm(new FormData(form)))
    showProblem(form, 'name', problems.name)
    showProblem(form, 'password', problems.password)
    const [first] = Object.keys(problems)
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    if (submit) submit.disabled = true
    const failure = await openRoom(form)
    if (submit) submit.disabled = false
    if (!error) return
    error.hidden = !failure
    error.textContent = failure ?? ''
  }
  const onOpen = () => {
    if (!dialog.open) return
    const row = form.querySelector<HTMLElement>('[data-start-with]')
    if (!form.dataset.startPath) showPlayerStart(form)
    else if (row) row.hidden = true
  }

  form.addEventListener('change', onChange)
  form.addEventListener('submit', onSubmit)
  const observer = new MutationObserver(onOpen)
  observer.observe(dialog, { attributeFilter: ['open'] })
  syncCreateGate(form)
  openFromAddress()
  return () => {
    observer.disconnect()
    form.removeEventListener('change', onChange)
    form.removeEventListener('submit', onSubmit)
  }
}
