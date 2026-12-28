import type {
  AvatarProfile,
  GoalCategoryDefinition,
  GoalProfile,
  PostmanNewsItem,
  ScenarioDefinition,
} from './types';

export const GOAL_CATEGORIES: GoalCategoryDefinition[] = [
  {
    id: 'two_wheeler',
    label: 'Two-Wheeler',
    exampleGoal: 'Buy a Bike',
    baseInflation: 0.05,
    bandLow: 0.04,
    bandHigh: 0.1,
    spikeInflation: 0.1,
    spikeLabel: '10% Bike Price Hike',
    note: 'OEM refreshes, insurance & BS6/EV pricing average 4%–10% YoY in India.',
    accentHex: '#00D09C',
  },
  {
    id: 'electronics',
    label: 'Electronics',
    exampleGoal: 'Upgrade Laptop',
    baseInflation: 0.04,
    bandLow: 0.03,
    bandHigh: 0.08,
    spikeInflation: 0.08,
    spikeLabel: '8% Import / FX Spike',
    note: 'USD/INR moves and chip cycles lift premium devices 3%–8% YoY.',
    accentHex: '#38BDF8',
  },
  {
    id: 'foreign_trip',
    label: 'Foreign Trip',
    exampleGoal: 'International Trip',
    baseInflation: 0.065,
    bandLow: 0.05,
    bandHigh: 0.11,
    spikeInflation: 0.11,
    spikeLabel: '11% Airfare & Visa Jump',
    note: 'Flight fuel surcharges + FX shifts push travel inflation higher.',
    accentHex: '#A855F7',
  },
  {
    id: 'higher_studies',
    label: 'Higher Studies',
    exampleGoal: 'Masters / Upskill Fund',
    baseInflation: 0.085,
    bandLow: 0.07,
    bandHigh: 0.12,
    spikeInflation: 0.12,
    spikeLabel: '12% Tuition Hike',
    note: 'Indian & global tuition fees typically outpace headline CPI at 7%–12%.',
    accentHex: '#F59E0B',
  },
  {
    id: 'wedding',
    label: 'Wedding',
    exampleGoal: 'Wedding Fund',
    baseInflation: 0.075,
    bandLow: 0.06,
    bandHigh: 0.11,
    spikeInflation: 0.11,
    spikeLabel: '11% Venue & Gold Surge',
    note: 'Hospitality, catering & jewellery inflation clusters around 6%–11%.',
    accentHex: '#FB7185',
  },
];

export const AARAV_PERSONA: GoalProfile = {
  id: 'aarav-indore',
  personaName: 'Aarav',
  age: 23,
  role: 'Sales Executive',
  city: 'Indore',
  monthlyIncome: 35000,
  goalName: 'Buy a Bike',
  categoryId: 'two_wheeler',
  currentCost: 120000,
  timelineMonths: 24,
  inflationRate: 0.05,
  initialSavings: 40000,
  monthlySip: 3000,
  hasEmergencyFund: true,
  riskCapacity: 'moderate',
  assumptions: {
    savingsAnnual: 0.03,
    debtAnnual: 0.07,
    equityAnnual: 0.12,
  },
};

export const QUICK_GOAL_PRESETS: Array<{
  id: string;
  label: string;
  prompt: string;
  profile: GoalProfile;
}> = [
  {
    id: 'aarav-bike',
    label: 'Aarav • Bike (Indore)',
    prompt: 'I want to buy a bike worth 1.2L in 2 years, I have 40k saved and can invest 3k per month',
    profile: AARAV_PERSONA,
  },
  {
    id: 'ananya-laptop',
    label: 'Ananya • MacBook (Pune)',
    prompt: 'Need a laptop for 95k in 12 months, saved 25k, monthly SIP 5500',
    profile: {
      ...AARAV_PERSONA,
      id: 'ananya-pune',
      personaName: 'Ananya',
      age: 24,
      role: 'UI Designer',
      city: 'Pune',
      monthlyIncome: 48000,
      goalName: 'Upgrade Laptop',
      categoryId: 'electronics',
      currentCost: 95000,
      timelineMonths: 12,
      inflationRate: 0.04,
      initialSavings: 25000,
      monthlySip: 5500,
      riskCapacity: 'conservative',
    },
  },
  {
    id: 'rohan-trip',
    label: 'Rohan • Europe Trip (Bengaluru)',
    prompt: 'Planning a trip worth 2.4L in 30 months, I have 50k saved and can put 6k monthly',
    profile: {
      ...AARAV_PERSONA,
      id: 'rohan-blr',
      personaName: 'Rohan',
      age: 26,
      role: 'Product Analyst',
      city: 'Bengaluru',
      monthlyIncome: 72000,
      goalName: 'International Trip',
      categoryId: 'foreign_trip',
      currentCost: 240000,
      timelineMonths: 30,
      inflationRate: 0.065,
      initialSavings: 50000,
      monthlySip: 6000,
      riskCapacity: 'growth',
    },
  },
];

export const SCENARIO_DEFINITIONS: ScenarioDefinition[] = [
  {
    id: 'market_dip',
    hotkey: '1',
    month: 18,
    shortTitle: 'Market Dip',
    title: 'Market Dip (Month 18)',
    subtitle: 'Equity falls −15%',
    shockSummary: 'Nifty/Equity sleeves drop 15% at Month 18 with only 6 months left to buy the bike.',
    accentHex: '#FB7185',
    suggestedAvatar: 'yukti',
  },
  {
    id: 'market_rally',
    hotkey: '2',
    month: 12,
    shortTitle: 'Market Rally',
    title: 'Market Rally (Month 12)',
    subtitle: 'Equity rises +25%',
    shockSummary: 'Strong bull run pushes Equity sleeve up +25% at Month 12, putting the goal near target early.',
    accentHex: '#00D09C',
    suggestedAvatar: 'seril',
  },
  {
    id: 'inflation_shock',
    hotkey: '3',
    month: 12,
    shortTitle: 'Inflation Shock',
    title: 'Inflation Shock (Year 1)',
    subtitle: 'Price rises 10% vs 5%',
    shockSummary: 'Bike price jumps 10%/yr instead of 5%/yr — lifting the Month-24 target cost significantly.',
    accentHex: '#F59E0B',
    suggestedAvatar: 'seril',
  },
  {
    id: 'rate_cut',
    hotkey: '4',
    month: 6,
    shortTitle: 'RBI Rate Cut',
    title: 'RBI Rate Cut (Month 6)',
    subtitle: 'Repo −0.5% on Debt/FD',
    shockSummary: 'RBI trims repo rate by 50 bps at Month 6, lowering Debt MF yields from 7.0% to 6.5% p.a.',
    accentHex: '#38BDF8',
    suggestedAvatar: 'yukti',
  },
  {
    id: 'income_raise',
    hotkey: '5',
    month: 12,
    shortTitle: 'Salary +20%',
    title: 'Income Raise (Month 12)',
    subtitle: '+20% SIP capacity',
    shockSummary: 'Appraisal boost raises monthly SIP capacity by +20% starting Month 13.',
    accentHex: '#A855F7',
    suggestedAvatar: 'shreya',
  },
  {
    id: 'job_loss',
    hotkey: '6',
    month: 12,
    shortTitle: 'Job Gap (2m)',
    title: 'Income Pause (Month 12)',
    subtitle: '2-month SIP pause',
    shockSummary: 'Temporary 2-month job transition pauses SIP contributions for Months 13 and 14.',
    accentHex: '#F97316',
    suggestedAvatar: 'yukti',
  },
];

export const AVATAR_CONSULTANTS: AvatarProfile[] = [
  {
    id: 'seril',
    name: 'Seril',
    title: 'Quant & Glide-Path Strategist',
    specialty: 'Compounding math, profit-locking & inflation adjustments',
    imageSrc: '/avatars/Seril.avif',
    accentHex: '#A855F7',
    ringGradient: 'from-violet-500 via-purple-400 to-sky-400',
    greeting: {
      en: "Hi, I'm Seril! I turn deterministic math into clear delivery-date moves so you protect your goal with calm precision.",
      hinglish: 'Hi, main Seril hoon! Main rule engine ke exact numbers ko simple delivery-date steps mein tod kar samjhata hoon.',
    },
    quickPrompts: [
      'How can I pull my delivery date earlier?',
      'Why is Debt safer than 100% Equity here?',
      'Should I rebalance on a +25% rally?',
    ],
  },
  {
    id: 'yukti',
    name: 'Yukti',
    title: 'Anti-Panic & Behavior Coach',
    specialty: 'WhatsApp forward fact-checks, dip calm & "Hold Steady" trust',
    imageSrc: '/avatars/Yukti.avif',
    accentHex: '#00D09C',
    ringGradient: 'from-emerald-400 via-teal-400 to-violet-500',
    greeting: {
      en: "Hey! I'm Yukti. Seen a scary reel or WhatsApp forward? Bring it here — sometimes doing nothing is the smartest move.",
      hinglish: 'Namaste! Main Yukti hoon. Koi darawana WhatsApp forward ya reel aaya hai? Yahan check karo — kabhi-kabhi Hold Steady best decision hota hai.',
    },
    quickPrompts: [
      'Why is doing nothing smart during a dip?',
      'Should I move bike money into an FD right now?',
      'How do I build my Behavior Score?',
    ],
  },
  {
    id: 'shreya',
    name: 'Shreya',
    title: 'Hinglish Growth & Earnings Buddy',
    specialty: 'Extra earning ideas, SIP step-ups & Tier-2/3 goal planning',
    imageSrc: '/avatars/Shreya.avif',
    accentHex: '#F59E0B',
    ringGradient: 'from-amber-400 via-pink-500 to-violet-500',
    greeting: {
      en: "Hey friend! I'm Shreya. Want practical ways to boost earnings, route a salary raise, or speak your goal in Hinglish? Let's chat!",
      hinglish: 'Hey dost! Main Shreya hoon. Salary raise, micro-SIP step-up, ya side income se goal jaldi kaise hit karein — bolo, milkar plan banate hain!',
    },
    quickPrompts: [
      'How can I earn or save ₹500 extra each month?',
      'What should I do after a 20% salary raise?',
      'Explain my bike goal in simple Hinglish',
    ],
  },
];

export const POSTMAN_DISPATCHES: PostmanNewsItem[] = [
  {
    id: 'msg-admin-welcome',
    tag: 'ADMIN UPDATE',
    title: 'Groww GoalAI Dispatch: 3D Avatar Desk & X-Ray Audit Live',
    summary: 'Important product notice to all users & competition judges.',
    body: 'Welcome to the latest GoalAI release! Consult Seril, Yukti, and Shreya inside the 3D avatar dialogue box, fact-check viral WhatsApp forwards against your exact goal date, and toggle Judge X-Ray Mode (key X) to inspect deterministic math rules, AI reasoning, and hard SEBI guardrails live.',
    source: 'Groww GoalAI Product Admin • Broadcast',
    timestamp: 'Just now',
    recommendedAvatar: 'seril',
    isBreaking: true,
  },
  {
    id: 'msg-bike-inflation',
    tag: 'MACRO ALERT',
    title: 'Two-Wheeler On-Road Prices Up ~9–10% YoY in Select Cities',
    summary: 'Category inflation alert impacting 24-month bike targets.',
    body: 'Industry price trackers indicate refreshed commuter and 150cc bikes saw higher on-road pricing due to insurance and input costs. Instead of taking risky equity bets, our engine calculates the exact micro-SIP adjustment needed to keep your delivery date intact.',
    source: 'SIAM / Auto Industry Price Tracker (Simulated Feed)',
    timestamp: '18 mins ago',
    linkedScenarioId: 'inflation_shock',
    recommendedAvatar: 'seril',
    isBreaking: true,
  },
  {
    id: 'msg-rbi-policy',
    tag: 'MACRO ALERT',
    title: 'RBI Repo Rate Watch: 50 bps Cut Impact on Debt MF & FDs',
    summary: 'What a lower repo rate means for short-duration goals.',
    body: 'A 0.5% repo cut trims FD and Debt MF expectations slightly (7.0% → 6.5% p.a.). For short-term goals under 24 months, chasing equity solely to recover 0.5% adds drawdown risk — GoalAI advises holding steady with a small optional SIP cushion.',
    source: 'RBI Monetary Policy Bulletin (Demo Scenario)',
    timestamp: '2 hrs ago',
    linkedScenarioId: 'rate_cut',
    recommendedAvatar: 'yukti',
  },
  {
    id: 'msg-panic-shield',
    tag: 'BEHAVIOR TIP',
    title: 'Viral Reel Alert: "Move Everything to Small-Caps or FD!"',
    summary: 'Do not let WhatsApp forwards hijack a 24-month bike goal.',
    body: 'Short-term goals (6–36 months) behave very differently from 10-year retirement SIPs. Moving 100% to 3% savings/FD locks in a shortfall, while going 100% small-cap risks a severe dip right before purchase. Test any viral tip in our Anti-Panic Fact-Checker first!',
    source: 'GoalAI Behavioral Research Desk',
    timestamp: 'Today • 10:15 AM',
    linkedScenarioId: 'market_dip',
    recommendedAvatar: 'yukti',
  },
  {
    id: 'msg-sebi-notice',
    tag: 'SEBI NOTICE',
    title: 'Educational Asset-Class Guidance & Zero Auto-Execution',
    summary: 'Compliance reminder for all Groww GoalAI users.',
    body: 'Groww GoalAI operates strictly at the asset-class level (Savings / Debt / Equity) without recommending individual stocks, F&O, crypto, or specific mutual fund schemes. No rebalancing or SIP change is ever applied without your explicit consent click.',
    source: 'GoalAI Compliance & Guardrails',
    timestamp: 'Pinned Notice',
    recommendedAvatar: 'shreya',
  },
];

export const FORMAT_INR = (value: number): string => {
  const rounded = Math.round(value);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rounded);
};

export const FORMAT_COMPACT_INR = (value: number): string => {
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}k`;
  return `${sign}₹${Math.round(abs)}`;
};
