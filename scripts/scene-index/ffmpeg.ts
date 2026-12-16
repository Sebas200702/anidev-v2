/**
 * ffmpeg / ffprobe helpers. Video is only ever streamed, never saved.
 *
 * @module scripts/scene-index/ffmpeg
 */
import { FFMPEG_THREADS } from './config'
import { run } from './proc'

/**
 * Input flags for a signed `/api/stream` URL (extensionless HLS segments).
 * `-reconnect*` makes ffprobe hang, so a failed episode is simply rerun.
 */
export const INPUT = ['-allowed_extensions', 'ALL', '-extension_picky', '0']

/** Spawn ffmpeg with the shared quiet flags; stdin is piped for HLS feeds. */
export const spawnFfmpeg = (args: string[]) =>
  run('ffmpeg', [
    '-v',
    'error',
    '-nostdin',
    '-threads',
    String(FFMPEG_THREADS),
    ...args,
  ])

/** `-i` of a URL, or of piped bytes when `url` is `null`. */
const input = (
  url: string | null,
  seek?: { start: number; len: number }
): string[] =>
  url === null
    ? ['-i', 'pipe:0']
    : [
        ...(seek
          ? ['-ss', seek.start.toFixed(3), '-t', seek.len.toFixed(3)]
          : []),
        ...INPUT,
        '-i',
        url,
      ]

/**
 * Decode every frame to raw `w`x`h` RGB24 on stdout. `holdOut` frame numbers
 * (0-based decode order) are also written at native resolution to
 * `<dir>/p1.jpg, p2.jpg...` in ascending frame order, in the same pass.
 */
export const decodeArgs = (
  url: string | null,
  w: number,
  h: number,
  holdOut: number[],
  dir: string,
  seek?: { start: number; len: number }
): string[] => {
  const raw = [
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgb24',
    '-fps_mode',
    'passthrough',
    'pipe:1',
  ]
  if (holdOut.length === 0)
    return [...input(url, seek), '-an', '-sn', '-vf', `scale=${w}:${h}`, ...raw]
  const pick = holdOut.map((n) => `eq(n\\,${n})`).join('+')
  const graph = `[0:v]split=2[a][b];[a]scale=${w}:${h}[s];[b]select='${pick}'[p]`
  return [
    ...input(url, seek),
    '-an',
    '-sn',
    '-filter_complex',
    graph,
    '-map',
    '[s]',
    ...raw,
    '-map',
    '[p]',
    '-fps_mode',
    'passthrough',
    '-q:v',
    '2',
    '-y',
    `${dir}/p%d.jpg`,
  ]
}

/** Args for one native-resolution frame at `t` seconds (direct URL or pipe). */
export const stillArgs = (
  url: string | null,
  t: number,
  out: string
): string[] =>
  url === null
    ? [
        ...input(null),
        '-ss',
        t.toFixed(3),
        '-an',
        '-sn',
        '-frames:v',
        '1',
        '-q:v',
        '2',
        '-y',
        out,
      ]
    : [
        ...INPUT,
        '-ss',
        t.toFixed(3),
        '-i',
        url,
        '-an',
        '-sn',
        '-frames:v',
        '1',
        '-q:v',
        '2',
        '-y',
        out,
      ]
