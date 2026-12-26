import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import type { DeliveriesApi, Delivery } from '../api/types'
import { formatDateTime, formatDuration } from '../format'
import { AttemptTrack } from './AttemptTrack'
import { StatusLabel } from './StatusLabel'

const REFRESH_MS = 1000

export function DeliveryDetail({ api, id }: { api: DeliveriesApi; id: string }) {
  const { data, error, dataUpdatedAt } = useQuery({
    queryKey: ['delivery', id],
    queryFn: () => api.get(id),
    // Finished deliveries never change, so there is nothing left to refresh.
    refetchInterval: (query) =>
      query.state.data && query.state.data.status !== 'pending' ? false : REFRESH_MS,
  })

  if (data) return <Content delivery={data} now={dataUpdatedAt} />
  if (error) return <p role="alert" className="text-failed">{error.message}</p>
  return <p className="text-muted">Loading delivery…</p>
}

function Content({ delivery, now }: { delivery: Delivery; now: number }) {
  const heading = useRef<HTMLHeadingElement>(null)

  // On small screens the panel replaces the list, so keyboard focus must follow.
  useEffect(() => heading.current?.focus(), [delivery.id])

  return (
    <article>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 ref={heading} tabIndex={-1} className="font-mono text-lg break-all outline-none">
          {delivery.event_type}
        </h2>
        <StatusLabel status={delivery.status} />
      </div>
      <p className="mt-1 text-sm break-all text-muted">{delivery.url}</p>

      <h3 className="mt-8 mb-4 font-semibold">Attempts</h3>
      <AttemptTrack delivery={delivery} />
      <Attempts delivery={delivery} now={now} />

      <h3 className="mt-8 mb-2 font-semibold">Payload</h3>
      <pre className="overflow-x-auto rounded-md bg-page p-3 font-mono text-sm">
        {JSON.stringify(delivery.payload, null, 2)}
      </pre>

      <dl className="mt-8 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted">Created</dt>
        <dd>{formatDateTime(delivery.created_at)}</dd>
        <dt className="text-muted">ID</dt>
        <dd className="font-mono break-all">{delivery.id}</dd>
      </dl>
    </article>
  )
}

function Attempts({ delivery, now }: { delivery: Delivery; now: number }) {
  const { attempts, next_attempt_at, status } = delivery
  const wait = next_attempt_at ? Date.parse(next_attempt_at) - now : 0

  return (
    <ol className="mt-4 divide-y divide-line border-y border-line text-sm">
      {attempts.map((attempt, index) => {
        const previous = attempts[index - 1]
        return (
          <li key={attempt.number} className="flex justify-between gap-4 py-2">
            <span>
              <span className="font-mono">{attempt.status_code ?? attempt.error}</span>
              <span className="text-muted"> on attempt {attempt.number}</span>
            </span>
            <span className="text-muted">
              {previous
                ? `after ${formatDuration(Date.parse(attempt.created_at) - Date.parse(previous.created_at))}`
                : 'first try'}
            </span>
          </li>
        )
      })}
      {status === 'pending' && (
        <li className="py-2 text-pending">
          {wait > 0 ? `Next attempt in ${formatDuration(wait)}` : 'Waiting for a worker'}
        </li>
      )}
    </ol>
  )
}
