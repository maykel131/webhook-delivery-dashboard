import { afterEach, expect, it, vi } from 'vitest'
import { createHttpApi } from './http'

const api = createHttpApi('http://api.test')
const fetchMock = vi.spyOn(globalThis, 'fetch')

afterEach(() => fetchMock.mockReset())

it('sends the page and the status filter', async () => {
  fetchMock.mockResolvedValue(Response.json({ results: [] }))

  await api.list({ status: 'failed', page: 2 })

  expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/deliveries?page=2&status=failed')
})

it('turns a 400 answer into field errors', async () => {
  fetchMock.mockResolvedValue(Response.json({ url: ['Enter a valid URL.'] }, { status: 400 }))

  await expect(api.create({ url: 'x', event_type: 'a', payload: {} })).rejects.toMatchObject({
    fields: { url: 'Enter a valid URL.' },
  })
})

it('explains when the API is offline', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

  await expect(api.get('1')).rejects.toThrow('Could not reach the API at http://api.test')
})
