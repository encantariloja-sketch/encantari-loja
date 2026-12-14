'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Lock } from 'lucide-react'

export default function AdminLoginPage() {
  const router = useRouter()
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!senha || loading) return
    setLoading(true)
    setErro('')
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ senha }),
      })
      if (res.ok) {
        setSenha('')
        router.replace('/admin')
        router.refresh()
        return
      }
      const data = await res.json().catch(() => ({}))
      setErro(res.status === 429 ? (data.erro || 'Muitas tentativas. Aguarde 15 minutos.') : 'Senha incorreta.')
      setSenha('')
    } catch {
      setErro('Erro ao conectar.')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-creme flex items-center justify-center px-4">
      <div className="card p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-vinho rounded-full flex items-center justify-center mx-auto mb-3">
            <Lock size={20} className="text-creme" />
          </div>
          <h1 className="font-fraunces text-2xl font-semibold text-vinho">Admin</h1>
          <p className="text-vinho/50 text-sm mt-1">encantari</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            {/* Campo de usuário oculto: permite que o gerenciador de senhas salve a credencial corretamente */}
            <input type="text" name="username" autoComplete="username" value="admin" readOnly hidden />
            <label htmlFor="senha-admin" className="block text-sm font-medium text-vinho mb-1">Senha</label>
            <input
              id="senha-admin"
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={256}
              value={senha}
              onChange={e => setSenha(e.target.value)}
              className="input"
              placeholder="••••••••"
              autoFocus
              required
            />
          </div>
          {erro && <p role="alert" className="text-red-500 text-sm">{erro}</p>}
          <button type="submit" disabled={loading || !senha} className="btn-primary w-full disabled:opacity-60">
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  )
}
