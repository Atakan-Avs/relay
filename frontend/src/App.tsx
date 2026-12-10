import { useEffect, useState } from 'react'

const statusLabels = {
  pending: 'Bekliyor',
  delivered: 'Teslim edildi',
  failed: 'Başarısız',
}

type EventSummary = {
  event_id: string
  event_type: string
  received_at: string
  delivery_status: keyof typeof statusLabels | null
  attempt_count: number | null
  next_attempt_at: string | null
}

const dateTime = new Intl.DateTimeFormat('tr-TR', {
  dateStyle: 'short',
  timeStyle: 'medium',
})

function formatTime(value: string | null) {
  return value === null ? '—' : dateTime.format(new Date(value))
}

export default function App() {
  const [events, setEvents] = useState<EventSummary[] | null>(null)
  const [hasError, setHasError] = useState(false)
  const [refreshCount, setRefreshCount] = useState(0)
  const [deliveryStatus, setDeliveryStatus] = useState('all')

  function refreshEvents() {
    setHasError(false)
    setEvents(null)
    setRefreshCount((count) => count + 1)
  }

  useEffect(() => {
    const controller = new AbortController()

    async function loadEvents() {
      try {
        const response = await fetch('/v1/events', { signal: controller.signal })
        if (!response.ok) {
          throw new Error(`Request failed with HTTP ${response.status}`)
        }
        const rows: EventSummary[] = await response.json()
        if (!controller.signal.aborted) setEvents(rows)
      } catch {
        if (!controller.signal.aborted) setHasError(true)
      }
    }

    void loadEvents()
    return () => controller.abort()
  }, [refreshCount])

  const filteredEvents =
    events?.filter(
      (event) => deliveryStatus === 'all' || event.delivery_status === deliveryStatus,
    ) ?? []

  return (
    <main>
      <h1>Relay · Son event’ler</h1>

      <button
        type="button"
        onClick={refreshEvents}
        disabled={events === null && !hasError}
      >
        Yenile
      </button>

      <label>
        Webhook durumu{' '}
        <select
          value={deliveryStatus}
          onChange={(event) => setDeliveryStatus(event.currentTarget.value)}
        >
          <option value="all">Tümü</option>
          <option value="pending">Bekliyor</option>
          <option value="delivered">Teslim edildi</option>
          <option value="failed">Başarısız</option>
        </select>
      </label>

      {hasError && (
        <p role="alert">Event’ler yüklenemedi. API bağlantısını kontrol et.</p>
      )}
      {!hasError && events === null && <p role="status">Event’ler yükleniyor…</p>}
      {events?.length === 0 && <p>Henüz event kaydı yok.</p>}

      {events && events.length > 0 && filteredEvents.length === 0 && (
        <p>Seçili durumda event yok.</p>
      )}

      {filteredEvents.length > 0 && (
        <div className="table-wrap">
          <table aria-label="Son event’ler">
            <thead>
              <tr>
                <th scope="col">Event</th>
                <th scope="col">Alınma zamanı</th>
                <th scope="col">Webhook durumu</th>
                <th scope="col">Deneme</th>
                <th scope="col">Sonraki deneme</th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.map((event) => (
                <tr key={event.event_id}>
                  <td>{event.event_type}</td>
                  <td>{formatTime(event.received_at)}</td>
                  <td data-status={event.delivery_status}>
                    {event.delivery_status === null
                      ? 'Teslimat kaydı yok'
                      : statusLabels[event.delivery_status]}
                  </td>
                  <td>{event.attempt_count ?? '—'}</td>
                  <td>{formatTime(event.next_attempt_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
