import type {
  Customer,
  WealthSummary,
  AllocationSlice,
  CategorySpend,
  MonthlyFlow,
  Insight,
  Recommendation,
  HealthScore,
  RiskAppetite,
  AssetClass,
} from '../types'
import { inr, compactINR, clamp } from '../lib/format'

const ASSET_LABELS: Record<AssetClass, string> = {
  equity: 'Direct Equity',
  mutual_fund: 'Mutual Funds',
  fd: 'Fixed Deposits',
  gold: 'Gold',
  ppf: 'PPF / EPF',
  cash: 'Savings / Cash',
  crypto: 'Crypto',
}

const now = new Date('2026-07-13')
const ymKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`
const CURRENT_YM = ymKey(now)

// ── Main entry ───────────────────────────────────────────────────────────────
export function analyze(c: Customer): WealthSummary {
  const { profile, holdings, transactions, liabilities } = c

  // Allocation (investments + liquid cash)
  const byClass = new Map<AssetClass, number>()
  let totalInvested = 0
  let totalCurrent = 0
  for (const h of holdings) {
    byClass.set(h.assetClass, (byClass.get(h.assetClass) ?? 0) + h.current)
    totalInvested += h.invested
    totalCurrent += h.current
  }
  const liquidCash = profile.savingsBalance
  byClass.set('cash', (byClass.get('cash') ?? 0) + liquidCash)
  const investableTotal = totalCurrent + liquidCash
  const propertyValue = profile.propertyValue ?? 0

  const allocation: AllocationSlice[] = [...byClass.entries()]
    .map(([assetClass, value]) => ({
      assetClass,
      label: ASSET_LABELS[assetClass],
      value,
      pct: (value / investableTotal) * 100,
    }))
    .sort((a, b) => b.value - a.value)

  const totalReturnsPct = totalInvested > 0 ? ((totalCurrent - totalInvested) / totalInvested) * 100 : 0
  const totalLiabilities = liabilities.reduce((s, l) => s + l.outstanding, 0)
  const netWorth = totalCurrent + liquidCash + propertyValue - totalLiabilities

  // ── Monthly buckets from transactions ──────────────────────────────────────
  interface Bucket {
    ym: string
    date: Date
    income: number
    expense: number
    invested: number
  }
  const buckets = new Map<string, Bucket>()
  for (const t of transactions) {
    const d = new Date(t.date)
    const key = ymKey(d)
    if (!buckets.has(key)) buckets.set(key, { ym: key, date: d, income: 0, expense: 0, invested: 0 })
    const b = buckets.get(key)!
    if (t.direction === 'credit') b.income += t.amount
    else if (t.category === 'Investments') b.invested += t.amount
    else b.expense += t.amount
  }
  const fullBuckets = [...buckets.values()]
    .filter((b) => b.ym !== CURRENT_YM)
    .sort((a, b) => +a.date - +b.date)
  const nFull = Math.max(1, fullBuckets.length)

  const monthlyIncome = profile.monthlyIncome
  const monthlyExpense = Math.round(fullBuckets.reduce((s, b) => s + b.expense, 0) / nFull)
  const monthlyInvested = Math.round(fullBuckets.reduce((s, b) => s + b.invested, 0) / nFull)
  const monthlySurplus = monthlyIncome - monthlyExpense - monthlyInvested
  // savings rate = everything not consumed (invested + retained) / income
  const savingsRatePct = clamp(((monthlyInvested + Math.max(0, monthlySurplus)) / monthlyIncome) * 100, 0, 100)

  const monthlyFlows: MonthlyFlow[] = fullBuckets.map((b) => ({
    month: b.date.toLocaleDateString('en-IN', { month: 'short' }),
    income: b.income,
    expense: b.expense,
    invested: b.invested,
  }))

  // ── Category spend (avg / month) ────────────────────────────────────────────
  const catMap = new Map<string, { amount: number; txns: number }>()
  for (const t of transactions) {
    if (t.direction !== 'debit' || t.category === 'Investments') continue
    if (ymKey(new Date(t.date)) === CURRENT_YM) continue
    const e = catMap.get(t.category) ?? { amount: 0, txns: 0 }
    e.amount += t.amount
    e.txns += 1
    catMap.set(t.category, e)
  }
  const totalSpend = [...catMap.values()].reduce((s, v) => s + v.amount, 0) || 1
  const categorySpend: CategorySpend[] = [...catMap.entries()]
    .map(([category, v]) => ({
      category: category as CategorySpend['category'],
      amount: Math.round(v.amount / nFull),
      pct: (v.amount / totalSpend) * 100,
      txns: Math.round(v.txns / nFull),
    }))
    .sort((a, b) => b.amount - a.amount)

  // ── Derived risk profile ────────────────────────────────────────────────────
  const equityish =
    ((byClass.get('equity') ?? 0) + (byClass.get('crypto') ?? 0) + 0.6 * (byClass.get('mutual_fund') ?? 0)) /
    investableTotal
  const riskAppetite = deriveRisk(profile.age, equityish)

  const emergencyFundMonths = monthlyExpense > 0 ? liquidCash / monthlyExpense : 0

  // ── Insights & recommendations ──────────────────────────────────────────────
  const ctx: Ctx = {
    c,
    allocation,
    investableTotal,
    liquidCash,
    monthlyExpense,
    monthlyIncome,
    monthlyInvested,
    monthlySurplus,
    savingsRatePct,
    emergencyFundMonths,
    equityish,
    riskAppetite,
    categorySpend,
    totalCurrent,
    byClass,
  }
  const insights = buildInsights(ctx)
  const recommendations = buildRecommendations(ctx)
  const health = buildHealth(ctx)

  return {
    netWorth,
    totalInvested,
    totalCurrent,
    totalReturnsPct,
    liquidCash,
    totalLiabilities,
    monthlyIncome,
    monthlyExpense,
    monthlyInvested,
    monthlySurplus,
    savingsRatePct,
    riskAppetite,
    allocation,
    categorySpend,
    monthlyFlows,
    insights,
    recommendations,
    health,
    emergencyFundMonths,
  }
}

function deriveRisk(age: number, equityish: number): RiskAppetite {
  let score = equityish * 100 - Math.max(0, age - 30) * 0.8
  if (age >= 55) score -= 10
  if (score < 18) return 'Conservative'
  if (score < 38) return 'Moderate'
  if (score < 60) return 'Balanced'
  return 'Aggressive'
}

// ── Rule context ─────────────────────────────────────────────────────────────
interface Ctx {
  c: Customer
  allocation: AllocationSlice[]
  investableTotal: number
  liquidCash: number
  monthlyExpense: number
  monthlyIncome: number
  monthlyInvested: number
  monthlySurplus: number
  savingsRatePct: number
  emergencyFundMonths: number
  equityish: number
  riskAppetite: RiskAppetite
  categorySpend: CategorySpend[]
  totalCurrent: number
  byClass: Map<AssetClass, number>
}

// ── Insights (behavioural read-out) ─────────────────────────────────────────
function buildInsights(x: Ctx): Insight[] {
  const out: Insight[] = []
  const fname = x.c.profile.name.split(' ')[0]

  // idle cash
  const idealBuffer = x.monthlyExpense * 6
  if (x.liquidCash > idealBuffer * 1.15 && x.liquidCash > 300000) {
    const idle = x.liquidCash - idealBuffer
    out.push({
      id: 'idle-cash',
      tone: 'warning',
      icon: '💤',
      title: `${inr(idle, { compact: true })} sitting idle in savings`,
      detail: `You hold ${inr(x.liquidCash, { compact: true })} in cash — about ${(x.liquidCash / x.monthlyExpense).toFixed(0)} months of expenses. Beyond a 6-month buffer, roughly ${inr(idle, { compact: true })} is losing ~5% a year to inflation.`,
      spoken: `${fname}, you have around ${compactINR(idle)} rupees of idle cash earning almost nothing. Let's put it to work.`,
    })
  }

  // emergency fund gap
  if (x.emergencyFundMonths < 4) {
    out.push({
      id: 'emergency-gap',
      tone: x.emergencyFundMonths < 2 ? 'critical' : 'warning',
      icon: '🛟',
      title: `Emergency fund covers only ${x.emergencyFundMonths.toFixed(1)} months`,
      detail: `A safety net of 6 months of expenses (${inr(x.monthlyExpense * 6, { compact: true })}) protects you from job loss or emergencies. You are short by ${inr(Math.max(0, x.monthlyExpense * 6 - x.liquidCash), { compact: true })}.`,
      spoken: `Your emergency fund covers only ${x.emergencyFundMonths.toFixed(0)} months. I'd like to build that to six before we take more risk.`,
    })
  }

  // concentration risk (single holding)
  const big = x.c.holdings.find((h) => h.current / x.investableTotal > 0.18)
  if (big) {
    out.push({
      id: 'concentration',
      tone: 'warning',
      icon: '🎯',
      title: `Over-concentrated in ${big.name.split('(')[0].trim()}`,
      detail: `${((big.current / x.investableTotal) * 100).toFixed(0)}% of your portfolio sits in a single holding. A diversified core reduces the chance one bad bet derails your goals.`,
      spoken: `A large chunk of your money is in one holding. Concentrating like that cuts both ways — let's diversify a little.`,
    })
  }

  // crypto exposure
  const crypto = x.byClass.get('crypto') ?? 0
  if (crypto / x.investableTotal > 0.08) {
    out.push({
      id: 'crypto',
      tone: 'info',
      icon: '⚡',
      title: `${((crypto / x.investableTotal) * 100).toFixed(0)}% in crypto — high volatility`,
      detail: `Crypto is fine as a satellite bet but capping it near 5% of your portfolio keeps a bad drawdown from hurting your core plan.`,
      spoken: `Your crypto exposure is on the higher side. It's fine to keep a small satellite, but I'd cap it.`,
    })
  }

  // dining/discretionary
  const dining = x.categorySpend.find((c) => c.category === 'Food & Dining')
  if (dining && dining.amount > 20000) {
    out.push({
      id: 'dining',
      tone: 'info',
      icon: '🍽️',
      title: `${inr(dining.amount, { compact: true })}/mo on food & dining`,
      detail: `That's ${dining.pct.toFixed(0)}% of your spending across ~${dining.txns} orders a month. Redirecting even 20% into your SIP adds up to ${inr(dining.amount * 0.2 * 12, { compact: true })}/year invested.`,
      spoken: `You spend about ${compactINR(dining.amount)} a month on eating out. Trimming just a fifth of that could meaningfully boost your investing.`,
    })
  }

  // good savings discipline
  if (x.savingsRatePct >= 30) {
    out.push({
      id: 'good-savings',
      tone: 'positive',
      icon: '✅',
      title: `Strong ${x.savingsRatePct.toFixed(0)}% savings rate`,
      detail: `You save well above the ~20% benchmark. The opportunity now is optimising where that money goes, not how much you save.`,
      spoken: `Your savings discipline is excellent at ${x.savingsRatePct.toFixed(0)} percent. Now let's make each rupee work harder.`,
    })
  }

  // too conservative
  if (x.riskAppetite === 'Conservative' && x.c.profile.age < 58 && x.equityish < 0.25) {
    out.push({
      id: 'too-safe',
      tone: 'warning',
      icon: '🐢',
      title: `Portfolio may be too conservative`,
      detail: `Only ${(x.equityish * 100).toFixed(0)}% is in growth assets. With your horizon, a modest tilt toward equity could lift long-term returns without reckless risk.`,
      spoken: `Your money is playing it very safe. With your time horizon we can afford a bit more growth to beat inflation.`,
    })
  }

  // high-interest debt
  const cc = x.c.liabilities.find((l) => l.rate > 20)
  if (cc) {
    out.push({
      id: 'costly-debt',
      tone: 'critical',
      icon: '🔥',
      title: `${inr(cc.outstanding, { compact: true })} on ${cc.rate}% debt`,
      detail: `${cc.name} costs you ${cc.rate}% a year — more than any investment reliably earns. Clearing this is a guaranteed, tax-free "return".`,
      spoken: `You're carrying costly debt at ${cc.rate} percent. Paying that off is the best guaranteed return available — let's prioritise it.`,
    })
  }

  const order = { critical: 0, warning: 1, positive: 2, info: 3 }
  return out.sort((a, b) => order[a.tone] - order[b.tone]).slice(0, 6)
}

// ── Recommendations (actions) ────────────────────────────────────────────────
function buildRecommendations(x: Ctx): Recommendation[] {
  const out: Recommendation[] = []
  const idealBuffer = x.monthlyExpense * 6

  const cc = x.c.liabilities.find((l) => l.rate > 20)
  if (cc) {
    out.push({
      id: 'r-debt',
      priority: 'high',
      category: 'Debt',
      title: `Clear ${cc.name} first`,
      rationale: `At ${cc.rate}% interest, this debt compounds against you faster than markets grow for you.`,
      impact: `Saves ~${inr((cc.outstanding * cc.rate) / 100, { compact: true })}/yr in interest`,
      suitability: 'Suitable for all risk profiles — debt payoff is risk-free.',
      action: `Redirect idle cash to close the ${inr(cc.outstanding, { compact: true })} balance this quarter.`,
      spoken: `First, let's clear that high-interest debt — it's the highest-return move you can make.`,
    })
  }

  if (x.emergencyFundMonths < 6) {
    const gap = Math.max(0, idealBuffer - x.liquidCash)
    out.push({
      id: 'r-emergency',
      priority: x.emergencyFundMonths < 3 ? 'high' : 'medium',
      category: 'Protection',
      title: `Build a 6-month emergency fund`,
      rationale: `A liquid buffer means you never sell investments at a loss during an emergency.`,
      impact: gap > 0 ? `Target ${inr(gap, { compact: true })} more in a liquid fund` : `Move buffer to a liquid fund`,
      suitability: 'Foundational — keep in a liquid / overnight fund, not equity.',
      action: `Park in an IDBI Liquid Fund earning ~6.5% with instant redemption.`,
      spoken: `Next, we secure a six-month emergency fund so market dips never force your hand.`,
    })
  } else {
    // idle cash deployment
    const idle = x.liquidCash - idealBuffer
    if (idle > 200000) {
      out.push({
        id: 'r-deploy',
        priority: 'high',
        category: 'Growth',
        title: `Deploy ${inr(idle, { compact: true })} of idle cash`,
        rationale: `Beyond your buffer, cash loses value to inflation every month it stays uninvested.`,
        impact: `~${inr(idle * 0.11, { compact: true })}/yr potential at 11% vs ~3% in savings`,
        suitability: `Matched to your ${x.riskAppetite} profile via a staggered STP.`,
        action: `Start a 6-month STP into a hybrid + index fund blend.`,
        spoken: `We have surplus cash to deploy. A staggered transfer into the market puts it to work without timing risk.`,
      })
    }
  }

  // rebalance concentration
  const big = x.c.holdings.find((h) => h.current / x.investableTotal > 0.18)
  if (big) {
    out.push({
      id: 'r-rebalance',
      priority: 'medium',
      category: 'Diversification',
      title: `Trim & diversify ${big.name.split('(')[0].trim()}`,
      rationale: `Single-name risk is uncompensated — you can keep the upside with far less downside.`,
      impact: `Cuts portfolio volatility notably`,
      suitability: `Rebalance toward a diversified core suited to ${x.riskAppetite}.`,
      action: `Book partial profits and redeploy into a flexi-cap / index core.`,
      spoken: `Let's trim that concentrated position and spread it into a diversified core.`,
    })
  }

  // conservative -> add growth
  if (x.riskAppetite === 'Conservative' && x.c.profile.age < 58 && x.equityish < 0.3) {
    out.push({
      id: 'r-growth',
      priority: 'medium',
      category: 'Growth',
      title: `Add a measured equity tilt`,
      rationale: `Your horizon can absorb short-term swings in exchange for higher long-term growth.`,
      impact: `Could lift long-run returns by 2–4%/yr`,
      suitability: `Start conservative: a balanced-advantage fund suits your ${x.riskAppetite} comfort.`,
      action: `Begin a ${inr(Math.round(x.monthlyIncome * 0.1), { compact: true })}/mo SIP into a balanced advantage fund.`,
      spoken: `To beat inflation, let's add a measured, comfortable tilt toward growth assets.`,
    })
  }

  // tax saving (generic, everyone under 60 with income)
  if (x.c.profile.age < 60) {
    out.push({
      id: 'r-tax',
      priority: 'low',
      category: 'Tax',
      title: `Optimise ₹1.5L under 80C + NPS`,
      rationale: `Tax saved is a guaranteed return, and ELSS/NPS also compound for your goals.`,
      impact: `Up to ${inr(46800, { compact: true })}/yr in tax saved`,
      suitability: `ELSS suits growth seekers; PPF/NPS for stability.`,
      action: `Route part of your SIP through an ELSS fund before March.`,
      spoken: `Finally, we make your investments tax-efficient — saving tax is a guaranteed return.`,
    })
  }

  // goal top-up (if any goal underfunded)
  const behindGoal = x.c.goals.find((g) => g.saved / g.target < 0.25 && g.targetYear - 2026 <= 6)
  if (behindGoal) {
    out.push({
      id: 'r-goal',
      priority: 'medium',
      category: 'Goals',
      title: `Accelerate "${behindGoal.name}"`,
      rationale: `At the current pace this goal falls short of its ${behindGoal.targetYear} deadline.`,
      impact: `Closes the projected gap`,
      suitability: `Use a goal-tagged SIP matched to the time horizon.`,
      action: `Increase contribution or extend the timeline slightly.`,
      spoken: `One of your goals is running behind — let's give it a small boost to stay on track.`,
    })
  }

  const order = { high: 0, medium: 1, low: 2 }
  return out.sort((a, b) => order[a.priority] - order[b.priority]).slice(0, 6)
}

// ── Financial health score ───────────────────────────────────────────────────
function buildHealth(x: Ctx): HealthScore {
  const savings = clamp((x.savingsRatePct / 30) * 100, 0, 100)
  const emergency = clamp((x.emergencyFundMonths / 6) * 100, 0, 100)

  // diversification: more asset classes + no single class dominating (ex-cash)
  const invClasses = x.allocation.filter((a) => a.assetClass !== 'cash')
  const maxShare = invClasses.length ? Math.max(...invClasses.map((a) => a.value)) / (x.totalCurrent || 1) : 1
  const diversification = clamp(invClasses.length * 18 - Math.max(0, maxShare * 100 - 40), 0, 100)

  // debt: debt-to-annual-income + penalty for costly debt
  const annualIncome = x.monthlyIncome * 12
  const totalDebt = x.c.liabilities.reduce((s, l) => s + l.outstanding, 0)
  const costly = x.c.liabilities.some((l) => l.rate > 20)
  let debt = clamp(100 - (totalDebt / annualIncome) * 22, 0, 100)
  if (costly) debt = Math.min(debt, 55)

  // goal progress: average funding ratio (capped)
  const goalScore = x.c.goals.length
    ? clamp(
        (x.c.goals.reduce((s, g) => s + clamp(g.saved / g.target, 0, 1), 0) / x.c.goals.length) * 140,
        0,
        100,
      )
    : 50

  const pillars = [
    { label: 'Savings Rate', score: Math.round(savings), weight: 0.25 },
    { label: 'Diversification', score: Math.round(diversification), weight: 0.25 },
    { label: 'Emergency Buffer', score: Math.round(emergency), weight: 0.2 },
    { label: 'Debt Health', score: Math.round(debt), weight: 0.15 },
    { label: 'Goal Progress', score: Math.round(goalScore), weight: 0.15 },
  ]
  const score = Math.round(pillars.reduce((s, p) => s + p.score * p.weight, 0))
  const band: HealthScore['band'] =
    score >= 80 ? 'Excellent' : score >= 65 ? 'Good' : score >= 45 ? 'Fair' : 'Needs Attention'
  return { score, band, pillars }
}
