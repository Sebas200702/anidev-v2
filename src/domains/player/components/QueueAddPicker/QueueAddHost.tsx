/**
 * QueueAddHost — the shell's side of the add-to-queue buttons.
 *
 * @module domains/player/components/QueueAddPicker/QueueAddHost
 * @remarks
 * Mounted once by `MediaShell`. The picker loads lazily on the first anime
 * or manga add; the toast region is always present for screen readers.
 */
import { lazy, Suspense } from 'react'
import { QueueAddToast } from './QueueAddToast'
import { useQueueAdd } from './use-queue-add'

const QueueAddPicker = lazy(() =>
  import('./QueueAddPicker').then((m) => ({ default: m.QueueAddPicker }))
)

export function QueueAddHost() {
  const { request, toast, closePicker, showToast } = useQueueAdd()
  return (
    <>
      {request ? (
        <Suspense fallback={null}>
          <QueueAddPicker
            key={`${request.kind}:${request.malId}`}
            request={request}
            onClose={closePicker}
            onDone={(message) => {
              closePicker()
              showToast(message)
            }}
          />
        </Suspense>
      ) : null}
      <QueueAddToast id={toast.id} message={toast.message} />
    </>
  )
}
