import { supabase } from '@/lib/supabase'
import type { Instancia } from '@/types/db'
import { useAsync } from './useAsync'

export async function fetchInstancias(): Promise<Instancia[]> {
  const { data, error } = await supabase.from('corsino_instancias').select('*').order('id', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as Instancia[]
}

export function useInstancias() {
  return useAsync<Instancia[]>(fetchInstancias, [])
}

/** Liga/desliga o follow-up automático ou o atendimento da IA no número. */
export async function updateInstanciaToggle(
  id: number,
  campo: 'followup_ativo' | 'ia_ativa',
  ativo: boolean,
): Promise<void> {
  const { error } = await supabase.from('corsino_instancias').update({ [campo]: ativo }).eq('id', id)
  if (error) throw new Error(error.message)
}

export function isConectada(i: Pick<Instancia, 'status_conexao'>): boolean {
  return i.status_conexao === 'open'
}
