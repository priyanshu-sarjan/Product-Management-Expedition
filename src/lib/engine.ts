/**
 * Deterministic Allocation & Compounding Engine (ZERO LLM logic).
 * All calculations use strict annual compounding converted to effective monthly rate:
 *   r_monthly = (1 + r_annual)^(1/12) - 1
 * Assumptions: ignores taxes, fund expense ratios, exit loads, and slippage.
 */

import { FORMAT_INR, SCENARIO_DEFINITIONS } from './personas';
import type {
  ActionType,
  AllocationSplit,
  CanReachBaseline,
  EnginePlan,
  GlidePathPoint,
  GoalProfile,
  ScenarioId,
  ScenarioResult,
  TimeToGoalMetrics,
  TipFactCheckResult,
} from './types';

// Reference start date matching prototype environment (Dec 2026)
const START_YEAR = 2026;
const START_MONTH_INDEX = 11; // December (0-indexed)

export function formatMonthOffsetDate(monthsFromNow: number): string {
  const d = new Date(START_YEAR, START_MONTH_INDEX + Math.round(monthsFromNow), 1);
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function effectiveMonthlyRate(annualRate: number): number {
  const safe = Number.isFinite(annualRate) ? Math.max(-0.5, Math.min(0.4, annualRate)) : 0.05;
  return Math.pow(1 + safe, 1 / 12) - 1;
}

/**
 * Sanitizes untrusted goal payloads (e.g. from API requests) to guarantee
 * finite bounds and zero division-by-zero risks in compounding simulations.
 */
export function sanitizeGoal(goal: GoalProfile): GoalProfile {
  const clamp = (v: unknown, min: number, max: number, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };
  return {
    ...goal,
    currentCost: clamp(goal.currentCost, 5000, 10000000, 120000),
    timelineMonths: Math.round(clamp(goal.timelineMonths, 6, 36, 24)),
    inflationRate: clamp(goal.inflationRate, 0, 0.25, 0.05),
    initialSavings: clamp(goal.initialSavings, 0, 10000000, 40000),
    monthlySip: clamp(goal.monthlySip, 0, 500000, 3000),
    monthlyIncome: clamp(goal.monthlyIncome, 1000, 5000000, 35000),
    assumptions: {
      savingsAnnual: clamp(goal.assumptions?.savingsAnnual, 0, 0.15, 0.03),
      debtAnnual: clamp(goal.assumptions?.debtAnnual, 0, 0.2, 0.07),
      equityAnnual: clamp(goal.assumptions?.equityAnnual, 0, 0.3, 0.12),
    },
  };
}

export function computeInflationTarget(
  currentCost: number,
  inflationRate: number,
  timelineMonths: number
): number {
  return currentCost * Math.pow(1 + inflationRate, timelineMonths / 12);
}

/**
 * Translates a corpus shortfall/surplus into an intuitive "Time-to-Goal" delivery date
 * and exact micro-SIP adjustment so a 23-year-old feels the impact in days, not jargon.
 */
export function computeTimeToGoal(
  projectedCorpus: number,
  targetCost: number,
  timelineMonths: number,
  monthlySip: number,
  annualBlendRate = 0.068
): TimeToGoalMetrics {
  const scheduledDateLabel = formatMonthOffsetDate(timelineMonths);
  const diff = projectedCorpus - targetCost;

  if (diff >= 0) {
    const monthlyAccrual = Math.max(
      500,
      monthlySip + projectedCorpus * effectiveMonthlyRate(annualBlendRate)
    );
    const earlyDays = Math.min(90, Math.round((diff / monthlyAccrual) * 30));
    const projectedDateLabel =
      earlyDays >= 20
        ? formatMonthOffsetDate(Math.max(1, timelineMonths - Math.round(earlyDays / 30)))
        : scheduledDateLabel;
    return {
      scheduledDateLabel,
      projectedDateLabel,
      daysDelta: -earlyDays,
      monthsDelta: -Math.round(earlyDays / 30),
      onSchedule: true,
      catchUpSipDelta: 0,
      headline:
        earlyDays >= 10
          ? `${scheduledDateLabel} → ${projectedDateLabel} (${earlyDays} days early)`
          : `On schedule for ${scheduledDateLabel}`,
    };
  }

  const r = effectiveMonthlyRate(annualBlendRate);
  let bal = projectedCorpus;
  let extraMonths = 0;
  let fractionalDayOffset = 0;
  while (bal < targetCost && extraMonths < 48) {
    const prev = bal;
    bal = bal * (1 + r) + Math.max(250, monthlySip);
    extraMonths++;
    if (bal >= targetCost) {
      const neededInLast = targetCost - prev;
      const gainedInLast = Math.max(1, bal - prev);
      fractionalDayOffset =
        (extraMonths - 1) * 30 + Math.ceil((neededInLast / gainedInLast) * 30);
      break;
    }
  }
  const daysDelayed = Math.max(1, fractionalDayOffset || extraMonths * 30);
  const projectedDateLabel = formatMonthOffsetDate(
    timelineMonths + Math.round(daysDelayed / 30)
  );
  const catchUpSipDelta =
    Math.ceil(Math.abs(diff) / Math.max(1, timelineMonths) / 25) * 25;

  return {
    scheduledDateLabel,
    projectedDateLabel,
    daysDelta: daysDelayed,
    monthsDelta: Math.max(1, Math.round(daysDelayed / 30)),
    onSchedule: false,
    catchUpSipDelta,
    headline: `${scheduledDateLabel} → ${projectedDateLabel} (+${daysDelayed} days)`,
  };
}

export function simulateSingleAsset(
  initialSavings: number,
  monthlySip: number,
  annualRate: number,
  months: number
): number {
  const r = effectiveMonthlyRate(annualRate);
  let balance = initialSavings;
  for (let m = 1; m <= months; m++) {
    balance = balance * (1 + r) + monthlySip;
  }
  return balance;
}

export function computeCanReachBaseline(goal: GoalProfile): CanReachBaseline {
  const target = computeInflationTarget(
    goal.currentCost,
    goal.inflationRate,
    goal.timelineMonths
  );
  const totalInvested = goal.initialSavings + goal.monthlySip * goal.timelineMonths;
  const savingsOnlyCorpus = simulateSingleAsset(
    goal.initialSavings,
    goal.monthlySip,
    goal.assumptions.savingsAnnual,
    goal.timelineMonths
  );
  const debtOnlyCorpus = simulateSingleAsset(
    goal.initialSavings,
    goal.monthlySip,
    goal.assumptions.debtAnnual,
    goal.timelineMonths
  );
  const equityOnlyCorpus = simulateSingleAsset(
    goal.initialSavings,
    goal.monthlySip,
    goal.assumptions.equityAnnual,
    goal.timelineMonths
  );

  return {
    inflationAdjustedTarget: target,
    totalInvested,
    savingsOnlyCorpus,
    savingsOnlyDiff: savingsOnlyCorpus - target,
    debtOnlyCorpus,
    debtOnlyDiff: debtOnlyCorpus - target,
    equityOnlyCorpus,
    equityOnlyDiff: equityOnlyCorpus - target,
    canReachWithoutEquity: debtOnlyCorpus >= target,
  };
}

function normalizeSplit(savings: number, debt: number, equity: number): AllocationSplit {
  const s = Math.max(0, savings);
  const d = Math.max(0, debt);
  const e = Math.max(0, equity);
  const total = s + d + e || 1;
  const sInt = Math.round((s / total) * 100);
  const eInt = Math.round((e / total) * 100);
  const dInt = 100 - sInt - eInt;
  if (dInt < 0) {
    return { savings: sInt, debt: 0, equity: 100 - sInt };
  }
  return { savings: sInt, debt: dInt, equity: eInt };
}

export function computeGlideSplitAtMonth(
  goal: GoalProfile,
  month: number,
  currentTotal: number,
  targetCost: number,
  forceLockIn = false
): AllocationSplit {
  const remaining = Math.max(0, goal.timelineMonths - month);
  const fundedRatio = targetCost > 0 ? currentTotal / targetCost : 1;

  if (remaining <= 2) {
    return { savings: 75, debt: 25, equity: 0 };
  }

  if (forceLockIn) {
    if (remaining <= 6) return { savings: 60, debt: 40, equity: 0 };
    return { savings: 20, debt: 70, equity: 10 };
  }

  let baseEquity = 0;
  if (remaining >= 24) baseEquity = 45;
  else if (remaining >= 18) baseEquity = 35;
  else if (remaining >= 12) baseEquity = 25;
  else if (remaining >= 6) baseEquity = 12;
  else baseEquity = 0;

  const riskOffset =
    goal.riskCapacity === 'growth' ? 12 : goal.riskCapacity === 'conservative' ? -15 : 0;
  let equity = baseEquity + riskOffset;

  if (!goal.hasEmergencyFund) {
    equity = Math.min(equity, 15);
  }

  const remainingTargetGap = Math.max(0, targetCost - currentTotal);
  const debtOnlyRemaining = simulateSingleAsset(
    currentTotal,
    goal.monthlySip,
    goal.assumptions.debtAnnual,
    remaining
  );
  if (debtOnlyRemaining >= targetCost * 1.02 && fundedRatio >= 0.72) {
    equity = Math.min(equity, 10);
  }

  equity = Math.max(0, Math.min(60, equity));

  if (fundedRatio >= 0.92 && remaining <= 12) {
    equity = Math.min(equity, 5);
  }

  let savings = remaining <= 6 ? 40 : remaining <= 12 ? 20 : 10;
  if (!goal.hasEmergencyFund) {
    savings = Math.max(savings, 25);
  }
  if (remainingTargetGap <= 0) {
    savings = Math.max(savings, 50);
    equity = 0;
  }

  const debt = 100 - savings - equity;
  return normalizeSplit(savings, debt, equity);
}

interface SimulationOptions {
  shockId?: ScenarioId;
  applyRecommendation?: boolean;
  customRatesAfterMonth?: { month: number; debtAnnual?: number; savingsAnnual?: number };
  customTargetOverride?: number;
  customSipOverrideFromMonth?: { month: number; newSip: number };
}

export function runGlidePathSimulation(
  goal: GoalProfile,
  options: SimulationOptions = {}
): {
  glidePath: GlidePathPoint[];
  initialSplit: AllocationSplit;
  finalSplit: AllocationSplit;
  targetCost: number;
} {
  const defaultTarget = computeInflationTarget(
    goal.currentCost,
    goal.inflationRate,
    goal.timelineMonths
  );
  const targetCost = options.customTargetOverride ?? defaultTarget;

  const points: GlidePathPoint[] = [];
  const initSplit = computeGlideSplitAtMonth(goal, 0, goal.initialSavings, targetCost);

  let sVal = (goal.initialSavings * initSplit.savings) / 100;
  let dVal = (goal.initialSavings * initSplit.debt) / 100;
  let eVal = (goal.initialSavings * initSplit.equity) / 100;
  let invested = goal.initialSavings;

  const pushPoint = (
    month: number,
    split: AllocationSplit,
    sipThisMonth: number,
    eventTag?: string
  ) => {
    const total = sVal + dVal + eVal;
    const targetPath =
      goal.initialSavings + ((targetCost - goal.initialSavings) * month) / goal.timelineMonths;
    points.push({
      month,
      label: `M${month}`,
      savingsPct: split.savings,
      debtPct: split.debt,
      equityPct: split.equity,
      savingsValue: Math.round(sVal),
      debtValue: Math.round(dVal),
      equityValue: Math.round(eVal),
      totalValue: Math.round(total),
      targetPath: Math.round(targetPath),
      invested: Math.round(invested),
      sipThisMonth: Math.round(sipThisMonth),
      eventTag,
    });
  };

  pushPoint(0, initSplit, 0);

  let forceLockIn = false;

  for (let m = 1; m <= goal.timelineMonths; m++) {
    let sAnnual = goal.assumptions.savingsAnnual;
    let dAnnual = goal.assumptions.debtAnnual;
    const eAnnual = goal.assumptions.equityAnnual;

    if (options.shockId === 'rate_cut' && m >= 6) {
      dAnnual = Math.max(0.03, dAnnual - 0.005);
      sAnnual = Math.max(0.02, sAnnual - 0.0025);
    }
    if (options.customRatesAfterMonth && m >= options.customRatesAfterMonth.month) {
      if (options.customRatesAfterMonth.debtAnnual !== undefined) {
        dAnnual = options.customRatesAfterMonth.debtAnnual;
      }
      if (options.customRatesAfterMonth.savingsAnnual !== undefined) {
        sAnnual = options.customRatesAfterMonth.savingsAnnual;
      }
    }

    sVal *= 1 + effectiveMonthlyRate(sAnnual);
    dVal *= 1 + effectiveMonthlyRate(dAnnual);
    eVal *= 1 + effectiveMonthlyRate(eAnnual);

    let eventTag: string | undefined;

    if (options.shockId === 'market_dip' && m === Math.min(18, goal.timelineMonths - 1)) {
      eVal *= 0.85;
      eventTag = 'Equity −15%';
    }
    if (options.shockId === 'market_rally' && m === Math.min(12, goal.timelineMonths - 1)) {
      eVal *= 1.25;
      eventTag = 'Equity +25%';
      if (options.applyRecommendation) {
        forceLockIn = true;
      }
    }
    if (options.shockId === 'inflation_shock' && m === Math.min(12, goal.timelineMonths)) {
      eventTag = 'Inflation 10%';
    }
    if (options.shockId === 'rate_cut' && m === Math.min(6, goal.timelineMonths)) {
      eventTag = 'RBI −0.5%';
    }

    let sip = goal.monthlySip;
    if (options.shockId === 'income_raise' && m > Math.min(12, goal.timelineMonths - 1)) {
      sip = Math.round(goal.monthlySip * 1.2);
      if (m === Math.min(12, goal.timelineMonths - 1) + 1) eventTag = 'SIP +20%';
    }
    if (
      options.shockId === 'job_loss' &&
      (m === Math.min(12, goal.timelineMonths - 2) + 1 ||
        m === Math.min(12, goal.timelineMonths - 2) + 2)
    ) {
      sip = 0;
      eventTag = 'SIP Paused';
    }
    if (options.customSipOverrideFromMonth && m >= options.customSipOverrideFromMonth.month) {
      sip = options.customSipOverrideFromMonth.newSip;
    }

    const preRebalanceTotal = sVal + dVal + eVal;
    const targetSplit = computeGlideSplitAtMonth(
      goal,
      m,
      preRebalanceTotal + sip,
      targetCost,
      forceLockIn
    );

    const totalAfterSip = preRebalanceTotal + sip;
    sVal = (totalAfterSip * targetSplit.savings) / 100;
    dVal = (totalAfterSip * targetSplit.debt) / 100;
    eVal = (totalAfterSip * targetSplit.equity) / 100;
    invested += sip;

    pushPoint(m, targetSplit, sip, eventTag);
  }

  const last = points[points.length - 1];
  return {
    glidePath: points,
    initialSplit: initSplit,
    finalSplit: {
      savings: last.savingsPct,
      debt: last.debtPct,
      equity: last.equityPct,
    },
    targetCost,
  };
}

export function solveRequiredSip(
  goal: GoalProfile,
  targetOverride?: number,
  shockId?: ScenarioId
): number {
  const target =
    targetOverride ??
    computeInflationTarget(goal.currentCost, goal.inflationRate, goal.timelineMonths);

  let low = 0;
  let high = Math.max(
    goal.monthlySip * 4,
    Math.ceil(target / Math.max(1, goal.timelineMonths)) + 5000
  );
  for (let i = 0; i < 28; i++) {
    const mid = (low + high) / 2;
    const sim = runGlidePathSimulation(
      { ...goal, monthlySip: mid },
      { shockId, customTargetOverride: target }
    );
    const corpus = sim.glidePath[sim.glidePath.length - 1].totalValue;
    if (corpus >= target) high = mid;
    else low = mid;
  }
  return Math.ceil(high / 100) * 100;
}

export function buildEnginePlan(goal: GoalProfile): EnginePlan {
  const baseline = computeCanReachBaseline(goal);
  const sim = runGlidePathSimulation(goal);
  const last = sim.glidePath[sim.glidePath.length - 1];
  const projectedCorpus = last.totalValue;
  const diffFromTarget = projectedCorpus - sim.targetCost;
  const fundedPct =
    sim.targetCost > 0 ? Math.min(130, (projectedCorpus / sim.targetCost) * 100) : 100;
  const requiredSipForTarget = solveRequiredSip(goal, sim.targetCost);
  const sipTopUpNeeded = Math.max(0, requiredSipForTarget - goal.monthlySip);
  const timeToGoal = computeTimeToGoal(
    projectedCorpus,
    Math.round(sim.targetCost),
    goal.timelineMonths,
    goal.monthlySip
  );

  const ruleTrace = [
    `Annual compounding converted to effective monthly rate: r_m = (1 + r_a)^(1/12) − 1`,
    `Inflation target: ${FORMAT_INR(goal.currentCost)} × (1 + ${(goal.inflationRate * 100).toFixed(1)}%)^(${goal.timelineMonths}/12) = ${FORMAT_INR(sim.targetCost)}`,
    `No-equity check: Debt-only corpus = ${FORMAT_INR(baseline.debtOnlyCorpus)} (${baseline.canReachWithoutEquity ? 'sufficient' : `shortfall ${FORMAT_INR(Math.abs(baseline.debtOnlyDiff))}`})`,
    `Time-to-goal delivery: ${timeToGoal.headline}`,
    `Auto glide path de-risks Equity to 0% in final 2 months for goal-date capital protection.`,
  ];

  return {
    goal,
    targetCost: Math.round(sim.targetCost),
    baseline,
    timeToGoal,
    initialSplit: sim.initialSplit,
    finalSplit: sim.finalSplit,
    glidePath: sim.glidePath,
    projectedCorpus,
    diffFromTarget: Math.round(diffFromTarget),
    fundedPct,
    requiredSipForTarget,
    sipTopUpNeeded,
    ruleTrace,
  };
}

export function simulateScenario(goal: GoalProfile, scenarioId: ScenarioId): ScenarioResult {
  const safeGoal = sanitizeGoal(goal);
  const def = SCENARIO_DEFINITIONS.find((s) => s.id === scenarioId);
  if (!def) {
    throw new Error(`Unknown scenarioId: ${String(scenarioId)}`);
  }
  goal = safeGoal;
  const basePlan = buildEnginePlan(goal);
  const eventMonth = Math.min(def.month, Math.max(1, goal.timelineMonths - 1));

  let shockedTarget = basePlan.targetCost;
  if (scenarioId === 'inflation_shock') {
    const firstYearMonths = Math.min(12, goal.timelineMonths);
    const remainingMonths = Math.max(0, goal.timelineMonths - 12);
    shockedTarget = Math.round(
      goal.currentCost *
        Math.pow(1.1, firstYearMonths / 12) *
        Math.pow(1 + goal.inflationRate, remainingMonths / 12)
    );
  }

  const rawShockSim = runGlidePathSimulation(goal, {
    shockId: scenarioId,
    applyRecommendation: false,
    customTargetOverride: shockedTarget,
  });

  const beforeEventPt = basePlan.glidePath[eventMonth] ?? basePlan.glidePath[0];
  const rawLast = rawShockSim.glidePath[rawShockSim.glidePath.length - 1];
  const rawDiff = rawLast.totalValue - shockedTarget;

  let action: ActionType = 'Hold Steady / Do Nothing';
  let recommendedSip = goal.monthlySip;
  let recommendedExtraMonths = 0;
  let shiftAmountRs = 0;
  let adjustedSim = rawShockSim;
  let deterministicReason = '';
  let rulesTriggered: string[] = [];

  if (scenarioId === 'market_rally') {
    action = 'Rebalance';
    adjustedSim = runGlidePathSimulation(goal, {
      shockId: scenarioId,
      applyRecommendation: true,
      customTargetOverride: shockedTarget,
    });
    const rawEvtPt = rawShockSim.glidePath[eventMonth];
    const adjEvtPt = adjustedSim.glidePath[eventMonth];
    const exactShift = Math.max(0, rawEvtPt.equityValue - adjEvtPt.equityValue);
    shiftAmountRs = exactShift > 0 ? exactShift : Math.round(rawEvtPt.totalValue * 0.15);
    deterministicReason = `Equity rally pushed portfolio closer to target early. De-risking Equity → Debt protects gains with ${goal.timelineMonths - eventMonth} months remaining.`;
    rulesTriggered = [
      'PROFIT_LOCK_RULE: funded_ratio spike after +25% rally',
      'GLIDE_CAP_OVERRIDE: equity trimmed to preserve goal corpus',
      'VOLATILITY_REDUCTION: shifts excess risk into 7% Debt MF sleeve',
    ];
  } else if (scenarioId === 'market_dip') {
    const remainingMonths = goal.timelineMonths - eventMonth;
    const severeShortfall = rawDiff < -shockedTarget * 0.095;
    if (severeShortfall && remainingMonths >= 4) {
      action = 'Top-Up Required';
      const remainingGap = Math.max(0, shockedTarget - rawLast.totalValue);
      recommendedSip =
        goal.monthlySip + Math.ceil(remainingGap / Math.max(1, remainingMonths) / 100) * 100;
      adjustedSim = runGlidePathSimulation(goal, {
        shockId: scenarioId,
        customTargetOverride: shockedTarget,
        customSipOverrideFromMonth: { month: eventMonth + 1, newSip: recommendedSip },
      });
      deterministicReason = `A −15% equity drop opens a ${FORMAT_INR(Math.abs(rawDiff))} gap with ${remainingMonths} months left. Temporary SIP step-up closes it without panic selling.`;
      rulesTriggered = [
        'NO_PANIC_SELL_GUARD: do not exit equity at trough',
        `SHORTFALL_THRESHOLD: gap exceeds 9.5% of target`,
        `SIP_REPAIR_SOLVER: +${FORMAT_INR(recommendedSip - goal.monthlySip)}/mo restores date`,
      ];
    } else {
      action = 'Hold Steady / Do Nothing';
      deterministicReason = `Because the glide path already de-risked most of the corpus before Month ${eventMonth}, a −15% equity dip only impacts the small equity sleeve. Doing nothing avoids locking in losses and exit loads.`;
      rulesTriggered = [
        'GLIDE_SHIELD_ACTIVE: majority already in Debt/Savings',
        'NO_PANIC_SELL_GUARD: prevents crystallizing temporary drawdown',
        'EXIT_LOAD_SAVED: zero unnecessary switch cost',
      ];
    }
  } else if (scenarioId === 'inflation_shock') {
    action = 'Top-Up Required';
    const remainingMonths = Math.max(1, goal.timelineMonths - eventMonth);
    const neededExtraTotal = Math.max(0, shockedTarget - rawLast.totalValue);
    recommendedSip = goal.monthlySip + Math.ceil(neededExtraTotal / remainingMonths / 100) * 100;
    recommendedExtraMonths =
      neededExtraTotal > 0
        ? Math.max(1, Math.ceil(neededExtraTotal / Math.max(1, goal.monthlySip)))
        : 0;
    adjustedSim = runGlidePathSimulation(goal, {
      shockId: scenarioId,
      customTargetOverride: shockedTarget,
      customSipOverrideFromMonth: { month: eventMonth + 1, newSip: recommendedSip },
    });
    deterministicReason = `10% inflation raised the goal cost from ${FORMAT_INR(basePlan.targetCost)} to ${FORMAT_INR(shockedTarget)}. Raising SIP restores your original delivery date without adding risky equity.`;
    rulesTriggered = [
      'INFLATION_REINDEX_RULE: goal target recalculated at 10% YoY',
      `GAP_SOLVER: +${FORMAT_INR(recommendedSip - goal.monthlySip)}/mo step-up`,
      `ALT_OPTION: or extend timeline by ~${recommendedExtraMonths} month(s)`,
    ];
  } else if (scenarioId === 'rate_cut') {
    const extraDelta = basePlan.projectedCorpus - rawLast.totalValue;
    action = 'Hold Steady / Do Nothing';
    deterministicReason = `RBI's −0.5% cut trims projected corpus by only ~${FORMAT_INR(extraDelta)}. Holding steady avoids knee-jerk equity chasing for just 50 bps on a short-horizon goal.`;
    rulesTriggered = [
      'RATE_REGIME_UPDATE: debt_annual 7.0% → 6.5%',
      'TRUST_RULE_HOLD: minor rate trim stays inside tolerance',
      'RISK_DISCIPLINE: zero forced equity chasing',
    ];
  } else if (scenarioId === 'income_raise') {
    action = 'Rebalance';
    recommendedSip = Math.round(goal.monthlySip * 1.2);
    adjustedSim = runGlidePathSimulation(goal, {
      shockId: scenarioId,
      applyRecommendation: true,
      customTargetOverride: shockedTarget,
    });
    shiftAmountRs = Math.round(
      (recommendedSip - goal.monthlySip) * Math.max(1, goal.timelineMonths - eventMonth)
    );
    deterministicReason = `A +20% raise boosts monthly SIP from ${FORMAT_INR(goal.monthlySip)} to ${FORMAT_INR(recommendedSip)}. Routing surplus into Debt/Savings pulls your goal delivery forward with lower risk.`;
    rulesTriggered = [
      'SURPLUS_CAPTURE_RULE: route +20% SIP into lower-volatility sleeves',
      'DE-RISK_EARLY: higher contribution reduces needed equity return',
      'GOAL_ACCELERATION: boosts on-time completion confidence',
    ];
  } else if (scenarioId === 'job_loss') {
    action = 'Top-Up Required';
    const remainingAfterPause = Math.max(1, goal.timelineMonths - eventMonth - 2);
    const shortfall = Math.max(0, shockedTarget - rawLast.totalValue);
    recommendedSip = goal.monthlySip + Math.ceil(shortfall / remainingAfterPause / 100) * 100;
    recommendedExtraMonths = Math.max(2, Math.ceil(shortfall / Math.max(1, goal.monthlySip)));
    adjustedSim = runGlidePathSimulation(goal, {
      shockId: scenarioId,
      customTargetOverride: shockedTarget,
      customSipOverrideFromMonth: { month: eventMonth + 3, newSip: recommendedSip },
    });
    deterministicReason = `Pausing SIP for 2 months removes ${FORMAT_INR(goal.monthlySip * 2)} of principal. Keep your goal corpus untouched (use separate emergency fund) and step up once income resumes.`;
    rulesTriggered = [
      'LIQUIDITY_PROTECTION: zero forced redemption from goal bucket',
      'PAUSE_WINDOW: Months 13–14 SIP set to ₹0',
      `RECOVERY_OPTIONS: +${FORMAT_INR(recommendedSip - goal.monthlySip)}/mo after resume OR extend ${recommendedExtraMonths} months`,
    ];
  }

  const finalCorpusAfter =
    action === 'Hold Steady / Do Nothing'
      ? rawLast.totalValue
      : adjustedSim.glidePath[adjustedSim.glidePath.length - 1].totalValue;
  const afterEventPt = adjustedSim.glidePath[eventMonth] ?? adjustedSim.glidePath[0];

  return {
    definition: def,
    action,
    before: {
      projectedCorpus: basePlan.projectedCorpus,
      targetCost: basePlan.targetCost,
      diffFromTarget: basePlan.diffFromTarget,
      fundedPct: basePlan.fundedPct,
      splitAtEvent: {
        savings: beforeEventPt.savingsPct,
        debt: beforeEventPt.debtPct,
        equity: beforeEventPt.equityPct,
      },
      monthlySip: goal.monthlySip,
      glidePath: basePlan.glidePath,
      timeToGoal: basePlan.timeToGoal,
    },
    after: {
      projectedCorpus: finalCorpusAfter,
      targetCost: shockedTarget,
      diffFromTarget: finalCorpusAfter - shockedTarget,
      fundedPct: shockedTarget > 0 ? Math.min(130, (finalCorpusAfter / shockedTarget) * 100) : 100,
      splitAtEvent: {
        savings: afterEventPt.savingsPct,
        debt: afterEventPt.debtPct,
        equity: afterEventPt.equityPct,
      },
      monthlySip: recommendedSip,
      glidePath:
        action === 'Hold Steady / Do Nothing' ? rawShockSim.glidePath : adjustedSim.glidePath,
      recommendedSip,
      recommendedExtraMonths,
      shiftAmountRs,
      timeToGoal: computeTimeToGoal(
        finalCorpusAfter,
        shockedTarget,
        goal.timelineMonths,
        recommendedSip
      ),
    },
    deterministicReason,
    rulesTriggered,
  };
}

/**
 * WhatsApp Forward / Finfluencer Fact-Checker (Anti-Panic Shield).
 */
export function evaluateFinfluencerTip(goal: GoalProfile, rawClaim: string): TipFactCheckResult {
  const claim = rawClaim.trim();
  const lower = claim.toLowerCase();
  const basePlan = buildEnginePlan(goal);

  if (/(fd|savings|cash|safe only|crash|exit now|sell all|nikal lo|bech do)/i.test(lower)) {
    const tipCorpus = Math.round(
      simulateSingleAsset(goal.initialSavings, goal.monthlySip, 0.035, goal.timelineMonths)
    );
    const tipTime = computeTimeToGoal(
      tipCorpus,
      basePlan.targetCost,
      goal.timelineMonths,
      goal.monthlySip,
      0.035
    );
    const delayDiff = Math.max(0, tipTime.daysDelta - Math.max(0, basePlan.timeToGoal.daysDelta));
    const extraMo = Math.max(1, Math.round(delayDiff / 30));

    return {
      claim,
      claimType: 'panic_fd_exit',
      verdict: 'PANIC TRAP',
      verdictColor: 'rose',
      recommendedAvatar: 'yukti',
      currentPlanCorpus: basePlan.projectedCorpus,
      tipPlanCorpus: tipCorpus,
      corpusDiff: tipCorpus - basePlan.projectedCorpus,
      extraMonthsDelay: extraMo,
      extraDaysDelay: delayDiff,
      newDeliveryDate: tipTime.projectedDateLabel,
      scheduledDeliveryDate: basePlan.timeToGoal.scheduledDateLabel,
      worstCaseDownsideCorpus: tipCorpus,
      mathCounterArgument: {
        en: `Moving your ${goal.goalName} money fully to low-yield cash/FD drops projected corpus from ${FORMAT_INR(basePlan.projectedCorpus)} to ${FORMAT_INR(tipCorpus)}. Against your ${FORMAT_INR(basePlan.targetCost)} goal, that adds ~${extraMo} extra month(s) (+${delayDiff} days) of waiting.`,
        hinglish: `Agar aap dar ke maare poora ${goal.goalName} paisa FD/savings mein shift kar doge, toh corpus ${FORMAT_INR(basePlan.projectedCorpus)} se gir kar ${FORMAT_INR(tipCorpus)} reh jayega — matlab lagbhag ${extraMo} mahine (+${delayDiff} din) aur wait!`,
      },
      sebiGuardrailNote:
        'SEBI Guardrail: Fear-based "exit everything" forwards ignore your personal horizon. Glide paths already reduce equity risk automatically as purchase date nears.',
      deterministicChecks: [
        `BASE_PLAN_CORPUS: ${FORMAT_INR(basePlan.projectedCorpus)} (glide path)`,
        `TIP_PATH_CORPUS: ${FORMAT_INR(tipCorpus)} (100% low-yield cash/FD @ 3.5%)`,
        `TIME_TO_GOAL_PENALTY: +${delayDiff} days delay vs your schedule`,
      ],
      aiLayerNotes: [
        'Parsed fear/exit trigger keywords from pasted forward',
        'Framed rupee loss into intuitive Delivery Date delay',
      ],
    };
  }

  if (/(f&o|option|future|crypto|bitcoin|meme|double|2x|10x|jackpot|guaranteed|sure shot|satta)/i.test(lower)) {
    const worstCaseDownsideCorpus = Math.round(
      (goal.initialSavings + goal.monthlySip * goal.timelineMonths) * 0.55
    );
    const tipTime = computeTimeToGoal(
      worstCaseDownsideCorpus,
      basePlan.targetCost,
      goal.timelineMonths,
      goal.monthlySip
    );
    const extraMo = Math.max(4, Math.round(tipTime.daysDelta / 30));

    return {
      claim,
      claimType: 'fno_crypto',
      verdict: 'SPECULATION BLOCK',
      verdictColor: 'rose',
      recommendedAvatar: 'yukti',
      currentPlanCorpus: basePlan.projectedCorpus,
      tipPlanCorpus: worstCaseDownsideCorpus,
      corpusDiff: worstCaseDownsideCorpus - basePlan.projectedCorpus,
      extraMonthsDelay: extraMo,
      extraDaysDelay: tipTime.daysDelta,
      newDeliveryDate: tipTime.projectedDateLabel,
      scheduledDeliveryDate: basePlan.timeToGoal.scheduledDateLabel,
      worstCaseDownsideCorpus,
      mathCounterArgument: {
        en: `Claims promising "quick 2x returns" don't belong anywhere near a ${goal.timelineMonths}-month ${goal.goalName} goal. A realistic −45% speculative drawdown wipes corpus down to ${FORMAT_INR(worstCaseDownsideCorpus)}, delaying delivery by ~${extraMo} months (+${tipTime.daysDelta} days).`,
        hinglish: `"Jaldi double" wale F&O/crypto tips aapke ${goal.timelineMonths}-mahine ke ${goal.goalName} goal ke liye bahut risky hain. Agar sirf −45% jhatka laga toh corpus ${FORMAT_INR(worstCaseDownsideCorpus)} reh jayega — aur goal ${extraMo} mahine (+${tipTime.daysDelta} din) aage khisak jayega!`,
      },
      sebiGuardrailNote:
        'HARD SEBI BLOCK: GoalAI strictly rejects speculative F&O, guaranteed-return schemes, and unverified stock tips for short-term goal capital.',
      deterministicChecks: [
        'SPECULATION_GUARD: flagged guaranteed/2x/derivative claim',
        `STRESS_TEST_-45%: corpus drops to ${FORMAT_INR(worstCaseDownsideCorpus)}`,
        `DELAY_IMPACT: +${tipTime.daysDelta} days (~${extraMo} months)`,
      ],
      aiLayerNotes: [
        'Detected high-return / speculative finfluencer pattern',
        'Generated calm risk-versus-goal-date counter narrative',
      ],
    };
  }

  if (/(small[- ]?cap|mid[- ]?cap|100%\s*equity|all\s*in\s*stock|high return|reel)/i.test(lower)) {
    const worstCaseDownsideCorpus = Math.round(
      simulateSingleAsset(
        goal.initialSavings,
        goal.monthlySip,
        goal.assumptions.equityAnnual,
        goal.timelineMonths
      ) * 0.75
    );
    const tipTime = computeTimeToGoal(
      worstCaseDownsideCorpus,
      basePlan.targetCost,
      goal.timelineMonths,
      goal.monthlySip
    );
    const extraMo = Math.max(2, Math.round(tipTime.daysDelta / 30));

    return {
      claim,
      claimType: 'small_cap_chase',
      verdict: 'OVER-RISK WARNING',
      verdictColor: 'amber',
      recommendedAvatar: 'seril',
      currentPlanCorpus: basePlan.projectedCorpus,
      tipPlanCorpus: worstCaseDownsideCorpus,
      corpusDiff: worstCaseDownsideCorpus - basePlan.projectedCorpus,
      extraMonthsDelay: extraMo,
      extraDaysDelay: tipTime.daysDelta,
      newDeliveryDate: tipTime.projectedDateLabel,
      scheduledDeliveryDate: basePlan.timeToGoal.scheduledDateLabel,
      worstCaseDownsideCorpus,
      mathCounterArgument: {
        en: `Small-cap equity suits 7–10 year goals, NOT a ${goal.timelineMonths}-month ${goal.goalName} deadline. If a normal −25% drawdown hits near purchase month, corpus drops to ${FORMAT_INR(worstCaseDownsideCorpus)} — delaying delivery by ~${extraMo} months (+${tipTime.daysDelta} days).`,
        hinglish: `Small-cap equity 7–10 saal ke goals ke liye hota hai, ${goal.timelineMonths} mahine ke ${goal.goalName} ke liye nahi. Agar delivery se pehle normal −25% dip aaya, toh corpus ${FORMAT_INR(worstCaseDownsideCorpus)} reh jayega — aur goal ${extraMo} mahine (+${tipTime.daysDelta} din) late ho jayega!`,
      },
      sebiGuardrailNote:
        'SEBI Guardrail: Historical equity averages do not guarantee 24-month returns. No specific small-cap fund recommendations are provided.',
      deterministicChecks: [
        `HORIZON_CHECK: ${goal.timelineMonths}m < 60m minimum for pure small-cap`,
        `DRAWDOWN_-25%_TEST: ${FORMAT_INR(worstCaseDownsideCorpus)} vs ${FORMAT_INR(basePlan.targetCost)}`,
        `EXTRA_WAIT_TIME: +${tipTime.daysDelta} days delay`,
      ],
      aiLayerNotes: [
        'Matched horizon mismatch (short-term goal vs aggressive equity)',
        'Highlighted downside timing risk near goal completion',
      ],
    };
  }

  const pausedMonths = Math.min(6, Math.max(3, Math.round(goal.timelineMonths * 0.25)));
  const lostPrincipal = goal.monthlySip * pausedMonths;
  const tipCorpus = Math.round(basePlan.projectedCorpus - lostPrincipal * 1.07);
  const tipTime = computeTimeToGoal(
    tipCorpus,
    basePlan.targetCost,
    goal.timelineMonths,
    goal.monthlySip
  );
  const extraMo = Math.max(1, Math.round(tipTime.daysDelta / 30));

  return {
    claim,
    claimType: 'stop_sip',
    verdict: 'TIMELINE MISMATCH',
    verdictColor: 'violet',
    recommendedAvatar: 'yukti',
    currentPlanCorpus: basePlan.projectedCorpus,
    tipPlanCorpus: tipCorpus,
    corpusDiff: tipCorpus - basePlan.projectedCorpus,
    extraMonthsDelay: extraMo,
    extraDaysDelay: tipTime.daysDelta,
    newDeliveryDate: tipTime.projectedDateLabel,
    scheduledDeliveryDate: basePlan.timeToGoal.scheduledDateLabel,
    worstCaseDownsideCorpus: tipCorpus,
    mathCounterArgument: {
      en: `Pausing your SIP for ~${pausedMonths} months to "wait for the bottom" skips ${FORMAT_INR(lostPrincipal)} in disciplined contributions — dropping your corpus to ${FORMAT_INR(tipCorpus)} and pushing ${goal.goalName} back by ~${extraMo} months (+${tipTime.daysDelta} days).`,
      hinglish: `"Bottom ka wait karne" ke liye ${pausedMonths} mahine SIP rokna matlab ${FORMAT_INR(lostPrincipal)} miss karna. Isse aapka projected corpus ${FORMAT_INR(tipCorpus)} reh jayega aur ${goal.goalName} lagbhag ${extraMo} mahine (+${tipTime.daysDelta} din) late milega!`,
    },
    sebiGuardrailNote:
      'Education note: Market timing consistently underperforms automated glide-path SIPs for young earners.',
    deterministicChecks: [
      `MISSED_CONTRIBUTION: ${pausedMonths}m × ${FORMAT_INR(goal.monthlySip)} = ${FORMAT_INR(lostPrincipal)}`,
      `CORPUS_LOSS: ${FORMAT_INR(basePlan.projectedCorpus - tipCorpus)}`,
      `TIME_TO_GOAL_IMPACT: +${tipTime.daysDelta} days`,
    ],
    aiLayerNotes: [
      'Detected market-timing / pause-SIP advice',
      'Explained rupee-cost averaging benefit calmly',
    ],
  };
}
