import { useMemo } from 'react'
import { format, parseISO, isToday, isTomorrow, isPast } from 'date-fns'
import { ja } from 'date-fns/locale'
import { useCalendar } from '../contexts/CalendarContext'
import { Modal } from '../components/ui/Modal'
import { EventDetail } from '../components/event/EventDetail'

export function AgendaPage() {
  const { events, selectedEventId, setSelectedEventId } = useCalendar()

  const upcoming = useMemo(() => {
    return [...events]
      .filter(e => !isPast(parseISO(e.end_at)) || isToday(parseISO(e.start_at)))
      .sort((a, b) => a.start_at.localeCompare(b.start_at))
  }, [events])

  const grouped = useMemo(() => {
    const map = new Map<string, typeof upcoming>()
    upcoming.forEach(e => {
      const key = format(parseISO(e.start_at), 'yyyy-MM-dd')
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(e)
    })
    return [...map.entries()]
  }, [upcoming])

  const labelForDate = (dateStr: string) => {
    const d = new Date(dateStr)
    if (isToday(d))    return '今日'
    if (isTomorrow(d)) return '明日'
    return format(d, 'M月d日(EEE)', { locale: ja })
  }

  const selectedEvent = events.find(e => e.id === selectedEventId) ?? null

  return (
    <div className="flex flex-col h-full overflow-y-auto overflow-scroll-touch pb-24">
      <header className="sticky top-0 bg-white/90 backdrop-blur border-b border-gray-200 px-4 py-3 safe-top">
        <h1 className="font-bold text-gray-900 text-lg">予定一覧</h1>
      </header>

      {grouped.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 py-20 text-gray-400">
          <span className="text-5xl mb-3">📅</span>
          <p className="text-sm">今後の予定はありません</p>
        </div>
      ) : (
        <div className="px-4 pt-4 flex flex-col gap-6">
          {grouped.map(([dateStr, evs]) => (
            <div key={dateStr}>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                {labelForDate(dateStr)}
              </p>
              <div className="flex flex-col gap-2">
                {evs.map(ev => (
                  <button
                    key={ev.id}
                    onClick={() => setSelectedEventId(ev.id)}
                    className="w-full flex items-start gap-3 bg-white rounded-2xl px-4 py-3 shadow-sm border border-gray-100 text-left active:scale-[0.98] transition-transform"
                  >
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0 mt-1.5"
                      style={{ backgroundColor: ev.color ?? ev.profile?.color ?? '#6366f1' }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">{ev.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {ev.all_day
                          ? '終日'
                          : `${format(parseISO(ev.start_at), 'H:mm')} – ${format(parseISO(ev.end_at), 'H:mm')}`}
                        {ev.location && ` · ${ev.location}`}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">{ev.profile?.display_name}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedEvent && (
        <Modal open={!!selectedEventId} onClose={() => setSelectedEventId(null)} title="予定の詳細">
          <EventDetail event={selectedEvent} onClose={() => setSelectedEventId(null)} />
        </Modal>
      )}
    </div>
  )
}
