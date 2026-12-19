import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach } from 'vitest'

/** Live React root and host of the current test. */
export interface ReactRoot {
  root: Root
  host: HTMLElement
}

/**
 * Creates a fresh React root attached to the document before each test and
 * unmounts it after. Read `root`/`host` from the returned object inside tests.
 */
export const createReactRoot = (): ReactRoot => {
  const ui = {} as ReactRoot
  beforeEach(() => {
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
    ui.host = document.createElement('div')
    document.body.append(ui.host)
    ui.root = createRoot(ui.host)
  })
  afterEach(async () => {
    await act(async () => ui.root.unmount())
    ui.host.remove()
  })
  return ui
}
