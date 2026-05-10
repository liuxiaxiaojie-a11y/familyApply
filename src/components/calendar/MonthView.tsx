import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isSameDay, isToday,
  format, parseISO
} from 'date-fns'
import { useCalendar } from '../../contexts/CalendarContext'
import type { CalEventWithProfile } from '../../types/database'

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

export function MonthView() {
  const { currentDate, events, setSelectedEventId, setAddModalDate, setShowAddModal } = useCalendar()

  const monthStart = startOfMonth(currentDate)
  const monthEnd   = endOfMonth(currentDate)
  const gridStart  = startOfWeek(monthStart, { weekStartsOn: 0 })
  const gridEnd    = endOfWeek(monthEnd,   { weekStartsOn: 0 })
  const days       = eachDayOfInterval({ start: gridStart, end: gridEnd })

  const getEventsForDay = (day: Date): CalEventWithProfile[] =>
    events.filter(e => isSameDay(parseISO(e.start_at), day))
      .sort((a, b) => a.start_at.localeCompare(b.start_at))

  const handleDayClick = (day: Date) => {
    setAddModalDate(day)
    setShowAddModal(true)
  }

  return (
    <div className="flex flex-col h-full select-none">
      {/* Weekday headers */}
      <div className="grid grid-cols-7 border-b border-gray-200">
        {WEEKDAYS.map((d, i) => (
          <div
            key={d}
            className={`py-2 text-center text-xs font-semibold ${
              i === 0 ? 'text-red-500' : i === 6 ? 'text-blue-500' : 'text-gray-500'
            }`}
          >
            {d}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 flex-1 overflow-hidden">
        {days.map(day => {
          const dayEvents = getEventsForDay(day)
          const isCurrentMonth = isSameMonth(day, currentDate)
          const isTodayDate    = isToday(day)
          const isSun = day.getDay() === 0
          const isSat = day.getDay() === 6
          const MAX_VISIBLE = 3

          return (
            <div
              key={day.toISOString()}
              onClick={() => handleDayClick(day)}
              className={`cal-cell border-r border-b border-gray-100 p-1 cursor-pointer transition-colors
                ${isCurrentMonth ? 'bg-white hover:bg-indigo-50/50' : 'bg-gray-50/50'}
              `}
            >
              {/* Day number */}
              <div className="flex justify-center mb-1">
                <span className={`
                  w-7 h-7 flex items-center justify-center rounded-full text-sm font-medium
                  ${isTodayDate ? 'bg-indigo-500 text-white' : ''}
                  ${!isTodayDate && isSun ? 'text-red-500' : ''}
                  ${!isTodayDate && isSat ? 'text-blue-500' : ''}
                  ${!isTodayDate && !isSun && !isSat ? (isCurrentMonth ? 'text-gray-800' : 'text-gray-400') : ''}
                `}>
                  {format(day, 'd')}
                </span>
              </div>

              {/* Events */}
              <div className="flex flex-col gap-0.5">
                {dayEvents.slice(0, MAX_VISIBLE).map(ev => (
                  <button
                    key={ev.id}
                    onClick={e => { e.stopPropagation(); setSelectedEventId(ev.id) }}
                    className="w-full text-left"
                  >
                    <div
                      className="rounded px-1 py-0.5 text-white text-xs leading-tight truncate"
                      style={{ backgroundColor: ev.color ?? ev.profile?.color ?? '#6366f1' }}
                    >
                      {ev.all_day ? '' : (
                        <span className="opacity-80 mr-0.5">
                          {format(parseISO(ev.start_at), 'H:mm')}
                        </span>
                      )}
                      {ev.title}
                    </div>
                  </button>
                ))}
                {dayEvents.length > MAX_VISIBLE && (
                  <p className="text-xs text-gray-400 pl-1">
                    他{dayEvents.length - MAX_VISIBLE}件
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
