import { useState } from 'react'
import type { FormEvent } from 'react'
import { format, parseISO } from 'date-fns'
import { Plus, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useCalendar } from '../../contexts/CalendarContext'
import type { CalEventWithProfile, EventItem } from '../../types/database'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

interface EventFormProps {
  initialDate?: Date | null
  event?: CalEventWithProfile      // present when editing
  onClose: () => void
}

const RECURRENCE_OPTIONS = [
  { label: 'なし',  value: '' },
  { label: '毎日',  value: 'FREQ=DAILY' },
  { label: '毎週',  value: 'FREQ=WEEKLY' },
  { label: '毎月',  value: 'FREQ=MONTHLY' },
  { label: '毎年',  value: 'FREQ=YEARLY' },
]

const COLOR_OPTIONS = [
  '#6366f1','#ec4899','#f59e0b','#10b981',
  '#3b82f6','#8b5cf6','#ef4444','#06b6d4',
]

export function EventForm({ initialDate, event, onClose }: EventFormProps) {
  const { profile, family } = useAuth()
  const { refresh } = useCalendar()

  const defaultStart = initialDate ?? new Date()
  const defaultEnd   = new Date(defaultStart.getTime() + 60 * 60 * 1000)

  const [title,       setTitle]       = useState(event?.title ?? '')
  const [description, setDescription] = useState(event?.description ?? '')
  const [location,    setLocation]    = useState(event?.location ?? '')
  const [allDay,      setAllDay]      = useState(event?.all_day ?? false)
  const [startAt,     setStartAt]     = useState(
    event ? format(parseISO(event.start_at), "yyyy-MM-dd'T'HH:mm")
           : format(defaultStart, "yyyy-MM-dd'T'HH:mm")
  )
  const [endAt, setEndAt] = useState(
    event ? format(parseISO(event.end_at), "yyyy-MM-dd'T'HH:mm")
           : format(defaultEnd, "yyyy-MM-dd'T'HH:mm")
  )
  const [startDate, setStartDate] = useState(
    event ? format(parseISO(event.start_at), 'yyyy-MM-dd')
           : format(defaultStart, 'yyyy-MM-dd')
  )
  const [color,       setColor]       = useState(event?.color ?? profile?.color ?? COLOR_OPTIONS[0])
  const [rrule,       setRrule]       = useState(event?.recurrence_rule ?? '')
  const [items,       setItems]       = useState<Omit<EventItem, 'id' | 'event_id' | 'created_at'>[]>(
    event?.items?.map(i => ({ label: i.label, checked: i.checked, sort_order: i.sort_order })) ?? []
  )
  const [newItem,     setNewItem]     = useState('')
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState('')

  const addItem = () => {
    if (!newItem.trim()) return
    setItems(prev => [...prev, { label: newItem.trim(), checked: false, sort_order: prev.length }])
    setNewItem('')
  }

  const removeItem = (i: number) => setItems(prev => prev.filter((_, idx) => idx !== i))

  const toggleItem = (i: number) =>
    setItems(prev => prev.map((it, idx) => idx === i ? { ...it, checked: !it.checked } : it))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!profile || !family) return
    setError(''); setLoading(true)

    try {
      const startIso = allDay ? `${startDate}T00:00:00` : new Date(startAt).toISOString()
      const endIso   = allDay ? `${startDate}T23:59:59` : new Date(endAt).toISOString()

      if (event) {
        // Update
        const parentId = event.id.includes('::') ? event.id.split('::')[0] : event.id
        const { error: evErr } = await supabase.from('events').update({
          title, description: description || null, location: location || null,
          start_at: startIso, end_at: endIso, all_day: allDay,
          color, recurrence_rule: rrule || null,
          updated_at: new Date().toISOString(),
        }).eq('id', parentId)
        if (evErr) throw evErr

        // Re-sync items
        await supabase.from('event_items').delete().eq('event_id', parentId)
        if (items.length) {
          await supabase.from('event_items').insert(
            items.map((it, i) => ({ event_id: parentId, ...it, sort_order: i }))
          )
        }
      } else {
        // Insert
        const { data: ev, error: evErr } = await supabase.from('events').insert({
          family_id: family.id,
          created_by: profile.id,
          title, description: description || null, location: location || null,
          start_at: startIso, end_at: endIso, all_day: allDay,
          color, recurrence_rule: rrule || null,
        }).select().single()
        if (evErr) throw evErr

        if (ev && items.length) {
          await supabase.from('event_items').insert(
            items.map((it, i) => ({ event_id: ev.id, ...it, sort_order: i }))
          )
        }
      }

      await refresh()
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Title */}
      <Input
        label="タイトル *"
        placeholder="予定のタイトル"
        value={title}
        onChange={e => setTitle(e.target.value)}
        required
        autoFocus
      />

      {/* Color */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">カラー</p>
        <div className="flex gap-2 flex-wrap">
          {COLOR_OPTIONS.map(c => (
            <button
              key={c} type="button" onClick={() => setColor(c)}
              className={`w-7 h-7 rounded-full transition-transform ${color === c ? 'scale-125 ring-2 ring-offset-2 ring-gray-400' : ''}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      {/* All-day toggle */}
      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox" checked={allDay} onChange={e => setAllDay(e.target.checked)}
          className="w-4 h-4 accent-indigo-500 rounded"
        />
        <span className="text-sm font-medium text-gray-700">終日</span>
      </label>

      {/* Date/time */}
      {allDay ? (
        <Input
          label="日付" type="date"
          value={startDate} onChange={e => setStartDate(e.target.value)}
          required
        />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="開始" type="datetime-local"
            value={startAt} onChange={e => setStartAt(e.target.value)}
            required
          />
          <Input
            label="終了" type="datetime-local"
            value={endAt} onChange={e => setEndAt(e.target.value)}
            required
          />
        </div>
      )}

      {/* Recurrence */}
      <div>
        <label className="text-sm font-medium text-gray-700 block mb-1">繰り返し</label>
        <select
          value={rrule}
          onChange={e => setRrule(e.target.value)}
          className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
        >
          {RECURRENCE_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* Location */}
      <Input
        label="場所"
        placeholder="場所を追加"
        value={location}
        onChange={e => setLocation(e.target.value)}
      />

      {/* Description / Memo */}
      <div>
        <label className="text-sm font-medium text-gray-700 block mb-1">メモ</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="メモを追加"
          rows={3}
          className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm bg-white resize-none focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      {/* Checklist (持ち物) */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">持ち物リスト</p>
        <div className="flex flex-col gap-2 mb-2">
          {items.map((it, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="checkbox" checked={it.checked}
                onChange={() => toggleItem(i)}
                className="w-4 h-4 accent-indigo-500 rounded"
              />
              <span className={`flex-1 text-sm ${it.checked ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                {it.label}
              </span>
              <button type="button" onClick={() => removeItem(i)} className="text-gray-400 hover:text-red-400">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newItem}
            onChange={e => setNewItem(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addItem())}
            placeholder="アイテムを追加…"
            className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <button
            type="button" onClick={addItem}
            className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-xl text-sm font-medium"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

      <div className="flex gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
          キャンセル
        </Button>
        <Button type="submit" loading={loading} className="flex-1">
          {event ? '更新' : '追加'}
        </Button>
      </div>
    </form>
  )
}
