import { useEffect, useState, type ReactNode } from 'react'
import { Bot, ChevronDown, GraduationCap, MessageSquare } from 'lucide-react'
import { toast } from 'sonner'
import { DocsProgress } from '@/components/DocsProgress'
import { LeadConversa } from '@/components/LeadConversa'
import { LeadDocumentos } from '@/components/LeadDocumentos'
import { AtendimentoBadge, LeadStatusBadge, ToneBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useAsync } from '@/hooks/useAsync'
import { getSession } from '@/hooks/useAuth'
import { fetchDocumentos, fetchMensagens } from '@/hooks/useLeadDetail'
import { fetchLead, updateLead, type LeadPatch } from '@/hooks/useLeads'
import { LEAD_STATUS, OBJECOES, labelFromKey, leadNome, valueToText } from '@/lib/corsino'
import { formatDateTime } from '@/lib/dates'
import { formatPhone } from '@/lib/format'
import type { Documento, FormaPagamento, Lead, LeadStatus, Mensagem, Objecao } from '@/types/db'
import { cn } from '@/lib/utils'

const NONE = '__none__'
const LABEL = 'mb-1 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-gray-400'
const FIELD = 'h-10 w-full rounded-lg border-white/10 bg-white/[0.03] text-white placeholder:text-gray-600 lg:h-9 lg:text-sm'
const SELECT = 'h-10 w-full rounded-lg border-white/10 bg-white/[0.03] text-white lg:h-9 lg:text-sm'
const CONTENT = 'max-h-64 rounded-xl border-white/10 bg-[#111113]'

interface LeadDialogProps {
  leadId: number | null
  onClose: () => void
  /** chamado quando algo do lead muda (para a tela de trás recarregar) */
  onChanged?: () => void
}

interface Detail {
  lead: Lead | null
  documentos: Documento[]
  mensagens: Mensagem[]
}

interface Form {
  nome: string
  cidade: string
  ensino: string
  pagamento: string
  reservista: string
  objecao: string
  objecao_detalhe: string
}

function toForm(l: Lead): Form {
  return {
    nome: l.nome ?? '',
    cidade: l.cidade ?? '',
    ensino: l.ensino_medio_completo === null ? NONE : String(l.ensino_medio_completo),
    pagamento: l.forma_pagamento ?? NONE,
    reservista: l.reservista_aplicavel === null ? NONE : String(l.reservista_aplicavel),
    objecao: l.objecao ?? NONE,
    objecao_detalhe: l.objecao_detalhe ?? '',
  }
}

function triBool(v: string): boolean | null {
  return v === NONE ? null : v === 'true'
}

function Section({ title, icon, right, children }: { title: string; icon?: ReactNode; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-white">
          {icon}
          {title}
        </h4>
        {right}
      </div>
      {children}
    </section>
  )
}

function Falta() {
  return <span className="rounded bg-[#f59e0b]/15 px-1.5 py-px text-[10px] font-medium tracking-normal text-[#f59e0b] normal-case">Falta</span>
}

export function LeadDialog({ leadId, onClose, onChanged }: LeadDialogProps) {
  const open = leadId !== null
  const detail = useAsync<Detail>(async () => {
    if (leadId === null) return { lead: null, documentos: [], mensagens: [] }
    const [lead, documentos, mensagens] = await Promise.all([
      fetchLead(leadId),
      fetchDocumentos(leadId),
      fetchMensagens(leadId),
    ])
    return { lead, documentos, mensagens }
  }, [leadId])

  const lead = detail.data?.lead ?? null
  const [form, setForm] = useState<Form | null>(null)
  const [saving, setSaving] = useState(false)
  const [pending, setPending] = useState(false)
  const [showConversa, setShowConversa] = useState(false)

  // recarrega o formulário quando abre outro lead (não a cada refresh silencioso, para não apagar o que está sendo digitado)
  useEffect(() => {
    setForm(null)
    setShowConversa(false)
  }, [leadId])
  useEffect(() => {
    if (lead && form === null) setForm(toForm(lead))
  }, [lead, form])

  function changed() {
    void detail.refresh()
    onChanged?.()
  }

  /** Ações de um clique (status, pausa da IA, compra). */
  async function quick(patch: LeadPatch, okMsg: string) {
    if (!lead) return
    setPending(true)
    try {
      await updateLead(lead.id, patch)
      toast.success(okMsg)
      changed()
    } catch (e) {
      toast.error('Não foi possível atualizar o lead', { description: e instanceof Error ? e.message : String(e) })
    } finally {
      setPending(false)
    }
  }

  async function toggleComprou(comprou: boolean) {
    const session = comprou ? await getSession() : null
    await quick(
      { comprou, comprou_marcado_por: comprou ? (session?.user.email ?? null) : null },
      comprou ? 'Curso marcado como vendido' : 'Venda desmarcada',
    )
  }

  const dirty = !!lead && !!form && JSON.stringify(form) !== JSON.stringify(toForm(lead))

  async function salvar() {
    if (!lead || !form) return
    setSaving(true)
    try {
      const patch: LeadPatch = {
        nome: form.nome.trim() || null,
        cidade: form.cidade.trim() || null,
        ensino_medio_completo: triBool(form.ensino),
        forma_pagamento: form.pagamento === NONE ? null : (form.pagamento as FormaPagamento),
        reservista_aplicavel: triBool(form.reservista),
        objecao: form.objecao === NONE ? null : (form.objecao as Objecao),
        objecao_detalhe: form.objecao === NONE ? null : form.objecao_detalhe.trim() || null,
      }
      await updateLead(lead.id, patch)
      toast.success('Informações salvas', { description: 'A IA já enxerga esses dados no próximo atendimento.' })
      // mantém o formulário igual ao que foi gravado (o refresh traz o lead atualizado logo depois)
      setForm(toForm({ ...lead, ...patch }))
      changed()
    } catch (e) {
      toast.error('Não foi possível salvar', { description: e instanceof Error ? e.message : String(e) })
    } finally {
      setSaving(false)
    }
  }

  const extras = lead?.dados ? Object.entries(lead.dados).filter(([, v]) => v !== null && v !== '') : []

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="grid-cols-[minmax(0,1fr)] gap-4 rounded-2xl border-white/10 bg-[#111113] p-4 sm:max-w-3xl lg:p-6">
        {detail.loading && !lead ? (
          <>
            <DialogHeader>
              <DialogTitle>Carregando lead…</DialogTitle>
              <DialogDescription className="sr-only">Detalhes do lead</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-2xl bg-white/5" />
              <Skeleton className="h-40 w-full rounded-2xl bg-white/5" />
              <Skeleton className="h-56 w-full rounded-2xl bg-white/5" />
            </div>
          </>
        ) : detail.error || !lead ? (
          <>
            <DialogHeader>
              <DialogTitle>Lead não encontrado</DialogTitle>
              <DialogDescription>{detail.error ?? 'Esse lead não existe mais.'}</DialogDescription>
            </DialogHeader>
          </>
        ) : (
          <>
            <DialogHeader className="pr-8">
              <DialogTitle className="flex flex-wrap items-center gap-2 text-lg">
                <span className="min-w-0 truncate">{leadNome(lead)}</span>
                <LeadStatusBadge status={lead.status} />
                <AtendimentoBadge atendimento={lead.atendimento} />
              </DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-400">
                <span className="tabular-nums">{formatPhone(lead.telefone)}</span>
                <span className="text-gray-600">·</span>
                <span>chegou em {formatDateTime(lead.criado_em)}</span>
                {lead.comprou_em && (
                  <>
                    <span className="text-gray-600">·</span>
                    <span className="text-[#22c55e]">comprou em {formatDateTime(lead.comprou_em)}</span>
                  </>
                )}
              </DialogDescription>
            </DialogHeader>

            {/* Situação */}
            <Section title="Situação">
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                <div>
                  <div className={LABEL}>Status</div>
                  <Select
                    value={lead.status}
                    disabled={pending}
                    onValueChange={(v) => void quick({ status: v as LeadStatus }, 'Status atualizado')}
                  >
                    <SelectTrigger aria-label="Status do lead" className={SELECT}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className={CONTENT}>
                      {LEAD_STATUS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-medium text-white">
                      <Bot size={14} className="text-[#80d7f8]" />
                      IA atendendo
                    </div>
                    <div className="truncate text-[11px] text-gray-500">
                      {lead.ia_pausada ? 'Pausada: o Rogério assumiu' : 'IA responde este lead'}
                    </div>
                  </div>
                  <Switch
                    checked={!lead.ia_pausada}
                    disabled={pending}
                    onCheckedChange={(c) =>
                      void quick({ ia_pausada: !c }, c ? 'IA reativada para este lead' : 'IA pausada para este lead')
                    }
                    aria-label="IA atendendo este lead"
                    className="data-[state=checked]:bg-[#80d7f8]!"
                  />
                </div>

                <div
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-xl border px-3 py-2',
                    lead.comprou ? 'border-[#22c55e]/40 bg-[#22c55e]/10' : 'border-white/[0.06] bg-white/[0.02]',
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-medium text-white">
                      <GraduationCap size={14} className="text-[#22c55e]" />
                      Comprou o curso
                    </div>
                    <div className="truncate text-[11px] text-gray-500">
                      {lead.comprou ? 'Conta nos cursos vendidos' : 'Marque quando fechar a venda'}
                    </div>
                  </div>
                  <Switch
                    checked={lead.comprou}
                    disabled={pending}
                    onCheckedChange={(c) => void toggleComprou(c)}
                    aria-label="Comprou o curso"
                    className="data-[state=checked]:bg-[#22c55e]!"
                  />
                </div>
              </div>
            </Section>

            {/* Informações */}
            <Section
              title="Informações"
              right={
                <Button
                  onClick={() => void salvar()}
                  disabled={!dirty || saving}
                  className="h-8 rounded-lg bg-[#80d7f8] text-[#0a0a0a] hover:bg-[#9ee1fa] disabled:opacity-40"
                >
                  {saving ? 'Salvando…' : 'Salvar'}
                </Button>
              }
            >
              {form && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className={LABEL}>Nome completo {!form.nome.trim() && <Falta />}</div>
                    <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} className={FIELD} placeholder="Nome do aluno" />
                  </div>
                  <div>
                    <div className={LABEL}>Cidade {!form.cidade.trim() && <Falta />}</div>
                    <Input value={form.cidade} onChange={(e) => setForm({ ...form, cidade: e.target.value })} className={FIELD} placeholder="Cidade / UF" />
                  </div>
                  <div>
                    <div className={LABEL}>Ensino médio completo {form.ensino === NONE && <Falta />}</div>
                    <Select value={form.ensino} onValueChange={(v) => setForm({ ...form, ensino: v })}>
                      <SelectTrigger aria-label="Ensino médio completo" className={SELECT}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className={CONTENT}>
                        <SelectItem value={NONE}>A confirmar</SelectItem>
                        <SelectItem value="true">Sim</SelectItem>
                        <SelectItem value="false">Não</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <div className={LABEL}>Forma de pagamento {form.pagamento === NONE && <Falta />}</div>
                    <Select value={form.pagamento} onValueChange={(v) => setForm({ ...form, pagamento: v })}>
                      <SelectTrigger aria-label="Forma de pagamento" className={SELECT}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className={CONTENT}>
                        <SelectItem value={NONE}>A definir</SelectItem>
                        <SelectItem value="pix">Pix</SelectItem>
                        <SelectItem value="cartao">Cartão de crédito</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <div className={LABEL}>Certificado de reservista {form.reservista === NONE && <Falta />}</div>
                    <Select value={form.reservista} onValueChange={(v) => setForm({ ...form, reservista: v })}>
                      <SelectTrigger aria-label="Certificado de reservista" className={SELECT}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className={CONTENT}>
                        <SelectItem value={NONE}>A confirmar</SelectItem>
                        <SelectItem value="true">Precisa enviar</SelectItem>
                        <SelectItem value="false">Não se aplica</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <div className={LABEL}>Principal objeção</div>
                    <Select value={form.objecao} onValueChange={(v) => setForm({ ...form, objecao: v })}>
                      <SelectTrigger aria-label="Principal objeção" className={SELECT}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className={CONTENT}>
                        <SelectItem value={NONE}>Nenhuma</SelectItem>
                        {OBJECOES.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: o.color }} />
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {form.objecao !== NONE && (
                    <div className="sm:col-span-2">
                      <div className={LABEL}>Detalhe da objeção</div>
                      <Input
                        value={form.objecao_detalhe}
                        onChange={(e) => setForm({ ...form, objecao_detalhe: e.target.value })}
                        className={FIELD}
                        placeholder="O que o lead falou"
                      />
                    </div>
                  )}
                </div>
              )}

              {extras.length > 0 && (
                <div className="mt-4 border-t border-white/[0.08] pt-3">
                  <div className={LABEL}>Outras informações coletadas</div>
                  <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                    {extras.map(([k, v]) => (
                      <div key={k} className="flex items-baseline justify-between gap-3 py-0.5 text-xs">
                        <dt className="shrink-0 text-gray-500">{labelFromKey(k)}</dt>
                        <dd className="min-w-0 truncate text-right text-gray-200" title={valueToText(v)}>
                          {valueToText(v)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </Section>

            {/* Documentos */}
            <Section
              title="Documentos"
              right={
                <div className="flex items-center gap-2">
                  {lead.docs_faltando.includes('historico_ensino_medio') && <ToneBadge tone="yellow">Cobrar histórico</ToneBadge>}
                  <DocsProgress recebidos={lead.docs_recebidos} total={lead.docs_total} />
                </div>
              }
            >
              <LeadDocumentos
                lead={lead}
                documentos={detail.data?.documentos ?? []}
                loading={detail.loading && !detail.data}
                onChanged={changed}
              />
            </Section>

            {/* Resumo da IA */}
            {lead.resumo && (
              <Section title="Resumo do atendimento" icon={<Bot size={14} className="text-[#80d7f8]" />}>
                <p className="text-sm whitespace-pre-wrap text-gray-300">{lead.resumo}</p>
              </Section>
            )}

            {/* Conversa */}
            <Section
              title="Conversa"
              icon={<MessageSquare size={14} className="text-gray-400" />}
              right={
                <button
                  type="button"
                  onClick={() => setShowConversa((s) => !s)}
                  aria-expanded={showConversa}
                  className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs text-gray-400 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  {showConversa ? 'Ocultar' : `Ver ${detail.data?.mensagens.length ?? 0} mensagens`}
                  <ChevronDown size={14} className={cn('transition-transform', showConversa && 'rotate-180')} />
                </button>
              }
            >
              {showConversa ? (
                <LeadConversa mensagens={detail.data?.mensagens ?? []} />
              ) : (
                <p className="truncate text-xs text-gray-500">
                  {lead.ultima_msg_texto
                    ? `Última mensagem (${lead.ultima_msg_de === 'lead' ? 'lead' : lead.ultima_msg_de === 'ia' ? 'IA' : 'Rogério'}): ${lead.ultima_msg_texto}`
                    : 'Nenhuma mensagem registrada ainda'}
                </p>
              )}
            </Section>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
