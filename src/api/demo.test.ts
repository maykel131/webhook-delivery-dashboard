import { describe, expect, it } from 'vitest'
import { play, type Script } from './demo'

const script: Script = {
  id: '1',
  url: 'https://example.com',
  event_type: 'order.shipped',
  payload: {},
  createdAt: 0,
  outcomes: [503, 'ConnectTimeout', 200],
}

describe('demo delivery', () => {
  it('starts pending with no attempts', () => {
    expect(play(script, 0)).toMatchObject({ status: 'pending', attempts: [] })
  })

  it('doubles the wait after each failure', () => {
    const times = play(script, 60_000).attempts.map((item) => Date.parse(item.created_at))

    expect(times).toEqual([500, 2500, 6500])
  })

  it('ends as delivered or failed', () => {
    expect(play(script, 60_000)).toMatchObject({ status: 'delivered', next_attempt_at: null })
    expect(play({ ...script, outcomes: [503, 503] }, 60_000).status).toBe('failed')
  })
})
