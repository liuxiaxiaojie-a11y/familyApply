import { useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Calendar } from 'lucide-react'

type Mode = 'login' | 'signup'

export function AuthPage() {
  const { signInWithEmail, signUpWithEmail } = useAuth()
  const [mode, setMode]           = useState<Mode>('login')
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError]         = useState('')
  const [loading, setLoading]     = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password)
      } else {
        if (!displayName.trim()) { setError('お名前を入力してください'); setLoading(false); return }
        await signUpWithEmail(email, password, displayName)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '認証に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-500 shadow-lg mb-4">
            <Calendar className="text-white" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">家族カレンダー</h1>
          <p className="text-sm text-gray-500 mt-1">家族みんなで予定を共有</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
          <div className="flex rounded-xl bg-gray-100 p-1 mb-5">
            {(['login', 'signup'] as Mode[]).map(m => (
              <button
                key={m}
                onClick={() => { setMode(m); setError('') }}
                className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  mode === m ? 'bg-white shadow text-gray-900' : 'text-gray-500'
                }`}
              >
                {m === 'login' ? 'ログイン' : '新規登録'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            {mode === 'signup' && (
              <Input
                label="お名前"
                type="text"
                placeholder="山田 太郎"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                required
              />
            )}
            <Input
              label="メールアドレス"
              type="email"
              placeholder="email@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
            <Input
              label="パスワード"
              type="password"
              placeholder="8文字以上"
              value={password}
              onChange={e => setPassword(e.target.value)}
              minLength={8}
              required
            />

            {error && (
              <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
            )}

            <Button type="submit" size="lg" loading={loading} className="mt-1 w-full">
              {mode === 'login' ? 'ログイン' : 'アカウント作成'}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          招待リンクからご参加ください
        </p>
      </div>
    </div>
  )
}
