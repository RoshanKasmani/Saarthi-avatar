import { useStore } from '../state/store'
import { Card, SectionTitle, Chip, SpeakButton } from '../components/ui'
import type { RecoPriority } from '../types'
import { motion } from 'framer-motion'

const prio: Record<RecoPriority, { chip: 'critical' | 'warning' | 'info'; label: string; color: string }> = {
  high: { chip: 'critical', label: 'High priority', color: '#FB7185' },
  medium: { chip: 'warning', label: 'Medium', color: '#F5C451' },
  low: { chip: 'info', label: 'Optional', color: '#38BDF8' },
}

export default function Actions() {
  const { summary: s, say, think, customer } = useStore()

  const narratePlan = () => {
    think(true)
    const intro = `Here's your personalised action plan, ${customer.profile.name.split(' ')[0]}. I've prioritised ${s.recommendations.length} steps.`
    let idx = 0
    const steps = s.recommendations
    const next = () => {
      if (idx >= steps.length) {
        think(false)
        return
      }
      const r = steps[idx++]
      say(`Step ${idx}. ${r.title}. ${r.spoken}`, { caption: `Step ${idx}: ${r.title}`, onEnd: next })
    }
    say(intro, { caption: 'Your action plan', onEnd: () => setTimeout(next, 250) })
  }

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitle title="Your personalised action plan" sub="Ranked by impact · SEBI-suitability aware" />
          <button onClick={narratePlan} className="btn-primary !py-2.5 text-sm">
            🔊 Walk me through the plan
          </button>
        </div>

        <div className="space-y-3">
          {s.recommendations.map((r, idx) => {
            const p = prio[r.priority]
            return (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.07 }}
                className="rounded-xl border border-white/8 bg-white/[0.03] p-4"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold"
                    style={{ background: p.color + '22', color: p.color }}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-white">{r.title}</h4>
                        <Chip tone={p.chip} className="!py-0.5">{p.label}</Chip>
                        <Chip tone="neutral" className="!py-0.5">{r.category}</Chip>
                      </div>
                      <SpeakButton onClick={() => say(r.spoken, { caption: r.title })} />
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/65">{r.rationale}</p>

                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      <MiniField label="Expected impact" value={r.impact} accent />
                      <MiniField label="Suitability" value={r.suitability} />
                      <MiniField label="Do this" value={r.action} />
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </Card>

      <p className="px-2 text-center text-xs text-white/35">
        Saarthi provides suitability-aware guidance, not individual stock tips. Investments are subject to market risks.
      </p>
    </div>
  )
}

function MiniField({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg border border-white/6 bg-white/[0.02] p-2.5">
      <div className="text-[10px] uppercase tracking-wide text-white/40">{label}</div>
      <div className={`mt-0.5 text-xs leading-snug ${accent ? 'font-semibold text-emerald-soft' : 'text-white/75'}`}>{value}</div>
    </div>
  )
}
