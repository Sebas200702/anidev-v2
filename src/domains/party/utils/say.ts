/**
 * @module domains/party/utils/say
 */
import { format } from '@shared/i18n/messages'

/** Words a text in the reader's language: `t`, `clientText` or plain English. */
export type Say = (
  english: string,
  values?: Record<string, string | number>
) => string

/** Leaves the English as it is. */
export const plain: Say = (english, values = {}) => format(english, values)
