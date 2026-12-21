/**
 * Secondary controls of the lab: rendition, capture mode, reset, copy JSON.
 *
 * @module domains/search/components/scene-hash-lab/lab-controls
 */
import type Hls from 'hls.js'
import type { Diagnostics } from './lab-diagnostics'
import { newLabState, summarize, type LabState } from './lab-summary'
import { applyRendition, type Rendition } from './rendition'

interface ControlsContext {
  $: <T extends HTMLElement>(sel: string) => T
  status: HTMLElement
  state: LabState
  render: () => void
  getHls: () => Hls | null
  resetSwitches: () => void
  diagnostics: () => Diagnostics
  meta: { malId: number; episode: number; maxDistance: number }
}

/** Binds the dropdown, reset and copy handlers. */
export const wireControls = (ctx: ControlsContext) => {
  const { $, status, state, render, meta } = ctx
  const rendition = $<HTMLSelectElement>('[data-rendition]')
  rendition.addEventListener('change', () => {
    applyRendition(ctx.getHls(), rendition.value as Rendition)
    render()
  })
  $('[data-mode]').addEventListener('change', render)
  $('[data-reset]').addEventListener('click', () => {
    Object.assign(state, newLabState())
    ctx.resetSwitches()
    status.textContent = 'Stats reset; playback continues.'
    render()
  })
  $('[data-copy]').addEventListener('click', async () => {
    const json = JSON.stringify(
      {
        malId: meta.malId,
        episode: meta.episode,
        diagnostics: ctx.diagnostics(),
        summary: summarize(state, meta.maxDistance),
        samples: state.matches,
      },
      null,
      2
    )
    await navigator.clipboard.writeText(json)
    status.textContent = `Copied ${json.length} chars of results JSON.`
  })
}
