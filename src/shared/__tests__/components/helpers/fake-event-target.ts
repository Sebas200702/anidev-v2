/**
 * Test helper: a minimal listener registry the DOM fakes of the script tests extend.
 *
 * @module shared/__tests__/components/helpers/fake-event-target
 */
type Handler = () => void

export class FakeEventTarget {
  listeners = new Map<string, Set<Handler>>()
  addEventListener(type: string, fn: Handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set())
    this.listeners.get(type)?.add(fn)
  }
  removeEventListener(type: string, fn: Handler) {
    this.listeners.get(type)?.delete(fn)
  }
  emit(type: string) {
    for (const fn of this.listeners.get(type) ?? []) fn()
  }
}
