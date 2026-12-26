import { ApiError, type DeliveriesApi, type FieldErrors } from './types'

/** Django REST Framework answers a 400 like this: { "url": ["Enter a valid URL."] } */
function readFieldErrors(body: Record<string, unknown>): FieldErrors {
  return Object.fromEntries(
    Object.entries(body)
      .filter(([field]) => ['url', 'event_type', 'payload'].includes(field))
      .map(([field, messages]) => [field, [messages].flat().join(' ')]),
  )
}

export function createHttpApi(baseUrl: string): DeliveriesApi {
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    let response: Response
    try {
      response = await fetch(`${baseUrl}/api/deliveries${path}`, init)
    } catch {
      throw new ApiError(`Could not reach the API at ${baseUrl}. Check that it is running.`)
    }

    if (response.status === 400) {
      throw new ApiError('Some fields need your attention.', readFieldErrors(await response.json()))
    }
    if (!response.ok) {
      throw new ApiError(`The API answered with status ${response.status}.`)
    }
    return response.json()
  }

  return {
    list({ status, page }) {
      const query = new URLSearchParams({ page: String(page) })
      if (status) query.set('status', status)
      return request(`?${query}`)
    },
    get: (id) => request(`/${id}`),
    create: (delivery) =>
      request('', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(delivery),
      }),
  }
}
