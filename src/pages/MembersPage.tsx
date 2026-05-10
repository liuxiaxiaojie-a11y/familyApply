import { useState } from 'react'
import { Copy, Check, Plus, Link as LinkIcon } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useCalendar } from '../contexts/CalendarContext'
import { Button } from '../components/ui/Button'

export function MembersPage() {
  const { profile, family } = useAuth()
  const { members } = useCalendar()
  const [inviteLink, setInviteLink] = useState('')
  const [copied,     setCopied]     = useState(false)
  const [loading,    setLoading]    = useState(false)

  const generateInvite = async () => {
    if (!family || !profile) return
    setLoading(true)
    const { data } = await supabase
      .from('invitations')
      .insert({ family_id: family.id, created_by: profile.id })
      .select()
      .single()
    if (data) setInviteLink(`${location.origin}/invite/${data.token}`)
    setLoading(false)
  }

  const copyLink = async () => {
    await navigator.clipboard.writeText(inviteLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto overflow-scroll-touch pb-24">
      <header className="sticky top-0 bg-white/90 backdrop-blur border-b border-gray-200 px-4 py-3 safe-top">
        <h1 className="font-bold text-gray-900 text-lg">家族メンバー</h1>
        {family && <p className="text-sm text-gray-500">{family.name}</p>}
      </header>

      <div className="px-4 pt-4 flex flex-col gap-3">
        {members.map(m => (
          <div key={m.id} className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3 shadow-sm border border-gray-100">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0"
              style={{ backgroundColor: m.color }}
            >
              {m.display_name.charAt(0)}
            </div>
            <div>
              <p className="font-semibold text-gray-900">{m.display_name}</p>
              {m.is_admin && (
                <span className="text-xs bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full font-medium">管理者</span>
              )}
              {m.id === profile?.id && (
                <span className="text-xs text-gray-400 ml-1">（あなた）</span>
              )}
            </div>
          </div>
        ))}

        {/* Invite section */}
        {profile?.is_admin && (
          <div className="mt-4">
            <p className="text-sm font-medium text-gray-700 mb-2">家族を招待する</p>
            {inviteLink ? (
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="flex items-center gap-2 bg-gray-50 rounded-xl p-3 mb-3">
                  <LinkIcon size={14} className="text-gray-400 flex-shrink-0" />
                  <span className="text-xs text-gray-600 break-all flex-1">{inviteLink}</span>
                </div>
                <Button onClick={copyLink} className="w-full" variant={copied ? 'secondary' : 'primary'}>
                  {copied ? <><Check size={16} />コピー済み</> : <><Copy size={16} />リンクをコピー</>}
                </Button>
              </div>
            ) : (
              <Button onClick={generateInvite} loading={loading} variant="secondary" className="w-full">
                <Plus size={16} />招待リンクを生成
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
