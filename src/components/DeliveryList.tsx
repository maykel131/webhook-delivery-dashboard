import type { Delivery } from '../api/types'
import { formatDateTime } from '../format'
import { AttemptTrack } from './AttemptTrack'
import { StatusLabel } from './StatusLabel'

interface Props {
  deliveries: Delivery[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function DeliveryList({ deliveries, selectedId, onSelect }: Props) {
  return (
    <ul className="divide-y divide-line">
      {deliveries.map((delivery) => (
        <li key={delivery.id}>
          <button
            type="button"
            aria-current={delivery.id === selectedId}
            onClick={() => onSelect(delivery.id)}
            className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 px-4 py-3 text-left -outline-offset-2 hover:bg-selected aria-[current=true]:bg-selected sm:grid-cols-[minmax(0,1fr)_9rem_5rem]"
          >
            <span className="min-w-0">
              <span className="block truncate font-mono">{delivery.event_type}</span>
              <span className="block truncate text-sm text-muted">{delivery.url}</span>
              <span className="block text-sm text-muted">{formatDateTime(delivery.created_at)}</span>
            </span>
            <span className="order-last col-span-2 sm:order-none sm:col-span-1">
              <AttemptTrack delivery={delivery} />
            </span>
            <StatusLabel status={delivery.status} />
          </button>
        </li>
      ))}
    </ul>
  )
}
