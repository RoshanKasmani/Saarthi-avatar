import { motion } from 'framer-motion'
import Avatar from './Avatar'
import { useStore } from '../state/store'
import { inr } from '../lib/format'

export default function Landing({ onEnter }: { onEnter: () => void }) {
  const { customer, summary, mouth, avatarState } = useStore()

  return (
    <div className="app-bg relative min-h-screen overflow-hidden">
      {/* faint grid */}
      <div className="pointer-events-none absolute inset-0 bg-grid-faint [background-size:44px_44px] opacity-40" />

      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <div className="flex items-center gap-2.5">
          <img src="/saarthi.svg" alt="" className="h-8 w-8" />
          <div>
            <div className="font-display text-lg font-extrabold leading-none text-white">Saarthi</div>
            <div className="text-[10px] uppercase tracking-widest text-emerald-soft/80">by IDBI Bank</div>
          </div>
        </div>
        <span className="chip border border-white/12 bg-white/5 text-white/60">IDBI Innovate 2026</span>
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-6 pb-16 pt-6 sm:px-10 lg:grid-cols-2 lg:pt-14">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1.5 text-xs font-medium text-emerald-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-soft" />
            AI-Powered Avatar Wealth Advisory
          </div>
          <h1 className="font-display text-4xl font-extrabold leading-[1.08] text-white sm:text-5xl">
            Private wealth advice,
            <br />
            <span className="gradient-text">for every customer.</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/60">
            Saarthi is an AI avatar advisor that reads your <b className="text-white/80">actual spending & investment
            behaviour</b> — then guides you by voice, in your language. Scalable to millions, right inside the IDBI app.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button onClick={onEnter} className="btn-primary text-base">
              Meet Saarthi
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <div className="text-sm text-white/45">
              Demo persona: <span className="text-white/70">{customer.profile.name}</span>
            </div>
          </div>

          <div className="mt-9 grid max-w-md grid-cols-3 gap-3">
            <MiniStat label="Net worth" value={inr(summary.netWorth, { compact: true })} />
            <MiniStat label="Health score" value={`${summary.health.score}/100`} />
            <MiniStat label="Languages" value="EN · हिं" />
          </div>
        </motion.div>

        {/* Avatar hero */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="flex justify-center"
        >
          <div className="glass relative rounded-3xl p-8 shadow-glow">
            <Avatar mouth={mouth} state={avatarState} size={300} />
            <div className="mt-2 text-center">
              <div className="font-display text-xl font-bold text-white">Namaste 🙏</div>
              <div className="text-sm text-white/50">I'm Saarthi. Shall we look at your money?</div>
            </div>
          </div>
        </motion.div>
      </main>

      <div className="relative z-10 mx-auto max-w-6xl px-6 pb-10 sm:px-10">
        <div className="grid gap-3 sm:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="glass rounded-2xl p-4">
              <div className="text-2xl">{f.icon}</div>
              <div className="mt-2 text-sm font-semibold text-white">{f.title}</div>
              <div className="mt-0.5 text-xs text-white/50">{f.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const FEATURES = [
  { icon: '🗣️', title: 'Talking avatar', sub: 'Voice guidance in English & Hindi' },
  { icon: '🧠', title: 'Behavioural AI', sub: 'Reads transactions, not forms' },
  { icon: '🎯', title: 'Actionable plan', sub: 'Prioritised, suitability-aware' },
  { icon: '📲', title: 'App-native', sub: 'Embeds in IDBI mobile banking' },
]

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3">
      <div className="stat-value text-lg font-bold text-white">{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-white/40">{label}</div>
    </div>
  )
}
