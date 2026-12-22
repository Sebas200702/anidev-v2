/**
 * ConfirmButton — for what cannot be undone: the first press asks, the second
 * one does it.
 *
 * @module domains/party/components/ConfirmButton/ConfirmButton
 */
import { type ReactNode, useEffect, useState } from 'react'

const ASKING_MS = 4000

export interface ConfirmButtonProps {
  icon: ReactNode
  label: string
  /** What it says after the first press. */
  question: string
  onConfirm: () => void
}

export function ConfirmButton({
  icon,
  label,
  question,
  onConfirm,
}: Readonly<ConfirmButtonProps>) {
  const [isAsking, setIsAsking] = useState(false)
  useEffect(() => {
    if (!isAsking) return
    const timer = setTimeout(() => setIsAsking(false), ASKING_MS)
    return () => clearTimeout(timer)
  }, [isAsking])
  const press = () => {
    setIsAsking(!isAsking)
    if (isAsking) onConfirm()
  }
  return (
    <button
      type="button"
      onClick={press}
      className={`min-h-11 w-full ${isAsking ? 'button-destructive' : 'button-ghost'}`}
    >
      {icon}
      <span aria-live="polite">{isAsking ? question : label}</span>
    </button>
  )
}
