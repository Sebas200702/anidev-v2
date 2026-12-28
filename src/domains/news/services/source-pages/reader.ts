/**
 * One reader per process, so every caller waits its turn at a host.
 *
 * @module domains/news/services/source-pages/reader
 */
import { createPageReader } from './request'

export const pageReader = createPageReader()
