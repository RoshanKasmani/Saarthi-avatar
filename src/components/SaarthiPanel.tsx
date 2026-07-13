import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Avatar from './Avatar'
import { useStore } from '../state/store'
import { Chip } from './ui'
import { answer } from '../engine/assistant'

export default function SaarthiPanel({ onAsk }: { onAsk?: () => void }) {
  const { avatarState, mouth, caption, muted, toggleMute, stop, listening, listen, sttSupported, say, customer, summary } =
    useStore()
  const [heard, setHeard] = useState('')
  const captionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    captionRef.current?.scrollTo({ top: captionRef.current.scrollHeight })
  }, [caption])

  const handleMic = () => {
    setHeard('')
    listen((t) => {
      setHeard(t)
      const a = answer(t, customer, summary)
      say(a.text)
    })
  }

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <Avatar mouth={mouth} state={avatarState} size={200} />
      </div>

      <div className="mt-1 text-center">
        <div className="flex items-center justify-center gap-2">
          <h3 className="font-display text-lg font-bold text-white">Saarthi</h3>
          <Chip tone="positive" className="!px-2 !py-0.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-soft" />
            {avatarState === 'listening'
              ? 'Listening…'
              : avatarState === 'speaking'
                ? 'Speaking…'
                : avatarState === 'thinking'
                  ? 'Thinking…'
                  : 'Online'}
          </Chip>
        </div>
        <p className="mt-0.5 text-xs text-white/45">AI Wealth Guide · IDBI Bank</p>
      </div>

      {/* Caption bubble */}
      <div className="mt-4 w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={caption || 'idle'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            ref={captionRef}
            className="glass max-h-40 min-h-[76px] overflow-y-auto rounded-2xl p-4 text-sm leading-relaxed text-white/85 no-scrollbar"
          >
            {heard && <span className="mb-1 block text-xs italic text-gold-soft/80">“{heard}”</span>}
            {caption || (
              <span className="text-white/40">
                Tap the mic and ask me anything about your money — or explore the tabs and I'll guide you.
              </span>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Controls */}
      <div className="mt-4 flex items-center gap-2">
        {sttSupported && (
          <button
            onClick={listening ? stop : handleMic}
            className={`grid h-11 w-11 place-items-center rounded-full border transition-all ${
              listening
                ? 'border-gold/60 bg-gold/20 text-gold-soft animate-pulse'
                : 'border-white/12 bg-white/5 text-white/70 hover:border-emerald/50 hover:text-emerald-soft'
            }`}
            title="Ask by voice"
          >
            <MicIcon />
          </button>
        )}
        <button
          onClick={onAsk}
          className="btn-primary !px-4 !py-2.5 text-sm"
        >
          Ask Saarthi
        </button>
        <button
          onClick={toggleMute}
          className="grid h-11 w-11 place-items-center rounded-full border border-white/12 bg-white/5 text-white/70 transition-all hover:text-white"
          title={muted ? 'Unmute voice' : 'Mute voice'}
        >
          {muted ? <MuteIcon /> : <SoundIcon />}
        </button>
      </div>
      {!sttSupported && (
        <p className="mt-2 text-center text-[11px] text-white/30">Voice input works best in Chrome</p>
      )}
    </div>
  )
}

const MicIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
  </svg>
)
const SoundIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
  </svg>
)
const MuteIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="23" y1="9" x2="17" y2="15" />
    <line x1="17" y1="9" x2="23" y2="15" />
  </svg>
)
