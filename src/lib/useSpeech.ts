import { useCallback, useEffect, useRef, useState } from 'react'

// ── Types for the (partially non-standard) Web Speech APIs ───────────────────
type SR = typeof window & {
  SpeechRecognition?: any
  webkitSpeechRecognition?: any
}

export interface SpeakOptions {
  lang?: 'auto' | 'en-IN' | 'hi-IN'
  onEnd?: () => void
}

const hasDevanagari = (s: string) => /[ऀ-ॿ]/.test(s)

function pickVoice(voices: SpeechSynthesisVoice[], lang: string): SpeechSynthesisVoice | undefined {
  if (!voices.length) return undefined
  const wantHindi = lang.startsWith('hi')
  const score = (v: SpeechSynthesisVoice) => {
    let s = 0
    if (wantHindi) {
      if (v.lang === 'hi-IN') s += 100
      if (/hind|heera|kalpana|swara/i.test(v.name)) s += 40
    } else {
      if (v.lang === 'en-IN') s += 100
      if (/india|heera|ravi|prabhat/i.test(v.name)) s += 40
      if (v.lang === 'en-GB') s += 20
      if (v.lang.startsWith('en')) s += 10
    }
    if (/google/i.test(v.name)) s += 15
    if (/natural|online/i.test(v.name)) s += 10
    return s
  }
  return [...voices].sort((a, b) => score(b) - score(a))[0]
}

export function useSpeech() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [speaking, setSpeaking] = useState(false)
  const [listening, setListening] = useState(false)
  const [mouth, setMouth] = useState(0) // 0..1 openness for lip-sync
  const [muted, setMuted] = useState(false)
  const voicesRef = useRef<SpeechSynthesisVoice[]>([])
  const mutedRef = useRef(false)
  const flapRef = useRef<number | null>(null)
  const recRef = useRef<any>(null)

  useEffect(() => {
    mutedRef.current = muted
  }, [muted])

  useEffect(() => {
    if (!supported) return
    const load = () => {
      voicesRef.current = window.speechSynthesis.getVoices()
    }
    load()
    window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load)
  }, [supported])

  const stopFlap = useCallback(() => {
    if (flapRef.current) {
      window.clearInterval(flapRef.current)
      flapRef.current = null
    }
    setMouth(0)
  }, [])

  const cancel = useCallback(() => {
    if (supported) window.speechSynthesis.cancel()
    stopFlap()
    setSpeaking(false)
  }, [supported, stopFlap])

  const speak = useCallback(
    (text: string, opts: SpeakOptions = {}) => {
      if (!supported || mutedRef.current || !text) {
        opts.onEnd?.()
        return
      }
      window.speechSynthesis.cancel()
      const lang =
        opts.lang && opts.lang !== 'auto' ? opts.lang : hasDevanagari(text) ? 'hi-IN' : 'en-IN'
      const u = new SpeechSynthesisUtterance(text)
      u.lang = lang
      u.rate = lang === 'hi-IN' ? 0.94 : 1.0
      u.pitch = 1.02
      const v = pickVoice(voicesRef.current, lang)
      if (v) u.voice = v

      u.onstart = () => {
        setSpeaking(true)
        // lip flap: oscillate mouth openness while speaking
        stopFlap()
        flapRef.current = window.setInterval(() => {
          setMouth(0.25 + Math.random() * 0.75)
        }, 90)
      }
      u.onboundary = () => setMouth(0.4 + Math.random() * 0.6)
      const done = () => {
        stopFlap()
        setSpeaking(false)
        opts.onEnd?.()
      }
      u.onend = done
      u.onerror = done
      window.speechSynthesis.speak(u)
    },
    [supported, stopFlap],
  )

  // ── Speech recognition (voice input) ───────────────────────────────────────
  const sttSupported =
    typeof window !== 'undefined' &&
    !!((window as SR).SpeechRecognition || (window as SR).webkitSpeechRecognition)

  const listen = useCallback(
    (onResult: (text: string) => void) => {
      const Ctor = (window as SR).SpeechRecognition || (window as SR).webkitSpeechRecognition
      if (!Ctor) return
      cancel()
      const rec = new Ctor()
      recRef.current = rec
      rec.lang = 'en-IN'
      rec.interimResults = false
      rec.maxAlternatives = 1
      rec.onstart = () => setListening(true)
      rec.onresult = (e: any) => {
        const t = e.results[0][0].transcript
        onResult(t)
      }
      rec.onerror = () => setListening(false)
      rec.onend = () => setListening(false)
      try {
        rec.start()
      } catch {
        setListening(false)
      }
    },
    [cancel],
  )

  const stopListening = useCallback(() => {
    recRef.current?.stop?.()
    setListening(false)
  }, [])

  useEffect(() => () => cancel(), [cancel])

  return {
    supported,
    sttSupported,
    speaking,
    listening,
    mouth,
    muted,
    setMuted,
    speak,
    cancel,
    listen,
    stopListening,
  }
}
