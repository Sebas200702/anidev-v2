/**
 * Segmented — bordered choice group of the preferences panel.
 *
 * @module domains/player/components/PrefsPanel/Segmented
 * @remarks
 * Shell FIG. 14-19: 2px strong border, one cell per option separated by a
 * 1px rule, the selected cell filled with the editorial accent.
 */
import {
  SegmentedGroup,
  type ChoiceFieldProps,
} from '@player/components/shared/segmented-group'

/** Props of {@link Segmented}. */
export type SegmentedProps<T extends string> = ChoiceFieldProps<T>

/** Radio-like group of text buttons. */
export function Segmented<T extends string>(
  props: Readonly<SegmentedProps<T>>
) {
  return (
    <SegmentedGroup
      {...props}
      groupClassName="border-border-strong m-0 inline-flex min-w-0 rounded-editorial border-2 p-0 max-sm:flex max-sm:w-full"
      buttonClassName="font-label focus-visible:outline-focus border-border-strong aria-pressed:bg-editorial-accent cursor-pointer border-r px-2.5 py-1.5 text-[11px] tracking-[0.1em] whitespace-nowrap text-neutral-300 uppercase last:border-r-0 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:text-on-brand max-sm:flex-1 max-sm:px-1.5"
    />
  )
}
