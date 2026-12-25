/**
 * QueueAddHost — the shell's side of the add-to-queue buttons.
 *
 * @module domains/player/components/QueueAddPicker/QueueAddHost
 * @remarks
 * Mounted once by `MediaShell`. The picker loads lazily on the first anime
 * or manga add.
 */
import { lazy, Suspense } from 'react'
import { useQueueAdd } from './use-queue-add'

const QueueAddPicker = lazy(() =>
  import('./QueueAddPicker').then((m) => ({ default: m.QueueAddPicker }))
)

export function QueueAddHost() {
  const { request, closePicker } = useQueueAdd()
  if (!request) return null
  return (
    <Suspense fallback={null}>
      <QueueAddPicker
        key={`${request.kind}:${request.malId}`}
        request={request}
        onClose={closePicker}
      />
    </Suspense>
  )
}
