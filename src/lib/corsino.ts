import type { DocTipo, FormaPagamento, Lead, LeadStatus, Objecao } from '@/types/db'

/** Bucket privado do Supabase Storage com os documentos dos alunos. */
export const DOCS_BUCKET = 'corsino'

// ---------------------------------------------------------------------------
// Status do lead (funil)
// ---------------------------------------------------------------------------

export const LEAD_STATUS: { value: LeadStatus; label: string; color: string }[] = [
  { value: 'novo', label: 'Novo', color: '#6b7280' },
  { value: 'em_atendimento', label: 'Em atendimento', color: '#80d7f8' },
  { value: 'aguardando_documentos', label: 'Aguardando documentos', color: '#f59e0b' },
  { value: 'pronto_para_fechar', label: 'Pronto pra fechar', color: '#e65ff5' },
  { value: 'comprou', label: 'Comprou', color: '#22c55e' },
  { value: 'perdido', label: 'Perdido', color: '#ef4444' },
]

const STATUS_MAP = new Map(LEAD_STATUS.map((s) => [s.value, s]))

export function leadStatusInfo(status: LeadStatus | null | undefined) {
  return (status && STATUS_MAP.get(status)) || LEAD_STATUS[0]
}

// ---------------------------------------------------------------------------
// Objeções (pipeline)
// ---------------------------------------------------------------------------

export const OBJECOES: { value: Objecao; label: string; color: string }[] = [
  { value: 'falta_documento', label: 'Falta documento', color: '#f59e0b' },
  { value: 'achou_caro', label: 'Achou caro', color: '#f97316' },
  { value: 'sem_dinheiro_agora', label: 'Sem dinheiro agora', color: '#ec4899' },
  { value: 'sem_ensino_medio', label: 'Sem ensino médio', color: '#ef4444' },
  { value: 'desconfianca', label: 'Desconfiança', color: '#a78bfa' },
  { value: 'sem_tempo', label: 'Sem tempo', color: '#3b82f6' },
  { value: 'vai_pensar', label: 'Vai pensar', color: '#80d7f8' },
  { value: 'so_pesquisando', label: 'Só pesquisando', color: '#6b7280' },
  { value: 'outro', label: 'Outro', color: '#9ca3af' },
]

const OBJECAO_MAP = new Map(OBJECOES.map((o) => [o.value, o]))

export function objecaoInfo(objecao: Objecao | null | undefined) {
  return objecao ? OBJECAO_MAP.get(objecao) : undefined
}

// ---------------------------------------------------------------------------
// Documentos
// ---------------------------------------------------------------------------

export const DOC_LABELS: Record<DocTipo, string> = {
  certidao_nascimento: 'Certidão de nascimento',
  rg_cpf: 'RG e CPF',
  certificado_ensino_medio: 'Certificado do Ensino Médio',
  historico_ensino_medio: 'Histórico do Ensino Médio',
  reservista: 'Reservista',
  titulo_eleitor: 'Título de eleitor',
  comprovante_residencia: 'Comprovante de residência',
  foto_3x4: 'Foto 3x4',
  outro: 'Outro',
  a_classificar: 'A classificar',
}

/** Ordem do checklist (mesma da função `corsino_fn_docs_obrigatorios`). */
export const DOC_CHECKLIST: DocTipo[] = [
  'certidao_nascimento',
  'rg_cpf',
  'certificado_ensino_medio',
  'historico_ensino_medio',
  'titulo_eleitor',
  'comprovante_residencia',
  'foto_3x4',
  'reservista',
]

/** Tipos que podem ser escolhidos ao classificar um arquivo. */
export const DOC_TIPOS_SELECT: DocTipo[] = [...DOC_CHECKLIST, 'outro', 'a_classificar']

export const PAGAMENTO_LABELS: Record<FormaPagamento, string> = {
  pix: 'Pix',
  cartao: 'Cartão de crédito',
}

// ---------------------------------------------------------------------------
// Lead
// ---------------------------------------------------------------------------

export function leadNome(l: Pick<Lead, 'nome' | 'nome_whatsapp' | 'id'>): string {
  return l.nome?.trim() || l.nome_whatsapp?.trim() || `Lead #${l.id}`
}

/** Rótulo legível para chaves soltas do campo `dados` ("data_nascimento" → "Data nascimento"). */
export function labelFromKey(key: string): string {
  const s = key.replace(/[_-]+/g, ' ').trim()
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : key
}

export function valueToText(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Sim' : 'Não'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

// ---------------------------------------------------------------------------
// Busca por telefone em qualquer formatação
// ---------------------------------------------------------------------------

/**
 * Variações de dígitos para procurar um telefone digitado de qualquer jeito:
 * "(67) 9 9999-0000", "+55 67 99999 0000", "6799990000"...
 * Considera DDI 55, zero à esquerda e o nono dígito (o WhatsApp às vezes guarda sem ele).
 */
export function phoneSearchVariants(input: string): string[] {
  let d = input.replace(/\D/g, '')
  if (d.length < 3) return []
  d = d.replace(/^0+/, '')
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2)
  const out = new Set<string>([d])
  if (d.length === 11 && d[2] === '9') out.add(d.slice(0, 2) + d.slice(3)) // DDD + 9 + 8 dígitos → sem o 9
  if (d.length === 10) out.add(`${d.slice(0, 2)}9${d.slice(2)}`) // DDD + 8 dígitos → com o 9
  if (d.length === 9 && d[0] === '9') out.add(d.slice(1)) // sem DDD, com o 9
  return Array.from(out)
}

/** Remove caracteres que quebram o filtro `or=()` do PostgREST. */
export function sanitizeSearchTerm(input: string): string {
  return input.replace(/[,()%*\\"]/g, ' ').replace(/\s+/g, ' ').trim()
}
