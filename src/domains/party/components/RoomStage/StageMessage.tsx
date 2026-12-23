/**
 * StageMessage — a state of the room that takes the whole picture.
 *
 * @module domains/party/components/RoomStage/StageMessage
 */
import type { ReactNode } from 'react'

export interface StageMessageProps {
  icon: ReactNode
  title: string
  text: string
  /** Lets the picture show through. */
  isVeil?: boolean
  children?: ReactNode
}

export function StageMessage({
  icon,
  title,
  text,
  isVeil = false,
  children,
}: Readonly<StageMessageProps>) {
  return (
    <div
      className={`pointer-events-auto absolute inset-0 grid place-items-center overflow-y-auto ${isVeil ? 'bg-scrim/75 text-neutral-50' : 'bg-surface-raised'}`}
    >
      <div className="flex max-w-96 flex-col items-center gap-3 p-5 text-center">
        <span className="text-editorial-ink max-sm:hidden">{icon}</span>
        <h2 className="font-heading text-lg leading-tight font-bold">
          {title}
        </h2>
        <p className={isVeil ? 'text-neutral-300' : 'text-on-surface-muted'}>
          {text}
        </p>
        {children}
      </div>
    </div>
  )
}
