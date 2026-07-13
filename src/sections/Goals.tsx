import { useStore } from '../state/store'
import { Card, SectionTitle, Bar, Chip, SpeakButton } from '../components/ui'
import { inr } from '../lib/format'
import { motion } from 'framer-motion'

const RETURN = 0.11 // assumed annual growth for projections

/** Future value of current corpus + monthly SIP over `years`. */
function projectValue(current: number, monthly: number, years: number): number {
  const r = RETURN / 12
  const n = years * 12
  const fvLump = current * Math.pow(1 + RETURN, years)
  const fvSip = monthly > 0 ? monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r) : 0
  return fvLump + fvSip
}

export default function Goals() {
  const { customer, say } = useStore()

  return (
    <div className="space-y-5">
      <Card>
        <SectionTitle title="Your goals — will you make it?" sub="Projected at 11% p.a. growth" />
        <div className="grid gap-4 md:grid-cols-2">
          {customer.goals.map((g, idx) => {
            const years = Math.max(0.5, g.targetYear - 2026)
            const projected = projectValue(g.saved, g.monthlyContribution, years)
            const onTrack = projected >= g.target
            const gapPct = Math.min(100, (projected / g.target) * 100)
            const savedPct = Math.min(100, (g.saved / g.target) * 100)
            const shortfall = Math.max(0, g.target - projected)
            // extra SIP needed to close gap
            const r = RETURN / 12
            const n = years * 12
            const extraSip = shortfall > 0 ? shortfall / (((Math.pow(1 + r, n) - 1) / r) * (1 + r)) : 0

            return (
              <motion.div
                key={g.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                className="rounded-xl border border-white/8 bg-white/[0.03] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{g.icon}</span>
                    <div>
                      <h4 className="font-semibold text-white">{g.name}</h4>
                      <div className="text-xs text-white/45">
                        Target {inr(g.target, { compact: true })} · by {g.targetYear}
                      </div>
                    </div>
                  </div>
                  <Chip tone={onTrack ? 'positive' : 'warning'}>{onTrack ? 'On track' : 'Needs boost'}</Chip>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between text-xs text-white/55">
                    <span>Saved {inr(g.saved, { compact: true })}</span>
                    <span>{savedPct.toFixed(0)}%</span>
                  </div>
                  <Bar pct={savedPct} color="#22D3B7" />
                  <div className="flex justify-between text-xs text-white/45 pt-1">
                    <span>Projected {inr(projected, { compact: true })}</span>
                    <span>{gapPct.toFixed(0)}% of target</span>
                  </div>
                  <Bar pct={gapPct} color={onTrack ? '#34D399' : '#F5C451'} />
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-white/6 bg-white/[0.02] p-2.5">
                  <div className="text-xs text-white/65">
                    {onTrack ? (
                      <>Contributing <b className="text-emerald-soft">{inr(g.monthlyContribution, { compact: true })}/mo</b> keeps this on track. 🎯</>
                    ) : (
                      <>Add <b className="text-gold-soft">{inr(Math.round(extraSip), { compact: true })}/mo</b> to fully fund this goal.</>
                    )}
                  </div>
                  <SpeakButton
                    onClick={() =>
                      say(
                        onTrack
                          ? `Your ${g.name} goal is on track. Keep contributing ${Math.round(g.monthlyContribution / 1000)} thousand a month and you'll reach ${Math.round(g.target / 100000)} lakh by ${g.targetYear}.`
                          : `Your ${g.name} goal needs a boost. Adding about ${Math.round(extraSip / 1000)} thousand rupees a month would close the gap by ${g.targetYear}.`,
                        { caption: g.name },
                      )
                    }
                  />
                </div>
              </motion.div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
