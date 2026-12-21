/**
 * Wires the lab: plays, hashes sampled frames in a worker, compares to the index.
 *
 * @module domains/search/components/scene-hash-lab/lab-controller
 */
import { parseMode } from '@lib/scene-capture'
import { diagnosticLines, readDiagnostics } from './lab-diagnostics'
import { applyRendition, type Rendition } from './rendition'
import { wireControls } from './lab-controls'
import { newLabState, summarize } from './lab-summary'
import { renderDiagnostics, renderSummary } from './lab-view'
import { attachFirst, loadHlsSources } from './playback-source'
import { SAMPLE_FPS, startSampling } from './lab-sampling'
import { loadIndexed } from './indexed-frames'
import { createProbe } from './lab-probe'
import { installDevHook } from './lab-dev-hook'
import type Hls from 'hls.js'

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
  const meta = { malId, episode, maxDistance }
  const probe = createProbe({ $, meta, diagnostics })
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
      probe.setSource(used)
      handle.onSwitch(() => {
        switches++
        render()
      })
      applyRendition(hls, rendSelect.value as Rendition)
      video.muted = true
      video.playbackRate = Number($<HTMLSelectElement>('[data-rate]').value)
      await video.play()
      status.textContent = `Playing ${used} (${diagnostics().captureMode}), sampling ${SAMPLE_FPS} fps`

      const stopSampling = startSampling({
        video,
        state,
        indexed,
        probe,
        mode: () => modeSelect.value,
        render,
      })
      stop = () => {
        stopSampling()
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
    meta,
  })
  installDevHook({
    root,
    video,
    results: () => ({
      malId,
      episode,
      diagnostics: diagnostics(),
      summary: summarize(state, maxDistance),
      samples: state.matches,
    }),
  })
  render()
}
