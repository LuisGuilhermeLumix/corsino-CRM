import { DocsProgress } from '@/components/DocsProgress'
import { LeadStatusBadge } from '@/components/StatusBadge'
import { OBJECOES, leadNome } from '@/lib/corsino'
import { formatShortDate } from '@/lib/dates'
import { formatPhone } from '@/lib/format'
import type { Lead } from '@/types/db'

interface ObjecoesBoardProps {
  leads: Lead[]
  loading?: boolean
  onOpen: (lead: Lead) => void
}

function LeadCard({ l, onOpen }: { l: Lead; onOpen: (l: Lead) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(l)}
      className="block w-full rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 text-left transition-colors hover:border-white/[0.14] hover:bg-white/[0.05]"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0 truncate text-sm font-medium text-white">{leadNome(l)}</span>
        <span className="shrink-0 text-[11px] text-gray-500 tabular-nums">{formatShortDate(l.criado_em)}</span>
      </div>
      <div className="mt-0.5 text-xs text-gray-400 tabular-nums">{formatPhone(l.telefone)}</div>
      {l.objecao_detalhe && <p className="mt-1.5 line-clamp-2 text-xs text-gray-500">“{l.objecao_detalhe}”</p>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
        <LeadStatusBadge status={l.status} />
        <DocsProgress recebidos={l.docs_recebidos} total={l.docs_total} />
      </div>
    </button>
  )
}

/** Pipeline de objeções: uma coluna por objeção, com os leads que travaram nela. */
export function ObjecoesBoard({ leads, loading, onOpen }: ObjecoesBoardProps) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 lg:-mx-8 lg:px-8">
      <div className="flex min-w-max gap-3">
        {OBJECOES.map((col) => {
          const colLeads = leads.filter((l) => l.objecao === col.value)
          return (
            <div
              key={col.value}
              className="flex max-h-[calc(100dvh-280px)] min-h-48 w-[280px] shrink-0 flex-col rounded-2xl border border-white/[0.08] bg-[#111113]"
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-3 py-3">
                <span
                  className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold"
                  style={{ backgroundColor: `${col.color}26`, color: col.color }}
                >
                  {col.label}
                </span>
                <span className="text-xs font-semibold text-gray-500 tabular-nums">{loading ? '…' : colLeads.length}</span>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
                {loading ? (
                  Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="h-20 animate-pulse rounded-xl bg-white/[0.03]" />
                  ))
                ) : colLeads.length === 0 ? (
                  <div className="py-6 text-center text-[11px] text-gray-600">Sem leads</div>
                ) : (
                  colLeads.map((l) => <LeadCard key={l.id} l={l} onOpen={onOpen} />)
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
