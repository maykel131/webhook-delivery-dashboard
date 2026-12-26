import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { type DeliveriesApi, STATUSES, type Status } from './api/types'
import { DeliveryDetail } from './components/DeliveryDetail'
import { DeliveryList } from './components/DeliveryList'
import { NewDeliveryForm } from './components/NewDeliveryForm'

const REFRESH_MS = 2000

type Panel = { type: 'empty' } | { type: 'new' } | { type: 'detail'; id: string }

export function App({ api, isDemo }: { api: DeliveriesApi; isDemo: boolean }) {
  const [status, setStatus] = useState<Status>()
  const [page, setPage] = useState(1)
  const [panel, setPanel] = useState<Panel>({ type: 'empty' })

  const { data, error } = useQuery({
    queryKey: ['deliveries', status, page],
    queryFn: () => api.list({ status, page }),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  })

  function filterBy(next?: Status) {
    setStatus(next)
    setPage(1)
  }

  const isPanelOpen = panel.type !== 'empty'

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Webhook deliveries</h1>
        <button
          type="button"
          onClick={() => setPanel({ type: 'new' })}
          className="cursor-pointer rounded-md bg-accent px-4 py-2 font-semibold text-on-accent"
        >
          New delivery
        </button>
      </header>

      {isDemo && (
        <p className="mt-4 text-sm text-muted">
          Demo with simulated data. Nothing is sent, and new deliveries disappear when you reload.{' '}
          <a
            href="https://github.com/maykel131/webhook-delivery-dashboard"
            className="text-accent underline"
          >
            See the code
          </a>
        </p>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <main className={`rounded-lg bg-surface ${isPanelOpen ? 'hidden lg:block' : ''}`}>
          <div role="group" aria-label="Filter by status" className="flex gap-1 overflow-x-auto border-b border-line p-2">
            {[undefined, ...STATUSES].map((option) => (
              <button
                key={option ?? 'all'}
                type="button"
                aria-pressed={status === option}
                onClick={() => filterBy(option)}
                className="cursor-pointer rounded-md px-3 py-1.5 text-sm text-muted capitalize -outline-offset-2 hover:text-ink aria-pressed:bg-selected aria-pressed:font-semibold aria-pressed:text-ink"
              >
                {option ?? 'all'}
              </button>
            ))}
          </div>

          {error && <p role="alert" className="p-4 text-failed">{error.message}</p>}
          {!data && !error && <p className="p-4 text-muted">Loading deliveries…</p>}
          {data?.count === 0 && (
            <p className="p-4 text-muted">
              {status ? `No ${status} deliveries.` : 'No deliveries yet. Create the first one.'}
            </p>
          )}
          {data && (
            <DeliveryList
              deliveries={data.results}
              selectedId={panel.type === 'detail' ? panel.id : null}
              onSelect={(id) => setPanel({ type: 'detail', id })}
            />
          )}
          {data && (data.previous || data.next) && (
            <nav aria-label="Pages" className="flex items-center justify-between border-t border-line p-2 text-sm">
              <PageButton disabled={!data.previous} onClick={() => setPage(page - 1)}>Newer</PageButton>
              <span className="text-muted">Page {page}</span>
              <PageButton disabled={!data.next} onClick={() => setPage(page + 1)}>Older</PageButton>
            </nav>
          )}
        </main>

        <aside
          aria-label="Details"
          className={`rounded-lg bg-surface p-4 sm:p-6 lg:sticky lg:top-6 ${isPanelOpen ? '' : 'hidden lg:block'}`}
        >
          {isPanelOpen && (
            <button
              type="button"
              onClick={() => setPanel({ type: 'empty' })}
              className="mb-4 cursor-pointer text-sm text-accent underline lg:hidden"
            >
              Back to deliveries
            </button>
          )}
          {panel.type === 'empty' && (
            <p className="text-muted">Select a delivery to see its attempts and payload.</p>
          )}
          {panel.type === 'new' && (
            <NewDeliveryForm
              api={api}
              defaultUrl={isDemo ? 'https://shop.example.com/webhooks' : 'http://receiver.test:9000/'}
              hint={
                isDemo
                  ? 'In this demo, the target fails twice and then accepts. Use a URL with "down" to see it fail for good.'
                  : undefined
              }
              onCreated={(id) => {
                filterBy(undefined)
                setPanel({ type: 'detail', id })
              }}
            />
          )}
          {panel.type === 'detail' && <DeliveryDetail api={api} id={panel.id} />}
        </aside>
      </div>
    </div>
  )
}

function PageButton(props: { disabled: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      {...props}
      className="cursor-pointer rounded-md px-3 py-1.5 text-accent disabled:cursor-default disabled:text-muted disabled:opacity-50"
    />
  )
}
