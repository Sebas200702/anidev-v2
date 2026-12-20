/**
 * Wires the lab markup: plays the episode through the app's stream pipeline,
 * samples frames, hashes them in a worker and compares them to the index.
 *
 * @module domains/search/components/scene-hash-lab/lab-controller
 */
import { createCapturer, defaultMode, type CaptureMode } from './frame-capture'
import { startSampler } from './frame-sampler'
import { newLabState, summarize } from './lab-summary'
import { renderSummary } from './lab-view'
import { matchSample } from './match-frames'
import { attachHls, loadHlsSources } from './playback-source'
import { loadIndexed } from './indexed-frames'
import type { WorkerResponse } from './types'

const SAMPLE_FPS = 3
const MAX_IN_FLIGHT = 3

/** Mounts the lab on `root` (see `scene-hash-lab.astro`). */
export const mountSceneHashLab = (root: HTMLElement) => {
  const malId = Number(root.dataset.malId)
  const episode = Number(root.dataset.episode)
  const maxDistance = Number(root.dataset.maxDistance)
  const $ = <T extends HTMLElement>(sel: string): T => {
    const el = root.querySelector<T>(sel)
    if (!el) throw new Error(`scene-hash-lab: missing ${sel}`)
    return el
  }
  const video = $<HTMLVideoElement>('video')
  const status = $('[data-status]')
  const state = newLabState()
  let stop: (() => void) | undefined

  const render = () => renderSummary(root, summarize(state, maxDistance))

  const start = async () => {
    $('[data-start]').setAttribute('disabled', '')
    try {
      status.textContent = 'Loading indexed hashes…'
      const indexed = await loadIndexed(malId, episode)
      status.textContent = `Indexed frames: ${indexed.length}. Resolving sources…`
      const sources = await loadHlsSources(malId, episode)
      let dispose: (() => void) | undefined
      let used = ''
      for (const s of sources) {
        try {
          dispose = await attachHls(video, s.url)
          used = s.id
          break
        } catch {
          status.textContent = `Source ${s.id} failed, trying the next…`
        }
      }
      if (!dispose) throw new Error('no playable HLS source')
      const mode: CaptureMode =
        $<HTMLSelectElement>('[data-mode]').value === 'main-canvas'
          ? 'main-canvas'
          : defaultMode()
      video.muted = true
      video.playbackRate = Number($<HTMLSelectElement>('[data-rate]').value)
      await video.play()
      status.textContent = `Playing ${used} (${mode}), sampling ${SAMPLE_FPS} fps`

      const worker = new Worker(new URL('./hash-worker.ts', import.meta.url), {
        type: 'module',
      })
      const pending = new Map<number, number>()
      const capture = createCapturer(video, mode)
      worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        const r = e.data
        const ptsMs = pending.get(r.id)
        pending.delete(r.id)
        if (ptsMs === undefined) return
        if (!r.ok) {
          state.errors++
          if (/security|tainted/i.test(r.message)) state.tainted = true
          return render()
        }
        state.hashMs.push(r.hashMs)
        state.workerTotalMs.push(r.totalMs)
        state.jsonBytes += JSON.stringify([ptsMs, r.phash, r.dhash]).length + 1
        state.matches.push(
          matchSample(
            ptsMs,
            BigInt(`0x${r.phash}`),
            BigInt(`0x${r.dhash}`),
            indexed
          )
        )
        if (state.hashMs.length % 3 === 0) render()
      }
      const stopSampler = startSampler(video, SAMPLE_FPS, (mediaTime) => {
        state.sampled++
        if (pending.size >= MAX_IN_FLIGHT) return void state.dropped++
        const ptsMs = Math.round(mediaTime * 1000)
        capture()
          .then((c) => {
            state.mainMs.push(c.mainMs)
            pending.set(c.request.id, ptsMs)
            worker.postMessage(c.request, c.transfer)
          })
          .catch((error: Error) => {
            state.errors++
            if (error.name === 'SecurityError') state.tainted = true
            render()
          })
      })
      stop = () => {
        stopSampler()
        worker.terminate()
        video.pause()
        dispose?.()
        $('[data-start]').removeAttribute('disabled')
        status.textContent = 'Stopped.'
        render()
      }
      video.addEventListener('ended', () => stop?.(), { once: true })
    } catch (error) {
      status.textContent = `Failed: ${error instanceof Error ? error.message : error}`
      $('[data-start]').removeAttribute('disabled')
    }
  }

  $('[data-start]').addEventListener('click', start)
  $('[data-stop]').addEventListener('click', () => stop?.())
  $('[data-copy]').addEventListener('click', async () => {
    const json = JSON.stringify(
      {
        malId,
        episode,
        userAgent: navigator.userAgent,
        summary: summarize(state, maxDistance),
        samples: state.matches,
      },
      null,
      2
    )
    await navigator.clipboard.writeText(json)
    status.textContent = `Copied ${json.length} chars of results JSON.`
  })
  render()
}
