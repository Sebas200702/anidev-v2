/**
 * Registers the module mocks of the `GET /api/user/me` tests (env, appearance service, email flag) and exposes their
 * handles. Load it with `await vi.hoisted(() => import('./me-route-env'))` before importing the route.
 *
 * @module pages/api/user/__tests__/me-route-env
 */
import { vi } from 'vitest'
import {
  createMeMocks,
  testEnvMock,
  userAppearanceMock,
} from './me-route-mocks'

/** Handles behind the mocked modules. */
export const m = createMeMocks()

vi.mock('@config/env', () => testEnvMock())
vi.mock('@user/services/user-appearance', () => userAppearanceMock(m))
vi.mock('@lib/email', () => ({ isEmailEnabled: m.isEmailEnabled }))
