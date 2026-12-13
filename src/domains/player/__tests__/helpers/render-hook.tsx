/**
 * Test helper: mounts a hook in a real React root (happy-dom) and exposes its
 * latest result, without a testing-library dependency.
 *
 * @module domains/player/__tests__/helpers/render-hook
 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function Probe<T>({
  hook,
  result,
}: Readonly<{ hook: () => T; result: { current: T } }>) {
  result.current = hook()
  return null
}

const mounted = new Set<() => void>()

/** Unmounts every hook still mounted (call from `afterEach`). */
export const unmountAll = () => {
  for (const unmount of [...mounted]) unmount()
}

/** Renders `hook` once; `result.current` always holds its latest return. */
export const renderHook = <T,>(hook: () => T) => {
  const result = { current: undefined as T }
  const host = document.createElement('div')
  const root = createRoot(host)
  act(() => root.render(<Probe hook={hook} result={result} />))
  const unmount = () => {
    if (!mounted.delete(unmount)) return
    act(() => root.unmount())
  }
  mounted.add(unmount)
  return { result, unmount }
}
