import type { Customer, WealthSummary } from '../types'
import { inr } from '../lib/format'

export interface Answer {
  text: string
  followups: string[]
}

const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w))

/**
 * Lightweight on-device advisory brain. Matches intent against the customer's
 * analysed summary and returns a spoken answer. (Pluggable with an LLM later.)
 */
export function answer(query: string, c: Customer, s: WealthSummary): Answer {
  const q = query.toLowerCase().trim()
  const name = c.profile.name.split(' ')[0]

  // greeting
  if (has(q, 'hello', 'hi ', 'hey', 'namaste', 'good morning', 'good evening') || q === 'hi') {
    return {
      text: `Namaste ${name}! I'm Saarthi, your wealth guide. Ask me about your net worth, spending, or what to do next.`,
      followups: ['How is my portfolio doing?', 'Where does my money go?', 'What should I do first?'],
    }
  }

  // net worth / portfolio
  if (has(q, 'net worth', 'networth', 'how much', 'total wealth', 'portfolio doing', 'how is my portfolio', 'how am i doing')) {
    return {
      text: `Your net worth is ${inr(s.netWorth, { compact: true })} rupees. Your investments are ${inr(s.totalCurrent, { compact: true })}, up ${s.totalReturnsPct.toFixed(1)} percent overall, with ${inr(s.liquidCash, { compact: true })} in cash. Your financial health score is ${s.health.score} out of 100 — ${s.health.band}.`,
      followups: ['What is dragging my score?', 'How is my money allocated?', 'What should I fix first?'],
    }
  }

  // allocation
  if (has(q, 'allocat', 'diversif', 'asset', 'spread', 'where is my money invested', 'invested in')) {
    const top = s.allocation.slice(0, 3).map((a) => `${a.pct.toFixed(0)}% ${a.label}`).join(', ')
    return {
      text: `Your money is split as ${top}. Your derived risk profile is ${s.riskAppetite}. ${
        s.allocation.find((a) => a.assetClass === 'cash' && a.pct > 20)
          ? 'A large share is sitting in cash, which we can put to work.'
          : 'The mix is reasonably diversified.'
      }`,
      followups: ['Is my portfolio too risky?', 'What should I rebalance?', 'How much idle cash do I have?'],
    }
  }

  // spending / behaviour
  if (has(q, 'spend', 'where does my money go', 'expense', 'spending', 'budget', 'save more')) {
    const top = s.categorySpend.slice(0, 3).map((x) => `${inr(x.amount, { compact: true })} on ${x.category}`).join(', ')
    return {
      text: `You spend about ${inr(s.monthlyExpense, { compact: true })} a month. Your biggest categories are ${top}. Your savings rate is ${s.savingsRatePct.toFixed(0)} percent.`,
      followups: ['How can I save more?', 'Am I spending too much on food?', 'What is my savings rate?'],
    }
  }

  // savings rate
  if (has(q, 'savings rate', 'how much do i save', 'saving enough')) {
    return {
      text: `You save ${s.savingsRatePct.toFixed(0)} percent of your income — ${
        s.savingsRatePct >= 20 ? 'that is above the healthy 20 percent benchmark, well done' : 'the benchmark is around 20 percent, so there is room to improve'
      }. You invest ${inr(s.monthlyInvested ?? 0, { compact: true })} and keep a surplus of ${inr(Math.max(0, s.monthlySurplus), { compact: true })} each month.`,
      followups: ['Where should I invest my surplus?', 'Where does my money go?'],
    }
  }

  // emergency fund
  if (has(q, 'emergency', 'safety net', 'rainy day', 'buffer')) {
    return {
      text: `Your emergency fund covers ${s.emergencyFundMonths.toFixed(1)} months of expenses. ${
        s.emergencyFundMonths >= 6 ? 'That is a healthy cushion.' : `I recommend building it to six months, which is ${inr(s.monthlyExpense * 6, { compact: true })}.`
      }`,
      followups: ['What should I do first?', 'How much idle cash do I have?'],
    }
  }

  // idle cash
  if (has(q, 'idle', 'cash sitting', 'too much cash', 'liquid')) {
    const idle = Math.max(0, s.liquidCash - s.monthlyExpense * 6)
    return {
      text: idle > 50000
        ? `You have roughly ${inr(idle, { compact: true })} in idle cash beyond a safe buffer. Deploying it through a staggered transfer into the market could earn far more than a savings account.`
        : `Your cash is close to an ideal buffer — nothing urgent sitting idle.`,
      followups: ['How should I deploy it?', 'What should I do first?'],
    }
  }

  // risk
  if (has(q, 'risk', 'too risky', 'too safe', 'aggressive', 'conservative', 'volatile')) {
    return {
      text: `Your derived risk profile is ${s.riskAppetite}, based on your age and how your money is invested. ${
        s.riskAppetite === 'Conservative'
          ? 'You are playing it safe — a measured tilt to growth could beat inflation over time.'
          : s.riskAppetite === 'Aggressive'
            ? 'You carry meaningful risk — make sure your emergency fund and diversification keep pace.'
            : 'That is a balanced stance for steady long-term growth.'
      }`,
      followups: ['What should I rebalance?', 'Is my portfolio diversified?'],
    }
  }

  // recommendations / what to do
  if (has(q, 'recommend', 'what should i do', 'advice', 'next step', 'first', 'improve', 'suggest', 'help me')) {
    const r = s.recommendations[0]
    return {
      text: r
        ? `My top recommendation: ${r.title}. ${r.rationale} Expected impact: ${r.impact}.`
        : `You are in great shape — keep investing consistently and review yearly.`,
      followups: s.recommendations.slice(1, 3).map((x) => x.title),
    }
  }

  // debt
  if (has(q, 'debt', 'loan', 'emi', 'credit card')) {
    const costly = c.liabilities.find((l) => l.rate > 20)
    return {
      text: c.liabilities.length === 0
        ? `You have no outstanding loans — excellent, that keeps you flexible.`
        : costly
          ? `You carry ${inr(costly.outstanding, { compact: true })} on ${costly.name} at ${costly.rate} percent. Clearing this is the highest-return move you can make right now.`
          : `Your loans are at reasonable rates. Keep paying on schedule and avoid new high-interest debt.`,
      followups: ['What should I do first?', 'How is my financial health?'],
    }
  }

  // goals / retirement
  if (has(q, 'goal', 'retire', 'retirement', 'education', 'child', 'house', 'home', 'wedding')) {
    const g = c.goals.find((x) => q.includes(x.name.toLowerCase().split(' ')[0])) ?? c.goals[0]
    const prog = ((g.saved / g.target) * 100).toFixed(0)
    return {
      text: `For "${g.name}", you've saved ${inr(g.saved, { compact: true })} of a ${inr(g.target, { compact: true })} target — about ${prog} percent, aiming for ${g.targetYear}. ${
        g.saved / g.target < 0.25 ? 'This one needs a boost to stay on track.' : 'You are progressing well.'
      }`,
      followups: c.goals.filter((x) => x.id !== g.id).slice(0, 2).map((x) => `How is my ${x.name}?`),
    }
  }

  // tax
  if (has(q, 'tax', '80c', 'save tax', 'elss')) {
    return {
      text: `You can save up to ${inr(46800, { compact: true })} a year by using the 1.5 lakh 80C limit plus NPS. Routing part of your SIP through an ELSS fund saves tax and grows for your goals at the same time.`,
      followups: ['What should I invest in?', 'What should I do first?'],
    }
  }

  // "should I invest in X" (specific stock/crypto)
  if (has(q, 'should i buy', 'should i invest', 'is it good to')) {
    return {
      text: `I can't tip individual stocks — that's not compliant advice. What I can do is make sure whatever you buy fits your ${s.riskAppetite} profile, stays diversified, and moves you toward your goals. Want me to suggest a suitable fund category?`,
      followups: ['Suggest a suitable fund', 'Is my portfolio diversified?'],
    }
  }

  // health score explain
  if (has(q, 'score', 'health', 'dragging', 'weak')) {
    const weak = [...s.health.pillars].sort((a, b) => a.score - b.score)[0]
    return {
      text: `Your financial health score is ${s.health.score} out of 100 — ${s.health.band}. The weakest area is ${weak.label} at ${weak.score}. Fixing that is where I'd focus first.`,
      followups: ['What should I do first?', 'How can I improve my score?'],
    }
  }

  // fallback
  return {
    text: `I can help with your net worth, spending, investments, risk, goals, or what to do next. For example — try asking "where does my money go?"`,
    followups: ['How is my portfolio doing?', 'Where does my money go?', 'What should I do first?'],
  }
}

export const STARTER_QUESTIONS = [
  'How is my portfolio doing?',
  'Where does my money go?',
  'What should I do first?',
  'Is my portfolio too risky?',
  'How is my retirement goal?',
]
