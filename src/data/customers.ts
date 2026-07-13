import type { Customer, Transaction, SpendCategory } from '../types'

// ── Deterministic seeded RNG so numbers are stable across renders ────────────
function mulberry32(seed: number) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const MONTHS = 6
const now = new Date('2026-07-13')

interface Recurring {
  merchant: string
  category: SpendCategory
  amount: number
  day: number
  direction?: 'debit' | 'credit'
}
interface Discretionary {
  merchant: string
  category: SpendCategory
  min: number
  max: number
  perMonth: number // avg count/month
}

function genTransactions(
  seed: number,
  recurring: Recurring[],
  discretionary: Discretionary[],
): Transaction[] {
  const rand = mulberry32(seed)
  const txns: Transaction[] = []
  let idc = 0
  for (let m = MONTHS - 1; m >= 0; m--) {
    const base = new Date(now.getFullYear(), now.getMonth() - m, 1)
    // recurring
    for (const r of recurring) {
      const d = new Date(base.getFullYear(), base.getMonth(), r.day)
      if (d > now) continue
      txns.push({
        id: `t${seed}-${idc++}`,
        date: d.toISOString(),
        merchant: r.merchant,
        category: r.category,
        amount: Math.round(r.amount * (0.98 + rand() * 0.04)),
        direction: r.direction ?? 'debit',
      })
    }
    // discretionary
    for (const dsc of discretionary) {
      const count = Math.max(0, Math.round(dsc.perMonth + (rand() - 0.5) * 2))
      for (let i = 0; i < count; i++) {
        const day = 1 + Math.floor(rand() * 27)
        const d = new Date(base.getFullYear(), base.getMonth(), day)
        if (d > now) continue
        txns.push({
          id: `t${seed}-${idc++}`,
          date: d.toISOString(),
          merchant: dsc.merchant,
          category: dsc.category,
          amount: Math.round(dsc.min + rand() * (dsc.max - dsc.min)),
          direction: 'debit',
        })
      }
    }
  }
  return txns.sort((a, b) => +new Date(b.date) - +new Date(a.date))
}

// ── Persona 1: Aarav — young high-earner, undisciplined, concentrated ────────
const aarav: Customer = {
  profile: {
    id: 'aarav',
    name: 'Aarav Mehta',
    age: 28,
    city: 'Bengaluru',
    occupation: 'Senior Software Engineer',
    monthlyIncome: 145000,
    dependents: 0,
    tagline: 'High earner, high spender — money sits idle',
    avatarSeed: 'aarav',
    savingsBalance: 720000,
  },
  holdings: [
    { id: 'h1', name: 'Zomato Ltd (direct equity)', assetClass: 'equity', invested: 180000, current: 224000, returnsPct: 24.4 },
    { id: 'h2', name: 'Tata Motors (direct equity)', assetClass: 'equity', invested: 120000, current: 138000, returnsPct: 15.0 },
    { id: 'h3', name: 'Parag Parikh Flexi Cap', assetClass: 'mutual_fund', invested: 90000, current: 104000, returnsPct: 15.6 },
    { id: 'h4', name: 'Bitcoin / Ether (WazirX)', assetClass: 'crypto', invested: 150000, current: 121000, returnsPct: -19.3 },
    { id: 'h5', name: 'Digital Gold', assetClass: 'gold', invested: 30000, current: 34500, returnsPct: 15.0 },
  ],
  goals: [
    { id: 'g1', name: 'Emergency Fund', icon: '🛟', target: 870000, saved: 120000, targetYear: 2027, monthlyContribution: 0 },
    { id: 'g2', name: 'Europe Trip', icon: '✈️', target: 400000, saved: 90000, targetYear: 2027, monthlyContribution: 8000 },
    { id: 'g3', name: 'Home Down-payment', icon: '🏡', target: 3000000, saved: 250000, targetYear: 2031, monthlyContribution: 15000 },
  ],
  liabilities: [
    { id: 'l1', name: 'Credit Card (revolving)', outstanding: 68000, emi: 6000, rate: 42 },
  ],
  transactions: genTransactions(
    101,
    [
      { merchant: 'Acme Corp Salary', category: 'Other', amount: 145000, day: 1, direction: 'credit' },
      { merchant: 'Prestige Apartments Rent', category: 'Rent', amount: 42000, day: 3 },
      { merchant: 'Parag Parikh SIP', category: 'Investments', amount: 15000, day: 5 },
      { merchant: 'Bank Broadband + Electricity', category: 'Bills & Utilities', amount: 5200, day: 8 },
      { merchant: 'iPhone EMI (Bajaj)', category: 'Shopping', amount: 9500, day: 10 },
    ],
    [
      { merchant: 'Swiggy / Zomato', category: 'Food & Dining', min: 380, max: 1400, perMonth: 22 },
      { merchant: 'Amazon / Myntra', category: 'Shopping', min: 900, max: 8500, perMonth: 6 },
      { merchant: 'Uber / Ola', category: 'Transport', min: 180, max: 900, perMonth: 14 },
      { merchant: 'Netflix/Spotify/OTT', category: 'Entertainment', min: 199, max: 799, perMonth: 5 },
      { merchant: 'Starbucks / Third Wave', category: 'Food & Dining', min: 320, max: 780, perMonth: 8 },
      { merchant: 'BookMyShow', category: 'Entertainment', min: 500, max: 2400, perMonth: 2 },
    ],
  ),
}

// ── Persona 2: Priya — mid-career, disciplined, goal-oriented, gold-heavy ────
const priya: Customer = {
  profile: {
    id: 'priya',
    name: 'Priya Sharma',
    age: 38,
    city: 'Pune',
    occupation: 'Marketing Manager',
    monthlyIncome: 112000,
    dependents: 2,
    tagline: 'Disciplined saver, under-invested in equity for long goals',
    avatarSeed: 'priya',
    savingsBalance: 240000,
    propertyValue: 8000000,
  },
  holdings: [
    { id: 'h1', name: 'HDFC Balanced Advantage', assetClass: 'mutual_fund', invested: 420000, current: 512000, returnsPct: 21.9 },
    { id: 'h2', name: 'UTI Nifty 50 Index', assetClass: 'mutual_fund', invested: 300000, current: 366000, returnsPct: 22.0 },
    { id: 'h3', name: 'Sovereign Gold Bonds', assetClass: 'gold', invested: 380000, current: 445000, returnsPct: 17.1 },
    { id: 'h4', name: 'PPF Account', assetClass: 'ppf', invested: 520000, current: 560000, returnsPct: 7.1 },
    { id: 'h5', name: 'Bank Fixed Deposit', assetClass: 'fd', invested: 300000, current: 318000, returnsPct: 6.5 },
  ],
  goals: [
    { id: 'g1', name: "Children's Education", icon: '🎓', target: 5000000, saved: 780000, targetYear: 2034, monthlyContribution: 22000 },
    { id: 'g2', name: 'Retirement Corpus', icon: '🌴', target: 40000000, saved: 1900000, targetYear: 2048, monthlyContribution: 18000 },
    { id: 'g3', name: 'Emergency Fund', icon: '🛟', target: 540000, saved: 480000, targetYear: 2026, monthlyContribution: 5000 },
  ],
  liabilities: [
    { id: 'l1', name: 'Home Loan (HDFC)', outstanding: 4200000, emi: 38000, rate: 8.6 },
  ],
  transactions: genTransactions(
    202,
    [
      { merchant: 'BrandWorks Salary', category: 'Other', amount: 112000, day: 1, direction: 'credit' },
      { merchant: 'Home Loan EMI', category: 'Bills & Utilities', amount: 34000, day: 5 },
      { merchant: 'HDFC BAF SIP', category: 'Investments', amount: 20000, day: 6 },
      { merchant: 'UTI Nifty SIP', category: 'Investments', amount: 12000, day: 6 },
      { merchant: "Kids' School Fees", category: 'Education', amount: 12000, day: 10 },
      { merchant: 'Electricity + Gas + Water', category: 'Bills & Utilities', amount: 4200, day: 12 },
    ],
    [
      { merchant: 'BigBasket / DMart', category: 'Shopping', min: 1800, max: 4200, perMonth: 4 },
      { merchant: 'Swiggy Instamart', category: 'Food & Dining', min: 400, max: 1000, perMonth: 5 },
      { merchant: 'Apollo Pharmacy', category: 'Health', min: 300, max: 1500, perMonth: 2 },
      { merchant: 'Ola / Auto', category: 'Transport', min: 120, max: 500, perMonth: 8 },
      { merchant: 'Family Dining', category: 'Food & Dining', min: 900, max: 2600, perMonth: 2 },
    ],
  ),
}

// ── Persona 3: Rajesh — pre-retirement, too conservative, FD-heavy ───────────
const rajesh: Customer = {
  profile: {
    id: 'rajesh',
    name: 'Rajesh Iyer',
    age: 54,
    city: 'Chennai',
    occupation: 'Small Business Owner',
    monthlyIncome: 205000,
    dependents: 3,
    tagline: 'Wealthy but over-safe — retirement income not optimised',
    avatarSeed: 'rajesh',
    savingsBalance: 1350000,
    propertyValue: 15000000,
  },
  holdings: [
    { id: 'h1', name: 'Bank Fixed Deposits', assetClass: 'fd', invested: 4500000, current: 4770000, returnsPct: 6.0 },
    { id: 'h2', name: 'Sovereign Gold Bonds', assetClass: 'gold', invested: 900000, current: 1080000, returnsPct: 20.0 },
    { id: 'h3', name: 'ICICI Pru Bluechip', assetClass: 'mutual_fund', invested: 700000, current: 812000, returnsPct: 16.0 },
    { id: 'h4', name: 'PPF Account', assetClass: 'ppf', invested: 1500000, current: 1620000, returnsPct: 8.0 },
    { id: 'h5', name: 'Reliance / ITC (equity)', assetClass: 'equity', invested: 350000, current: 402000, returnsPct: 14.9 },
  ],
  goals: [
    { id: 'g1', name: 'Retirement Income', icon: '🏖️', target: 60000000, saved: 8684000, targetYear: 2032, monthlyContribution: 40000 },
    { id: 'g2', name: "Daughter's Wedding", icon: '💍', target: 3000000, saved: 900000, targetYear: 2029, monthlyContribution: 25000 },
    { id: 'g3', name: 'Medical Buffer', icon: '🏥', target: 2000000, saved: 600000, targetYear: 2028, monthlyContribution: 10000 },
  ],
  liabilities: [],
  transactions: genTransactions(
    303,
    [
      { merchant: 'Iyer Enterprises Drawings', category: 'Other', amount: 205000, day: 2, direction: 'credit' },
      { merchant: 'ICICI Pru SIP', category: 'Investments', amount: 25000, day: 5 },
      { merchant: 'LIC + Health Premium', category: 'Health', amount: 18500, day: 7 },
      { merchant: 'Household + Utilities', category: 'Bills & Utilities', amount: 12000, day: 9 },
      { merchant: 'Apollo Health Checkup', category: 'Health', amount: 6000, day: 15 },
    ],
    [
      { merchant: 'Grocery + Provisions', category: 'Shopping', min: 3000, max: 9000, perMonth: 6 },
      { merchant: 'Temple / Donations', category: 'Other', min: 1000, max: 5000, perMonth: 3 },
      { merchant: 'Dining Out', category: 'Food & Dining', min: 1200, max: 4000, perMonth: 4 },
      { merchant: 'Fuel / Car', category: 'Transport', min: 2000, max: 4500, perMonth: 5 },
      { merchant: 'Pharmacy', category: 'Health', min: 500, max: 3000, perMonth: 4 },
    ],
  ),
}

export const CUSTOMERS: Customer[] = [aarav, priya, rajesh]

export function getCustomer(id: string): Customer {
  return CUSTOMERS.find((c) => c.profile.id === id) ?? CUSTOMERS[0]
}
