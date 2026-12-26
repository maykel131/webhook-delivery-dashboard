import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type ReactNode, type SubmitEvent, useState } from 'react'
import { ApiError, type DeliveriesApi, type FieldErrors, type NewDelivery } from '../api/types'

interface Props {
  api: DeliveriesApi
  defaultUrl: string
  hint?: string
  onCreated: (id: string) => void
}

function parsePayload(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text)
    const isObject = typeof value === 'object' && value !== null && !Array.isArray(value)
    return isObject ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function validate(url: string, eventType: string, payload: unknown): FieldErrors {
  const errors: FieldErrors = {}
  if (!/^https?:\/\/\S+$/.test(url)) errors.url = 'Enter a URL that starts with http:// or https://.'
  if (!/^[a-z0-9_.]+$/.test(eventType)) {
    errors.event_type = 'Use lowercase letters, numbers, dots and underscores.'
  }
  if (!payload) errors.payload = 'Enter a JSON object, such as {"order_id": 42}.'
  return errors
}

export function NewDeliveryForm({ api, defaultUrl, hint, onCreated }: Props) {
  const queryClient = useQueryClient()
  const [errors, setErrors] = useState<FieldErrors>({})

  const mutation = useMutation({
    mutationFn: (delivery: NewDelivery) => api.create(delivery),
    onSuccess: (delivery) => {
      queryClient.invalidateQueries({ queryKey: ['deliveries'] })
      onCreated(delivery.id)
    },
    onError: (error) => setErrors(error instanceof ApiError ? error.fields : {}),
  })

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const url = String(form.get('url')).trim()
    const event_type = String(form.get('event_type')).trim()
    const payload = parsePayload(String(form.get('payload')))

    const found = validate(url, event_type, payload)
    setErrors(found)
    if (payload && Object.keys(found).length === 0) mutation.mutate({ url, event_type, payload })
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      <h2 className="text-lg font-semibold">New delivery</h2>
      {hint && <p className="text-sm text-muted">{hint}</p>}

      <Field id="url" label="Target URL" error={errors.url}>
        <input {...inputProps('url', errors.url)} type="url" defaultValue={defaultUrl} autoFocus />
      </Field>
      <Field id="event_type" label="Event type" error={errors.event_type}>
        <input {...inputProps('event_type', errors.event_type)} defaultValue="order.shipped" />
      </Field>
      <Field id="payload" label="Payload (JSON)" error={errors.payload}>
        <textarea
          {...inputProps('payload', errors.payload)}
          rows={5}
          spellCheck={false}
          defaultValue={'{\n  "order_id": 42\n}'}
        />
      </Field>

      {mutation.error && <p role="alert" className="text-sm text-failed">{mutation.error.message}</p>}

      <button
        disabled={mutation.isPending}
        className="cursor-pointer rounded-md bg-accent px-4 py-2 font-semibold text-on-accent disabled:opacity-60"
      >
        {mutation.isPending ? 'Creating…' : 'Create delivery'}
      </button>
    </form>
  )
}

function inputProps(name: string, error?: string) {
  return {
    id: name,
    name,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${name}-error` : undefined,
    className:
      'w-full rounded-md border border-muted bg-surface px-3 py-2 font-mono text-base sm:text-sm aria-[invalid=true]:border-failed',
  }
}

function Field(props: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={props.id} className="mb-1 block text-sm font-semibold">
        {props.label}
      </label>
      {props.children}
      {props.error && (
        <p id={`${props.id}-error`} className="mt-1 text-sm text-failed">
          {props.error}
        </p>
      )}
    </div>
  )
}
