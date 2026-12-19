/**
 * Icon beside each fact of the top result (`Season`, `Episodes`, …).
 *
 * @module domains/search/components/search-top-result/fact-icons
 */
import type { TablerIcon } from '@tabler/icons-react'
import { FACT_ICONS } from './constants'

/** The icon of a fact label, if it has one. */
export const getFactIcon = (label: string): TablerIcon | undefined =>
  FACT_ICONS[label]
