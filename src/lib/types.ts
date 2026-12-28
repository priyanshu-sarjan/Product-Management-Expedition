export type RiskCapacity = 'conservative' | 'moderate' | 'growth';
export type LanguageMode = 'en' | 'hinglish';
export type ActionType = 'Rebalance' | 'Top-Up Required' | 'Hold Steady / Do Nothing';
export type AvatarId = 'seril' | 'yukti' | 'shreya';

export type GoalCategoryId =
  | 'two_wheeler'
  | 'electronics'
  | 'foreign_trip'
  | 'higher_studies'
  | 'wedding';

export type ScenarioId =
  | 'market_dip'
  | 'market_rally'
  | 'inflation_shock'
  | 'rate_cut'
  | 'income_raise'
  | 'job_loss';

export interface AssetReturnAssumptions {
  savingsAnnual: number;
  debtAnnual: number;
  equityAnnual: number;
}

export interface GoalCategoryDefinition {
  id: GoalCategoryId;
  label: string;
  exampleGoal: string;
  baseInflation: number;
  bandLow: number;
  bandHigh: number;
  spikeInflation: number;
  spikeLabel: string;
  note: string;
  accentHex: string;
}

export interface GoalProfile {
  id: string;
  personaName: string;
  age: number;
  role: string;
  city: string;
  monthlyIncome: number;
  goalName: string;
  categoryId: GoalCategoryId;
  currentCost: number;
  timelineMonths: number;
  inflationRate: number;
  initialSavings: number;
  monthlySip: number;
  hasEmergencyFund: boolean;
  riskCapacity: RiskCapacity;
  assumptions: AssetReturnAssumptions;
}

export interface AllocationSplit {
  savings: number;
  debt: number;
  equity: number;
}

export interface CanReachBaseline {
  inflationAdjustedTarget: number;
  totalInvested: number;
  savingsOnlyCorpus: number;
  savingsOnlyDiff: number;
  debtOnlyCorpus: number;
  debtOnlyDiff: number;
  equityOnlyCorpus: number;
  equityOnlyDiff: number;
  canReachWithoutEquity: boolean;
}

export interface TimeToGoalMetrics {
  scheduledDateLabel: string;
  projectedDateLabel: string;
  daysDelta: number;
  monthsDelta: number;
  onSchedule: boolean;
  catchUpSipDelta: number;
  headline: string;
}

export interface GlidePathPoint {
  month: number;
  label: string;
  savingsPct: number;
  debtPct: number;
  equityPct: number;
  savingsValue: number;
  debtValue: number;
  equityValue: number;
  totalValue: number;
  targetPath: number;
  invested: number;
  sipThisMonth: number;
  eventTag?: string;
}

export interface EnginePlan {
  goal: GoalProfile;
  targetCost: number;
  baseline: CanReachBaseline;
  timeToGoal: TimeToGoalMetrics;
  initialSplit: AllocationSplit;
  finalSplit: AllocationSplit;
  glidePath: GlidePathPoint[];
  projectedCorpus: number;
  diffFromTarget: number;
  fundedPct: number;
  requiredSipForTarget: number;
  sipTopUpNeeded: number;
  ruleTrace: string[];
}

export interface ScenarioDefinition {
  id: ScenarioId;
  hotkey: string;
  month: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  shockSummary: string;
  accentHex: string;
  suggestedAvatar: AvatarId;
}

export interface ScenarioResult {
  definition: ScenarioDefinition;
  action: ActionType;
  before: {
    projectedCorpus: number;
    targetCost: number;
    diffFromTarget: number;
    fundedPct: number;
    splitAtEvent: AllocationSplit;
    monthlySip: number;
    glidePath: GlidePathPoint[];
    timeToGoal: TimeToGoalMetrics;
  };
  after: {
    projectedCorpus: number;
    targetCost: number;
    diffFromTarget: number;
    fundedPct: number;
    splitAtEvent: AllocationSplit;
    monthlySip: number;
    glidePath: GlidePathPoint[];
    recommendedSip: number;
    recommendedExtraMonths: number;
    shiftAmountRs: number;
    timeToGoal: TimeToGoalMetrics;
  };
  deterministicReason: string;
  rulesTriggered: string[];
}

export interface ExplanationPayload {
  headline: { en: string; hinglish: string };
  whatHappened: { en: string; hinglish: string };
  whySuggested: { en: string; hinglish: string };
  tradeOff: { en: string; hinglish: string };
  actionButtonLabel: { en: string; hinglish: string };
  sourceMeta: {
    engineLayer: string;
    aiLayer: string;
    estimatedTokens: number;
    estimatedCostInr: number;
  };
}

export interface ParsedGoalResult {
  goalName: string;
  categoryId: GoalCategoryId;
  currentCost: number;
  inflationRate: number;
  timelineMonths: number;
  initialSavings: number;
  monthlySip: number;
  riskCapacity: RiskCapacity;
  detectedTokens: string[];
  voiceSummaryHinglish: string;
  voiceSummaryEnglish: string;
  confidenceNote: string;
}

export interface TipFactCheckResult {
  claim: string;
  claimType: 'panic_fd_exit' | 'small_cap_chase' | 'stop_sip' | 'fno_crypto' | 'generic_hype';
  verdict: 'PANIC TRAP' | 'TIMELINE MISMATCH' | 'OVER-RISK WARNING' | 'SPECULATION BLOCK';
  verdictColor: 'rose' | 'amber' | 'violet';
  recommendedAvatar: AvatarId;
  currentPlanCorpus: number;
  tipPlanCorpus: number;
  corpusDiff: number;
  extraMonthsDelay: number;
  extraDaysDelay: number;
  newDeliveryDate: string;
  scheduledDeliveryDate: string;
  worstCaseDownsideCorpus: number;
  mathCounterArgument: { en: string; hinglish: string };
  sebiGuardrailNote: string;
  deterministicChecks: string[];
  aiLayerNotes: string[];
}

export interface AvatarProfile {
  id: AvatarId;
  name: string;
  title: string;
  specialty: string;
  imageSrc: string;
  accentHex: string;
  ringGradient: string;
  greeting: { en: string; hinglish: string };
  quickPrompts: string[];
}

export interface PostmanNewsItem {
  id: string;
  tag: 'ADMIN UPDATE' | 'MACRO ALERT' | 'BEHAVIOR TIP' | 'SEBI NOTICE';
  title: string;
  summary: string;
  body: string;
  source: string;
  timestamp: string;
  linkedScenarioId?: ScenarioId;
  recommendedAvatar: AvatarId;
  isBreaking?: boolean;
}

export interface SessionLogEntry {
  id: string;
  timestamp: string;
  category:
    | 'scenario'
    | 'consent'
    | 'goal'
    | 'keyboard'
    | 'system'
    | 'tip'
    | 'avatar'
    | 'postman';
  title: string;
  detail: string;
  badge: string;
}
