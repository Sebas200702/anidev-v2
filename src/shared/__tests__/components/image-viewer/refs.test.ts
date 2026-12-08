import { describe, expect, it } from 'vitest'
import { getViewerRefs } from '@components/image-viewer/refs'

const PARTS = [
  'frame',
  'stage',
  'image',
  'heading',
  'counter',
  'zoom',
  'status',
  'fallback',
] as const

const makeDialog = (missing?: string) => {
  const parts = new Map<string, object>(
    PARTS.filter((name) => name !== missing).map((name) => [
      `[data-viewer-${name}]`,
      { name },
    ])
  )
  const buttons = [
    { dataset: { viewerAction: 'close' } },
    { dataset: { viewerAction: 'zoomIn' } },
  ]
  const navigation = [{ id: 'prev' }, { id: 'next' }]
  return {
    querySelector: (selector: string) => parts.get(selector) ?? null,
    querySelectorAll: (selector: string) =>
      selector.startsWith('button') ? buttons : navigation,
  } as unknown as HTMLDialogElement
}

describe('getViewerRefs', () => {
  it('collects every part, the action buttons and the navigation', () => {
    const refs = getViewerRefs(makeDialog())
    expect(refs?.frame).toEqual({ name: 'frame' })
    expect(refs?.fallback).toEqual({ name: 'fallback' })
    expect([...(refs?.buttons.keys() ?? [])]).toEqual(['close', 'zoomIn'])
    expect(refs?.navigation).toHaveLength(2)
  })

  it.each(PARTS)('returns undefined when the %s part is missing', (part) => {
    expect(getViewerRefs(makeDialog(part))).toBeUndefined()
  })
})
