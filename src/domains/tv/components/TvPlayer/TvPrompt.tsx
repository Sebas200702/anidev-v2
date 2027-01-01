/**
 * TvPromptView — what the player offers over the video, one thing at a time.
 *
 * @module domains/tv/components/TvPlayer/TvPrompt
 */
import { Picture } from '@components/picture/Picture'
import type { PromptButton, TvPrompt } from './prompt'

const BUTTON =
  'font-label rounded-editorial h-9 cursor-pointer border-2 whitespace-nowrap border-neutral-50 px-4 text-xs tracking-[0.12em] uppercase'

function Buttons({ buttons }: Readonly<{ buttons: readonly PromptButton[] }>) {
  return buttons.map(({ label, onPress }, index) => (
    <button
      key={index === 0 ? 'primary' : label}
      type="button"
      onClick={onPress}
      className={`${BUTTON} ${index === 0 ? 'bg-neutral-50 text-surface' : 'bg-surface text-neutral-50'}`}
    >
      {label}
    </button>
  ))
}

/** Ticket or card at the bottom right, above the controls when they show. */
export function TvPromptView({
  prompt,
  isRaised,
}: Readonly<{ prompt: TvPrompt; isRaised: boolean }>) {
  const { kind, kicker, title, imageUrl, remaining, buttons } = prompt
  return (
    <div
      data-tv-prompt
      data-tv-zone="row"
      className={`absolute right-(--tv-safe-x) ${isRaised ? 'bottom-40' : 'bottom-10'}`}
    >
      {kind === 'ticket' ? (
        <Buttons buttons={buttons} />
      ) : (
        <section
          aria-label={kicker}
          className="bg-surface border-border rounded-editorial relative flex w-116 gap-4 overflow-hidden border p-4"
        >
          {imageUrl ? (
            <Picture
              imageUrl={imageUrl}
              alt=""
              loading="eager"
              imageStyles="h-22 w-39 shrink-0 object-cover"
            />
          ) : null}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="font-label text-on-surface-muted text-11">{kicker}</p>
            <p className="font-heading text-15 line-clamp-2 font-bold">
              {title}
            </p>
            <div className="mt-auto flex gap-3 pt-2">
              <Buttons buttons={buttons} />
            </div>
          </div>
          {remaining === undefined ? null : (
            <span
              aria-hidden="true"
              style={{ width: `${Math.max(remaining, 0) * 100}%` }}
              className="absolute bottom-0 left-0 h-1 bg-neutral-300"
            />
          )}
        </section>
      )}
    </div>
  )
}
