import { Skeleton } from '@/components/ui/skeleton'
import { formatShortDateTime } from '@/lib/dates'
import type { Autor, Mensagem } from '@/types/db'
import { cn } from '@/lib/utils'

const AUTOR: Record<Autor, { label: string; color: string }> = {
  lead: { label: 'Lead', color: '#9ca3af' },
  ia: { label: 'IA', color: '#80d7f8' },
  humano: { label: 'Rogério', color: '#e65ff5' },
  sistema: { label: 'Sistema', color: '#6b7280' },
}

/** Conversa do lead (somente leitura): o que o lead, a IA e o Rogério escreveram. */
export function LeadConversa({ mensagens, loading }: { mensagens: Mensagem[]; loading?: boolean }) {
  if (loading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-2/3 rounded-xl bg-white/5" />
        <Skeleton className="ml-auto h-10 w-2/3 rounded-xl bg-white/5" />
        <Skeleton className="h-10 w-1/2 rounded-xl bg-white/5" />
      </div>
    )
  }
  if (mensagens.length === 0) {
    return <p className="py-6 text-center text-sm text-gray-500">Nenhuma mensagem registrada ainda</p>
  }
  return (
    <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
      {mensagens.map((m) => {
        const a = AUTOR[m.autor] ?? AUTOR.sistema
        const nosso = m.autor !== 'lead'
        return (
          <li key={m.id} className={cn('flex', nosso ? 'justify-end' : 'justify-start')}>
            <div
              className="max-w-[85%] rounded-xl border border-white/[0.06] px-3 py-2"
              style={{ backgroundColor: nosso ? `${a.color}14` : 'rgba(255,255,255,0.03)' }}
            >
              <div className="mb-0.5 flex items-center gap-2 text-[10px] uppercase tracking-wider">
                <span style={{ color: a.color }}>{a.label}</span>
                <span className="text-gray-600 normal-case tabular-nums">{formatShortDateTime(m.criado_em)}</span>
              </div>
              <p className="text-sm break-words whitespace-pre-wrap text-gray-200">
                {m.conteudo?.trim() || <span className="text-gray-500">[mensagem sem texto]</span>}
              </p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
