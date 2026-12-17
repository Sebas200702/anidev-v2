/**
 * Decode levers of the indexer: keyframe-only / N fps sampling and VAAPI.
 *
 * @module scripts/scene-index/throughput-decode
 *
 * @remarks
 * Default (`--decode all`, no hwaccel) is the original pipeline, untouched.
 * Any other setting builds its own ffmpeg args here and ignores in-pass
 * positive extraction (query frames stay in the pilot data dir).
 * - `keyframe`: `-skip_frame nokey` (input option); real pts come from
 *   `showinfo` on stderr (needs `-v info`), assigned after the stream ends.
 * - `sample:N`: all frames decoded, `fps=N` before the scale.
 * - `vaapi`: hw decode + `scale_vaapi`, `hwdownload` to nv12, rgb24 by swscale.
 */
import {
  DECODE,
  type DecodeMode,
  FRAME_H,
  FRAME_W,
  VAAPI_DEVICE,
} from './config'
import { decodeArgs, inputFlags } from './ffmpeg'
import { fingerprintFrames } from './fingerprint-frames'
import type { FrameSink } from './frame-store'
import type { Proc } from './proc'
import { fingerprintKeyframes } from './throughput-keyframes'

export interface DecodeSetup {
  args: string[]
  /** Consumes ffmpeg's output into `writer`; returns frames decoded. */
  fingerprint: (
    proc: Proc,
    firstStart: number,
    fps: number,
    writer: FrameSink
  ) => Promise<number>
}

/** True when the run leaves the original pipeline (flags or hardware). */
export const isAltMode = (hw: boolean, mode: DecodeMode = DECODE): boolean =>
  hw || mode.kind !== 'all'

const altArgs = (
  url: string | null,
  mode: DecodeMode,
  hw: boolean,
  seek?: { start: number; len: number },
  hls = false
): string[] => {
  const pre = hw
    ? [
        '-hwaccel',
        'vaapi',
        '-hwaccel_device',
        VAAPI_DEVICE,
        '-hwaccel_output_format',
        'vaapi',
      ]
    : []
  const nokey = mode.kind === 'keyframe' ? ['-skip_frame', 'nokey'] : []
  const src =
    url === null
      ? ['-i', 'pipe:0']
      : [
          ...(seek
            ? ['-ss', seek.start.toFixed(3), '-t', seek.len.toFixed(3)]
            : []),
          ...inputFlags(hls),
          '-i',
          url,
        ]
  const sample = mode.kind === 'sample' ? [`fps=${mode.fps}`] : []
  const scale = hw
    ? [`scale_vaapi=w=${FRAME_W}:h=${FRAME_H}`, 'hwdownload', 'format=nv12']
    : [`scale=${FRAME_W}:${FRAME_H}`]
  const vf = [
    ...sample,
    ...scale,
    ...(mode.kind === 'keyframe' ? ['showinfo'] : []),
  ]
  return [
    ...(mode.kind === 'keyframe' ? ['-v', 'info', '-nostats'] : []),
    '-hide_banner',
    ...pre,
    ...nokey,
    ...src,
    '-an',
    '-sn',
    '-vf',
    vf.join(','),
    '-pix_fmt',
    'rgb24',
    '-f',
    'rawvideo',
    '-fps_mode',
    'passthrough',
    'pipe:1',
  ]
}

/** ffmpeg args + fingerprint routine for the chosen mode. */
export const decodeSetup = (
  url: string | null,
  hw: boolean,
  holdOut: number[],
  tmp: string,
  seek?: { start: number; len: number },
  hls = false
): DecodeSetup => {
  if (!isAltMode(hw))
    return {
      args: decodeArgs(url, FRAME_W, FRAME_H, holdOut, tmp, seek, hls),
      fingerprint: (p, start, fps, w) =>
        fingerprintFrames(p.stdout, start, fps, w),
    }
  return {
    args: altArgs(url, DECODE, hw, seek, hls),
    fingerprint: (p, start, fps, w) =>
      DECODE.kind === 'keyframe'
        ? fingerprintKeyframes(p, start, w)
        : fingerprintFrames(
            p.stdout,
            start,
            DECODE.kind === 'sample' ? DECODE.fps : fps,
            w
          ),
  }
}
