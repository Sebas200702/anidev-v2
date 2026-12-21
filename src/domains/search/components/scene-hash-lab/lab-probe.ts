/**
 * "Upload probe frames" of the lab (S28 T41): collects the next frames the
 * worker hashes (one per ~2 s of media time) as PNG + timing and posts them
 * to the DEV endpoint for pixel-level comparison with ffmpeg.
 *
 * @module domains/search/components/scene-hash-lab/lab-probe
 */
import type { Diagnostics } from './lab-diagnostics'
import {
  buildProbeForm,
  createProbeGate,
  PROBE_COUNT,
  PROBE_GAP_MS,
  type ProbeTiming,
} from './probe-upload'
import type { ProbeFrameMeta, ProbeMeta } from './probe-schema'
import type { WorkerResponse } from '@lib/scene-capture'

interface ProbeContext {
  $: <T extends HTMLElement>(sel: string) => T
  meta: { malId: number; episode: number; maxDistance: number }
  diagnostics: () => Diagnostics
}

/** Wires the button; the controller feeds it through `want`/`tag`/`onResult`. */
export const createProbe = (ctx: ProbeContext) => {
  const button = ctx.$<HTMLButtonElement>('[data-probe]')
  const statusEl = ctx.$('[data-probe-status]')
  const gate = createProbeGate(PROBE_COUNT, PROBE_GAP_MS)
  const tags = new Map<number, ProbeTiming>()
  const got: { t: ProbeTiming; r: WorkerResponse & { ok: true } }[] = []
  let sourceId = ''
  let busy = false
  const say = (text: string) => {
    statusEl.textContent = text
  }

  const upload = async () => {
    const d = ctx.diagnostics()
    const frames: ProbeFrameMeta[] = got.map(({ t, r }) => ({
      ...t,
      phash: r.phash,
      dhash: r.dhash,
    }))
    const meta: ProbeMeta = {
      sourceId,
      malId: ctx.meta.malId,
      episode: ctx.meta.episode,
      captureMode: d.captureMode,
      maxDistance: ctx.meta.maxDistance,
      diagnostics: { ...d },
      frames,
    }
    const pngs = got.map(({ r }) => r.png as Blob)
    say(`Probe: uploading ${pngs.length} frames…`)
    try {
      const res = await fetch('/api/lab/scene-probe', {
        method: 'POST',
        body: buildProbeForm(meta, pngs),
      })
      const body = (await res.json()) as { data?: { dir: string } }
      say(
        res.ok
          ? `Probe uploaded → ${body.data?.dir}`
          : `Probe failed: ${res.status}`
      )
    } catch (error) {
      say(`Probe failed: ${error instanceof Error ? error.message : error}`)
    } finally {
      busy = false
      button.removeAttribute('disabled')
    }
  }

  button.addEventListener('click', () => {
    if (busy) return
    busy = true
    got.length = 0
    gate.arm()
    button.setAttribute('disabled', '')
    say(
      `Probe armed: waiting for ${PROBE_COUNT} frames (start playback if idle)…`
    )
  })

  return {
    setSource: (id: string) => {
      sourceId = id
    },
    /** Timing for the frame at `ptsMs` when it joins the probe, else `null`. */
    want: (
      ptsMs: number,
      mediaTime: number,
      video: HTMLVideoElement
    ): ProbeTiming | null =>
      busy && gate.take(ptsMs)
        ? {
            ptsMs,
            currentTime: video.currentTime,
            mediaTime:
              typeof video.requestVideoFrameCallback === 'function'
                ? mediaTime
                : null,
          }
        : null,
    tag: (id: number, t: ProbeTiming) => void tags.set(id, t),
    /** The frame never reached the worker: give its slot back. */
    refund: () => gate.refund(),
    onResult: (r: WorkerResponse) => {
      const t = tags.get(r.id)
      if (!t) return
      tags.delete(r.id)
      if (!r.ok || !r.png) return gate.refund()
      got.push({ t, r })
      say(`Probe: ${got.length}/${PROBE_COUNT} frames`)
      if (got.length === PROBE_COUNT) void upload()
    },
  }
}
