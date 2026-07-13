import { createContext, useContext, useMemo, useState, useCallback, type ReactNode } from 'react'
import { CUSTOMERS, getCustomer } from '../data/customers'
import { analyze } from '../engine/analyze'
import { useSpeech } from '../lib/useSpeech'
import type { AvatarState } from '../components/Avatar'
import type { Customer, WealthSummary } from '../types'

interface Store {
  customers: Customer[]
  customer: Customer
  customerId: string
  setCustomerId: (id: string) => void
  summary: WealthSummary
  // avatar + voice
  avatarState: AvatarState
  mouth: number
  caption: string
  muted: boolean
  toggleMute: () => void
  say: (text: string, opts?: { caption?: string; lang?: 'auto' | 'en-IN' | 'hi-IN'; onEnd?: () => void }) => void
  stop: () => void
  think: (on: boolean) => void
  sttSupported: boolean
  listening: boolean
  listen: (onResult: (t: string) => void) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [customerId, setCustomerId] = useState(CUSTOMERS[0].profile.id)
  const [caption, setCaption] = useState('')
  const [thinking, setThinking] = useState(false)
  const speech = useSpeech()

  const customer = useMemo(() => getCustomer(customerId), [customerId])
  const summary = useMemo(() => analyze(customer), [customer])

  const say = useCallback<Store['say']>(
    (text, opts = {}) => {
      setThinking(false)
      setCaption(opts.caption ?? text)
      speech.speak(text, { lang: opts.lang ?? 'auto', onEnd: opts.onEnd })
    },
    [speech],
  )

  const stop = useCallback(() => {
    speech.cancel()
    setThinking(false)
  }, [speech])

  const think = useCallback((on: boolean) => setThinking(on), [])

  const avatarState: AvatarState = speech.listening
    ? 'listening'
    : speech.speaking
      ? 'speaking'
      : thinking
        ? 'thinking'
        : 'idle'

  const value: Store = {
    customers: CUSTOMERS,
    customer,
    customerId,
    setCustomerId: (id) => {
      speech.cancel()
      setCaption('')
      setCustomerId(id)
    },
    summary,
    avatarState,
    mouth: speech.mouth,
    caption,
    muted: speech.muted,
    toggleMute: () => speech.setMuted((m) => !m),
    say,
    stop,
    think,
    sttSupported: speech.sttSupported,
    listening: speech.listening,
    listen: speech.listen,
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used within StoreProvider')
  return s
}
