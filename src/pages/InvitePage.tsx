import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { CheckCircle, XCircle, Loader } from 'lucide-react'

export function InvitePage() {
  const { token } = useParams<{ token: string }>()
  const navigate  = useNavigate()
  const { user, profile, refreshProfile } = useAuth()
  const [status, setStatus] = useState<'loading' | 'valid' | 'invalid' | 'joined'>('loading')
  const [familyName, setFamilyName] = useState('')
  const [error, setError]   = useState('')
  const [joining, setJoining] = useState(false)

  useEffect(() => {
    if (!token) { setStatus('invalid'); return }
    supabase
      .from('invitations')
      .select('*, families(name)')
      .eq('token', token)
      .is('used_at', null)
      .gte('expires_at', new Date().toISOString())
      .single()
      .then(({ data }) => {
        if (!data) { setStatus('invalid'); return }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        setFamilyName((data as any).families?.name ?? '')
        setStatus('valid')
      })
  }, [token])

  const handleJoin = async () => {
    if (!user || !profile || !token) return
    setJoining(true)
    try {
      const { data: inv } = await supabase
        .from('invitations')
        .select('*')
        .eq('token', token)
        .single()
      if (!inv) throw new Error('招待が見つかりません')

      await supabase.from('profiles').update({ family_id: inv.family_id }).eq('id', profile.id)
      await supabase.from('invitations').update({ used_at: new Date().toISOString(), used_by: profile.id }).eq('id', inv.id)
      await refreshProfile()
      setStatus('joined')
      setTimeout(() => navigate('/'), 1500)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました')
    } finally {
      setJoining(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 border border-gray-100 text-center">
        {status === 'loading' && (
          <Loader className="animate-spin mx-auto text-indigo-500 mb-4" size={32} />
        )}
        {status === 'invalid' && (
          <>
            <XCircle className="mx-auto text-red-500 mb-4" size={48} />
            <h2 className="text-xl font-bold text-gray-900 mb-2">招待リンクが無効です</h2>
            <p className="text-sm text-gray-500 mb-4">期限切れか、すでに使用済みです</p>
            <Button onClick={() => navigate('/')} className="w-full">トップへ戻る</Button>
          </>
        )}
        {status === 'valid' && (
          <>
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">👨‍👩‍👧‍👦</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">招待が届いています</h2>
            <p className="text-gray-500 text-sm mb-1">
              <span className="font-semibold text-gray-800">{familyName}</span> に参加しますか？
            </p>
            {!user && <p className="text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-2 mb-4">先にログイン・登録してください</p>}
            {error && <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2 mb-4">{error}</p>}
            <div className="flex flex-col gap-2">
              {user ? (
                <Button onClick={handleJoin} loading={joining} size="lg" className="w-full">
                  参加する
                </Button>
              ) : (
                <Button onClick={() => navigate('/auth')} size="lg" className="w-full">
                  ログインして参加
                </Button>
              )}
              <Button variant="ghost" onClick={() => navigate('/')} className="w-full">
                キャンセル
              </Button>
            </div>
          </>
        )}
        {status === 'joined' && (
          <>
            <CheckCircle className="mx-auto text-green-500 mb-4" size={48} />
            <h2 className="text-xl font-bold text-gray-900 mb-2">参加しました！</h2>
            <p className="text-sm text-gray-500">カレンダーに移動します…</p>
          </>
        )}
      </div>
    </div>
  )
}
