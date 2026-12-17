import { useRef, useState } from 'react'
import { CheckCircle2, Circle, Download, FileText, Loader2, MinusCircle, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { ToneBadge } from '@/components/StatusBadge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { getSession } from '@/hooks/useAuth'
import { deleteDocumento, documentoUrl, updateDocumentoTipo, uploadDocumento } from '@/hooks/useLeadDetail'
import { DOC_CHECKLIST, DOC_LABELS, DOC_TIPOS_SELECT } from '@/lib/corsino'
import { formatShortDateTime } from '@/lib/dates'
import { formatBytes } from '@/lib/format'
import type { DocTipo, Documento, Lead } from '@/types/db'
import { cn } from '@/lib/utils'

const MAX_BYTES = 25 * 1024 * 1024
const ICON_BTN =
  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40'

interface LeadDocumentosProps {
  lead: Lead
  documentos: Documento[]
  loading?: boolean
  /** chamado depois de subir, reclassificar ou excluir */
  onChanged: () => void
}

function ArquivoRow({ doc, onChanged }: { doc: Documento; onChanged: () => void }) {
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function abrir() {
    setBusy(true)
    try {
      window.open(await documentoUrl(doc.storage_path), '_blank', 'noopener')
    } catch (e) {
      toast.error('Não foi possível abrir o arquivo', { description: e instanceof Error ? e.message : String(e) })
    } finally {
      setBusy(false)
    }
  }

  async function mudarTipo(tipo: DocTipo) {
    if (tipo === doc.tipo) return
    setBusy(true)
    try {
      await updateDocumentoTipo(doc.id, tipo)
      toast.success(`Arquivo movido para "${DOC_LABELS[tipo]}"`)
      onChanged()
    } catch (e) {
      toast.error('Não foi possível reclassificar', { description: e instanceof Error ? e.message : String(e) })
    } finally {
      setBusy(false)
    }
  }

  async function excluir() {
    if (!confirmDelete) {
      setConfirmDelete(true)
      setTimeout(() => setConfirmDelete(false), 4000)
      return
    }
    setBusy(true)
    try {
      await deleteDocumento(doc)
      toast.success('Arquivo excluído')
      onChanged()
    } catch (e) {
      toast.error('Não foi possível excluir', { description: e instanceof Error ? e.message : String(e) })
      setBusy(false)
    }
  }

  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-lg bg-white/[0.03] px-2.5 py-2 sm:flex-row sm:items-center">
      <button type="button" onClick={() => void abrir()} disabled={busy} className="flex min-w-0 flex-1 items-center gap-2 text-left">
        <FileText size={14} className="shrink-0 text-gray-500" />
        <span className="min-w-0">
          <span className="block truncate text-xs font-medium text-gray-200 hover:text-white">
            {doc.nome_arquivo || 'arquivo'}
          </span>
          <span className="block truncate text-[11px] text-gray-500">
            {doc.origem === 'manual' ? 'Enviado pelo CRM' : 'Recebido no WhatsApp'} · {formatShortDateTime(doc.criado_em)}
            {doc.tamanho_bytes ? ` · ${formatBytes(doc.tamanho_bytes)}` : ''}
            {doc.observacao ? ` · ${doc.observacao}` : ''}
          </span>
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-1">
        <Select value={doc.tipo} onValueChange={(v) => void mudarTipo(v as DocTipo)} disabled={busy}>
          <SelectTrigger
            size="sm"
            aria-label="Tipo do documento"
            className="h-8 w-44 rounded-md border-white/10 bg-white/[0.03] text-xs text-gray-300"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-64 rounded-xl border-white/10 bg-[#111113]">
            {DOC_TIPOS_SELECT.map((t) => (
              <SelectItem key={t} value={t} className="text-xs">
                {DOC_LABELS[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <button type="button" onClick={() => void abrir()} disabled={busy} aria-label="Abrir arquivo" className={ICON_BTN}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
        </button>
        <button
          type="button"
          onClick={() => void excluir()}
          disabled={busy}
          aria-label={confirmDelete ? 'Confirmar exclusão' : 'Excluir arquivo'}
          className={cn(
            ICON_BTN,
            confirmDelete && 'w-auto gap-1 bg-[#ef4444]/15 px-2 text-xs font-medium text-[#ef4444] hover:bg-[#ef4444]/25 hover:text-[#ef4444]',
          )}
        >
          <Trash2 size={14} />
          {confirmDelete && 'Excluir?'}
        </button>
      </div>
    </li>
  )
}

export function LeadDocumentos({ lead, documentos, loading, onChanged }: LeadDocumentosProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const tipoRef = useRef<DocTipo>('a_classificar')
  const [uploading, setUploading] = useState<DocTipo | null>(null)

  const porTipo = new Map<DocTipo, Documento[]>()
  for (const d of documentos) {
    if (!porTipo.has(d.tipo)) porTipo.set(d.tipo, [])
    porTipo.get(d.tipo)!.push(d)
  }
  const avulsos = [...(porTipo.get('a_classificar') ?? []), ...(porTipo.get('outro') ?? [])]

  function escolher(tipo: DocTipo) {
    tipoRef.current = tipo
    inputRef.current?.click()
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    const tipo = tipoRef.current
    const lista = Array.from(files)
    const grande = lista.find((f) => f.size > MAX_BYTES)
    if (grande) {
      toast.error(`"${grande.name}" passa de 25 MB`)
      return
    }
    setUploading(tipo)
    try {
      const session = await getSession()
      for (const f of lista) await uploadDocumento(lead.id, tipo, f, session?.user.email ?? null)
      toast.success(lista.length === 1 ? 'Documento enviado' : `${lista.length} documentos enviados`)
      onChanged()
    } catch (e) {
      toast.error('Não foi possível enviar o documento', { description: e instanceof Error ? e.message : String(e) })
      onChanged()
    } finally {
      setUploading(null)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-11 w-full rounded-xl bg-white/5" />
        ))}
      </div>
    )
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,application/pdf"
        multiple
        className="hidden"
        onChange={(e) => void onFiles(e.target.files)}
      />

      <ul className="space-y-2">
        {DOC_CHECKLIST.map((tipo) => {
          const arquivos = (porTipo.get(tipo) ?? []).filter((d) => d.status !== 'rejeitado')
          const rejeitados = (porTipo.get(tipo) ?? []).filter((d) => d.status === 'rejeitado')
          const naoSeAplica = tipo === 'reservista' && lead.reservista_aplicavel === false
          const aConfirmar = tipo === 'reservista' && lead.reservista_aplicavel === null
          const ok = arquivos.length > 0
          return (
            <li key={tipo} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  {naoSeAplica ? (
                    <MinusCircle size={16} className="shrink-0 text-gray-600" />
                  ) : ok ? (
                    <CheckCircle2 size={16} className="shrink-0 text-[#22c55e]" />
                  ) : (
                    <Circle size={16} className="shrink-0 text-[#f59e0b]" />
                  )}
                  <span className={cn('truncate text-sm font-medium', naoSeAplica ? 'text-gray-500' : 'text-white')}>
                    {DOC_LABELS[tipo]}
                  </span>
                  {naoSeAplica ? (
                    <ToneBadge tone="gray">Não se aplica</ToneBadge>
                  ) : ok ? (
                    <ToneBadge tone="green">Recebido</ToneBadge>
                  ) : aConfirmar ? (
                    <ToneBadge tone="yellow">A confirmar</ToneBadge>
                  ) : (
                    <ToneBadge tone="yellow">Falta</ToneBadge>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => escolher(tipo)}
                  disabled={uploading !== null}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-xs font-medium text-gray-300 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40"
                >
                  {uploading === tipo ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                  Enviar
                </button>
              </div>
              {(arquivos.length > 0 || rejeitados.length > 0) && (
                <ul className="mt-2 space-y-1.5">
                  {[...arquivos, ...rejeitados].map((d) => (
                    <ArquivoRow key={d.id} doc={d} onChanged={onChanged} />
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>

      <div className="mt-3 rounded-xl border border-dashed border-white/10 p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-white">Outros arquivos</div>
            <div className="text-[11px] text-gray-500">
              Arquivos que a IA ainda não identificou ou que não fazem parte da lista
            </div>
          </div>
          <button
            type="button"
            onClick={() => escolher('outro')}
            disabled={uploading !== null}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-xs font-medium text-gray-300 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40"
          >
            {uploading === 'outro' ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
            Enviar
          </button>
        </div>
        {avulsos.length > 0 && (
          <ul className="mt-2 space-y-1.5">
            {avulsos.map((d) => (
              <ArquivoRow key={d.id} doc={d} onChanged={onChanged} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
