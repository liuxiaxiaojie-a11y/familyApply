import {
  addDays, addWeeks, addMonths, addYears,
  isBefore, isAfter, startOfDay, endOfDay,
  parseISO, format
} from 'date-fns'
import type { CalEvent } from '../types/database'

export type Freq = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'

export interface RRule {
  freq: Freq
  interval?: number
  byday?: string[]   // MO,TU,WE,TH,FR,SA,SU
  until?: Date
  count?: number
}

/** Parse a simple RRULE string */
export function parseRRule(rule: string): RRule {
  const parts: Record<string, string> = {}
  rule.split(';').forEach(p => {
    const [k, v] = p.split('=')
    parts[k] = v
  })
  return {
    freq: parts['FREQ'] as Freq,
    interval: parts['INTERVAL'] ? parseInt(parts['INTERVAL']) : 1,
    byday: parts['BYDAY'] ? parts['BYDAY'].split(',') : undefined,
    until: parts['UNTIL'] ? parseISO(parts['UNTIL']) : undefined,
    count: parts['COUNT'] ? parseInt(parts['COUNT']) : undefined,
  }
}

/** Build an RRULE string from parts */
export function buildRRule(r: RRule): string {
  const parts = [`FREQ=${r.freq}`]
  if (r.interval && r.interval > 1) parts.push(`INTERVAL=${r.interval}`)
  if (r.byday?.length) parts.push(`BYDAY=${r.byday.join(',')}`)
  if (r.until) parts.push(`UNTIL=${format(r.until, "yyyyMMdd'T'HHmmss'Z'")}`)
  if (r.count) parts.push(`COUNT=${r.count}`)
  return parts.join(';')
}

const WEEKDAY_MAP: Record<string, number> = {
  SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6,
}

/** Expand a recurring event into occurrences within [rangeStart, rangeEnd] */
export function expandRecurring(
  event: CalEvent,
  rangeStart: Date,
  rangeEnd: Date,
  exceptions: Set<string> = new Set(),
): CalEvent[] {
  if (!event.recurrence_rule) return [event]

  const rule = parseRRule(event.recurrence_rule)
  const eventStart = parseISO(event.start_at)
  const eventEnd   = parseISO(event.end_at)
  const duration   = eventEnd.getTime() - eventStart.getTime()

  const hardEnd = event.recurrence_end
    ? parseISO(event.recurrence_end)
    : rule.until
    ?? addYears(rangeEnd, 1)

  const occurrences: CalEvent[] = []
  let cursor = eventStart
  let count = 0
  const maxCount = rule.count ?? 500

  const advance = (d: Date): Date => {
    switch (rule.freq) {
      case 'DAILY':   return addDays(d,   rule.interval ?? 1)
      case 'WEEKLY':  return addWeeks(d,  rule.interval ?? 1)
      case 'MONTHLY': return addMonths(d, rule.interval ?? 1)
      case 'YEARLY':  return addYears(d,  rule.interval ?? 1)
    }
  }

  while (
    (isBefore(cursor, hardEnd) || cursor.getTime() === hardEnd.getTime()) &&
    count < maxCount
  ) {
    const matches =
      !rule.byday ||
      rule.byday.some(d => WEEKDAY_MAP[d] === cursor.getDay())

    const occEnd = new Date(cursor.getTime() + duration)
    const inRange = !isAfter(cursor, endOfDay(rangeEnd)) && !isBefore(occEnd, startOfDay(rangeStart))
    const exKey = format(cursor, 'yyyy-MM-dd')

    if (matches && inRange && !exceptions.has(exKey)) {
      occurrences.push({
        ...event,
        // Synthetic id for rendering; keep parent id
        id: `${event.id}::${exKey}`,
        start_at: cursor.toISOString(),
        end_at:   occEnd.toISOString(),
      })
    }

    cursor = advance(cursor)
    count++
  }

  return occurrences
}
