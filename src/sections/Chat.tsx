import { useEffect, useRef, useState } from 'react'
import { useStore } from '../state/store'
import { Card } from '../components/ui'
import { answer, STARTER_QUESTIONS } from '../engine/assistant'
import { motion } from 'framer-motion'

interface Msg {
  id: number
  role: 'user' | 'saarthi'
  text: string
  followups?: string[]
}

export default function Chat() {
  const { customer, summary, say, think, listen, listening, sttSupported, stop } = useStore()
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const idRef = useRef(0)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // greeting when opening chat
    const a = answer('hello', customer, summary)
    setMsgs([{ id: idRef.current++, role: 'saarthi', text: a.text, followups: a.followups }])
    say(a.text)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer.profile.id])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs])

  const send = (text: string) => {
    if (!text.trim()) return
    const userMsg: Msg = { id: idRef.current++, role: 'user', text }
    setMsgs((m) => [...m, userMsg])
    setInput('')
    think(true)
    setTimeout(() => {
      const a = answer(text, customer, summary)
      setMsgs((m) => [...m, { id: idRef.current++, role: 'saarthi', text: a.text, followups: a.followups }])
      say(a.text)
    }, 500)
  }

  const mic = () => {
    if (listening) return stop()
    listen((t) => send(t))
  }

  return (
    <Card className="flex h-[calc(100vh-190px)] min-h-[420px] flex-col !p-0">
      <div className="flex items-center justify-between border-b border-white/8 px-5 py-3">
        <div>
          <h3 className="font-semibold text-white">Ask Saarthi</h3>
          <p className="text-xs text-white/45">Voice or text · answers from your data</p>
        </div>
        <span className="chip border border-emerald/30 bg-emerald/15 text-emerald-soft">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-soft" /> Live
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {msgs.map((m) => (
          <div key={m.id}>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'rounded-br-sm bg-emerald/20 text-white'
                    : 'rounded-bl-sm glass text-white/85'
                }`}
              >
                {m.role === 'saarthi' && <span className="mb-0.5 block text-[11px] font-semibold text-emerald-soft">Saarthi</span>}
                {m.text}
              </div>
            </motion.div>
            {m.followups && m.followups.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {m.followups.map((f) => (
                  <button
                    key={f}
                    onClick={() => send(f)}
                    className="rounded-full border border-white/12 bg-white/5 px-3 py-1 text-xs text-white/70 transition-all hover:border-emerald/40 hover:text-emerald-soft"
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* starter chips (only before any user message) */}
      {msgs.filter((m) => m.role === 'user').length === 0 && (
        <div className="flex flex-wrap gap-2 px-5 pb-2">
          {STARTER_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => send(q)}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white/60 transition-all hover:border-emerald/40 hover:text-emerald-soft"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 border-t border-white/8 p-3">
        {sttSupported && (
          <button
            onClick={mic}
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border transition-all ${
              listening ? 'border-gold/60 bg-gold/20 text-gold-soft animate-pulse' : 'border-white/12 bg-white/5 text-white/70 hover:text-emerald-soft'
            }`}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
            </svg>
          </button>
        )}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send(input)}
          placeholder="Ask about your money…"
          className="flex-1 rounded-full border border-white/12 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-white/35 outline-none focus:border-emerald/50"
        />
        <button onClick={() => send(input)} className="btn-primary !rounded-full !px-4 !py-2.5 text-sm">
          Send
        </button>
      </div>
    </Card>
  )
}
