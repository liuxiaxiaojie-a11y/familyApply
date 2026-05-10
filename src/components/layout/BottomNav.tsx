import { CalendarDays, List, Users, Settings } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const NAV_ITEMS = [
  { to: '/',        label: 'カレンダー', Icon: CalendarDays },
  { to: '/agenda',  label: '一覧',       Icon: List         },
  { to: '/members', label: 'メンバー',   Icon: Users        },
  { to: '/settings',label: '設定',       Icon: Settings     },
]

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white/90 backdrop-blur border-t border-gray-200 safe-bottom z-20">
      <div className="flex">
        {NAV_ITEMS.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-0.5 py-2 text-xs font-medium transition-colors ${
                isActive ? 'text-indigo-600' : 'text-gray-500'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={22} className={isActive ? 'text-indigo-600' : 'text-gray-400'} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
