import { useState } from 'react'
import { toast } from 'sonner'
import { Panel } from '@/components/Panel'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { isConectada, updateInstanciaToggle } from '@/hooks/useInstancias'
import { formatInt, formatPhone } from '@/lib/format'
import type { Instancia } from '@/types/db'

type Campo = 'followup_ativo' | 'ia_ativa'

interface NumeroCardProps {
  instancias: Instancia[]
  loading?: boolean
  /** leads com follow-up em andamento agora */
  emAndamento?: number
  onChange: (id: number, campo: Campo, ativo: boolean) => void
}

const TOGGLES: { campo: Campo; titulo: string; descricao: string; cor: string }[] = [
  {
    campo: 'followup_ativo',
    titulo: 'Follow-up automático',
    descricao: 'Reengaja quem parou de responder (IA ou Rogério)',
    cor: '#80d7f8',
  },
  {
    campo: 'ia_ativa',
    titulo: 'Atendimento da IA',
    descricao: 'IA faz o primeiro atendimento e coleta os documentos',
    cor: '#e65ff5',
  },
]

/** Número de WhatsApp conectado na Evolution: status da conexão e chaves liga/desliga. */
export function NumeroCard({ instancias, loading, emAndamento, onChange }: NumeroCardProps) {
  const [pending, setPending] = useState<Set<string>>(new Set())

  async function toggle(inst: Instancia, campo: Campo, ativo: boolean, titulo: string) {
    const key = `${inst.id}:${campo}`
    const prev = inst[campo]
    onChange(inst.id, campo, ativo)
    setPending((s) => new Set(s).add(key))
    try {
      await updateInstanciaToggle(inst.id, campo, ativo)
      toast.success(`${titulo} ${ativo ? 'ativado' : 'desativado'}`)
    } catch (e) {
      onChange(inst.id, campo, prev)
      toast.error('Não foi possível atualizar o número', {
        description: e instanceof Error ? e.message : String(e),
      })
    } finally {
      setPending((s) => {
        const n = new Set(s)
        n.delete(key)
        return n
      })
    }
  }

  return (
    <Panel className="p-4">
      <div className="mb-3 flex items-center justify-between px-1">
        <h3 className="text-sm font-semibold text-white">Número do WhatsApp</h3>
        <span className="hidden text-xs text-gray-500 sm:inline">Ative ou pause as automações deste número</span>
      </div>

      {loading ? (
        <Skeleton className="h-24 rounded-xl bg-white/5" />
      ) : instancias.length === 0 ? (
        <div className="py-8 text-center text-sm text-gray-500">Nenhum número cadastrado</div>
      ) : (
        <div className="space-y-3">
          {instancias.map((inst) => {
            const conectada = isConectada(inst)
            const semStatus = !inst.status_conexao
            const cor = semStatus ? '#6b7280' : conectada ? '#22c55e' : '#ef4444'
            return (
              <div
                key={inst.id}
                className="grid min-w-0 grid-cols-1 gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-6"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">{inst.nome}</div>
                  <div className="text-xs text-gray-500 tabular-nums">
                    {inst.numero ? formatPhone(inst.numero) : 'Número ainda não conectado'}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cor }} />
                      <span style={{ color: cor }}>
                        {semStatus ? 'Aguardando conexão' : conectada ? 'Conectado' : 'Desconectado'}
                      </span>
                    </span>
                    {typeof emAndamento === 'number' && (
                      <span className="text-gray-500 tabular-nums">{formatInt(emAndamento)} em follow-up agora</span>
                    )}
                  </div>
                </div>

                {TOGGLES.map((t) => (
                  <div
                    key={t.campo}
                    className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-white">{t.titulo}</div>
                      <div className="truncate text-[11px] text-gray-500">{t.descricao}</div>
                    </div>
                    <Switch
                      checked={inst[t.campo]}
                      disabled={pending.has(`${inst.id}:${t.campo}`)}
                      onCheckedChange={(c) => void toggle(inst, t.campo, c, t.titulo)}
                      aria-label={t.titulo}
                      className={
                        t.campo === 'ia_ativa' ? 'data-[state=checked]:bg-[#e65ff5]!' : 'data-[state=checked]:bg-[#80d7f8]!'
                      }
                    />
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )}
    </Panel>
  )
}
