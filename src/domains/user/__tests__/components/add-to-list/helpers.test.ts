import { describe, expect, it, vi } from 'vitest'
import {
  buildListRequest,
  getSubmitLabel,
  isAskingListStatus,
  parseListResponse,
  readDefaultListStatus,
  submitListChange,
  toListStatus,
} from '@user/components/add-to-list/helpers'
import { LIST_STATUS_OPTIONS } from '@user/components/add-to-list/constants'

describe('LIST_STATUS_OPTIONS', () => {
  it('lists every status with its human label, in list order', () => {
    expect(LIST_STATUS_OPTIONS).toEqual([
      { value: 'watching', label: 'Watching' },
      { value: 'completed', label: 'Completed' },
      { value: 'plan_to_watch', label: 'Plan to watch' },
      { value: 'on_hold', label: 'On hold' },
      { value: 'dropped', label: 'Dropped' },
    ])
  })
})

describe('getSubmitLabel', () => {
  it('offers to add when the anime is not in a list', () => {
    expect(getSubmitLabel(false)).toBe('Add to list')
  })

  it('offers to update when an entry exists', () => {
    expect(getSubmitLabel(true)).toBe('Update list')
  })
})

describe('buildListRequest', () => {
  it('builds a PUT with the anime id and status', () => {
    const request = buildListRequest('save', 21, 'watching')
    expect(request.url).toBe('/api/user/lists')
    expect(request.init.method).toBe('PUT')
    expect(request.init.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(JSON.parse(String(request.init.body))).toEqual({
      animeId: 21,
      status: 'watching',
    })
  })

  it('builds a DELETE carrying only the anime id', () => {
    const request = buildListRequest('remove', 21, 'watching')
    expect(request.init.method).toBe('DELETE')
    expect(JSON.parse(String(request.init.body))).toEqual({ animeId: 21 })
  })
})

describe('parseListResponse', () => {
  it('reports a saved entry', () => {
    expect(parseListResponse('save', 200, { data: {}, status: 200 })).toEqual({
      ok: true,
      message: 'Saved to your list.',
    })
  })

  it('reports a removed entry', () => {
    expect(parseListResponse('remove', 200, { data: {}, status: 200 })).toEqual(
      { ok: true, message: 'Removed from your list.' }
    )
  })

  it('surfaces the envelope error on failure', () => {
    expect(
      parseListResponse('save', 400, {
        data: null,
        status: 400,
        error: 'Invalid status',
        code: 'VALIDATION_ERROR',
      })
    ).toEqual({ ok: false, message: 'Invalid status' })
  })

  it('asks to sign in again on 401', () => {
    expect(parseListResponse('save', 401, { status: 401 })).toEqual({
      ok: false,
      message: 'Your session expired. Sign in again.',
    })
  })

  it('falls back to a generic message for an unreadable body', () => {
    expect(parseListResponse('save', 503, 'oops')).toEqual({
      ok: false,
      message: 'Could not update your list. Try again.',
    })
  })

  it('treats an envelope error as a failure even on a 2xx', () => {
    expect(
      parseListResponse('save', 200, { status: 200, error: 'Nope' }).ok
    ).toBe(false)
  })
})

describe('submitListChange', () => {
  it('sends the request and parses the envelope', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ data: {}, status: 200 }), { status: 200 })
      )
    const result = await submitListChange(fetcher, 'save', 5, 'dropped')
    expect(fetcher).toHaveBeenCalledWith(
      '/api/user/lists',
      expect.objectContaining({ method: 'PUT' })
    )
    expect(result).toEqual({ ok: true, message: 'Saved to your list.' })
  })

  it('reports a network failure without throwing', async () => {
    const fetcher = vi.fn().mockRejectedValue(new TypeError('offline'))
    await expect(
      submitListChange(fetcher, 'remove', 5, 'dropped')
    ).resolves.toEqual({
      ok: false,
      message: 'Could not update your list. Try again.',
    })
  })
})

describe('toListStatus', () => {
  it('accepts a known status', () => {
    expect(toListStatus('on_hold')).toBe('on_hold')
  })

  it('falls back to plan to watch for anything else', () => {
    expect(toListStatus('binge')).toBe('plan_to_watch')
  })
})

describe('readDefaultListStatus', () => {
  it('uses the status the user chose', () => {
    expect(readDefaultListStatus(() => 'watching')).toBe('watching')
  })

  it('falls back to plan to watch when nothing valid is stored', () => {
    expect(readDefaultListStatus(() => undefined)).toBe('plan_to_watch')
    expect(readDefaultListStatus(() => 'nonsense')).toBe('plan_to_watch')
  })
})

describe('isAskingListStatus', () => {
  it('is on only for "Ask me"', () => {
    expect(isAskingListStatus(() => 'ask')).toBe(true)
    expect(isAskingListStatus(() => 'watching')).toBe(false)
    expect(isAskingListStatus(() => undefined)).toBe(false)
  })
})
