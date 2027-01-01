/**
 * Shows a code and waits until the phone answers it.
 *
 * @module domains/auth/components/device-code/script
 */
import type { DeviceLink, DeviceLinkStatus } from '@auth/services/device-link'
import { clientText } from '@shared/i18n/translate/client'

/** Wait before asking again after the network failed. */
const RETRY_MS = 10_000

const post = async <T>(
  path: string,
  body: object,
  signal: AbortSignal
): Promise<T> => {
  const response = await fetch(`/api/auth/device/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
  return ((await response.json()) as { data: T }).data
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

const draw = (root: HTMLElement, { qr, userCode }: DeviceLink): void => {
  const svg = root.querySelector('[data-device-qr]')
  svg?.setAttribute('viewBox', `0 0 ${qr.size} ${qr.size}`)
  svg?.querySelector('path')?.setAttribute('d', qr.path)
  const code = root.querySelector('[data-device-user-code]')
  if (code) code.textContent = userCode
}

/** Asks until the code stops being pending. */
const waitFor = async (
  link: DeviceLink,
  signal: AbortSignal
): Promise<DeviceLinkStatus> => {
  const end = Date.now() + link.expiresInSeconds * 1000
  while (!signal.aborted && Date.now() < end) {
    await sleep(link.intervalSeconds * 1000)
    // One failed question is not an answer: the next one may get through.
    const answer = await post<{ status: DeviceLinkStatus }>(
      'session',
      { deviceCode: link.deviceCode },
      signal
    ).catch(() => undefined)
    if (answer && answer.status !== 'pending') return answer.status
  }
  return 'expired'
}

/**
 * Keeps a valid code on screen until the page is left or somebody approves it.
 *
 * @param open - Goes to a page; a full load, so everything sees the session
 */
export const runDeviceCode = async (
  root: HTMLElement,
  signal: AbortSignal,
  open: (href: string) => void = (href) => location.assign(href)
): Promise<void> => {
  const status = root.querySelector('[data-device-status]')
  const say = (text: string) => {
    if (status && !signal.aborted) status.textContent = text
  }
  let notice = clientText('Waiting for your phone…')
  while (!signal.aborted) {
    try {
      const link = await post<DeviceLink>('code', {}, signal)
      draw(root, link)
      say(notice)
      const answer = await waitFor(link, signal)
      if (signal.aborted) return
      if (answer === 'approved') {
        say(clientText('Done. Opening…'))
        return open(root.dataset.nextHref ?? '/')
      }
      notice =
        answer === 'denied'
          ? clientText('It was not approved. This is a new code.')
          : clientText('Waiting for your phone…')
    } catch {
      say(clientText('Could not get a code. Trying again…'))
      await sleep(RETRY_MS)
    }
  }
}

/** Starts the code of the page shown, if it has one. */
export const initDeviceCode = (): void => {
  const root = document.querySelector<HTMLElement>('[data-device-code]')
  if (!root || root.dataset.bound) return
  root.dataset.bound = 'true'
  let controller = new AbortController()
  const start = () => {
    controller.abort()
    controller = new AbortController()
    void runDeviceCode(root, controller.signal)
  }
  document.addEventListener('astro:before-swap', () => controller.abort(), {
    once: true,
  })
  root.querySelector('[data-device-renew]')?.addEventListener('click', start)
  start()
}
