import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { format, addMonths, subMonths, addWeeks, subWeeks, addDays, subDays } from 'date-fns'
import { ja } from 'date-fns/locale'
import { useCalendar } from '../../contexts/CalendarContext'

export function CalendarHeader() {
  const {
    currentDate, setCurrentDate,
    viewMode, setViewMode,
    setShowAddModal, setAddModalDate,
  } = useCalendar()

  const navigate = (dir: 'prev' | 'next') => {
    const fn = dir === 'prev'
      ? { month: subMonths, week: subWeeks, day: subDays }
      : { month: addMonths, week: addWeeks, day: addDays }
    setCurrentDate(fn[viewMode](currentDate, 1))
  }

  const title =
    viewMode === 'month' ? format(currentDate, 'yyyy年M月', { locale: ja }) :
    viewMode === 'week'  ? format(currentDate, 'yyyy年M月', { locale: ja }) :
                           format(currentDate, 'M月d日(EEE)', { locale: ja })

  return (
    <header className="bg-white border-b border-gray-200 px-3 py-2 flex items-center gap-2 safe-top sticky top-0 z-20">
      {/* Today button */}
      <button
        onClick={() => setCurrentDate(new Date())}
        className="px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
      >
        今日
      </button>

      {/* Nav arrows */}
      <button onClick={() => navigate('prev')} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600">
        <ChevronLeft size={20} />
      </button>
      <button onClick={() => navigate('next')} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600">
        <ChevronRight size={20} />
      </button>

      {/* Title */}
      <h1 className="flex-1 text-center font-semibold text-gray-900 text-base">{title}</h1>

      {/* View mode toggle */}
      <div className="flex bg-gray-100 rounded-lg p-0.5">
        {(['month', 'week', 'day'] as const).map(m => (
          <button
            key={m}
            onClick={() => setViewMode(m)}
            className={`px-2 py-1 rounded-md text-xs font-medium transition-all ${
              viewMode === m ? 'bg-white shadow text-gray-900' : 'text-gray-500'
            }`}
          >
            {m === 'month' ? '月' : m === 'week' ? '週' : '日'}
          </button>
        ))}
      </div>

      {/* Add button */}
      <button
        onClick={() => { setAddModalDate(new Date()); setShowAddModal(true) }}
        className="p-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg transition-colors shadow-sm"
      >
        <Plus size={20} />
      </button>
    </header>
  )
}
