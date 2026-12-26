import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { App } from './App'
import { ApiError, type DeliveriesApi, type Delivery } from './api/types'

const failed: Delivery = {
  id: 'failed-1',
  url: 'https://example.com/hooks',
  event_type: 'order.cancelled',
  payload: { order_id: 7 },
  status: 'failed',
  next_attempt_at: null,
  created_at: '2026-01-01T10:00:00Z',
  attempts: [
    { number: 1, status_code: 503, error: '', created_at: '2026-01-01T10:00:00Z' },
    { number: 2, status_code: null, error: 'ConnectTimeout', created_at: '2026-01-01T10:00:10Z' },
  ],
}

function renderApp(overrides: Partial<DeliveriesApi> = {}) {
  const api = {
    list: vi.fn(async () => ({ count: 1, next: null, previous: null, results: [failed] })),
    get: vi.fn(async () => failed),
    create: vi.fn(async () => failed),
    ...overrides,
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <App api={api} isDemo={false} />
    </QueryClientProvider>,
  )
  return { api, user: userEvent.setup() }
}

it('shows the attempts of the selected delivery', async () => {
  const { user } = renderApp()

  await user.click(await screen.findByRole('button', { name: /order.cancelled/ }))

  const details = within(screen.getByRole('complementary', { name: 'Details' }))
  expect(await details.findByRole('heading', { name: 'order.cancelled' })).toHaveFocus()
  expect(details.getByText('503')).toBeInTheDocument()
  expect(details.getByText('ConnectTimeout')).toBeInTheDocument()
  expect(details.getByText('after 10s')).toBeInTheDocument()
})

it('filters by status', async () => {
  const { api, user } = renderApp()

  await user.click(screen.getByRole('button', { name: 'failed' }))

  expect(api.list).toHaveBeenLastCalledWith({ status: 'failed', page: 1 })
})

it('explains an empty list', async () => {
  renderApp({ list: async () => ({ count: 0, next: null, previous: null, results: [] }) })

  expect(await screen.findByText('No deliveries yet. Create the first one.')).toBeInTheDocument()
})

it('shows an error when the list cannot load', async () => {
  renderApp({ list: async () => Promise.reject(new ApiError('API is offline')) })

  expect(await screen.findByRole('alert')).toHaveTextContent('API is offline')
})

it('creates a delivery and opens it', async () => {
  const { api, user } = renderApp()

  await user.click(screen.getByRole('button', { name: 'New delivery' }))
  await user.click(screen.getByRole('button', { name: 'Create delivery' }))

  expect(api.create).toHaveBeenCalledWith({
    url: 'http://receiver.test:9000/',
    event_type: 'order.shipped',
    payload: { order_id: 42 },
  })
  expect(await screen.findByRole('heading', { name: 'order.cancelled' })).toBeInTheDocument()
})

it('does not send an invalid payload', async () => {
  const { api, user } = renderApp()

  await user.click(screen.getByRole('button', { name: 'New delivery' }))
  await user.clear(screen.getByLabelText('Payload (JSON)'))
  await user.type(screen.getByLabelText('Payload (JSON)'), 'not json')
  await user.click(screen.getByRole('button', { name: 'Create delivery' }))

  expect(screen.getByLabelText('Payload (JSON)')).toBeInvalid()
  expect(screen.getByText(/Enter a JSON object/)).toBeInTheDocument()
  expect(api.create).not.toHaveBeenCalled()
})

it('shows field errors that come from the API', async () => {
  const error = new ApiError('Some fields need your attention.', { url: 'Enter a valid URL.' })
  const { user } = renderApp({ create: async () => Promise.reject(error) })

  await user.click(screen.getByRole('button', { name: 'New delivery' }))
  await user.click(screen.getByRole('button', { name: 'Create delivery' }))

  expect(await screen.findByText('Enter a valid URL.')).toBeInTheDocument()
})
