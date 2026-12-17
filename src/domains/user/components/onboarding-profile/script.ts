/**
 * Client controller of `OnboardingProfile`.
 *
 * @module domains/user/components/onboarding-profile/script
 */
import { setFormAlert } from '@components/form-alert/script'
import { isFormPending, setFormPending } from '@components/submit-button/script'
import {
  clearFieldState,
  setFieldError,
  setFieldValid,
} from '@components/text-field/script'
import type { ProfileImageKind } from '@user/utils/profile-image'
import { PROFILE_FIELDS } from './constants'
import { isAnswerValid, validateProfile } from './helpers'
import { createPicker } from './picker'
import { saveProfile } from './requests'
import type { ImagePick, ImagePicks, ProfileIdentity } from './types'

const KINDS: readonly ProfileImageKind[] = ['avatar', 'banner']

const getToday = () => new Date().toISOString().slice(0, 10)

const readIdentity = (form: HTMLFormElement): ProfileIdentity => {
  const data = new FormData(form)
  const read = (name: string) => String(data.get(name) ?? '')
  return {
    name: read('name'),
    birthday: read('birthday'),
    gender: read('gender'),
  }
}

/** Shows the small copy at once and the full image when it is ready. */
const showImage = (image: HTMLImageElement, { src, thumb }: ImagePick) => {
  image.src = thumb ?? src
  if (!thumb) return
  const full = new Image()
  full.onload = () => {
    if (image.src === thumb) image.src = src
  }
  full.src = src
}

/** Connects each edit button, its picker and the image it changes. */
const bindImages = (
  root: HTMLElement,
  picks: ImagePicks,
  signal: AbortSignal
) => {
  for (const kind of KINDS) {
    const image = root.querySelector<HTMLImageElement>(
      `[data-profile-image="${kind}"]`
    )
    const dialog = root.querySelector<HTMLElement>(
      `[data-image-picker="${kind}"]`
    )
    const edit = root.querySelector<HTMLElement>(`[data-edit-image="${kind}"]`)
    if (!image || !dialog || !edit) continue
    const saved = { src: image.getAttribute('src') ?? '' }
    // A suggested image has a key: it still has to be saved.
    const { key } = image.dataset
    if (key) picks[kind] = { key, ...saved }

    const picker = createPicker({
      dialog,
      signal,
      onSave: (pick) => {
        picks[kind] = pick
        showImage(image, pick)
      },
      onClose: () => edit.focus({ preventScroll: true }),
    })
    edit.addEventListener('click', () => picker.open(picks[kind] ?? saved), {
      signal,
    })
  }
}

/**
 * Wires the profile step on the page.
 *
 * @returns A disposer, or `undefined` when the page has no such step
 */
export const initOnboardingProfile = (): (() => void) | undefined => {
  const root = document.querySelector<HTMLElement>('[data-onboarding-profile]')
  const form = root?.querySelector<HTMLFormElement>('[data-profile-form]')
  if (!root || !form) return
  const name = root.querySelector('[data-profile-name]')
  const controller = new AbortController()
  const { signal } = controller
  const picks: ImagePicks = {}
  bindImages(root, picks, signal)

  const onInput = (event: Event) => {
    const input = event.target as HTMLInputElement
    const field = PROFILE_FIELDS.find((candidate) => candidate === input.name)
    if (!field) return
    setFormAlert(form, '')
    if (isAnswerValid(field, input.value, getToday())) {
      setFieldValid(form, field)
    } else clearFieldState(form, field)
    if (field === 'name' && name) {
      name.textContent = input.value.trim() || 'Your name'
    }
  }

  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (isFormPending(form)) return
    setFormAlert(form, '')
    const identity = readIdentity(form)
    const errors = validateProfile(identity, getToday())
    const invalid = PROFILE_FIELDS.filter((field) => errors[field])
    for (const field of invalid) setFieldError(form, field, errors[field])
    if (invalid.length > 0) {
      form.querySelector<HTMLElement>(`[name="${invalid[0]}"]`)?.focus()
      return
    }
    setFormPending(form, true)
    const failure = await saveProfile({
      userId: root.dataset.userId ?? '',
      hasProfile: root.dataset.hasProfile === 'true',
      identity,
      picks,
    })
    if (signal.aborted) return
    if (failure === undefined) {
      window.location.assign(root.dataset.next || '/')
      return
    }
    setFormPending(form, false)
    setFormAlert(form, failure)
  }

  form.addEventListener('input', onInput, { signal })
  form.addEventListener('submit', onSubmit, { signal })
  setFormPending(form, false)
  return () => controller.abort()
}
