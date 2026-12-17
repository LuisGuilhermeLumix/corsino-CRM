import { cn } from '@/lib/utils'

/** Barrinha "3/8" com o andamento dos documentos obrigatórios do lead. */
export function DocsProgress({ recebidos, total, className }: { recebidos: number; total: number; className?: string }) {
  const pct = total > 0 ? Math.min(100, (recebidos / total) * 100) : 0
  const completo = total > 0 && recebidos >= total
  const color = completo ? '#22c55e' : recebidos > 0 ? '#f59e0b' : '#6b7280'
  return (
    <div className={cn('flex items-center gap-2', className)} title={`${recebidos} de ${total} documentos recebidos`}>
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/[0.08]">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs tabular-nums" style={{ color }}>
        {recebidos}/{total}
      </span>
    </div>
  )
}
