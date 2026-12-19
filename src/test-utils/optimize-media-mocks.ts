/**
 * Test helper: module stubs shared by the `optimizeMedia` service tests.
 *
 * @module test-utils/optimize-media-mocks
 */
import { vi } from 'vitest'

/** `@utils/logger-util` stub with every level mocked. */
export const loggerMock = () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
})

/** `@media/config` stub with a fixed placeholder URL. */
export const mediaConfigMock = () => ({
  mediaServiceConfig: {
    defaultPlaceholderUrl: 'http://localhost/placeholder.webp',
  },
})
