import { useEffect, useState } from 'react'
import { DocsProgress } from '@/components/DocsProgress'
import { TD, TH } from '@/components/FollowupTable'
import { Pagination } from '@/components/Pagination'
import { Panel } from '@/components/Panel'
import { AtendimentoBadge, LeadStatusBadge, ObjecaoBadge } from '@/components/StatusBadge'
import { Skeleton } from '@/components/ui/skeleton'
import { useIsMobile } from '@/hooks/useIsMobile'
import { leadNome } from '@/lib/corsino'
import { formatDateTime } from '@/lib/dates'
import { formatInt, formatPhone } from '@/lib/format'
import type { Lead } from '@/types/db'

const PAGE_SIZE = 25
const HEADERS = ['Chegou em', 'Nome', 'Número', 'Status', 'Documentos', 'Atendimento', 'Objeção']
const ROW = 'cursor-pointer border-b border-white/[0.05] last:border-0 transition-colors hover:bg-white/[0.04]'

interface LeadsTableProps {
  rows: Lead[]
  loading?: boolean
  /** true quando a lista é resultado de uma busca (em todo o histórico) */
  searching?: boolean
  onOpen: (lead: Lead) => void
  /** muda quando o período ou a busca mudam */
  resetKey?: string
}

function LeadCard({ l, onOpen }: { l: Lead; onOpen: (l: Lead) => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(l)}
        className="block w-full min-w-0 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-left transition-colors hover:bg-white/[0.04]"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="min-w-0 truncate text-sm font-semibold text-white">{leadNome(l)}</span>
          <LeadStatusBadge status={l.status} />
        </div>
        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-400">
          <span className="tabular-nums">{formatPhone(l.telefone)}</span>
          <span className="text-gray-600">·</span>
          <AtendimentoBadge atendimento={l.atendimento} />
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <DocsProgress recebidos={l.docs_recebidos} total={l.docs_total} />
          <span className="text-xs text-gray-500 tabular-nums">{formatDateTime(l.criado_em)}</span>
        </div>
      </button>
    </li>
  )
}

export function LeadsTable({ rows, loading, searching, onOpen, resetKey }: LeadsTableProps) {
  const isMobile = useIsMobile()
  const [rawPage, setPage] = useState(0)

  // volta para a primeira página só quando o filtro muda (o refresh automático mantém a página)
  useEffect(() => {
    setPage(0)
  }, [resetKey])

  const page = Math.min(rawPage, Math.max(0, Math.ceil(rows.length / PAGE_SIZE) - 1))
  const pageRows = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const emptyText = searching ? 'Nenhum lead encontrado para a busca' : 'Nenhum lead chegou no período'

  return (
    <Panel className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-white">{searching ? 'Resultado da busca' : 'Leads'}</h3>
        {!loading && (
          <span className="text-xs text-gray-500 tabular-nums">
            {formatInt(rows.length)} {rows.length === 1 ? 'lead' : 'leads'}
            {searching ? ' em todo o histórico' : ''}
          </span>
        )}
      </div>

      {isMobile ? (
        loading ? (
          <ul className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i}>
                <Skeleton className="h-24 w-full rounded-xl bg-white/5" />
              </li>
            ))}
          </ul>
        ) : pageRows.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">{emptyText}</p>
        ) : (
          <ul className="space-y-2">
            {pageRows.map((l) => (
              <LeadCard key={l.id} l={l} onOpen={onOpen} />
            ))}
          </ul>
        )
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                {HEADERS.map((h) => (
                  <th key={h} className={TH}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-white/[0.05] last:border-0">
                    {HEADERS.map((h) => (
                      <td key={h} className={TD}>
                        <Skeleton className="h-4 w-full bg-white/5" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : pageRows.length === 0 ? (
                <tr>
                  <td colSpan={HEADERS.length} className="px-3 py-10 text-center text-sm text-gray-500">
                    {emptyText}
                  </td>
                </tr>
              ) : (
                pageRows.map((l) => (
                  <tr
                    key={l.id}
                    className={ROW}
                    tabIndex={0}
                    onClick={() => onOpen(l)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onOpen(l)
                      }
                    }}
                  >
                    <td className={`${TD} whitespace-nowrap text-gray-300 tabular-nums`}>{formatDateTime(l.criado_em)}</td>
                    <td className={`${TD} max-w-[220px] truncate font-medium text-white`}>{leadNome(l)}</td>
                    <td className={`${TD} whitespace-nowrap text-gray-300 tabular-nums`}>{formatPhone(l.telefone)}</td>
                    <td className={TD}>
                      <LeadStatusBadge status={l.status} />
                    </td>
                    <td className={TD}>
                      <DocsProgress recebidos={l.docs_recebidos} total={l.docs_total} />
                    </td>
                    <td className={TD}>
                      <AtendimentoBadge atendimento={l.atendimento} />
                    </td>
                    <td className={TD}>
                      <ObjecaoBadge objecao={l.objecao} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {!loading && rows.length > 0 && <Pagination page={page} pageSize={PAGE_SIZE} total={rows.length} onChange={setPage} />}
    </Panel>
  )
}
