import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Home, Link as LinkIcon, Copy, Check } from 'lucide-react'

const MEMBER_COLORS = [
  '#6366f1', '#ec4899', '#f59e0b', '#10b981',
  '#3b82f6', '#8b5cf6', '#ef4444', '#06b6d4',
]

export function SetupPage() {
  const { profile, refreshProfile } = useAuth()
  const [tab, setTab]               = useState<'create' | 'join'>('create')
  const [familyName, setFamilyName] = useState('')
  const [color, setColor]           = useState(MEMBER_COLORS[0])
  const [token, setToken]           = useState('')
  const [error, setError]           = useState('')
  const [loading, setLoading]       = useState(false)
  const [inviteLink, setInviteLink] = useState('')
  const [copied, setCopied]         = useState(false)

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!profile) return
    setError(''); setLoading(true)
    try {
      // 1. Create family
      const { data: fam, error: famErr } = await supabase
        .from('families').insert({ name: familyName }).select().single()
      if (famErr) throw famErr

      // 2. Update profile
      const { error: profErr } = await supabase
        .from('profiles').update({ family_id: fam.id, color, is_admin: true }).eq('id', profile.id)
      if (profErr) throw profErr

      // 3. Generate first invite
      const { data: inv } = await supabase
        .from('invitations').insert({ family_id: fam.id, created_by: profile.id }).select().single()
      if (inv) {
        setInviteLink(`${location.origin}/invite/${inv.token}`)
      }

      await refreshProfile()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました')
    } finally {
      setLoading(false)
    }
  }

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault()
    if (!profile) return
    setError(''); setLoading(true)
    try {
      // Extract token from URL or raw token
      const t = token.includes('/invite/') ? token.split('/invite/')[1] : token.trim()

      const { data: inv } = await supabase
        .from('invitations')
        .select('*')
        .eq('token', t)
        .is('used_at', null)
        .gte('expires_at', new Date().toISOString())
        .single()

      if (!inv) throw new Error('招待リンクが無効か期限切れです')

      // Update profile
      await supabase.from('profiles').update({ family_id: inv.family_id, color }).eq('id', profile.id)
      // Mark invitation used
      await supabase.from('invitations').update({ used_at: new Date().toISOString(), used_by: profile.id }).eq('id', inv.id)

      await refreshProfile()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました')
    } finally {
      setLoading(false)
    }
  }

  const copyLink = async () => {
    await navigator.clipboard.writeText(inviteLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (inviteLink) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 border border-gray-100 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Home className="text-green-600" size={28} />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-1">家族を作成しました！</h2>
          <p className="text-sm text-gray-500 mb-5">このリンクを家族に共有してください</p>

          <div className="bg-gray-50 rounded-xl p-3 flex items-center gap-2 text-left mb-4">
            <LinkIcon size={14} className="text-gray-400 flex-shrink-0" />
            <span className="text-xs text-gray-600 break-all flex-1">{inviteLink}</span>
          </div>

          <Button onClick={copyLink} className="w-full" variant={copied ? 'secondary' : 'primary'}>
            {copied ? <><Check size={16} /> コピー済み</> : <><Copy size={16} /> リンクをコピー</>}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-2">はじめましょう</h1>
        <p className="text-sm text-gray-500 text-center mb-6">家族カレンダーを作るか参加してください</p>

        <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
          <div className="flex rounded-xl bg-gray-100 p-1 mb-5">
            {(['create', 'join'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-all ${tab === t ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}>
                {t === 'create' ? '新しく作る' : '招待から参加'}
              </button>
            ))}
          </div>

          {/* Color picker */}
          <div className="mb-4">
            <p className="text-sm font-medium text-gray-700 mb-2">あなたのカラー</p>
            <div className="flex gap-2 flex-wrap">
              {MEMBER_COLORS.map(c => (
                <button key={c} onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full transition-transform ${color === c ? 'scale-125 ring-2 ring-offset-2 ring-indigo-400' : ''}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>

          {tab === 'create' ? (
            <form onSubmit={handleCreate} className="flex flex-col gap-3">
              <Input label="家族の名前" placeholder="山田家" value={familyName} onChange={e => setFamilyName(e.target.value)} required />
              {error && <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
              <Button type="submit" size="lg" loading={loading} className="w-full">作成する</Button>
            </form>
          ) : (
            <form onSubmit={handleJoin} className="flex flex-col gap-3">
              <Input label="招待リンクまたはコード" placeholder="https://..." value={token} onChange={e => setToken(e.target.value)} required />
              {error && <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
              <Button type="submit" size="lg" loading={loading} className="w-full">参加する</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
