/**
 * Minimal child-process wrapper (node:child_process: no Bun globals, so the
 * scripts typecheck under the repo's tsconfig).
 *
 * @module scripts/scene-index/proc
 */
import { spawn } from 'node:child_process'
import { Readable } from 'node:stream'

export interface Proc {
  /** Writes to stdin; a closed pipe (EPIPE) is ignored. */
  write(bytes: Uint8Array): Promise<void>
  end(): void
  stdout: ReadableStream<Uint8Array>
  stderr: Promise<string>
  exited: Promise<number>
  kill(): void
}

export const run = (cmd: string, args: string[]): Proc => {
  const child = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'] })
  child.stdin.on('error', () => undefined)
  const chunks: Buffer[] = []
  child.stderr.on('data', (c: Buffer) => chunks.push(c))
  const exited = new Promise<number>((resolve) =>
    child.on('close', (code) => resolve(code ?? 1))
  )
  return {
    write: (bytes) =>
      new Promise((resolve) => {
        if (child.stdin.destroyed) return resolve()
        child.stdin.write(bytes, () => resolve())
      }),
    end: () => child.stdin.end(),
    stdout: Readable.toWeb(child.stdout) as ReadableStream<Uint8Array>,
    stderr: exited.then(() => Buffer.concat(chunks).toString()),
    exited,
    kill: () => child.kill(),
  }
}
