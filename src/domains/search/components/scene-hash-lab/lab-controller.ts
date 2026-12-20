/**
 * Wires the lab: plays, hashes sampled frames in a worker, compares to the index.
 *
 * @module domains/search/components/scene-hash-lab/lab-controller
 */
import { createCapturer, parseMode } from './frame-capture'
import { diagnosticLines, readDiagnostics } from './lab-diagnostics'
import { applyRendition, type Rendition } from './rendition'
import { wireControls } from './lab-controls'
import { startSampler } from './frame-sampler'
import { newLabState, summarize } from './lab-summary'
import { renderDiagnostics, renderSummary } from './lab-view'
import { matchSample } from './match-frames'
import { attachFirst, loadHlsSources } from './playback-source'
import { loadIndexed } from './indexed-frames'
import type Hls from 'hls.js'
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
  const modeSelect = $<HTMLSelectElement>('[data-mode]')
  const rendSelect = $<HTMLSelectElement>('[data-rendition]')
  let stop: (() => void) | undefined
  let hls: Hls | null = null
  let switches = 0

  const diagnostics = () =>
    readDiagnostics(
      video,
      hls,
      switches,
      parseMode(modeSelect.value),
      rendSelect.value
    )
  const render = () => {
    renderSummary(root, summarize(state, maxDistance))
    renderDiagnostics(root, diagnosticLines(diagnostics()))
  }

  const start = async () => {
    $('[data-start]').setAttribute('disabled', '')
    try {
      status.textContent = 'Loading indexed hashes…'
      const indexed = await loadIndexed(malId, episode)
      status.textContent = `Indexed frames: ${indexed.length}. Resolving sources…`
      const sources = await loadHlsSources(malId, episode)
      const { handle, id: used } = await attachFirst(video, sources, (id) => {
        status.textContent = `Source ${id} failed, trying the next…`
      })
      hls = handle.hls
      handle.onSwitch(() => {
        switches++
        render()
      })
      applyRendition(hls, rendSelect.value as Rendition)
      video.muted = true
      video.playbackRate = Number($<HTMLSelectElement>('[data-rate]').value)
      await video.play()
      status.textContent = `Playing ${used} (${diagnostics().captureMode}), sampling ${SAMPLE_FPS} fps`

      const worker = new Worker(new URL('./hash-worker.ts', import.meta.url), {
        type: 'module',
      })
      const pending = new Map<number, number>()
      const capture = createCapturer(video, () => parseMode(modeSelect.value))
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
        handle.dispose()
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
  wireControls({
    $,
    status,
    state,
    render,
    getHls: () => hls,
    resetSwitches: () => {
      switches = 0
    },
    diagnostics,
    meta: { malId, episode, maxDistance },
  })
  render()
}
