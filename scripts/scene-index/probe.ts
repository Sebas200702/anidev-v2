/**
 * ffprobe helpers: frame rate and duration of a stream.
 *
 * @module scripts/scene-index/probe
 */
import { INPUT } from './ffmpeg'
import { run } from './proc'

export interface Probe {
  fps: number
  durationSec: number
}

const parseProbe = (text: string): Probe => {
  const json = JSON.parse(text || '{}') as {
    streams?: { avg_frame_rate?: string }[]
    format?: { duration?: string }
  }
  const [n, d] = (json.streams?.[0]?.avg_frame_rate ?? '0/1').split('/')
  const fps = Number(n) / (Number(d) || 1)
  const durationSec = Number(json.format?.duration ?? 0)
  if (!(fps > 0)) throw new Error('ffprobe: no fps')
  return { fps, durationSec }
}

const ENTRIES = 'stream=avg_frame_rate:format=duration'

/** Frame rate and duration of a stream URL (mp4 or HLS). */
export const probe = async (url: string): Promise<Probe> => {
  const p = run('ffprobe', [
    '-v',
    'error',
    ...INPUT,
    '-select_streams',
    'v:0',
    '-show_entries',
    ENTRIES,
    '-of',
    'json',
    url,
  ])
  p.end()
  const text = await new Response(p.stdout).text()
  await p.exited
  const r = parseProbe(text)
  if (!(r.durationSec > 0)) throw new Error('ffprobe: no duration')
  return r
}

/** Frame rate from the first bytes (init + segment) of a piped HLS feed. */
export const probeFps = async (bytes: Uint8Array): Promise<number> => {
  const p = run('ffprobe', [
    '-v',
    'error',
    '-select_streams',
    'v:0',
    '-show_entries',
    'stream=avg_frame_rate',
    '-of',
    'json',
    '-i',
    'pipe:0',
  ])
  await p.write(bytes)
  p.end()
  const text = await new Response(p.stdout).text()
  await p.exited
  return parseProbe(text).fps
}
