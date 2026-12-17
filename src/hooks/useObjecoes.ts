import { resolvePeriod, type Period } from '@/lib/dates'
import { fetchAll, supabase } from '@/lib/supabase'
import type { Lead } from '@/types/db'
import { useAsync } from './useAsync'
import { periodKey } from './useLeads'

/** Leads do período (por data de chegada) que têm uma objeção registrada. */
async function fetchLeadsComObjecao(period: Period): Promise<Lead[]> {
  const range = resolvePeriod(period)
  return fetchAll<Lead>(() => {
    let q = supabase
      .from('corsino_v_leads')
      .select('*')
      .not('objecao', 'is', null)
      .order('criado_em', { ascending: false })
    if (range) q = q.gte('criado_em', range.startIso).lt('criado_em', range.endIso)
    return q
  })
}

export function useObjecoes(period: Period) {
  return useAsync<Lead[]>(() => fetchLeadsComObjecao(period), [periodKey(period)])
}
