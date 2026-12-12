/**
 * Silent retry of page images that fail to load in the reader.
 *
 * @module domains/manga/components/manga-reader/image-retry
 * @remarks
 * Providers' CDNs occasionally drop a connection or hand back a truncated
 * body, which shows as a broken image even though the server answered. The
 * proxy URL is idempotent, so the reader just asks again with a cache-busting
 * `?r=<n>` and an exponentially growing delay (1.5 s, 3 s, 6 s, 12 s, 24 s:
 * long enough to outlast a CDN `429 Retry-After` of about 30 s), up to {@link DEFAULT_MAX_RETRIES} times, with
 * no UI. `error` does not bubble, hence the capture listener on the root.
 */

const DEFAULT_MAX_RETRIES = 5
const DEFAULT_DELAY_MS = 1500

export interface ImageRetryOptions {
  maxRetries?: number
  delayMs?: number
}

const scheduleRetry = (
  image: HTMLImageElement,
  { maxRetries, delayMs }: Required<ImageRetryOptions>
): void => {
  const attempt = Number(image.dataset.retries ?? 0)
  if (attempt >= maxRetries || image.dataset.retrying === 'true') return
  image.dataset.retrying = 'true'
  image.dataset.retries = String(attempt + 1)
  image.dataset.srcBase ??= (image.getAttribute('src') ?? '').split('?')[0]
  setTimeout(
    () => {
      image.dataset.retrying = 'false'
      image.setAttribute('src', `${image.dataset.srcBase}?r=${attempt + 1}`)
    },
    delayMs * (attempt + 1)
  )
}

/**
 * Retries every `<img>` under `root` that errors, now or later.
 *
 * @param root - Container of the page images
 */
export const initImageRetry = (
  root: ParentNode & EventTarget,
  options: ImageRetryOptions = {}
): void => {
  const settings = {
    maxRetries: options.maxRetries ?? DEFAULT_MAX_RETRIES,
    delayMs: options.delayMs ?? DEFAULT_DELAY_MS,
  }
  root.addEventListener(
    'error',
    (event) => {
      if (event.target instanceof HTMLImageElement) {
        scheduleRetry(event.target, settings)
      }
    },
    true
  )
  // Images that failed before this script ran never fire `error` again.
  for (const image of root.querySelectorAll('img')) {
    if (image.complete && image.naturalWidth === 0 && image.src) {
      scheduleRetry(image, settings)
    }
  }
}
