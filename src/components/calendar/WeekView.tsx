import { useRef, useEffect, useState } from 'react'
import {
  startOfWeek, endOfWeek, eachDayOfInterval,
  format, parseISO, isSameDay, isToday,
  differenceInMinutes
} from 'date-fns'
import { useCalendar } from '../../contexts/CalendarContext'
import type { CalEventWithProfile } from '../../types/database'

const HOURS = Array.from({ length: 24 }, (_, i) => i)
const HOUR_HEIGHT = 60 // px per hour

export function WeekView() {
  const { currentDate, events, setSelectedEventId, setAddModalDate, setShowAddModal } = useCalendar()
  const scrollRef = useRef<HTMLDivElement>(null)
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    if (!scrollRef.current) return
    const top = (now.getHours() * 60 + now.getMinutes()) / 60 * HOUR_HEIGHT
    scrollRef.current.scrollTop = Math.max(0, top - 100)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 })
  const weekEnd   = endOfWeek(currentDate,   { weekStartsOn: 0 })
  const days      = eachDayOfInterval({ start: weekStart, end: weekEnd })

  const getEventsForDay = (day: Date) =>
    events
      .filter(e => !e.all_day && isSameDay(parseISO(e.start_at), day))
      .sort((a, b) => a.start_at.localeCompare(b.start_at))

  const getAllDayEvents = (day: Date) =>
    events.filter(e => e.all_day && isSameDay(parseISO(e.start_at), day))

  const topForEvent = (ev: CalEventWithProfile) => {
    const start = parseISO(ev.start_at)
    const mins = start.getHours() * 60 + start.getMinutes()
    return (mins / 60) * HOUR_HEIGHT
  }

  const heightForEvent = (ev: CalEventWithProfile) => {
    const start = parseISO(ev.start_at)
    const end   = parseISO(ev.end_at)
    const mins  = differenceInMinutes(end, start)
    return Math.max((mins / 60) * HOUR_HEIGHT, 20)
  }

  const handleSlotClick = (day: Date, hour: number) => {
    const d = new Date(day)
    d.setHours(hour, 0, 0, 0)
    setAddModalDate(d)
    setShowAddModal(true)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header row */}
      <div className="flex border-b border-gray-200 bg-white sticky top-0 z-10">
        <div className="w-12 flex-shrink-0" />
        {days.map(day => (
          <div key={day.toISOString()} className="flex-1 text-center py-2">
            <p className={`text-xs ${day.getDay() === 0 ? 'text-red-500' : day.getDay() === 6 ? 'text-blue-500' : 'text-gray-500'}`}>
              {['日','月','火','水','木','金','土'][day.getDay()]}
            </p>
            <div className={`
              w-8 h-8 flex items-center justify-center rounded-full mx-auto text-sm font-semibold
              ${isToday(day) ? 'bg-indigo-500 text-white' : 'text-gray-800'}
            `}>
              {format(day, 'd')}
            </div>
            {/* All-day events */}
            <div className="min-h-4">
              {getAllDayEvents(day).map(ev => (
                <div
                  key={ev.id}
                  onClick={() => setSelectedEventId(ev.id)}
                  className="text-xs rounded px-1 text-white truncate cursor-pointer mx-0.5 mb-0.5"
                  style={{ backgroundColor: ev.color ?? ev.profile?.color ?? '#6366f1' }}
                >
                  {ev.title}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Time grid */}
      <div ref={scrollRef} className="flex flex-1 overflow-y-auto overflow-scroll-touch">
        {/* Hour labels */}
        <div className="w-12 flex-shrink-0">
          {HOURS.map(h => (
            <div key={h} className="relative" style={{ height: HOUR_HEIGHT }}>
              <span className="absolute -top-2 right-1 text-xs text-gray-400 leading-none">
                {h === 0 ? '' : `${h}`}
              </span>
            </div>
          ))}
        </div>

        {/* Day columns */}
        {days.map(day => (
          <div
            key={day.toISOString()}
            className="flex-1 relative border-l border-gray-100"
            style={{ height: HOUR_HEIGHT * 24 }}
          >
            {/* Hour lines */}
            {HOURS.map(h => (
              <div
                key={h}
                className="absolute w-full border-t border-gray-100 cursor-pointer hover:bg-indigo-50/30"
                style={{ top: h * HOUR_HEIGHT, height: HOUR_HEIGHT }}
                onClick={() => handleSlotClick(day, h)}
              />
            ))}

            {/* Current time indicator */}
            {isToday(day) && (
              <div
                className="absolute left-0 right-0 z-10 pointer-events-none"
                style={{ top: (now.getHours() * 60 + now.getMinutes()) / 60 * HOUR_HEIGHT }}
              >
                <div className="relative flex items-center">
                  <div className="w-2 h-2 bg-red-500 rounded-full flex-shrink-0 -ml-1" />
                  <div className="flex-1 h-px bg-red-500" />
                </div>
              </div>
            )}

            {/* Events */}
            {getEventsForDay(day).map(ev => (
              <button
                key={ev.id}
                onClick={e => { e.stopPropagation(); setSelectedEventId(ev.id) }}
                className="absolute left-0.5 right-0.5 rounded-lg px-1.5 py-0.5 text-left text-white text-xs shadow-sm overflow-hidden"
                style={{
                  top:    topForEvent(ev),
                  height: heightForEvent(ev),
                  backgroundColor: ev.color ?? ev.profile?.color ?? '#6366f1',
                }}
              >
                <p className="font-medium leading-tight truncate">{ev.title}</p>
                <p className="opacity-80 text-[10px]">
                  {format(parseISO(ev.start_at), 'H:mm')}–{format(parseISO(ev.end_at), 'H:mm')}
                </p>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
