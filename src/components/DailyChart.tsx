import { useId } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Panel } from '@/components/Panel'
import { Skeleton } from '@/components/ui/skeleton'
import type { DailyPoint } from '@/hooks/useDashboardMetrics'
import { useIsMobile } from '@/hooks/useIsMobile'
import { dayKeyChartLabel } from '@/lib/dates'
import { formatInt } from '@/lib/format'

interface DailyChartProps {
  title: string
  subtitle: string
  /** nome da série no tooltip e na legenda */
  serie: string
  color: string
  data: DailyPoint[]
  loading?: boolean
  emptyText?: string
}

function ChartTooltip({
  active,
  payload,
  label,
  serie,
  color,
}: {
  active?: boolean
  payload?: { dataKey?: string | number; value?: number | string; type?: string }[]
  label?: unknown
  serie: string
  color: string
}) {
  if (!active || !payload?.length) return null
  const item = payload.find((p) => p.dataKey === 'value' && p.type !== 'none') ?? payload[0]
  return (
    <div className="rounded-lg border border-white/10 bg-[#18181b] px-3 py-2 text-xs shadow-xl">
      <div className="mb-1.5 text-gray-400">{dayKeyChartLabel(String(label))}</div>
      <div className="flex items-center justify-between gap-6">
        <span className="flex items-center gap-1.5 text-gray-300">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
          {serie}
        </span>
        <span className="font-medium text-white tabular-nums">{item.value}</span>
      </div>
    </div>
  )
}

/** Gráfico em linha de uma série por dia (mesmo visual do gráfico de follow-ups). */
export function DailyChart({ title, subtitle, serie, color, data, loading, emptyText }: DailyChartProps) {
  const isMobile = useIsMobile()
  const gradId = useId().replace(/:/g, '')
  const total = data.reduce((s, d) => s + d.value, 0)
  const isEmpty = !loading && total === 0

  return (
    <Panel className="min-w-0">
      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between lg:gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <p className="text-xs text-gray-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-gray-400">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
          {serie}
          {!loading && <span className="font-medium text-gray-200 tabular-nums">· {formatInt(total)}</span>}
        </div>
      </div>

      <div className="relative h-52 w-full min-w-0 lg:h-64">
        {loading ? (
          <Skeleton className="h-full w-full bg-white/5" />
        ) : (
          <>
            {isEmpty && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center text-sm text-gray-500">
                {emptyText ?? 'Nada no período'}
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="day"
                  tickFormatter={dayKeyChartLabel}
                  tick={{ fill: '#6b7280', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                  minTickGap={isMobile ? 24 : 32}
                />
                <YAxis allowDecimals={false} tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ stroke: 'rgba(255,255,255,0.12)' }}
                  content={<ChartTooltip serie={serie} color={color} />}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="none"
                  fill={`url(#${gradId})`}
                  isAnimationActive={false}
                  tooltipType="none"
                  legendType="none"
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </>
        )}
      </div>
    </Panel>
  )
}
