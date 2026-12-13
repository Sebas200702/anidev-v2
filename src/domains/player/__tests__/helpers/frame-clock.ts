import type { FrameClock } from '@player/filters/frame-loop'

/** Fake `requestVideoFrameCallback` clock driven by `tick`. */
export class FakeVideoClock implements FrameClock {
  private nextId = 1
  private readonly callbacks = new Map<number, (mediaTime: number) => void>()

  get pending(): number {
    return this.callbacks.size
  }

  request(callback: (mediaTime: number) => void): number {
    const id = this.nextId++
    this.callbacks.set(id, callback)
    return id
  }

  cancel(id: number): void {
    this.callbacks.delete(id)
  }

  /** Presents one frame: fires every pending callback once. */
  tick(mediaTime: number): void {
    const due = [...this.callbacks.values()]
    this.callbacks.clear()
    for (const callback of due) callback(mediaTime)
  }
}
