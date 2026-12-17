import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { GraduationCap, Handshake, Percent, Users } from 'lucide-react'
import { DailyChart } from '@/components/DailyChart'
import { MetricCard } from '@/components/MetricCard'
import { PageHeader } from '@/components/layout/PageHeader'
import { PeriodFilter } from '@/components/layout/PeriodFilter'
import { usePolling } from '@/hooks/useAsync'
import { useDashboardMetrics } from '@/hooks/useDashboardMetrics'
import type { Period } from '@/lib/dates'
import { formatInt, formatPct } from '@/lib/format'

export const Route = createFileRoute('/_app/')({
  component: DashboardPage,
})

function DashboardPage() {
  const [period, setPeriod] = useState<Period>({ preset: 'mes' })
  const { metrics: m, loading, error, refresh } = useDashboardMetrics(period)
  usePolling(() => void refresh(), 60_000)

  const customIncomplete = period.preset === 'custom' && (!period.from || !period.to)

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Curso TTI · Técnico em Transações Imobiliárias">
        <div className="hidden lg:block">
          <PeriodFilter value={period} onChange={setPeriod} />
        </div>
      </PageHeader>
      <div className="mb-4 min-w-0 lg:hidden">
        <PeriodFilter value={period} onChange={setPeriod} />
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-[#ef4444]/30 bg-[#ef4444]/10 px-4 py-3 text-sm text-[#ef4444]">
          Erro ao carregar os dados: {error}
        </div>
      )}
      {customIncomplete && (
        <div className="mb-4 rounded-2xl border border-[#f59e0b]/30 bg-[#f59e0b]/10 px-4 py-3 text-sm text-[#f59e0b]">
          Informe as datas de início e fim do período customizado. Enquanto isso, os dados abaixo mostram todo o
          histórico.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Leads"
          icon={Users}
          value={formatInt(m?.leads)}
          subtitle="chegaram no WhatsApp no período"
          breakdown={m?.leadsPorStatus ?? placeholderBreakdown(6)}
          loading={loading}
        />
        <MetricCard
          label="Cursos vendidos"
          icon={GraduationCap}
          value={formatInt(m?.vendidos)}
          accent="#22c55e"
          subtitle="marcados como comprou no período"
          breakdown={m?.vendidosPorPagamento ?? placeholderBreakdown(2)}
          loading={loading}
        />
        <MetricCard
          label="Taxa de conversão"
          icon={Percent}
          value={formatPct(m?.taxaConversao)}
          accent="#e65ff5"
          subtitle="cursos vendidos ÷ leads"
          breakdown={m?.conversaoDetalhe ?? placeholderBreakdown(2)}
          loading={loading}
        />
        <MetricCard
          label="Prontos pra fechar"
          icon={Handshake}
          value={formatInt(m?.prontos)}
          accent="#80d7f8"
          subtitle="aguardando o Rogério agora"
          breakdown={m?.prontosPorPagamento ?? placeholderBreakdown(2)}
          loading={loading}
        />
      </div>

      <div className="mt-4">
        <DailyChart
          title="Cursos vendidos por dia"
          subtitle="Vendas marcadas no CRM, pela data da compra"
          serie="Cursos vendidos"
          color="#22c55e"
          data={m?.chartVendas ?? []}
          loading={loading}
          emptyText="Nenhum curso vendido no período"
        />
      </div>

      <div className="mt-4">
        <DailyChart
          title="Leads diários"
          subtitle="Novos leads que chegaram no WhatsApp por dia"
          serie="Leads"
          color="#80d7f8"
          data={m?.chartLeads ?? []}
          loading={loading}
          emptyText="Nenhum lead no período"
        />
      </div>
    </>
  )
}

function placeholderBreakdown(n: number) {
  return Array.from({ length: n }, (_, i) => ({ label: `#${i}`, value: 0, color: '#6b7280' }))
}
