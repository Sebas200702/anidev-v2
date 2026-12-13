/**
 * Types of the decade chart.
 *
 * @module domains/people/components/decade-chart/types
 */

/** One decade: a label (`2020s`) and how many works fall in it. */
export interface DecadeBar {
  label: string
  value: number
  /** Makes the column a link (the list behind the bar). */
  href?: string
}

/** One gridline: the value it marks and its height in percent of the plot. */
export interface ChartTick {
  value: number
  percent: number
}
