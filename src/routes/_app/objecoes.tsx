import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { LeadDialog } from '@/components/LeadDialog'
import { ObjecoesBoard } from '@/components/ObjecoesBoard'
import { ObjecoesPie } from '@/components/ObjecoesPie'
import { PageHeader } from '@/components/layout/PageHeader'
import { PeriodFilter } from '@/components/layout/PeriodFilter'
import { useObjecoes } from '@/hooks/useObjecoes'
import type { Period } from '@/lib/dates'

export const Route = createFileRoute('/_app/objecoes')({
  component: ObjecoesPage,
})

function ObjecoesPage() {
  const [period, setPeriod] = useState<Period>({ preset: 'mes' })
  const [openId, setOpenId] = useState<number | null>(null)
  const { data, loading, error, refresh } = useObjecoes(period)
  const leads = data ?? []

  return (
    <>
      <PageHeader title="Objeções" subtitle="O que mais trava a venda do curso">
        <div className="hidden lg:block">
          <PeriodFilter value={period} onChange={setPeriod} />
        </div>
      </PageHeader>
      <div className="mb-4 min-w-0 lg:hidden">
        <PeriodFilter value={period} onChange={setPeriod} />
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-[#ef4444]/30 bg-[#ef4444]/10 px-4 py-3 text-sm text-[#ef4444]">
          Erro ao carregar as objeções: {error}
        </div>
      )}

      <ObjecoesBoard leads={leads} loading={loading} onOpen={(l) => setOpenId(l.id)} />

      <div className="mt-4">
        <ObjecoesPie leads={leads} loading={loading} />
      </div>

      <LeadDialog leadId={openId} onClose={() => setOpenId(null)} onChanged={() => void refresh()} />
    </>
  )
}
