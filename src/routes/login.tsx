import { useState, type FormEvent } from 'react'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { Panel } from '@/components/Panel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getSession, signIn } from '@/hooks/useAuth'

export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    const session = await getSession()
    if (session) throw redirect({ to: '/' })
  },
  component: LoginPage,
})

const LABEL = 'text-xs uppercase tracking-wider text-gray-400'
const FIELD = 'h-11 rounded-lg border-white/10 bg-white/[0.03] text-base text-white placeholder:text-gray-600 lg:h-9 lg:text-sm'

function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const err = await signIn(email.trim(), password)
    setLoading(false)
    if (err) {
      setError(err)
      return
    }
    await navigate({ to: '/' })
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] px-4 py-6">
      <Panel className="mx-4 w-full max-w-[380px] p-6 lg:p-8">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <img src="/lumix-logo.png" alt="Lumix" className="h-10 w-auto lg:h-12" />
          <p className="text-xs text-gray-500">Corsino Imóveis · entre com sua conta para acessar o CRM</p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className={LABEL}>
              E-mail
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={FIELD}
              placeholder="voce@lumixagency.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password" className={LABEL}>
              Senha
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={FIELD}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-[#ef4444]/30 bg-[#ef4444]/10 px-3 py-2 text-xs text-[#ef4444]">{error}</p>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-lg bg-gradient-to-r from-[#80d7f8] to-[#e65ff5] text-sm font-semibold text-[#0a0a0a] hover:opacity-90 disabled:opacity-40 lg:h-9"
          >
            {loading ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>
      </Panel>
    </div>
  )
}
