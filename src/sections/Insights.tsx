import { useStore } from '../state/store'
import { Card, SectionTitle, Chip, Bar, SpeakButton } from '../components/ui'
import { inr } from '../lib/format'
import type { InsightTone, SpendCategory } from '../types'
import { motion } from 'framer-motion'

const toneChip: Record<InsightTone, 'positive' | 'warning' | 'critical' | 'info'> = {
  positive: 'positive',
  warning: 'warning',
  critical: 'critical',
  info: 'info',
}
const toneBar: Record<InsightTone, string> = {
  positive: '#34D399',
  warning: '#F5C451',
  critical: '#FB7185',
  info: '#38BDF8',
}

const CAT_COLOR: Partial<Record<SpendCategory, string>> = {
  'Food & Dining': '#FB7185',
  Shopping: '#F5C451',
  'Bills & Utilities': '#38BDF8',
  Transport: '#A78BFA',
  Entertainment: '#F472B6',
  Health: '#34D399',
  Rent: '#22D3B7',
  Education: '#60A5FA',
  Travel: '#FBBF24',
  Other: '#94A3B8',
}

export default function Insights() {
  const { summary: s, say, think } = useStore()

  const narrateAll = () => {
    think(true)
    const lines = s.insights.map((i) => i.spoken)
    let idx = 0
    const next = () => {
      if (idx >= lines.length) {
        think(false)
        return
      }
      const line = lines[idx++]
      say(line, { caption: s.insights[idx - 1].title, onEnd: next })
    }
    setTimeout(next, 400)
  }

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitle
            title="What Saarthi noticed in your behaviour"
            sub="Derived from 6 months of your real transactions — not a questionnaire"
          />
          <button onClick={narrateAll} className="btn-primary !py-2.5 text-sm">
            🔊 Narrate all insights
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {s.insights.map((i, idx) => (
            <motion.div
              key={i.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              className="relative overflow-hidden rounded-xl border border-white/8 bg-white/[0.03] p-4"
            >
              <div className="absolute left-0 top-0 h-full w-1" style={{ background: toneBar[i.tone] }} />
              <div className="flex items-start gap-3 pl-2">
                <span className="text-2xl">{i.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-semibold text-white">{i.title}</h4>
                    <SpeakButton onClick={() => say(i.spoken, { caption: i.title })} />
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-white/60">{i.detail}</p>
                  <Chip tone={toneChip[i.tone]} className="mt-2 !py-0.5 capitalize">
                    {i.tone}
                  </Chip>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </Card>

      {/* Spending breakdown */}
      <Card delay={0.1}>
        <SectionTitle title="Where your money goes" sub={`Avg ${inr(s.monthlyExpense, { compact: true })}/month across categories`} />
        <div className="space-y-3">
          {s.categorySpend.map((c) => (
            <div key={c.category}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="text-white/75">{c.category}</span>
                <span className="text-white/55">
                  {inr(c.amount, { compact: true })}/mo · {c.pct.toFixed(0)}%
                </span>
              </div>
              <Bar pct={c.pct} color={CAT_COLOR[c.category] ?? '#94A3B8'} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
