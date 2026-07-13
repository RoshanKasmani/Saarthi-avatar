import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import clsx from 'clsx'

export function Card({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode
  className?: string
  delay?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: 'easeOut' }}
      className={clsx('card p-5', className)}
    >
      {children}
    </motion.div>
  )
}

export function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-xl font-bold text-white">{title}</h2>
      {sub && <p className="mt-0.5 text-sm text-white/50">{sub}</p>}
    </div>
  )
}

const toneMap = {
  positive: 'bg-emerald/15 text-emerald-soft border-emerald/30',
  warning: 'bg-gold/15 text-gold-soft border-gold/30',
  critical: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  info: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  neutral: 'bg-white/10 text-white/70 border-white/15',
} as const

export function Chip({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: keyof typeof toneMap
  className?: string
}) {
  return <span className={clsx('chip border', toneMap[tone], className)}>{children}</span>
}

export function StatTile({
  label,
  value,
  sub,
  accent,
}: {
  label: string
  value: string
  sub?: ReactNode
  accent?: 'emerald' | 'gold' | 'rose' | 'white'
}) {
  const color =
    accent === 'emerald'
      ? 'text-emerald-soft'
      : accent === 'gold'
        ? 'text-gold-soft'
        : accent === 'rose'
          ? 'text-rose-300'
          : 'text-white'
  return (
    <div className="rounded-xl border border-white/8 bg-white/[0.03] p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-white/45">{label}</div>
      <div className={clsx('stat-value mt-1.5 text-2xl font-bold', color)}>{value}</div>
      {sub && <div className="mt-1 text-xs text-white/50">{sub}</div>}
    </div>
  )
}

/** Circular progress ring (0..100) */
export function ProgressRing({
  value,
  size = 120,
  stroke = 10,
  children,
  color = '#34D399',
  track = 'rgba(255,255,255,0.08)',
}: {
  value: number
  size?: number
  stroke?: number
  children?: ReactNode
  color?: string
  track?: string
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const off = c - (Math.max(0, Math.min(100, value)) / 100) * c
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: off }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute grid place-items-center text-center">{children}</div>
    </div>
  )
}

export function Bar({ pct, color = '#34D399' }: { pct: number; color?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
    </div>
  )
}

export function SpeakButton({ onClick, active }: { onClick: () => void; active?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        'grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-all',
        active
          ? 'border-emerald/50 bg-emerald/20 text-emerald-soft'
          : 'border-white/12 bg-white/5 text-white/60 hover:border-emerald/40 hover:text-emerald-soft',
      )}
      title="Ask Saarthi to explain"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      </svg>
    </button>
  )
}
