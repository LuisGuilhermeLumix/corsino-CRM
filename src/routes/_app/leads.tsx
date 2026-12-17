import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Search, X } from 'lucide-react'
import { LeadDialog } from '@/components/LeadDialog'
import { LeadsTable } from '@/components/LeadsTable'
import { PageHeader } from '@/components/layout/PageHeader'
import { PeriodFilter } from '@/components/layout/PeriodFilter'
import { Input } from '@/components/ui/input'
import { usePolling } from '@/hooks/useAsync'
import { periodKey, useLeads } from '@/hooks/useLeads'
import type { Period } from '@/lib/dates'

export const Route = createFileRoute('/_app/leads')({
  component: LeadsPage,
})

function LeadsPage() {
  const [period, setPeriod] = useState<Period>({ preset: 'mes' })
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState<number | null>(null)
  const { data, loading, error, refresh, searching } = useLeads(period, search)
  usePolling(() => void refresh(), 60_000, openId === null)

  return (
    <>
      <PageHeader title="Leads" subtitle="Todos os leads que chegaram, com dados e documentos">
        <div className="hidden lg:block">
          <PeriodFilter value={period} onChange={setPeriod} />
        </div>
      </PageHeader>
      <div className="mb-4 min-w-0 lg:hidden">
        <PeriodFilter value={period} onChange={setPeriod} />
      </div>

      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:w-96">
          <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gray-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome ou número (qualquer formato)"
            aria-label="Buscar lead por nome ou número"
            className="h-10 w-full rounded-lg border-white/10 bg-white/[0.03] pr-9 pl-9 text-white placeholder:text-gray-500 lg:h-9 lg:text-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpar busca"
              className="absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-gray-500 hover:bg-white/[0.06] hover:text-white"
            >
              <X size={14} />
            </button>
          )}
        </div>
        {searching && (
          <span className="text-xs text-gray-500">A busca procura em todo o histórico, sem considerar o período.</span>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-[#ef4444]/30 bg-[#ef4444]/10 px-4 py-3 text-sm text-[#ef4444]">
          Erro ao carregar os leads: {error}
        </div>
      )}

      <LeadsTable
        rows={data ?? []}
        loading={loading}
        searching={searching}
        onOpen={(l) => setOpenId(l.id)}
        resetKey={`${periodKey(period)}|${search.trim()}`}
      />

      <LeadDialog leadId={openId} onClose={() => setOpenId(null)} onChanged={() => void refresh()} />
    </>
  )
}
