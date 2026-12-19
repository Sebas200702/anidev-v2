/**
 * Test helper: mock handles, module stubs and per-test reset for the `GET /api/user/me` tests.
 *
 * @module pages/api/user/__tests__/me-route-mocks
 */
import { beforeEach, vi } from 'vitest'

export const createMeMocks = () => ({
  getLook: vi.fn(),
  isEmailEnabled: vi.fn(),
})

export type MeMocks = ReturnType<typeof createMeMocks>

/** `@user/services/user-appearance` stub wired to the handles. */
export const userAppearanceMock = (m: MeMocks) => ({
  userAppearanceService: { getLook: m.getLook },
})

/** `@config/env` stub with the shared test environment. */
export const testEnvMock = async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
})

/** Registers the per-test reset; `emailEnabled` is what `isEmailEnabled()` answers. */
export const resetMeMocksEachTest = (m: MeMocks, emailEnabled: boolean) => {
  beforeEach(() => {
    vi.clearAllMocks()
    m.getLook.mockResolvedValue({ themeCss: '', themeMode: undefined })
    m.isEmailEnabled.mockReturnValue(emailEnabled)
  })
}
