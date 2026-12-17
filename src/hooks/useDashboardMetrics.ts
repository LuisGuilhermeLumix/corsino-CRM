import { useMemo } from 'react'
import {
  eachDayKey,
  isoToDayKey,
  parseDayKey,
  resolvePeriod,
  type DayKey,
  type Period,
} from '@/lib/dates'
import { LEAD_STATUS } from '@/lib/corsino'
import { pctOf } from '@/lib/format'
import { fetchAll, supabase } from '@/lib/supabase'
import type { FormaPagamento, LeadStatus } from '@/types/db'
import { useAsync } from './useAsync'
import { periodKey } from './useLeads'

export interface BreakdownItem {
  label: string
  value: number
  color: string
  /** texto alternativo para exibir no lugar do valor (ex.: "12,5%") */
  display?: string
}

export interface DailyPoint {
  day: DayKey
  value: number
}

interface LeadLite {
  id: number
  status: LeadStatus
  criado_em: string
}
interface VendaLite {
  id: number
  comprou_em: string
  forma_pagamento: FormaPagamento | null
}
interface ProntoLite {
  id: number
  forma_pagamento: FormaPagamento | null
}

interface RawData {
  leads: LeadLite[]
  vendas: VendaLite[]
  prontos: ProntoLite[]
}

export interface DashboardMetrics {
  leads: number
  vendidos: number
  taxaConversao: number
  prontos: number
  leadsPorStatus: BreakdownItem[]
  vendidosPorPagamento: BreakdownItem[]
  conversaoDetalhe: BreakdownItem[]
  prontosPorPagamento: BreakdownItem[]
  chartLeads: DailyPoint[]
  chartVendas: DailyPoint[]
}

async function fetchRaw(period: Period): Promise<RawData> {
  const range = resolvePeriod(period)

  const leadsPromise = fetchAll<LeadLite>(() => {
    let q = supabase.from('corsino_leads').select('id, status, criado_em').order('criado_em', { ascending: true })
    if (range) q = q.gte('criado_em', range.startIso).lt('criado_em', range.endIso)
    return q
  })

  const vendasPromise = fetchAll<VendaLite>(() => {
    let q = supabase
      .from('corsino_leads')
      .select('id, comprou_em, forma_pagamento')
      .eq('comprou', true)
      .not('comprou_em', 'is', null)
      .order('comprou_em', { ascending: true })
    if (range) q = q.gte('comprou_em', range.startIso).lt('comprou_em', range.endIso)
    return q
  })

  // "Prontos pra fechar" é a fila atual do Rogério: não depende do período
  const prontosPromise = fetchAll<ProntoLite>(() =>
    supabase.from('corsino_leads').select('id, forma_pagamento').eq('status', 'pronto_para_fechar').order('id'),
  )

  const [leads, vendas, prontos] = await Promise.all([leadsPromise, vendasPromise, prontosPromise])
  return { leads, vendas, prontos }
}

function porPagamento(rows: { forma_pagamento: FormaPagamento | null }[]): BreakdownItem[] {
  let pix = 0
  let cartao = 0
  let outro = 0
  for (const r of rows) {
    if (r.forma_pagamento === 'pix') pix++
    else if (r.forma_pagamento === 'cartao') cartao++
    else outro++
  }
  const out: BreakdownItem[] = [
    { label: 'Pix', value: pix, color: '#22c55e' },
    { label: 'Cartão', value: cartao, color: '#80d7f8' },
  ]
  if (outro > 0) out.push({ label: 'Não informado', value: outro, color: '#6b7280' })
  return out
}

function daily(isos: string[], period: Period): DailyPoint[] {
  const range = resolvePeriod(period)
  const count = new Map<DayKey, number>()
  for (const iso of isos) {
    const k = isoToDayKey(iso)
    count.set(k, (count.get(k) ?? 0) + 1)
  }
  let days: DayKey[] = []
  if (range) {
    days = eachDayKey(range.startDay, range.endDay)
  } else if (count.size > 0) {
    const keys = Array.from(count.keys()).sort()
    const first = parseDayKey(keys[0])
    const last = parseDayKey(keys[keys.length - 1])
    if (first && last) days = eachDayKey(first, last)
  }
  return days.map((day) => ({ day, value: count.get(day) ?? 0 }))
}

function compute(raw: RawData, period: Period): DashboardMetrics {
  const { leads, vendas, prontos } = raw

  const statusCount = new Map<LeadStatus, number>()
  for (const l of leads) statusCount.set(l.status, (statusCount.get(l.status) ?? 0) + 1)

  const taxa = pctOf(vendas.length, leads.length)

  return {
    leads: leads.length,
    vendidos: vendas.length,
    taxaConversao: taxa,
    prontos: prontos.length,
    leadsPorStatus: LEAD_STATUS.map((s) => ({ label: s.label, value: statusCount.get(s.value) ?? 0, color: s.color })),
    vendidosPorPagamento: porPagamento(vendas),
    conversaoDetalhe: [
      { label: 'Leads no período', value: leads.length, color: '#80d7f8' },
      { label: 'Cursos vendidos', value: vendas.length, color: '#22c55e' },
    ],
    prontosPorPagamento: porPagamento(prontos),
    chartLeads: daily(
      leads.map((l) => l.criado_em),
      period,
    ),
    chartVendas: daily(
      vendas.map((v) => v.comprou_em),
      period,
    ),
  }
}

export function useDashboardMetrics(period: Period, refreshKey = 0) {
  const key = `${periodKey(period)}|${refreshKey}`
  const state = useAsync<RawData>(() => fetchRaw(period), [key])
  const metrics = useMemo(
    () => (state.data ? compute(state.data, period) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.data, key],
  )
  return { ...state, metrics }
}
