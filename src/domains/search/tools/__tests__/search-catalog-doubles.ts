/** Imports nothing but vitest, so a `vi.mock` factory can load it. */
import { vi } from 'vitest'

export const m = {
  search: vi.fn(),
  anime: vi.fn(),
  person: vi.fn(),
  music: vi.fn(),
}
