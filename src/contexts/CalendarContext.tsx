import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { ReactNode } from 'react'
import { startOfMonth, endOfMonth, subMonths, addMonths } from 'date-fns'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { expandRecurring } from '../lib/rrule'
import type { CalEvent, CalEventWithProfile, Profile } from '../types/database'

interface CalendarContextValue {
  currentDate: Date
  setCurrentDate: (d: Date) => void
  viewMode: 'month' | 'week' | 'day'
  setViewMode: (m: 'month' | 'week' | 'day') => void
  events: CalEventWithProfile[]
  members: Profile[]
  loading: boolean
  refresh: () => Promise<void>
  selectedEventId: string | null
  setSelectedEventId: (id: string | null) => void
  showAddModal: boolean
  setShowAddModal: (v: boolean) => void
  addModalDate: Date | null
  setAddModalDate: (d: Date | null) => void
}

const CalendarContext = createContext<CalendarContextValue | null>(null)

export function CalendarProvider({ children }: { children: ReactNode }) {
  const { family } = useAuth()
  const [currentDate, setCurrentDate]       = useState(new Date())
  const [viewMode, setViewMode]             = useState<'month' | 'week' | 'day'>('month')
  const [events, setEvents]                 = useState<CalEventWithProfile[]>([])
  const [members, setMembers]               = useState<Profile[]>([])
  const [loading, setLoading]               = useState(false)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [showAddModal, setShowAddModal]     = useState(false)
  const [addModalDate, setAddModalDate]     = useState<Date | null>(null)

  const fetchMembers = useCallback(async () => {
    if (!family) return
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('family_id', family.id)
    setMembers(data ?? [])
  }, [family])

  const fetchEvents = useCallback(async () => {
    if (!family) return
    setLoading(true)

    // Fetch ±2 months for smooth navigation
    const rangeStart = startOfMonth(subMonths(currentDate, 2))
    const rangeEnd   = endOfMonth(addMonths(currentDate, 2))

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: rawData } = await supabase
      .from('events')
      .select('*, profiles:created_by(id, display_name, color), event_items(*)')
      .eq('family_id', family.id)
      .or(`start_at.lte.${rangeEnd.toISOString()},recurrence_rule.not.is.null`)
      .gte('start_at', rangeStart.toISOString())
      .order('start_at')

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rawEvents = (rawData ?? []) as any[]

    const profileMap = new Map(members.map(m => [m.id, m]))

    const expanded: CalEventWithProfile[] = []
    const exceptions = new Set<string>()

    rawEvents.forEach(e => {
      if (e.is_exception && e.exception_date) {
        exceptions.add((e.exception_date as string).slice(0, 10))
      }
    })

    rawEvents.forEach(e => {
      const profileData = e.profiles ?? {}
      const memberProfile = profileMap.get(e.created_by as string) ?? profileData

      if (e.recurrence_rule && !e.is_exception) {
        const occs = expandRecurring(e as CalEvent, rangeStart, rangeEnd, exceptions)
        occs.forEach(occ => {
          expanded.push({
            ...occ,
            profile: memberProfile,
            items:   e.event_items ?? [],
          })
        })
      } else if (!e.recurrence_rule) {
        expanded.push({
          ...(e as CalEvent),
          profile: memberProfile,
          items:   e.event_items ?? [],
        })
      }
    })

    setEvents(expanded)
    setLoading(false)
  }, [family, currentDate, members])

  // Load members when family changes
  useEffect(() => { fetchMembers() }, [fetchMembers])
  // Load events when members or date changes
  useEffect(() => { fetchEvents() }, [fetchEvents])

  // Realtime subscription
  useEffect(() => {
    if (!family) return
    const channel = supabase
      .channel(`family:${family.id}`)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'events',
        filter: `family_id=eq.${family.id}`,
      }, () => fetchEvents())
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'event_items',
      }, () => fetchEvents())
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [family, fetchEvents])

  const refresh = useCallback(async () => {
    await fetchMembers()
    await fetchEvents()
  }, [fetchMembers, fetchEvents])

  return (
    <CalendarContext.Provider value={{
      currentDate, setCurrentDate,
      viewMode, setViewMode,
      events, members, loading, refresh,
      selectedEventId, setSelectedEventId,
      showAddModal, setShowAddModal,
      addModalDate, setAddModalDate,
    }}>
      {children}
    </CalendarContext.Provider>
  )
}

export function useCalendar() {
  const ctx = useContext(CalendarContext)
  if (!ctx) throw new Error('useCalendar must be inside CalendarProvider')
  return ctx
}
