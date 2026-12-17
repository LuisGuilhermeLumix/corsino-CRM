/** Tipos das tabelas/views `corsino_*` (schema `public`) usadas pelo CRM. */

export type FollowupStatus = 'nenhum' | 'em_andamento' | 'respondeu' | 'esgotado' | 'encerrado'

export type LeadStatus =
  | 'novo'
  | 'em_atendimento'
  | 'aguardando_documentos'
  | 'pronto_para_fechar'
  | 'comprou'
  | 'perdido'

export type Objecao =
  | 'achou_caro'
  | 'sem_dinheiro_agora'
  | 'falta_documento'
  | 'sem_ensino_medio'
  | 'desconfianca'
  | 'sem_tempo'
  | 'vai_pensar'
  | 'so_pesquisando'
  | 'outro'

export type DocTipo =
  | 'certidao_nascimento'
  | 'rg_cpf'
  | 'certificado_ensino_medio'
  | 'historico_ensino_medio'
  | 'reservista'
  | 'titulo_eleitor'
  | 'comprovante_residencia'
  | 'foto_3x4'
  | 'outro'
  | 'a_classificar'

export type DocStatus = 'recebido' | 'aprovado' | 'rejeitado'
export type FormaPagamento = 'pix' | 'cartao'
export type Autor = 'lead' | 'ia' | 'humano' | 'sistema'

export interface Instancia {
  id: number
  nome: string
  instancia: string
  inbox_id: number | null
  numero: string | null
  status_conexao: string | null
  followup_ativo: boolean
  ia_ativa: boolean
  atualizado_em: string | null
}

/** Linha de `corsino_v_leads` (lead + situação dos documentos). */
export interface Lead {
  id: number
  conversation_id: number | null
  contact_id: number | null
  inbox_id: number | null
  nome: string | null
  nome_whatsapp: string | null
  telefone: string | null
  cidade: string | null
  status: LeadStatus
  objecao: Objecao | null
  objecao_detalhe: string | null
  forma_pagamento: FormaPagamento | null
  ensino_medio_completo: boolean | null
  /** null = ainda não se sabe se precisa do certificado de reservista */
  reservista_aplicavel: boolean | null
  /** demais informações coletadas no atendimento */
  dados: Record<string, unknown> | null
  /** resumo vivo do atendimento escrito pela IA */
  resumo: string | null
  ia_pausada: boolean
  ia_pausada_em: string | null
  atendimento: 'ia' | 'humano'
  comprou: boolean
  comprou_em: string | null
  comprou_marcado_por: string | null
  pronto_em: string | null
  chatwoot_status: string | null
  ultima_msg_de: 'lead' | 'ia' | 'humano' | null
  ultima_msg_em: string | null
  ultima_msg_texto: string | null
  followup_etapa: number
  followup_status: FollowupStatus
  followup_proximo_em: string | null
  followup_motivo: string | null
  criado_em: string
  atualizado_em: string | null
  /** colunas calculadas pela view */
  docs_ok: DocTipo[]
  docs_faltando: DocTipo[]
  docs_recebidos: number
  docs_total: number
}

export interface Documento {
  id: number
  lead_id: number
  tipo: DocTipo
  status: DocStatus
  nome_arquivo: string | null
  storage_path: string
  mime_type: string | null
  tamanho_bytes: number | null
  origem: 'whatsapp' | 'manual'
  observacao: string | null
  enviado_por: string | null
  criado_em: string
}

export interface Mensagem {
  id: number
  lead_id: number
  autor: Autor
  tipo: string
  conteudo: string | null
  criado_em: string
}

export interface Followup {
  id: number
  lead_id: number
  conversation_id: number | null
  etapa: number
  mensagem: string | null
  classificacao: string | null
  enviado_em: string
  respondeu_em: string | null
}

export interface FollowupConfig {
  id: number
  ativo: boolean
  /** horas de cada etapa, ex.: [24, 48, 96]; 1 a 5 itens, inteiros >= 1 */
  etapas_horas: number[]
  /** coluna gerada = etapas_horas.length (somente leitura, nunca enviar no update) */
  readonly max_etapas: number
  janela_inicio: number
  janela_fim: number
  timezone: string | null
  atualizado_em: string | null
}
