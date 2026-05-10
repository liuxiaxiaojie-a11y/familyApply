import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { ja } from 'date-fns/locale'
import { Edit2, Trash2, MapPin, Clock, RepeatIcon, StickyNote, ShoppingBag } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useCalendar } from '../../contexts/CalendarContext'
import type { CalEventWithProfile } from '../../types/database'
import { Modal } from '../ui/Modal'
import { EventForm } from './EventForm'
import { Button } from '../ui/Button'

interface EventDetailProps {
  event: CalEventWithProfile
  onClose: () => void
}

const RECURRENCE_LABELS: Record<string, string> = {
  'FREQ=DAILY':   '毎日',
  'FREQ=WEEKLY':  '毎週',
  'FREQ=MONTHLY': '毎月',
  'FREQ=YEARLY':  '毎年',
}

export function EventDetail({ event, onClose }: EventDetailProps) {
  const { refresh, setSelectedEventId } = useCalendar()
  const [editing,   setEditing]   = useState(false)
  const [deleting,  setDeleting]  = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const [itemStates, setItemStates] = useState<Record<string, boolean>>(
    Object.fromEntries((event.items ?? []).map(i => [i.id, i.checked]))
  )

  const handleDelete = async () => {
    setDeleting(true)
    const parentId = event.id.includes('::') ? event.id.split('::')[0] : event.id
    await supabase.from('events').delete().eq('id', parentId)
    await refresh()
    setSelectedEventId(null)
    onClose()
  }

  const toggleItem = async (itemId: string, checked: boolean) => {
    setItemStates(prev => ({ ...prev, [itemId]: checked }))
    await supabase.from('event_items').update({ checked }).eq('id', itemId)
  }

  const color = event.color ?? event.profile?.color ?? '#6366f1'

  return (
    <>
      {editing ? (
        <Modal open title="予定を編集" onClose={() => setEditing(false)}>
          <EventForm event={event} onClose={() => { setEditing(false); onClose() }} />
        </Modal>
      ) : null}

      <div className="flex flex-col gap-4">
        {/* Color bar + title */}
        <div className="flex items-start gap-3">
          <div className="w-4 h-4 rounded-full flex-shrink-0 mt-1" style={{ backgroundColor: color }} />
          <div>
            <h2 className="text-xl font-bold text-gray-900 leading-tight">{event.title}</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {event.profile?.display_name ?? '不明'}
            </p>
          </div>
          <div className="ml-auto flex gap-1">
            <button
              onClick={() => setEditing(true)}
              className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
            >
              <Edit2 size={16} />
            </button>
            <button
              onClick={() => setConfirmDel(true)}
              className="p-2 rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-500"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {/* Date/time */}
        <div className="flex items-start gap-3 text-sm text-gray-700">
          <Clock size={16} className="text-gray-400 flex-shrink-0 mt-0.5" />
          {event.all_day ? (
            <span>{format(parseISO(event.start_at), 'yyyy年M月d日(EEE)', { locale: ja })}（終日）</span>
          ) : (
            <span>
              {format(parseISO(event.start_at), 'M月d日(EEE) H:mm', { locale: ja })}
              {' – '}
              {format(parseISO(event.end_at), 'H:mm')}
            </span>
          )}
        </div>

        {/* Recurrence */}
        {event.recurrence_rule && (
          <div className="flex items-center gap-3 text-sm text-gray-700">
            <RepeatIcon size={16} className="text-gray-400 flex-shrink-0" />
            <span>{RECURRENCE_LABELS[event.recurrence_rule] ?? event.recurrence_rule}繰り返し</span>
          </div>
        )}

        {/* Location */}
        {event.location && (
          <div className="flex items-start gap-3 text-sm text-gray-700">
            <MapPin size={16} className="text-gray-400 flex-shrink-0 mt-0.5" />
            <span>{event.location}</span>
          </div>
        )}

        {/* Description */}
        {event.description && (
          <div className="flex items-start gap-3 text-sm text-gray-700">
            <StickyNote size={16} className="text-gray-400 flex-shrink-0 mt-0.5" />
            <p className="whitespace-pre-wrap">{event.description}</p>
          </div>
        )}

        {/* Items */}
        {(event.items?.length ?? 0) > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <ShoppingBag size={16} className="text-gray-400" />
              <p className="text-sm font-medium text-gray-700">持ち物リスト</p>
            </div>
            <div className="flex flex-col gap-2 pl-6">
              {event.items!.map(item => (
                <label key={item.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemStates[item.id] ?? item.checked}
                    onChange={e => toggleItem(item.id, e.target.checked)}
                    className="w-4 h-4 accent-indigo-500 rounded"
                  />
                  <span className={`text-sm ${(itemStates[item.id] ?? item.checked) ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                    {item.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Delete confirm */}
        {confirmDel && (
          <div className="bg-red-50 rounded-xl p-4">
            <p className="text-sm font-medium text-red-700 mb-3">この予定を削除しますか？</p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setConfirmDel(false)} className="flex-1">
                キャンセル
              </Button>
              <Button variant="danger" size="sm" loading={deleting} onClick={handleDelete} className="flex-1">
                削除する
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
