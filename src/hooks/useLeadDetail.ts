import { DOCS_BUCKET } from '@/lib/corsino'
import { sanitizeFileName } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import type { DocTipo, Documento, Mensagem } from '@/types/db'

export async function fetchDocumentos(leadId: number): Promise<Documento[]> {
  const { data, error } = await supabase
    .from('corsino_documentos')
    .select('*')
    .eq('lead_id', leadId)
    .order('criado_em', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as Documento[]
}

/** Últimas mensagens da conversa (lead, IA e Rogério), em ordem cronológica. */
export async function fetchMensagens(leadId: number, limit = 80): Promise<Mensagem[]> {
  const { data, error } = await supabase
    .from('corsino_mensagens')
    .select('id, lead_id, autor, tipo, conteudo, criado_em')
    .eq('lead_id', leadId)
    .order('criado_em', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit)
  if (error) throw new Error(error.message)
  return ((data ?? []) as Mensagem[]).reverse()
}

/** Sobe um arquivo para o bucket privado e registra o documento no lead. */
export async function uploadDocumento(leadId: number, tipo: DocTipo, file: File, enviadoPor: string | null): Promise<void> {
  const dot = file.name.lastIndexOf('.')
  const ext = dot > 0 ? file.name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : ''
  const path = `${leadId}/manual-${Date.now()}-${sanitizeFileName(file.name)}${ext ? `.${ext}` : ''}`

  const up = await supabase.storage.from(DOCS_BUCKET).upload(path, file, {
    contentType: file.type || undefined,
    upsert: false,
  })
  if (up.error) throw new Error(up.error.message)

  const { error } = await supabase.from('corsino_documentos').insert({
    lead_id: leadId,
    tipo,
    nome_arquivo: file.name,
    storage_path: path,
    mime_type: file.type || null,
    tamanho_bytes: file.size,
    origem: 'manual',
    enviado_por: enviadoPor,
  })
  if (error) {
    // não deixa arquivo órfão no bucket
    await supabase.storage.from(DOCS_BUCKET).remove([path])
    throw new Error(error.message)
  }
}

export async function updateDocumentoTipo(id: number, tipo: DocTipo): Promise<void> {
  const { error } = await supabase.from('corsino_documentos').update({ tipo }).eq('id', id)
  if (error) throw new Error(error.message)
}

export async function deleteDocumento(doc: Pick<Documento, 'id' | 'storage_path'>): Promise<void> {
  const { error } = await supabase.from('corsino_documentos').delete().eq('id', doc.id)
  if (error) throw new Error(error.message)
  await supabase.storage.from(DOCS_BUCKET).remove([doc.storage_path])
}

/** Link temporário (5 min) para abrir/baixar um documento do bucket privado. */
export async function documentoUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(DOCS_BUCKET).createSignedUrl(path, 300)
  if (error || !data?.signedUrl) throw new Error(error?.message ?? 'Não foi possível gerar o link do arquivo')
  return data.signedUrl
}
