/**
 * Props of the progress bar.
 *
 * @module shared/components/progress-bar/types
 */

/** Props of {@link ProgressBar}. */
export interface ProgressBarProps {
  /** Done share, 0 to 100; clamped and rounded. */
  percent: number
  /** What the bar measures, read by screen readers (`Episode 4 progress`). */
  label: string
  /** Extra classes for the track (position, margin). */
  class?: string
}
