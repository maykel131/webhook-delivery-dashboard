export const STATUSES = ['pending', 'delivered', 'failed'] as const
export type Status = (typeof STATUSES)[number]

export interface Attempt {
  number: number
  status_code: number | null
  error: string
  created_at: string
}

export interface NewDelivery {
  url: string
  event_type: string
  payload: Record<string, unknown>
}

export interface Delivery extends NewDelivery {
  id: string
  status: Status
  next_attempt_at: string | null
  created_at: string
  attempts: Attempt[]
}

export interface Page {
  count: number
  next: string | null
  previous: string | null
  results: Delivery[]
}

/** The app only knows this contract. It works with the real API or the demo one. */
export interface DeliveriesApi {
  list(options: { status?: Status; page: number }): Promise<Page>
  get(id: string): Promise<Delivery>
  create(delivery: NewDelivery): Promise<Delivery>
}

export type FieldErrors = Partial<Record<keyof NewDelivery, string>>

export class ApiError extends Error {
  fields: FieldErrors

  constructor(message: string, fields: FieldErrors = {}) {
    super(message)
    this.fields = fields
  }
}
