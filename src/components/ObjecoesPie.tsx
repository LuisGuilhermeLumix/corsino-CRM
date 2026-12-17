import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Panel } from '@/components/Panel'
import { Skeleton } from '@/components/ui/skeleton'
import { OBJECOES } from '@/lib/corsino'
import { formatInt, formatPct, pctOf } from '@/lib/format'
import type { Lead } from '@/types/db'

interface Slice {
  label: string
  value: number
  pct: number
  color: string
}

function PieTooltip({ active, payload }: { active?: boolean; payload?: { payload?: Slice }[] }) {
  const s = active ? payload?.[0]?.payload : undefined
  if (!s) return null
  return (
    <div className="rounded-lg border border-white/10 bg-[#18181b] px-3 py-2 text-xs shadow-xl">
      <div className="flex items-center gap-1.5 text-gray-300">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
        {s.label}
      </div>
      <div className="mt-1 font-medium text-white tabular-nums">
        {formatInt(s.value)} · {formatPct(s.pct)}
      </div>
    </div>
  )
}

/** Distribuição das objeções: quais mais travam a venda do curso. */
export function ObjecoesPie({ leads, loading }: { leads: Lead[]; loading?: boolean }) {
  const total = leads.length
  const slices: Slice[] = OBJECOES.map((o) => {
    const value = leads.filter((l) => l.objecao === o.value).length
    return { label: o.label, value, pct: pctOf(value, total), color: o.color }
  })
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value)

  return (
    <Panel className="min-w-0">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-white">Maiores objeções</h3>
        <p className="text-xs text-gray-500">Participação de cada objeção entre os leads do período</p>
      </div>

      {loading ? (
        <Skeleton className="h-56 w-full bg-white/5" />
      ) : slices.length === 0 ? (
        <div className="flex h-40 items-center justify-center text-sm text-gray-500">Nenhuma objeção registrada no período</div>
      ) : (
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <div className="relative mx-auto h-56 w-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={62}
                  outerRadius={96}
                  paddingAngle={2}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {slices.map((s) => (
                    <Cell key={s.label} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip content={<PieTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-white tabular-nums">{formatInt(total)}</span>
              <span className="text-[11px] uppercase tracking-wider text-gray-500">leads</span>
            </div>
          </div>

          <ul className="space-y-2">
            {slices.map((s) => (
              <li key={s.label} className="min-w-0">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="flex min-w-0 items-center gap-2 text-gray-300">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="truncate">{s.label}</span>
                  </span>
                  <span className="shrink-0 text-gray-400 tabular-nums">
                    <span className="font-medium text-gray-200">{formatInt(s.value)}</span> · {formatPct(s.pct)}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full" style={{ width: `${s.pct}%`, backgroundColor: s.color }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  )
}
