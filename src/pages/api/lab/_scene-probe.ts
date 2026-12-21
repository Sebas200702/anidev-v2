/**
 * Dev-only: stores the frames a browser hashed so they can be compared with
 * ffmpeg frames of the same source (S28 T41, `scripts/scene-index/probe-compare.ts`).
 *
 * @module pages/api/lab/scene-probe
 *
 * **Route:** `POST /api/lab/scene-probe` (`multipart/form-data`)
 *
 * Fields: `meta` (JSON, `probeMetaSchema`) and `frame0..frameN` (PNG, 320x180,
 * one per `meta.frames` entry). Answers `404` outside `import.meta.env.DEV`.
 * Writes `$SCENE_PILOT_DIR/probes/<timestamp>-<ua-short>/` (default
 * `~/anidev-scene-top100`) with `frame-NN.png` and `meta.json`.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { APIRoute } from 'astro'
import { env } from '@config/env'
import {
  PROBE_FRAME,
  probeMetaSchema,
  uaShort,
} from '@search/components/scene-hash-lab/probe-schema'

const MAX_FRAME_BYTES = 600_000
const MAX_BODY_BYTES = 12_000_000
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

const reply = (status: number, body: unknown = null) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  })

/** PNG signature plus the IHDR width/height of {@link PROBE_FRAME}. */
const isProbePng = (b: Uint8Array): boolean => {
  if (b.length < 24 || PNG_MAGIC.some((v, i) => b[i] !== v)) return false
  const dv = new DataView(b.buffer, b.byteOffset)
  return (
    dv.getUint32(16) === PROBE_FRAME.width &&
    dv.getUint32(20) === PROBE_FRAME.height
  )
}

export const POST: APIRoute = async ({ request }) => {
  if (!import.meta.env.DEV) return reply(404)
  const length = Number(request.headers.get('content-length') ?? 0)
  if (length > MAX_BODY_BYTES) return reply(413, { error: 'body too large' })
  const form = await request.formData().catch(() => null)
  if (!form) return reply(400, { error: 'expected multipart/form-data' })

  let meta: ReturnType<typeof probeMetaSchema.parse>
  try {
    meta = probeMetaSchema.parse(JSON.parse(String(form.get('meta') ?? '')))
  } catch (error) {
    return reply(400, { error: 'invalid meta', detail: String(error) })
  }
  const pngs: Uint8Array[] = []
  for (let i = 0; i < meta.frames.length; i++) {
    const file = form.get(`frame${i}`)
    if (!(file instanceof File) || file.size > MAX_FRAME_BYTES)
      return reply(400, { error: `frame${i} missing or too large` })
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (!isProbePng(bytes))
      return reply(400, { error: `frame${i} is not a 320x180 PNG` })
    pngs.push(bytes)
  }

  const ua = String(
    meta.diagnostics.userAgent ?? request.headers.get('user-agent') ?? ''
  )
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const root = env.SCENE_PILOT_DIR ?? join(homedir(), 'anidev-scene-top100')
  const dir = join(root, 'probes', `${stamp}-${uaShort(ua)}`)
  await mkdir(dir, { recursive: true })
  await Promise.all([
    ...pngs.map((b, i) =>
      writeFile(join(dir, `frame-${String(i).padStart(2, '0')}.png`), b)
    ),
    writeFile(
      join(dir, 'meta.json'),
      JSON.stringify({ ...meta, receivedAt: stamp, userAgent: ua }, null, 2)
    ),
  ])
  return reply(200, { data: { dir, frames: pngs.length } })
}
