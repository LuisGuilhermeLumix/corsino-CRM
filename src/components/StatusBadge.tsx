import type { ReactNode } from 'react'
import { Bot, User } from 'lucide-react'
import { leadStatusInfo, objecaoInfo } from '@/lib/corsino'
import type { FollowupStatus, LeadStatus, Objecao } from '@/types/db'
import { cn } from '@/lib/utils'

const COLORS = {
  green: '#22c55e',
  blue: '#80d7f8',
  red: '#ef4444',
  gray: '#6b7280',
  yellow: '#f59e0b',
  purple: '#e65ff5',
} as const

type BadgeTone = keyof typeof COLORS

/** Badge com cor livre (hex). */
export function ColorBadge({
  color,
  children,
  className,
  title,
}: {
  color: string
  children: ReactNode
  className?: string
  title?: string
}) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        className,
      )}
      style={{ backgroundColor: `${color}26`, color }}
    >
      {children}
    </span>
  )
}

export function ToneBadge({
  tone,
  children,
  className,
  title,
}: {
  tone: BadgeTone
  children: ReactNode
  className?: string
  title?: string
}) {
  return (
    <ColorBadge color={COLORS[tone]} className={className} title={title}>
      {children}
    </ColorBadge>
  )
}

const FOLLOWUP: Record<FollowupStatus, { label: string; tone: BadgeTone }> = {
  respondeu: { label: 'Respondeu', tone: 'green' },
  em_andamento: { label: 'Em andamento', tone: 'blue' },
  esgotado: { label: 'Esgotado', tone: 'red' },
  encerrado: { label: 'Encerrado', tone: 'gray' },
  nenhum: { label: 'Aguardando', tone: 'gray' },
}

export function FollowupStatusBadge({ status }: { status: FollowupStatus | null | undefined }) {
  const s = (status && FOLLOWUP[status]) || FOLLOWUP.nenhum
  return <ToneBadge tone={s.tone}>{s.label}</ToneBadge>
}

export function LeadStatusBadge({ status }: { status: LeadStatus | null | undefined }) {
  const s = leadStatusInfo(status)
  return <ColorBadge color={s.color}>{s.label}</ColorBadge>
}

export function ObjecaoBadge({ objecao }: { objecao: Objecao | null | undefined }) {
  const o = objecaoInfo(objecao)
  if (!o) return <span className="text-gray-600">—</span>
  return <ColorBadge color={o.color}>{o.label}</ColorBadge>
}

/** Quem está atendendo o lead: a IA ou o Rogério. */
export function AtendimentoBadge({ atendimento }: { atendimento: 'ia' | 'humano' }) {
  return atendimento === 'ia' ? (
    <ColorBadge color={COLORS.blue}>
      <Bot size={11} />
      IA
    </ColorBadge>
  ) : (
    <ColorBadge color={COLORS.purple}>
      <User size={11} />
      Rogério
    </ColorBadge>
  )
}
