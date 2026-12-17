import { useMemo } from 'react'
import { chunk, fetchAll, supabase } from '@/lib/supabase'
import {
  eachDayKey,
  isoToDayKey,
  parseDayKey,
  resolvePeriod,
  type DayKey,
  type Period,
} from '@/lib/dates'
import { leadNome } from '@/lib/corsino'
import { getEtapaColor, pctOf } from '@/lib/format'
import type { Followup, FollowupConfig, FollowupStatus } from '@/types/db'
import type { BreakdownItem } from './useDashboardMetrics'
import { fetchFollowupConfig } from './useFollowupConfig'
import { useAsync } from './useAsync'
import { periodKey } from './useLeads'

export type { BreakdownItem }

export interface FollowupRow {
  id: number
  lead_id: number
  enviado_em: string
  respondeu_em: string | null
  lead: string
  telefone: string | null
  /** quem estava atendendo quando o lead parou de responder */
  atendimento: 'ia' | 'humano'
  etapa: number
  status: FollowupStatus
  mensagem: string
}

export interface ChartPoint {
  day: DayKey
  enviados: number
  recuperados: number
}

export interface FollowupMetrics {
  leadsEmFollowup: number
  enviados: number
  recuperados: number
  taxa: number
  /** leads com ciclo em andamento agora (independe do período) */
  emAndamentoAgora: number
  porEtapa: BreakdownItem[]
  recuperadosPorEtapa: BreakdownItem[]
  taxaPorEtapa: BreakdownItem[]
  chart: ChartPoint[]
  rows: FollowupRow[]
  config: FollowupConfig | null
}

interface LeadLite {
  id: number
  nome: string | null
  nome_whatsapp: string | null
  telefone: string | null
  atendimento: 'ia' | 'humano'
  followup_status: FollowupStatus
}

interface RawData {
  followups: Followup[]
  leads: Map<number, LeadLite>
  config: FollowupConfig | null
  emAndamentoAgora: number
}

async function fetchRaw(period: Period): Promise<RawData> {
  const range = resolvePeriod(period)

  const followupsPromise = fetchAll<Followup>(() => {
    let q = supabase.from('corsino_followups').select('*').order('enviado_em', { ascending: false })
    if (range) q = q.gte('enviado_em', range.startIso).lt('enviado_em', range.endIso)
    return q
  })

  const emAndamentoPromise = supabase
    .from('corsino_leads')
    .select('id', { count: 'exact', head: true })
    .eq('followup_status', 'em_andamento')
    .then(({ count, error }) => {
      if (error) throw new Error(error.message)
      return count ?? 0
    })

  const [followups, config, emAndamentoAgora] = await Promise.all([
    followupsPromise,
    fetchFollowupConfig().catch(() => null),
    emAndamentoPromise,
  ])

  const ids = Array.from(new Set(followups.map((f) => f.lead_id)))
  const leads = new Map<number, LeadLite>()
  for (const block of chunk(ids, 300)) {
    const { data, error } = await supabase
      .from('corsino_leads')
      .select('id, nome, nome_whatsapp, telefone, atendimento, followup_status')
      .in('id', block)
    if (error) throw new Error(error.message)
    for (const l of (data ?? []) as LeadLite[]) leads.set(l.id, l)
  }

  return { followups, leads, config, emAndamentoAgora }
}

function computeMetrics(raw: RawData, period: Period): FollowupMetrics {
  const { followups, leads, config, emAndamentoAgora } = raw
  const range = resolvePeriod(period)

  const rows: FollowupRow[] = followups.map((f) => {
    const l = leads.get(f.lead_id)
    return {
      id: f.id,
      lead_id: f.lead_id,
      enviado_em: f.enviado_em,
      respondeu_em: f.respondeu_em,
      lead: l ? leadNome(l) : `Lead #${f.lead_id}`,
      telefone: l?.telefone ?? null,
      atendimento: l?.atendimento ?? 'ia',
      etapa: f.etapa,
      // o status é do follow-up em si: respondido ou ainda aguardando
      status: f.respondeu_em ? 'respondeu' : (l?.followup_status ?? 'em_andamento'),
      mensagem: f.mensagem ?? '',
    }
  })

  // --- cards ---------------------------------------------------------------
  const leadsSet = new Set<number>()
  const recuperadosSet = new Set<number>()
  const porEtapaMap = new Map<number, number>()
  const recuperadosPorEtapaMap = new Map<number, number>()

  // percorre do mais antigo para o mais novo: o lead conta como recuperado na etapa em que respondeu
  for (const r of [...rows].reverse()) {
    leadsSet.add(r.lead_id)
    porEtapaMap.set(r.etapa, (porEtapaMap.get(r.etapa) ?? 0) + 1)
    if (r.respondeu_em && !recuperadosSet.has(r.lead_id)) {
      recuperadosSet.add(r.lead_id)
    }
  }
  // etapa da recuperação = a última etapa enviada antes da resposta (maior etapa respondida do lead)
  const etapaRecuperacao = new Map<number, number>()
  for (const r of rows) {
    if (!r.respondeu_em) continue
    etapaRecuperacao.set(r.lead_id, Math.max(etapaRecuperacao.get(r.lead_id) ?? 0, r.etapa))
  }
  for (const etapa of etapaRecuperacao.values()) {
    recuperadosPorEtapaMap.set(etapa, (recuperadosPorEtapaMap.get(etapa) ?? 0) + 1)
  }

  const leadsEmFollowup = leadsSet.size
  const enviados = rows.length
  const recuperados = recuperadosSet.size
  const taxa = pctOf(recuperados, leadsEmFollowup)

  // Etapas = as configuradas hoje ∪ as que aparecem nos dados do período.
  const configuradas = Array.from({ length: config?.etapas_horas.length ?? 0 }, (_, i) => i + 1)
  const etapas = Array.from(new Set([...configuradas, ...porEtapaMap.keys()])).sort((a, b) => a - b)
  const porEtapa: BreakdownItem[] = etapas.map((e) => ({
    label: `Etapa ${e}`,
    value: porEtapaMap.get(e) ?? 0,
    color: getEtapaColor(e),
  }))
  const recuperadosPorEtapa: BreakdownItem[] = etapas.map((e) => ({
    label: `Etapa ${e}`,
    value: recuperadosPorEtapaMap.get(e) ?? 0,
    color: getEtapaColor(e),
  }))
  const taxaPorEtapa: BreakdownItem[] = etapas.map((e) => {
    const t = pctOf(recuperadosPorEtapaMap.get(e) ?? 0, porEtapaMap.get(e) ?? 0)
    return {
      label: `Etapa ${e}`,
      value: t,
      display: `${t.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`,
      color: getEtapaColor(e),
    }
  })

  // --- gráfico (por dia) ----------------------------------------------------
  const enviadosDia = new Map<DayKey, number>()
  const recuperadosDia = new Map<DayKey, Set<number>>()
  for (const r of rows) {
    const k = isoToDayKey(r.enviado_em)
    enviadosDia.set(k, (enviadosDia.get(k) ?? 0) + 1)
    if (r.respondeu_em) {
      const kr = isoToDayKey(r.respondeu_em)
      if (!recuperadosDia.has(kr)) recuperadosDia.set(kr, new Set())
      recuperadosDia.get(kr)!.add(r.lead_id)
    }
  }

  let days: DayKey[] = []
  if (range) {
    days = eachDayKey(range.startDay, range.endDay)
  } else if (enviadosDia.size > 0) {
    const keys = Array.from(new Set([...enviadosDia.keys(), ...recuperadosDia.keys()])).sort()
    const first = parseDayKey(keys[0])
    const last = parseDayKey(keys[keys.length - 1])
    if (first && last) days = eachDayKey(first, last)
  }
  const chart: ChartPoint[] = days.map((day) => ({
    day,
    enviados: enviadosDia.get(day) ?? 0,
    recuperados: recuperadosDia.get(day)?.size ?? 0,
  }))

  return {
    leadsEmFollowup,
    enviados,
    recuperados,
    taxa,
    emAndamentoAgora,
    porEtapa,
    recuperadosPorEtapa,
    taxaPorEtapa,
    chart,
    rows,
    config,
  }
}

export function useFollowupMetrics(period: Period, refreshKey = 0) {
  const key = `${periodKey(period)}|${refreshKey}`
  const state = useAsync<RawData>(() => fetchRaw(period), [key])
  const metrics = useMemo(
    () => (state.data ? computeMetrics(state.data, period) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.data, key],
  )
  return { ...state, metrics }
}
