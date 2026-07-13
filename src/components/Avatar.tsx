import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

export type AvatarState = 'idle' | 'speaking' | 'listening' | 'thinking'

interface Props {
  mouth?: number // 0..1
  state?: AvatarState
  size?: number
}

/**
 * Saarthi — a friendly, premium AI advisor face rendered in pure SVG.
 * Lip-syncs via the `mouth` prop; reacts to conversation `state`.
 */
export default function Avatar({ mouth = 0, state = 'idle', size = 220 }: Props) {
  const [blink, setBlink] = useState(false)

  useEffect(() => {
    let t: number
    const loop = () => {
      setBlink(true)
      window.setTimeout(() => setBlink(false), 140)
      t = window.setTimeout(loop, 2600 + Math.random() * 2600)
    }
    t = window.setTimeout(loop, 1800)
    return () => window.clearTimeout(t)
  }, [])

  const speaking = state === 'speaking'
  const listening = state === 'listening'
  const thinking = state === 'thinking'

  // mouth geometry
  const openId = speaking ? mouth : 0
  const mouthRy = 3 + openId * 15
  const mouthRx = 15 - openId * 3
  const eyeH = blink ? 1.5 : 7

  const ringColor = listening ? '#F5C451' : '#34D399'

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      {/* Pulsing rings */}
      {(speaking || listening) && (
        <>
          <span
            className="absolute rounded-full animate-pulseRing"
            style={{ width: size * 0.72, height: size * 0.72, border: `2px solid ${ringColor}` }}
          />
          <span
            className="absolute rounded-full animate-pulseRing"
            style={{
              width: size * 0.72,
              height: size * 0.72,
              border: `2px solid ${ringColor}`,
              animationDelay: '1.2s',
            }}
          />
        </>
      )}

      <div style={{ width: size, height: size }} className={`relative ${state === 'idle' ? 'animate-float' : ''}`}>
        <svg viewBox="0 0 200 200" width={size} height={size}>
          <defs>
            <radialGradient id="halo" cx="50%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.55" />
              <stop offset="55%" stopColor="#0B7F5E" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#070B16" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="face" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#123A31" />
              <stop offset="100%" stopColor="#0B2620" />
            </linearGradient>
            <linearGradient id="hair" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#0E9C6D" />
            </linearGradient>
            <linearGradient id="collar" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#22D3B7" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="1.1" />
            </filter>
          </defs>

          {/* halo */}
          <circle cx="100" cy="92" r="96" fill="url(#halo)" />

          {/* shoulders / collar */}
          <path d="M52 196 C58 168 78 156 100 156 C122 156 142 168 148 196 Z" fill="#0F1629" />
          <path
            d="M84 160 L100 176 L116 160 C112 170 108 176 100 176 C92 176 88 170 84 160 Z"
            fill="url(#collar)"
            opacity="0.9"
          />

          {/* neck */}
          <rect x="90" y="140" width="20" height="22" rx="8" fill="#0E2C25" />

          {/* head */}
          <ellipse cx="100" cy="98" rx="46" ry="50" fill="url(#face)" stroke="#1C5B4B" strokeWidth="1.5" />

          {/* hair */}
          <path
            d="M55 92 C55 60 74 46 100 46 C126 46 145 60 145 92 C140 74 128 66 128 66 C132 78 130 86 130 86 C120 70 108 68 100 68 C92 68 80 70 70 86 C70 86 68 78 72 66 C72 66 60 74 55 92 Z"
            fill="url(#hair)"
          />

          {/* ears */}
          <circle cx="54" cy="100" r="6" fill="#0E2C25" />
          <circle cx="146" cy="100" r="6" fill="#0E2C25" />

          {/* eyebrows */}
          <rect x="72" y="82" width="18" height="3.4" rx="1.7" fill="#8FE9CF"
            transform={thinking ? 'rotate(-6 81 83)' : undefined} />
          <rect x="110" y="82" width="18" height="3.4" rx="1.7" fill="#8FE9CF"
            transform={thinking ? 'rotate(6 119 83)' : undefined} />

          {/* eyes */}
          <g filter="url(#soft)">
            <ellipse cx="81" cy="95" rx="7" ry={eyeH} fill="#EAFBF4" />
            <ellipse cx="119" cy="95" rx="7" ry={eyeH} fill="#EAFBF4" />
          </g>
          {!blink && (
            <>
              <circle cx={listening ? 83 : 81} cy="96" r="3.2" fill="#0A2A22" />
              <circle cx={listening ? 121 : 119} cy="96" r="3.2" fill="#0A2A22" />
              <circle cx={listening ? 84 : 82} cy="94.5" r="1" fill="#fff" />
              <circle cx={listening ? 122 : 120} cy="94.5" r="1" fill="#fff" />
            </>
          )}

          {/* nose hint */}
          <path d="M100 100 L97 110 L103 110 Z" fill="#0A2A22" opacity="0.5" />

          {/* mouth */}
          {speaking ? (
            <ellipse cx="100" cy="122" rx={mouthRx} ry={mouthRy} fill="#0A2A22" stroke="#2FA98A" strokeWidth="1.5" />
          ) : thinking ? (
            <circle cx="100" cy="122" r="4" fill="#0A2A22" />
          ) : (
            <path
              d="M86 120 Q100 132 114 120"
              fill="none"
              stroke="#2FA98A"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          )}

          {/* headset mic (advisor cue) */}
          <path d="M52 100 Q46 128 74 134" fill="none" stroke="#22D3B7" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
          <circle cx="75" cy="134" r="3.4" fill="#22D3B7" />
        </svg>
      </div>

      {/* thinking dots */}
      {thinking && (
        <div className="absolute -bottom-1 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="h-2 w-2 rounded-full bg-emerald-soft"
              animate={{ opacity: [0.2, 1, 0.2], y: [0, -3, 0] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
