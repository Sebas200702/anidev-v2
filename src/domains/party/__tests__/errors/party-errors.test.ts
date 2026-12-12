import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

vi.mock('@sentry/node', () => ({
  captureException: vi.fn(),
}))

import { partyRoomClosed, partyRoomNotFound } from '@party/errors'
import { mapErrorToHttp } from '@shared/errors/map-error-to-http'

describe('party errors over HTTP', () => {
  it('maps an unknown room to 404 with its code', () => {
    const response = mapErrorToHttp(partyRoomNotFound('ABCD2345'))
    expect(response.status).toBe(404)
    expect(response.body.code).toBe('PARTY_ROOM_NOT_FOUND')
  })

  it('maps a closed room to 409 with its code', () => {
    const response = mapErrorToHttp(partyRoomClosed('ABCD2345'))
    expect(response.status).toBe(409)
    expect(response.body.code).toBe('PARTY_ROOM_CLOSED')
  })
})
