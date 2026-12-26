import type { Delivery } from '../api/types'

/**
 * Attempts placed on a line by the time they happened.
 * The growing gaps make the exponential backoff visible.
 */
export function AttemptTrack({ delivery }: { delivery: Delivery }) {
  const { attempts, status, next_attempt_at } = delivery
  const times = attempts.map((attempt) => Date.parse(attempt.created_at))
  const next = status === 'pending' && next_attempt_at ? Date.parse(next_attempt_at) : null

  const first = times[0] ?? next ?? 0
  const last = Math.max(next ?? 0, times[times.length - 1] ?? 0)
  const position = (time: number) => `${last > first ? ((time - first) / (last - first)) * 100 : 0}%`

  const count = `${attempts.length} ${attempts.length === 1 ? 'attempt' : 'attempts'}`

  return (
    <div role="img" aria-label={`${count}, ${status}`} className="relative mr-2.5 h-2.5">
      {last > first && <div className="absolute top-1 left-1 -right-1 h-0.5 bg-line" />}
      {attempts.map((attempt, index) => {
        const succeeded = status === 'delivered' && index === attempts.length - 1
        return (
          <span
            key={attempt.number}
            style={{ left: position(times[index]) }}
            className={`absolute size-2.5 rounded-full ${succeeded ? 'bg-delivered' : 'bg-failed'}`}
          />
        )
      })}
      {next !== null && (
        <span
          style={{ left: position(next) }}
          className="absolute size-2.5 rounded-full border-2 border-pending bg-surface"
        />
      )}
    </div>
  )
}
