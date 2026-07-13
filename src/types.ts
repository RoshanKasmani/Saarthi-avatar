// ── Core domain types for Saarthi ────────────────────────────────────────────

export type AssetClass = 'equity' | 'mutual_fund' | 'fd' | 'gold' | 'ppf' | 'cash' | 'crypto'

export type SpendCategory =
  | 'Food & Dining'
  | 'Shopping'
  | 'Bills & Utilities'
  | 'Transport'
  | 'Entertainment'
  | 'Health'
  | 'Rent'
  | 'Investments'
  | 'Travel'
  | 'Education'
  | 'Other'

export type RiskAppetite = 'Conservative' | 'Moderate' | 'Balanced' | 'Aggressive'

export interface Holding {
  id: string
  name: string
  assetClass: AssetClass
  invested: number
  current: number
  /** annualised return %, for display */
  returnsPct: number
}

export interface Transaction {
  id: string
  date: string // ISO
  merchant: string
  category: SpendCategory
  amount: number // positive number
  direction: 'debit' | 'credit'
}

export interface Goal {
  id: string
  name: string
  icon: string
  target: number
  saved: number
  targetYear: number
  monthlyContribution: number
}

export interface Liability {
  id: string
  name: string
  outstanding: number
  emi: number
  rate: number
}

export interface CustomerProfile {
  id: string
  name: string
  age: number
  city: string
  occupation: string
  monthlyIncome: number
  dependents: number
  tagline: string
  avatarSeed: string
  savingsBalance: number
  /** value of self-occupied property (offsets a home loan in net worth) */
  propertyValue?: number
}

export interface Customer {
  profile: CustomerProfile
  holdings: Holding[]
  transactions: Transaction[]
  goals: Goal[]
  liabilities: Liability[]
}

// ── Derived analytics types ──────────────────────────────────────────────────

export interface AllocationSlice {
  assetClass: AssetClass
  label: string
  value: number
  pct: number
}

export interface CategorySpend {
  category: SpendCategory
  amount: number
  pct: number
  txns: number
}

export interface MonthlyFlow {
  month: string // "Feb"
  income: number
  expense: number
  invested: number
}

export type InsightTone = 'positive' | 'warning' | 'critical' | 'info'

export interface Insight {
  id: string
  tone: InsightTone
  icon: string
  title: string
  detail: string
  /** short spoken version for the avatar */
  spoken: string
}

export type RecoPriority = 'high' | 'medium' | 'low'

export interface Recommendation {
  id: string
  priority: RecoPriority
  category: string
  title: string
  rationale: string
  /** expected quantified impact */
  impact: string
  suitability: string // SEBI-suitability style note
  action: string
  spoken: string
}

export interface HealthScore {
  score: number // 0-100
  band: 'Needs Attention' | 'Fair' | 'Good' | 'Excellent'
  pillars: { label: string; score: number; weight: number }[]
}

export interface WealthSummary {
  netWorth: number
  totalInvested: number
  totalCurrent: number
  totalReturnsPct: number
  liquidCash: number
  totalLiabilities: number
  monthlyIncome: number
  monthlyExpense: number
  monthlyInvested: number
  monthlySurplus: number
  savingsRatePct: number
  riskAppetite: RiskAppetite
  allocation: AllocationSlice[]
  categorySpend: CategorySpend[]
  monthlyFlows: MonthlyFlow[]
  insights: Insight[]
  recommendations: Recommendation[]
  health: HealthScore
  emergencyFundMonths: number
}
