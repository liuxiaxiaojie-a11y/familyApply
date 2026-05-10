import { useRef, useEffect, useState } from 'react'
import {
  format, parseISO, isToday, differenceInMinutes
} from 'date-fns'
import { useCalendar } from '../../contexts/CalendarContext'
import type { CalEventWithProfile } from '../../types/database'

const HOURS = Array.from({ length: 24 }, (_, i) => i)
const HOUR_HEIGHT = 64

export function DayView() {
  const { currentDate, events, setSelectedEventId, setAddModalDate, setShowAddModal } = useCalendar()
  const scrollRef = useRef<HTMLDivElement>(null)
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    if (!scrollRef.current) return
    const top = (now.getHours() * 60 + now.getMinutes()) / 60 * HOUR_HEIGHT
    scrollRef.current.scrollTop = Math.max(0, top - 120)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  const dayEvents = events
    .filter(e => !e.all_day && format(parseISO(e.start_at), 'yyyy-MM-dd') === format(currentDate, 'yyyy-MM-dd'))
    .sort((a, b) => a.start_at.localeCompare(b.start_at))

  const allDayEvents = events.filter(
    e => e.all_day && format(parseISO(e.start_at), 'yyyy-MM-dd') === format(currentDate, 'yyyy-MM-dd')
  )

  const topForEvent = (ev: CalEventWithProfile) => {
    const start = parseISO(ev.start_at)
    return ((start.getHours() * 60 + start.getMinutes()) / 60) * HOUR_HEIGHT
  }

  const heightForEvent = (ev: CalEventWithProfile) => {
    const mins = differenceInMinutes(parseISO(ev.end_at), parseISO(ev.start_at))
    return Math.max((mins / 60) * HOUR_HEIGHT, 24)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Date header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3">
        <div className={`
          w-12 h-12 rounded-2xl flex flex-col items-center justify-center
          ${isToday(currentDate) ? 'bg-indigo-500 text-white' : 'bg-gray-100 text-gray-700'}
        `}>
          <span className="text-xs leading-none">{format(currentDate, 'EEE')}</span>
          <span className="text-xl font-bold leading-none">{format(currentDate, 'd')}</span>
        </div>
        <div>
          <p className="font-semibold text-gray-900">{format(currentDate, 'yyyy年M月d日')}</p>
          <p className="text-sm text-gray-500">{dayEvents.length}件の予定</p>
        </div>
      </div>

      {/* All-day events */}
      {allDayEvents.length > 0 && (
        <div className="bg-gray-50 px-4 py-2 border-b border-gray-100 flex flex-col gap-1">
          {allDayEvents.map(ev => (
            <button
              key={ev.id}
              onClick={() => setSelectedEventId(ev.id)}
              className="w-full text-left rounded-lg px-3 py-1.5 text-white text-sm font-medium"
              style={{ backgroundColor: ev.color ?? ev.profile?.color ?? '#6366f1' }}
            >
              {ev.title}（終日）
            </button>
          ))}
        </div>
      )}

      {/* Time grid */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto overflow-scroll-touch">
        <div className="flex" style={{ height: HOUR_HEIGHT * 24 }}>
          {/* Hour labels */}
          <div className="w-14 flex-shrink-0">
            {HOURS.map(h => (
              <div key={h} className="relative" style={{ height: HOUR_HEIGHT }}>
                <span className="absolute -top-2 right-2 text-xs text-gray-400">
                  {h === 0 ? '' : `${h}:00`}
                </span>
              </div>
            ))}
          </div>

          {/* Event column */}
          <div className="flex-1 relative border-l border-gray-100">
            {HOURS.map(h => (
              <div
                key={h}
                className="absolute w-full border-t border-gray-100 cursor-pointer hover:bg-indigo-50/30"
                style={{ top: h * HOUR_HEIGHT, height: HOUR_HEIGHT }}
                onClick={() => {
                  const d = new Date(currentDate)
                  d.setHours(h, 0, 0, 0)
                  setAddModalDate(d)
                  setShowAddModal(true)
                }}
              />
            ))}

            {/* Current time indicator */}
            {isToday(currentDate) && (
              <div
                className="absolute left-0 right-0 z-10 pointer-events-none"
                style={{ top: (now.getHours() * 60 + now.getMinutes()) / 60 * HOUR_HEIGHT }}
              >
                <div className="relative flex items-center">
                  <div className="w-2.5 h-2.5 bg-red-500 rounded-full flex-shrink-0 -ml-1" />
                  <div className="flex-1 h-px bg-red-500" />
                </div>
              </div>
            )}

            {dayEvents.map(ev => (
              <button
                key={ev.id}
                onClick={e => { e.stopPropagation(); setSelectedEventId(ev.id) }}
                className="absolute left-2 right-2 rounded-xl px-3 py-2 text-left text-white shadow-md"
                style={{
                  top:    topForEvent(ev),
                  height: heightForEvent(ev),
                  backgroundColor: ev.color ?? ev.profile?.color ?? '#6366f1',
                }}
              >
                <p className="font-semibold text-sm leading-tight truncate">{ev.title}</p>
                <p className="text-xs opacity-80 mt-0.5">
                  {format(parseISO(ev.start_at), 'H:mm')} – {format(parseISO(ev.end_at), 'H:mm')}
                </p>
                {ev.location && (
                  <p className="text-xs opacity-70 truncate">{ev.location}</p>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
