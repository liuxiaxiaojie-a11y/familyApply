import { useCalendar } from '../contexts/CalendarContext'
import { CalendarHeader } from '../components/calendar/CalendarHeader'
import { MonthView }      from '../components/calendar/MonthView'
import { WeekView }       from '../components/calendar/WeekView'
import { DayView }        from '../components/calendar/DayView'
import { Modal }          from '../components/ui/Modal'
import { EventForm }      from '../components/event/EventForm'
import { EventDetail }    from '../components/event/EventDetail'

export function CalendarPage() {
  const {
    viewMode, loading,
    showAddModal, setShowAddModal, addModalDate,
    selectedEventId, setSelectedEventId, events,
  } = useCalendar()

  const selectedEvent = events.find(e => e.id === selectedEventId) ?? null

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <CalendarHeader />

      {loading && (
        <div className="absolute inset-x-0 top-14 h-0.5 bg-indigo-200 z-30">
          <div className="h-full bg-indigo-500 animate-pulse w-2/3 rounded-full" />
        </div>
      )}

      <main className="flex-1 overflow-hidden">
        {viewMode === 'month' && <MonthView />}
        {viewMode === 'week'  && <WeekView  />}
        {viewMode === 'day'   && <DayView   />}
      </main>

      {/* Add event modal */}
      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="予定を追加"
      >
        <EventForm
          initialDate={addModalDate}
          onClose={() => setShowAddModal(false)}
        />
      </Modal>

      {/* Event detail modal */}
      {selectedEvent && (
        <Modal
          open={!!selectedEventId}
          onClose={() => setSelectedEventId(null)}
          title="予定の詳細"
        >
          <EventDetail
            event={selectedEvent}
            onClose={() => setSelectedEventId(null)}
          />
        </Modal>
      )}
    </div>
  )
}
