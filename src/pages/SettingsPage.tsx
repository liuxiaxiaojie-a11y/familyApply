import { useState } from 'react'
import { Bell, BellOff, LogOut, User, Palette } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { requestPushPermission, unsubscribePush } from '../lib/pushNotifications'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'

const MEMBER_COLORS = [
  '#6366f1', '#ec4899', '#f59e0b', '#10b981',
  '#3b82f6', '#8b5cf6', '#ef4444', '#06b6d4',
]

export function SettingsPage() {
  const { profile, signOut, refreshProfile } = useAuth()
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '')
  const [color,       setColor]       = useState(profile?.color ?? MEMBER_COLORS[0])
  const [saving,      setSaving]      = useState(false)
  const [pushEnabled, setPushEnabled] = useState(Notification.permission === 'granted')
  const [pushLoading, setPushLoading] = useState(false)

  const saveProfile = async () => {
    if (!profile) return
    setSaving(true)
    await supabase.from('profiles').update({ display_name: displayName, color, updated_at: new Date().toISOString() }).eq('id', profile.id)
    await refreshProfile()
    setSaving(false)
  }

  const togglePush = async () => {
    if (!profile) return
    setPushLoading(true)
    if (pushEnabled) {
      await unsubscribePush(profile.id)
      setPushEnabled(false)
    } else {
      const ok = await requestPushPermission(profile.id)
      setPushEnabled(ok)
    }
    setPushLoading(false)
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto overflow-scroll-touch pb-24">
      <header className="sticky top-0 bg-white/90 backdrop-blur border-b border-gray-200 px-4 py-3 safe-top">
        <h1 className="font-bold text-gray-900 text-lg">設定</h1>
      </header>

      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Profile card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center gap-2 mb-4">
            <User size={16} className="text-indigo-500" />
            <h2 className="font-semibold text-gray-900">プロフィール</h2>
          </div>

          {/* Avatar preview */}
          <div className="flex justify-center mb-4">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold"
              style={{ backgroundColor: color }}
            >
              {displayName.charAt(0) || '?'}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Input
              label="表示名"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
            />

            <div>
              <div className="flex items-center gap-2 mb-2">
                <Palette size={14} className="text-gray-500" />
                <p className="text-sm font-medium text-gray-700">カラー</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                {MEMBER_COLORS.map(c => (
                  <button
                    key={c} onClick={() => setColor(c)}
                    className={`w-8 h-8 rounded-full transition-transform ${color === c ? 'scale-125 ring-2 ring-offset-2 ring-gray-400' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <Button onClick={saveProfile} loading={saving} className="w-full">
              保存する
            </Button>
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {pushEnabled ? (
                <Bell size={16} className="text-indigo-500" />
              ) : (
                <BellOff size={16} className="text-gray-400" />
              )}
              <div>
                <p className="font-semibold text-gray-900 text-sm">プッシュ通知</p>
                <p className="text-xs text-gray-500">予定の前日・当日に通知</p>
              </div>
            </div>
            <Button
              variant={pushEnabled ? 'secondary' : 'primary'}
              size="sm"
              loading={pushLoading}
              onClick={togglePush}
            >
              {pushEnabled ? 'オフ' : 'オン'}
            </Button>
          </div>
        </div>

        {/* Sign out */}
        <button
          onClick={signOut}
          className="flex items-center gap-3 bg-white rounded-2xl shadow-sm border border-gray-100 p-4 w-full text-left text-red-500 active:bg-red-50 transition-colors"
        >
          <LogOut size={16} />
          <span className="font-medium text-sm">ログアウト</span>
        </button>

        <div className="text-center text-xs text-gray-400 pb-4">
          <p>家族カレンダー v1.0.0</p>
          <p className="mt-0.5">Powered by Supabase</p>
        </div>
      </div>
    </div>
  )
}
