import type { Status } from '../api/types'

const COLORS: Record<Status, string> = {
  pending: 'text-pending',
  delivered: 'text-delivered',
  failed: 'text-failed',
}

export function StatusLabel({ status }: { status: Status }) {
  return <span className={`text-sm font-semibold capitalize ${COLORS[status]}`}>{status}</span>
}
