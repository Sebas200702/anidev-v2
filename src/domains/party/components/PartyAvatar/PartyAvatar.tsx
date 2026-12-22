/**
 * PartyAvatar — someone's picture, or their initial on a colour of their own.
 *
 * @module domains/party/components/PartyAvatar/PartyAvatar
 * @remarks
 * Renders without a client runtime, so pages use it too. Decorative unless
 * `label` says what it stands for ("Added by Mika").
 */

import { Picture } from '@components/picture/Picture'

/** What is needed to draw someone. */
export interface PartyFace {
  name: string
  avatar?: string | null
  /** Place in the room: everyone gets a colour of their own. */
  tone?: number
}

export interface PartyAvatarProps extends PartyFace {
  size?: 'xs' | 'sm' | 'md'
  label?: string
  className?: string
}

const SIZES = {
  xs: { box: 'size-5.5 text-10', pixels: 22 },
  sm: { box: 'size-7 text-11', pixels: 28 },
  md: { box: 'size-9 text-13', pixels: 36 },
}

const TONES = [
  'bg-brand-700 text-on-brand',
  'bg-brand-800 text-on-brand',
  'bg-neutral-50 text-neutral-950',
  'bg-brand-300 text-brand-950',
  'bg-neutral-900 text-neutral-50',
]

/** For someone who is not in the room any more. */
const guessTone = (name: string) => {
  let sum = 0
  for (const char of name) sum = sum * 31 + (char.codePointAt(0) ?? 0)
  return (sum >>> 0) % TONES.length
}

export function PartyAvatar({
  name,
  avatar,
  tone,
  size = 'sm',
  label,
  className = '',
}: Readonly<PartyAvatarProps>) {
  const { box, pixels } = SIZES[size]
  const naming = label
    ? { role: 'img', 'aria-label': label, title: label }
    : { 'aria-hidden': true }
  return (
    <span
      {...naming}
      className={`font-label grid shrink-0 place-items-center overflow-hidden rounded-full font-bold uppercase ${box} ${avatar ? 'bg-surface-overlay' : TONES[(tone ?? guessTone(name)) % TONES.length]} ${className}`}
    >
      {avatar ? (
        <Picture
          imageUrl={avatar}
          alt=""
          width={pixels}
          height={pixels}
          imageStyles="size-full object-cover"
        />
      ) : (
        [...name][0]
      )}
    </span>
  )
}
