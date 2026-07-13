import { useState } from 'react'
import { StoreProvider, useStore } from './state/store'
import Landing from './components/Landing'
import SaarthiPanel from './components/SaarthiPanel'
import Overview from './sections/Overview'
import Insights from './sections/Insights'
import Actions from './sections/Actions'
import Goals from './sections/Goals'
import Chat from './sections/Chat'
import type { Customer, WealthSummary } from './types'
import { inr } from './lib/format'
import { motion } from 'framer-motion'

const TABS = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'insights', label: 'Insights', icon: '🧠' },
  { id: 'actions', label: 'Action Plan', icon: '🎯' },
  { id: 'goals', label: 'Goals', icon: '🚩' },
  { id: 'chat', label: 'Ask Saarthi', icon: '💬' },
] as const
type TabId = (typeof TABS)[number]['id']

function greeting(c: Customer, s: WealthSummary): string {
  const name = c.profile.name.split(' ')[0]
  const top = s.recommendations[0]
  return `Namaste ${name}. I've analysed your money. Your net worth is ${inr(s.netWorth, { compact: true }).replace('₹', '')} rupees, and your financial health score is ${s.health.score} out of 100 — ${s.health.band}. ${
    top ? `The first thing I'd focus on is: ${top.title}.` : ''
  } Let's explore together.`
}

// Deep links: ?view=app&tab=insights&persona=priya (used for demos/screenshots)
const params = new URLSearchParams(window.location.search)
const initialView = params.get('view') === 'app' ? 'app' : 'landing'
const initialTab = (TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'overview') as TabId
const initialPersona = params.get('persona')

function Shell() {
  const store = useStore()
  const [view, setView] = useState<'landing' | 'app'>(initialView)
  const [tab, setTab] = useState<TabId>(initialTab)
  const [personaApplied, setPersonaApplied] = useState(false)
  if (!personaApplied) {
    setPersonaApplied(true)
    if (initialPersona && store.customers.some((c) => c.profile.id === initialPersona)) {
      store.setCustomerId(initialPersona)
    }
  }

  const enter = () => {
    setView('app')
    setTimeout(
      () =>
        store.say(greeting(store.customer, store.summary), {
          caption: `Namaste, ${store.customer.profile.name.split(' ')[0]} 🙏`,
        }),
      350,
    )
  }

  if (view === 'landing') return <Landing onEnter={enter} />

  return (
    <div className="app-bg min-h-screen text-white">
      <div className="pointer-events-none fixed inset-0 bg-grid-faint [background-size:44px_44px] opacity-30" />

      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-ink-950/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button onClick={() => setView('landing')} className="flex items-center gap-2.5">
            <img src="/saarthi.svg" alt="" className="h-7 w-7" />
            <div className="text-left">
              <div className="font-display text-base font-extrabold leading-none text-white">Saarthi</div>
              <div className="text-[9px] uppercase tracking-widest text-emerald-soft/80">by IDBI Bank</div>
            </div>
          </button>

          {/* Persona switcher */}
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-white/40 sm:inline">Viewing as</span>
            <div className="flex rounded-full border border-white/10 bg-white/5 p-0.5">
              {store.customers.map((c) => (
                <button
                  key={c.profile.id}
                  onClick={() => {
                    store.setCustomerId(c.profile.id)
                    setTab('overview')
                    setTimeout(
                      () => store.say(`Now viewing ${c.profile.name.split(' ')[0]}'s profile.`, { caption: c.profile.name }),
                      200,
                    )
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                    store.customerId === c.profile.id ? 'bg-emerald text-ink-950' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {c.profile.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] gap-6 px-4 py-6 sm:px-6 lg:grid lg:grid-cols-[340px_1fr]">
        {/* Left: Saarthi */}
        <aside className="lg:sticky lg:top-[84px] lg:h-[calc(100vh-108px)]">
          <div className="card h-full p-5">
            <SaarthiPanel onAsk={() => setTab('chat')} />
            <div className="mt-5 rounded-xl border border-white/8 bg-white/[0.03] p-3">
              <div className="text-xs font-medium text-white/70">{store.customer.profile.name}</div>
              <div className="mt-0.5 text-[11px] text-white/45">
                {store.customer.profile.age} · {store.customer.profile.occupation}
              </div>
              <div className="mt-1 text-[11px] italic text-emerald-soft/70">“{store.customer.profile.tagline}”</div>
            </div>
          </div>
        </aside>

        {/* Right: content */}
        <div className="mt-6 lg:mt-0">
          {/* Tabs */}
          <div className="mb-5 flex gap-1.5 overflow-x-auto rounded-2xl border border-white/8 bg-white/[0.03] p-1.5 no-scrollbar">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition-all ${
                  tab === t.id ? 'bg-emerald text-ink-950 shadow-glow' : 'text-white/60 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span>{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>

          <motion.div
            key={tab + store.customerId}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {tab === 'overview' && <Overview />}
            {tab === 'insights' && <Insights />}
            {tab === 'actions' && <Actions />}
            {tab === 'goals' && <Goals />}
            {tab === 'chat' && <Chat />}
          </motion.div>
        </div>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
