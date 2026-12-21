/**
 * DEV-only `window.__sceneHashLab`: lets a CDP script drive the lab and read
 * its results without the clipboard (controlled phone vs desktop runs).
 *
 * @module domains/search/components/scene-hash-lab/lab-dev-hook
 */

interface DevHookContext {
  root: HTMLElement
  video: HTMLVideoElement
  /** Same object the "Copy results JSON" button exports. */
  results: () => object
}

const click = (root: HTMLElement, sel: string) =>
  root.querySelector<HTMLElement>(sel)?.click()

const choose = (root: HTMLElement, sel: string, value: string) => {
  const el = root.querySelector<HTMLSelectElement>(sel)
  if (!el) return
  el.value = value
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

/** Installs the hook; no-op outside `import.meta.env.DEV`. */
export const installDevHook = (ctx: DevHookContext) => {
  if (!import.meta.env.DEV) return
  const { root, video } = ctx
  Object.assign(window, {
    __sceneHashLab: {
      results: ctx.results,
      reset: () => click(root, '[data-reset]'),
      setMode: (mode: string) => choose(root, '[data-mode]', mode),
      setRendition: (r: string) => choose(root, '[data-rendition]', r),
      seek: (seconds: number) => {
        video.currentTime = seconds
      },
      start: () => click(root, '[data-start]'),
      stop: () => click(root, '[data-stop]'),
      probe: () => click(root, '[data-probe]'),
      probeStatus: () =>
        root.querySelector('[data-probe-status]')?.textContent ?? '',
      state: () => ({
        currentTime: video.currentTime,
        paused: video.paused,
        readyState: video.readyState,
        status: root.querySelector('[data-status]')?.textContent ?? '',
      }),
    },
  })
}
