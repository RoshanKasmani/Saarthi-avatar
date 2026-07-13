import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { useStore } from '../state/store'
import { Card, StatTile, ProgressRing, Bar as MiniBar, SectionTitle, Chip } from '../components/ui'
import { inr, compactINR, pct } from '../lib/format'
import type { AssetClass } from '../types'

const ASSET_COLORS: Record<AssetClass, string> = {
  equity: '#34D399',
  mutual_fund: '#22D3B7',
  gold: '#F5C451',
  ppf: '#38BDF8',
  fd: '#A78BFA',
  cash: '#64748B',
  crypto: '#FB7185',
}

export default function Overview() {
  const { summary: s, customer, say } = useStore()

  const healthColor =
    s.health.score >= 80 ? '#34D399' : s.health.score >= 65 ? '#22D3B7' : s.health.score >= 45 ? '#F5C451' : '#FB7185'

  return (
    <div className="space-y-5">
      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Net Worth"
          value={inr(s.netWorth, { compact: true })}
          sub={customer.profile.propertyValue ? `incl. home · net of loans` : `${customer.profile.city}`}
          accent="white"
        />
        <StatTile
          label="Investments"
          value={inr(s.totalCurrent, { compact: true })}
          sub={<span className={s.totalReturnsPct >= 0 ? 'text-emerald-soft' : 'text-rose-300'}>{pct(s.totalReturnsPct)} overall</span>}
          accent="emerald"
        />
        <StatTile label="Liquid Cash" value={inr(s.liquidCash, { compact: true })} sub={`${s.emergencyFundMonths.toFixed(1)} mo buffer`} accent="gold" />
        <StatTile
          label="Monthly Surplus"
          value={inr(s.monthlySurplus, { compact: true })}
          sub={`${s.savingsRatePct.toFixed(0)}% savings rate`}
          accent={s.monthlySurplus >= 0 ? 'emerald' : 'rose'}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Health score */}
        <Card className="lg:col-span-2" delay={0.05}>
          <SectionTitle title="Financial Health Score" sub="Weighted across 5 pillars" />
          <div className="flex items-center gap-5">
            <ProgressRing value={s.health.score} color={healthColor} size={128}>
              <div className="stat-value text-3xl font-bold text-white">{s.health.score}</div>
              <div className="text-[10px] uppercase tracking-wide text-white/45">of 100</div>
            </ProgressRing>
            <div className="flex-1 space-y-2.5">
              <Chip tone={s.health.score >= 65 ? 'positive' : s.health.score >= 45 ? 'warning' : 'critical'}>
                {s.health.band}
              </Chip>
              {s.health.pillars.map((p) => (
                <div key={p.label}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-white/60">{p.label}</span>
                    <span className="text-white/80">{p.score}</span>
                  </div>
                  <MiniBar pct={p.score} color={p.score >= 60 ? '#34D399' : p.score >= 40 ? '#F5C451' : '#FB7185'} />
                </div>
              ))}
            </div>
          </div>
          <button
            onClick={() => {
              const weak = [...s.health.pillars].sort((a, b) => a.score - b.score)[0]
              say(
                `Your financial health is ${s.health.band} at ${s.health.score} out of 100. Your weakest pillar is ${weak.label}. Let's focus there.`,
              )
            }}
            className="btn-ghost mt-4 w-full !py-2.5 text-sm"
          >
            🔊 Have Saarthi explain my score
          </button>
        </Card>

        {/* Allocation donut */}
        <Card className="lg:col-span-3" delay={0.1}>
          <SectionTitle title="Asset Allocation" sub={`Risk profile: ${s.riskAppetite}`} />
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="h-[190px] w-[190px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={s.allocation} dataKey="value" nameKey="label" innerRadius={58} outerRadius={90} paddingAngle={2} stroke="none" isAnimationActive={false}>
                    {s.allocation.map((a) => (
                      <Cell key={a.assetClass} fill={ASSET_COLORS[a.assetClass]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v) => inr(Number(v), { compact: true })}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
              {s.allocation.map((a) => (
                <div key={a.assetClass} className="flex items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: ASSET_COLORS[a.assetClass] }} />
                  <span className="flex-1 text-white/70">{a.label}</span>
                  <span className="font-medium text-white/90">{a.pct.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Cashflow */}
      <Card delay={0.15}>
        <SectionTitle title="Cashflow — last months" sub="How income splits into spending vs investing" />
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={s.monthlyFlows} barGap={4} margin={{ top: 6, right: 4, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="month" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} tickFormatter={(v) => '₹' + compactINR(v)} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={tooltipStyle} formatter={(v) => inr(Number(v), { compact: true })} />
              <Bar dataKey="income" name="Income" fill="#22D3B7" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="expense" name="Spending" fill="#FB7185" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="invested" name="Invested" fill="#F5C451" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 flex justify-center gap-5 text-xs text-white/55">
          <Legend color="#22D3B7" label="Income" />
          <Legend color="#FB7185" label="Spending" />
          <Legend color="#F5C451" label="Invested" />
        </div>
      </Card>

      {/* Holdings */}
      <Card delay={0.2}>
        <SectionTitle title="Your Holdings" sub={`${customer.holdings.length} instruments`} />
        <div className="space-y-1.5">
          {customer.holdings.map((h) => (
            <div key={h.id} className="flex items-center gap-3 rounded-xl border border-white/6 bg-white/[0.02] px-3 py-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm" style={{ background: ASSET_COLORS[h.assetClass] + '22', color: ASSET_COLORS[h.assetClass] }}>
                {ASSET_EMOJI[h.assetClass]}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-white/90">{h.name}</div>
                <div className="text-xs text-white/45">Invested {inr(h.invested, { compact: true })}</div>
              </div>
              <div className="text-right">
                <div className="stat-value text-sm font-semibold text-white">{inr(h.current, { compact: true })}</div>
                <div className={`text-xs font-medium ${h.returnsPct >= 0 ? 'text-emerald-soft' : 'text-rose-300'}`}>{pct(h.returnsPct)}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

const ASSET_EMOJI: Record<AssetClass, string> = {
  equity: '📈',
  mutual_fund: '🧺',
  gold: '🪙',
  ppf: '🏛️',
  fd: '🏦',
  cash: '💵',
  crypto: '⚡',
}

const tooltipStyle = {
  background: 'rgba(15,22,41,0.95)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 12,
  color: '#fff',
  fontSize: 12,
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-sm" style={{ background: color }} />
      {label}
    </span>
  )
}
