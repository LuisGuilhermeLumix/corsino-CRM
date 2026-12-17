import { useEffect, useState } from 'react'
import { dayKey, resolvePeriod, type Period } from '@/lib/dates'
import { phoneSearchVariants, sanitizeSearchTerm } from '@/lib/corsino'
import { fetchAll, supabase } from '@/lib/supabase'
import type { Lead } from '@/types/db'
import { useAsync } from './useAsync'

/** Chave estável do período (inclui o dia atual, para refazer a consulta quando virar o dia). */
export function periodKey(period: Period): string {
  const r = resolvePeriod(period)
  return `${period.preset}|${period.from ?? ''}|${period.to ?? ''}|${r ? dayKey(r.endDay) : ''}`
}

/** Leads que chegaram no período (por `criado_em`), mais recentes primeiro. */
export async function fetchLeadsDoPeriodo(period: Period): Promise<Lead[]> {
  const range = resolvePeriod(period)
  return fetchAll<Lead>(() => {
    let q = supabase.from('corsino_v_leads').select('*').order('criado_em', { ascending: false })
    if (range) q = q.gte('criado_em', range.startIso).lt('criado_em', range.endIso)
    return q
  })
}

/**
 * Busca por nome ou telefone em TODO o histórico (ignora o período).
 * O telefone pode vir em qualquer formatação.
 */
export async function searchLeads(term: string): Promise<Lead[]> {
  const clean = sanitizeSearchTerm(term)
  if (!clean) return []
  const filtros: string[] = []
  // só procura por nome se houver letras (evita casar "67" com qualquer coisa)
  if (/[a-zA-ZÀ-ÿ]/.test(clean)) {
    filtros.push(`nome.ilike.%${clean}%`, `nome_whatsapp.ilike.%${clean}%`)
  }
  for (const v of phoneSearchVariants(clean)) filtros.push(`telefone.ilike.%${v}%`)
  if (filtros.length === 0) return []
  const { data, error } = await supabase
    .from('corsino_v_leads')
    .select('*')
    .or(filtros.join(','))
    .order('criado_em', { ascending: false })
    .limit(200)
  if (error) throw new Error(error.message)
  return (data ?? []) as Lead[]
}

export function useLeads(period: Period, search: string, refreshKey = 0) {
  const term = useDebounced(search.trim(), 300)
  const state = useAsync<Lead[]>(
    () => (term ? searchLeads(term) : fetchLeadsDoPeriodo(period)),
    [term ? `busca|${term}` : periodKey(period), refreshKey],
  )
  return { ...state, searching: !!term }
}

export function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

/** Campos do lead que o CRM pode alterar. */
export type LeadPatch = Partial<
  Pick<
    Lead,
    | 'nome'
    | 'cidade'
    | 'status'
    | 'objecao'
    | 'objecao_detalhe'
    | 'forma_pagamento'
    | 'ensino_medio_completo'
    | 'reservista_aplicavel'
    | 'ia_pausada'
    | 'comprou'
    | 'comprou_marcado_por'
  >
>

export async function updateLead(id: number, patch: LeadPatch): Promise<void> {
  const { error } = await supabase.from('corsino_leads').update(patch).eq('id', id)
  if (error) throw new Error(error.message)
}

export async function fetchLead(id: number): Promise<Lead | null> {
  const { data, error } = await supabase.from('corsino_v_leads').select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as Lead | null) ?? null
}
