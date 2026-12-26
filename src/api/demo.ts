import { ApiError, type Attempt, type DeliveriesApi, type Delivery, type NewDelivery } from './types'

/**
 * An API that lives in the browser, used by the public demo.
 * Each delivery has a script of outcomes. The current state depends only on the clock.
 */
export interface Script extends NewDelivery {
  id: string
  createdAt: number
  /** HTTP status codes or connection errors, in order. */
  outcomes: (number | string)[]
}

const PAGE_SIZE = 20
const FIRST_ATTEMPT_MS = 500
const BACKOFF_MS = 2000

const isSuccess = (outcome: number | string) => typeof outcome === 'number' && outcome < 300

export function play(script: Script, now: number): Delivery {
  const { id, url, event_type, payload, createdAt, outcomes } = script
  const attempts: Attempt[] = []
  let time = createdAt + FIRST_ATTEMPT_MS

  for (const [index, outcome] of outcomes.entries()) {
    if (time > now) break
    attempts.push({
      number: index + 1,
      status_code: typeof outcome === 'number' ? outcome : null,
      error: typeof outcome === 'string' ? outcome : '',
      created_at: new Date(time).toISOString(),
    })
    // Same rule as the backend: the wait doubles after each failure.
    time += BACKOFF_MS * 2 ** index
  }

  const finished = attempts.length === outcomes.length
  return {
    id,
    url,
    event_type,
    payload,
    attempts,
    status: !finished ? 'pending' : isSuccess(outcomes[outcomes.length - 1]) ? 'delivered' : 'failed',
    next_attempt_at: finished ? null : new Date(time).toISOString(),
    created_at: new Date(createdAt).toISOString(),
  }
}

const MINUTE = 60_000

function sampleScripts(now: number): Script[] {
  const samples: [string, string, Record<string, unknown>, number, (number | string)[]][] = [
    ['order.shipped', 'https://shop.example.com/webhooks', { order_id: 1042, carrier: 'DHL' }, 0.1, [503, 503, 503, 200]],
    ['invoice.paid', 'https://billing.example.com/hooks', { invoice_id: 'INV-318', amount_cents: 4900 }, 3, [200]],
    ['customer.created', 'https://crm.example.com/events', { customer_id: 77 }, 8, [500, 200]],
    ['order.cancelled', 'https://legacy.example.com/callback', { order_id: 1038 }, 21, ['ConnectTimeout', 'ConnectTimeout', 503, 503, 'ConnectTimeout']],
    ['invoice.paid', 'https://billing.example.com/hooks', { invoice_id: 'INV-317', amount_cents: 12900 }, 34, [200]],
    ['refund.issued', 'https://billing.example.com/hooks', { refund_id: 12, amount_cents: 2500 }, 52, [503, 503, 200]],
    ['order.shipped', 'https://shop.example.com/old-path', { order_id: 1031, carrier: 'UPS' }, 75, [404, 404, 404, 404, 404]],
    ['order.created', 'https://shop.example.com/webhooks', { order_id: 1030, items: 3 }, 96, [204]],
  ]
  return samples.map(([event_type, url, payload, minutesAgo, outcomes]) => ({
    id: crypto.randomUUID(),
    event_type,
    url,
    payload,
    outcomes,
    createdAt: now - minutesAgo * MINUTE,
  }))
}

export function createDemoApi(): DeliveriesApi {
  const scripts = sampleScripts(Date.now())

  return {
    async list({ status, page }) {
      const now = Date.now()
      const matches = scripts
        .map((script) => play(script, now))
        .filter((delivery) => !status || delivery.status === status)
      const start = (page - 1) * PAGE_SIZE
      return {
        count: matches.length,
        next: start + PAGE_SIZE < matches.length ? 'next' : null,
        previous: page > 1 ? 'previous' : null,
        results: matches.slice(start, start + PAGE_SIZE),
      }
    },
    async get(id) {
      const script = scripts.find((item) => item.id === id)
      if (!script) throw new ApiError('Delivery not found.')
      return play(script, Date.now())
    },
    async create(delivery) {
      const script: Script = {
        ...delivery,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        outcomes: delivery.url.includes('down') ? [503, 503, 503, 503, 503] : [503, 503, 200],
      }
      scripts.unshift(script)
      return play(script, script.createdAt)
    },
  }
}
