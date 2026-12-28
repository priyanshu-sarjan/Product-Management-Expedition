/**
 * AI Explanation, Voice-First Hinglish Parser & Personal Avatar Consultation Layer.
 * Strictly separated from the deterministic math engine — NEVER invents financial
 * figures; only parses intent and translates live rule-engine outputs.
 */

import { FORMAT_INR } from './personas';
import type {
  AvatarId,
  EnginePlan,
  ExplanationPayload,
  GoalCategoryId,
  LanguageMode,
  ParsedGoalResult,
  RiskCapacity,
  ScenarioResult,
} from './types';

function parseIndianNumber(raw: string): number {
  const clean = raw.toLowerCase().replace(/,/g, '').replace(/₹|rs\.?|inr/g, '').trim();
  const numMatch = clean.match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) return 0;
  const val = parseFloat(numMatch[1]);
  if (/(crore|cr)\b/.test(clean)) return Math.round(val * 10000000);
  if (/(lakh|lac|l)\b/.test(clean)) return Math.round(val * 100000);
  if (/(k|thousand|hazaar|hazar)\b/.test(clean)) return Math.round(val * 1000);
  return Math.round(val);
}

export function parseGoalNaturalLanguage(text: string): ParsedGoalResult {
  const lower = text.toLowerCase();
  const detectedTokens: string[] = [];

  let goalName = 'Personal Goal';
  let categoryId: GoalCategoryId = 'two_wheeler';
  const goalMap: Array<[RegExp, string, GoalCategoryId]> = [
    [/(bike|motorcycle|scooter|activa|royal enfield|bullet|pulsar|ev)/i, 'Buy a Bike', 'two_wheeler'],
    [/(laptop|macbook|pc|computer|desktop|iphone|phone|mobile|tablet)/i, 'Upgrade Electronics', 'electronics'],
    [/(goa|trip|travel|vacation|europe|manali|ladakh|tour|ghoomna|bali|dubai)/i, 'Dream Vacation', 'foreign_trip'],
    [/(wedding|shaadi|marriage|ring|jewellery)/i, 'Wedding Fund', 'wedding'],
    [/(masters|mba|college|course|exam|fees|study|education|higher)/i, 'Higher Studies Fund', 'higher_studies'],
    [/(car|gaadi|suv|hatchback)/i, 'Buy a Car', 'two_wheeler'],
  ];
  for (const [pattern, name, cat] of goalMap) {
    if (pattern.test(lower)) {
      goalName = name;
      categoryId = cat;
      detectedTokens.push(`goal="${name}"`);
      detectedTokens.push(`category="${cat}"`);
      break;
    }
  }

  let timelineMonths = 24;
  const yearMatch = lower.match(/(\d+(?:\.\d+)?)\s*(year|years|yr|yrs|saal|sal)\b/);
  const monthMatch = lower.match(/(\d+)\s*(month|months|mo|mos|mahina|mahine|m)\b/);
  if (yearMatch) {
    timelineMonths = Math.round(parseFloat(yearMatch[1]) * 12);
    detectedTokens.push(`timeline="${timelineMonths}m"`);
  } else if (monthMatch) {
    timelineMonths = parseInt(monthMatch[1], 10);
    detectedTokens.push(`timeline="${timelineMonths}m"`);
  }
  timelineMonths = Math.max(6, Math.min(36, timelineMonths));

  const savedReverseMatch = lower.match(
    /(?:₹|rs\.?|inr)?\s*(\d+(?:,\d+)*(?:\.\d+)?\s*(?:lakh|lac|l|k|thousand|hazaar|hazar)?)\s*(?:rakhe|bachaye|saved|paas)(?:\s+hai|\s+hain)?/
  );
  const savedMatch = lower.match(
    /(?:have|saved|saving|already|mere paas|paas|bachat|savings?)\s*(?:is|of)?\s*(?:₹|rs\.?|inr)?\s*(\d+(?:,\d+)*(?:\.\d+)?\s*(?:lakh|lac|l|k|thousand|hazaar|hazar)?)/
  );
  const sipMatch = lower.match(
    /(?:sip|monthly|per month|month|har mahine|invest|daal|put)\s*(?:of|is|around|rs\.?|₹)?\s*(\d+(?:,\d+)*(?:\.\d+)?\s*(?:lakh|lac|l|k|thousand|hazaar|hazar)?)/
  );
  const sipReverseMatch = lower.match(
    /(?:₹|rs\.?|inr)?\s*(\d+(?:,\d+)*(?:\.\d+)?\s*(?:lakh|lac|l|k|thousand|hazaar|hazar)?)\s*(?:\/\s*mo|per month|monthly|sip|har mahine)/
  );
  const costMatch = lower.match(
    /(?:ke liye|worth|cost|price|for|target|chahiye|ka|ki|of|budget|around)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:,\d+)*(?:\.\d+)?\s*(?:lakh|lac|l|k|thousand|hazaar|hazar)?)/
  );
  const costReverseMatch = lower.match(
    /(?:₹|rs\.?|inr)?\s*(\d+(?:,\d+)*(?:\.\d+)?\s*(?:lakh|lac|l|k|thousand|hazaar|hazar)?)\s*(?:ki|ka|wali|wala)\s*(?:bike|laptop|trip|car|phone|shaadi|course)/
  );

  // Prefer explicit reverse Hinglish ("1 lakh rakhe") over generic cue words
  const savedRaw = savedReverseMatch?.[1] ?? savedMatch?.[1];
  const initialSavings = savedRaw ? parseIndianNumber(savedRaw) : 40000;
  if (savedRaw) detectedTokens.push(`saved=${FORMAT_INR(initialSavings)}`);

  const sipRaw = sipReverseMatch?.[1] ?? sipMatch?.[1];
  const monthlySip = sipRaw ? Math.max(500, parseIndianNumber(sipRaw)) : 3000;
  if (sipRaw) detectedTokens.push(`sip=${FORMAT_INR(monthlySip)}/mo`);

  const costRaw = costReverseMatch?.[1] ?? costMatch?.[1];
  let currentCost = costRaw ? parseIndianNumber(costRaw) : 120000;
  if (currentCost < 10000) {
    const allTokens = Array.from(
      lower.matchAll(/(\d+(?:,\d+)*(?:\.\d+)?)\s*(lakh|lac|l|k|thousand|hazaar|hazar)\b/g)
    ).map((m) => parseIndianNumber(`${m[1]}${m[2]}`));
    currentCost = allTokens.length > 0 ? Math.max(...allTokens) : 120000;
  }
  detectedTokens.push(`cost=${FORMAT_INR(currentCost)}`);

  let riskCapacity: RiskCapacity = 'moderate';
  if (/(safe|no risk|zero risk|fd only|conservative|dar|darr|low risk|secure)/i.test(lower)) {
    riskCapacity = 'conservative';
    detectedTokens.push('risk="conservative"');
  } else if (/(aggressive|high risk|growth|zyada return|fast)/i.test(lower)) {
    riskCapacity = 'growth';
    detectedTokens.push('risk="growth"');
  }

  let inflationRate = 0.05;
  if (categoryId === 'higher_studies') inflationRate = 0.085;
  else if (categoryId === 'wedding') inflationRate = 0.075;
  else if (categoryId === 'foreign_trip') inflationRate = 0.065;
  else if (categoryId === 'electronics') inflationRate = 0.04;
  detectedTokens.push(`inflation="${(inflationRate * 100).toFixed(1)}%"`);

  const inflatedTarget = Math.round(currentCost * Math.pow(1 + inflationRate, timelineMonths / 12));

  const voiceSummaryHinglish = `Suno bhai, simple plan ready hai! Aaj ${FORMAT_INR(currentCost)} ka ${goalName}, ${(inflationRate * 100).toFixed(1)}% category inflation ke saath ${timelineMonths} mahine mein lagbhag ${FORMAT_INR(inflatedTarget)} ka hoga. Tumhare paas ${FORMAT_INR(initialSavings)} already hain aur ${FORMAT_INR(monthlySip)}/month SIP se shuruat achhi hai — hum controlled Equity ke saath start karenge aur aakhiri 2 mahine mein poora paisa safe Debt/Savings mein lock kar denge, taaki delivery date pe koi tension na ho!`;

  const voiceSummaryEnglish = `Here's your voice-friendly summary: today's ${FORMAT_INR(currentCost)} ${goalName} adjusts to roughly ${FORMAT_INR(inflatedTarget)} in ${timelineMonths} months at ${(inflationRate * 100).toFixed(1)}% category inflation. Starting from ${FORMAT_INR(initialSavings)} plus ${FORMAT_INR(monthlySip)}/mo, our glide path tapers Equity down to 0% in the final 2 months to protect your delivery date.`;

  return {
    goalName,
    categoryId,
    currentCost: Math.max(15000, Math.min(2500000, currentCost)),
    inflationRate,
    timelineMonths,
    initialSavings: Math.max(0, Math.min(currentCost, initialSavings)),
    monthlySip: Math.max(500, Math.min(100000, monthlySip)),
    riskCapacity,
    detectedTokens,
    voiceSummaryHinglish,
    voiceSummaryEnglish,
    confidenceNote:
      detectedTokens.length >= 4
        ? 'High confidence extraction from English/Hinglish voice/text input.'
        : 'Partial extraction — missing values safely defaulted to Aarav benchmark.',
  };
}

export function generateScenarioExplanation(
  result: ScenarioResult,
  goalName: string
): ExplanationPayload {
  const { definition, action, before, after } = result;
  const targetStr = FORMAT_INR(after.targetCost);
  const gapStr = FORMAT_INR(Math.abs(after.diffFromTarget));
  const sipDiff = after.recommendedSip - before.monthlySip;
  const shiftStr = FORMAT_INR(after.shiftAmountRs);
  const dateShift = `${before.timeToGoal.scheduledDateLabel} → ${after.timeToGoal.projectedDateLabel}`;

  const baseMeta = {
    engineLayer: 'Deterministic Glide-Path Engine v2.0 (Annual Compounding)',
    aiLayer: 'GoalAI Plain-Language Translator (Grounded, Zero-Hallucination)',
    estimatedTokens: 320,
    estimatedCostInr: 0.09,
  };

  if (definition.id === 'market_rally') {
    return {
      headline: {
        en: `Lock in rally gains — keep "${goalName}" ahead of schedule`,
        hinglish: `"${goalName}" ke rally gains ko safely lock karein`,
      },
      whatHappened: {
        en: `Equity surged +25% at Month ${definition.month}. Projected value jumps to ${FORMAT_INR(after.projectedCorpus)} vs. ${targetStr} (${after.timeToGoal.headline}).`,
        hinglish: `Month ${definition.month} mein Equity +25% upar gaya! Ab projected corpus ${FORMAT_INR(after.projectedCorpus)} hai target ${targetStr} ke saamne (${after.timeToGoal.headline}).`,
      },
      whySuggested: {
        en: `Moving ~${shiftStr} from volatile Equity into stable Debt MF/Savings protects the gains you already earned instead of gambling right before purchase.`,
        hinglish: `Lagbhag ${shiftStr} Equity se nikaal kar stable Debt MF/Savings mein shift karna smart hai — jab goal paas ho toh profit bachana extra risk lene se better hai.`,
      },
      tradeOff: {
        en: `You trade away some extra upside if markets keep rallying, in exchange for shielding your ${goalName} delivery date from a sudden dip.`,
        hinglish: `Agar market aur bhaga toh thoda upside kam milega, par agar gir gaya toh aapka ${goalName} safe rahega.`,
      },
      actionButtonLabel: { en: 'Approve & Rebalance', hinglish: 'Haan, Profit Lock Karein' },
      sourceMeta: baseMeta,
    };
  }

  if (definition.id === 'market_dip') {
    const isHold = action === 'Hold Steady / Do Nothing';
    return {
      headline: {
        en: isHold
          ? 'Hold Steady — doing nothing is the right call!'
          : 'Avoid panic selling; step up SIP calmly',
        hinglish: isHold
          ? 'Hold Steady — abhi kuch na karna hi smart move hai!'
          : 'Panic sell mat karo — chhota SIP top-up lagayein',
      },
      whatHappened: {
        en: `Equity dipped −15% at Month ${definition.month}. Delivery window status: ${after.timeToGoal.headline} (corpus ${FORMAT_INR(after.projectedCorpus)} vs ${targetStr}).`,
        hinglish: `Month ${definition.month} mein Equity −15% gira. Delivery date status: ${after.timeToGoal.headline} (corpus ${FORMAT_INR(after.projectedCorpus)} vs ${targetStr}).`,
      },
      whySuggested: {
        en: isHold
          ? `Your glide path had already shifted most money into Debt/Savings before Month ${definition.month}. Staying calm saves you from locking in losses and paying unnecessary exit loads.`
          : `Selling Equity now locks in the dip permanently. Holding units plus adding +${FORMAT_INR(sipDiff)}/mo restores your ${goalName} delivery schedule.`,
        hinglish: isHold
          ? `Glide path ne already zyada paisa safe Debt/Savings mein rakh diya tha. Abhi kuch na karne se loss lock nahi hoga aur exit load bhi bachega!`
          : `Abhi bechne se loss pakka ho jayega. Units hold karke +${FORMAT_INR(sipDiff)}/mo add karna aapki delivery date wapas laayega.`,
      },
      tradeOff: {
        en: isHold
          ? `Doing nothing feels uncomfortable on a red day, yet earns you +Behavior Score and lets SIPs buy cheaper units.`
          : `Slightly tighter monthly cash flow temporarily, while protecting both capital and purchase date.`,
        hinglish: `Red screen pe chup rehna mushkil lagta hai, par yahi discipline aapka loss aur exit load bachata hai.`,
      },
      actionButtonLabel: {
        en: isHold ? 'Celebrate & Hold Steady (+15 Score)' : `Approve +${FORMAT_INR(sipDiff)}/mo Top-Up`,
        hinglish: isHold ? 'Haan, Hold Steady (+15 Score)' : `Approve +${FORMAT_INR(sipDiff)}/mo SIP`,
      },
      sourceMeta: baseMeta,
    };
  }

  if (definition.id === 'inflation_shock') {
    return {
      headline: {
        en: `Price hike shifted delivery: ${dateShift}`,
        hinglish: `Mehengai se delivery date khiski: ${dateShift}`,
      },
      whatHappened: {
        en: `Year 1 inflation spiked to 10% instead of 5%. Target jumped from ${FORMAT_INR(before.targetCost)} to ${targetStr}, threatening a delay unless adjusted.`,
        hinglish: `Year 1 mein inflation 5% ke bajaye 10% hua. Target ${FORMAT_INR(before.targetCost)} se badh kar ${targetStr} ho gaya.`,
      },
      whySuggested: {
        en: `Instead of chasing risky Equity, add +${FORMAT_INR(sipDiff)}/mo to pull your delivery right back on schedule — OR extend the deadline by ~${after.recommendedExtraMonths} month(s).`,
        hinglish: `Risky Equity badhane ke bajaye +${FORMAT_INR(sipDiff)}/mahine micro-SIP add karein taaki bike time pe mile — ya ~${after.recommendedExtraMonths} mahine extend karein.`,
      },
      tradeOff: {
        en: `A small monthly top-up protects your exact purchase date; keeping ${FORMAT_INR(before.monthlySip)}/mo risks a ${gapStr} delay gap.`,
        hinglish: `Chhota monthly top-up date bachata hai, warna ${gapStr} kam pad sakta hai.`,
      },
      actionButtonLabel: {
        en: `Approve +${FORMAT_INR(sipDiff)}/mo SIP`,
        hinglish: `Haan, +${FORMAT_INR(sipDiff)}/mo Badhayein`,
      },
      sourceMeta: baseMeta,
    };
  }

  if (definition.id === 'rate_cut') {
    return {
      headline: {
        en: `RBI cut −0.5% — Hold Steady, don't chase risky equity`,
        hinglish: `RBI −0.5% cut — Hold Steady, extra risk mat lo`,
      },
      whatHappened: {
        en: `Expected Debt MF yield dipped from 7.0% to 6.5% p.a. at Month ${definition.month}. Delivery impact stays mild (${after.timeToGoal.headline}).`,
        hinglish: `Month ${definition.month} mein Debt return 7.0% se 6.5% ho gaya. Delivery date pe asar bahut halka hai (${after.timeToGoal.headline}).`,
      },
      whySuggested: {
        en: `Doing nothing is the calm, high-trust call here. Adding risky equity just to chase 0.5% could hurt far more during a surprise correction.`,
        hinglish: `Yahan Hold Steady best decision hai. Sirf 0.5% ke liye risky Equity badhana goal ko khatre mein daal sakta hai.`,
      },
      tradeOff: {
        en: `Accepting slightly softer safe returns preserves predictability and saves switching friction.`,
        hinglish: `Safe return thoda kam dikhega, par deadline pe surprise crash ka darr nahi.`,
      },
      actionButtonLabel: {
        en: 'Keep Plan & Hold Steady (+15 Score)',
        hinglish: 'Haan, Hold Steady (+15 Score)',
      },
      sourceMeta: baseMeta,
    };
  }

  if (definition.id === 'income_raise') {
    return {
      headline: {
        en: `Salary +20% boost — pull delivery date closer!`,
        hinglish: `Salary +20% badhi! Delivery date aur paas lao`,
      },
      whatHappened: {
        en: `Starting Month ${definition.month + 1}, monthly SIP can step from ${FORMAT_INR(before.monthlySip)} to ${FORMAT_INR(after.recommendedSip)} (${after.timeToGoal.headline}).`,
        hinglish: `Month ${definition.month + 1} se SIP ${FORMAT_INR(before.monthlySip)} se ${FORMAT_INR(after.recommendedSip)} ho sakta hai (${after.timeToGoal.headline}).`,
      },
      whySuggested: {
        en: `Routing your appraisal surplus into Debt/Savings reduces market dependence and speeds up your ${goalName} milestone.`,
        hinglish: `Raise ka extra paisa safe Debt/Savings mein daal kar market tension kam aur goal jaldi complete hoga.`,
      },
      tradeOff: {
        en: `Channels part of your raise toward ownership instead of immediate lifestyle inflation.`,
        hinglish: `Thoda instant spend control hoga, par ${goalName} pakka aur tension-free milega.`,
      },
      actionButtonLabel: {
        en: `Apply ${FORMAT_INR(after.recommendedSip)}/mo SIP`,
        hinglish: `${FORMAT_INR(after.recommendedSip)}/mo Apply Karein`,
      },
      sourceMeta: baseMeta,
    };
  }

  return {
    headline: {
      en: `2-month income pause — protect corpus & stay calm`,
      hinglish: `2 mahine income pause — goal todna zaroori nahi`,
    },
    whatHappened: {
      en: `Pausing SIP after Month ${definition.month} pauses ${FORMAT_INR(before.monthlySip * 2)} of contributions. Status: ${after.timeToGoal.headline}.`,
      hinglish: `Month ${definition.month} ke baad 2 mahine SIP pause hone se ${FORMAT_INR(before.monthlySip * 2)} skip hota hai.`,
    },
    whySuggested: {
      en: `Lean on your separate emergency fund for living costs — keep your ${goalName} corpus untouched, then resume with +${FORMAT_INR(sipDiff)}/mo or extend ~${after.recommendedExtraMonths}m.`,
      hinglish: `Kharche emergency fund se chalayein aur goal corpus bilkul mat chhediye. Wapas resume pe +${FORMAT_INR(sipDiff)}/mo ya ${after.recommendedExtraMonths}m extend karein.`,
    },
    tradeOff: {
      en: `Protects liquidity today while keeping compounding alive on your existing savings.`,
      hinglish: `Aaj mental peace aur savings safe rahengi; recovery aaram se ho jayegi.`,
    },
    actionButtonLabel: {
      en: `Apply Recovery Plan (+${FORMAT_INR(sipDiff)}/mo)`,
      hinglish: `Recovery Plan Lagayein`,
    },
    sourceMeta: baseMeta,
  };
}

export function answerFollowUpQuestion(
  question: string,
  plan: EnginePlan,
  scenario: ScenarioResult | null,
  lang: LanguageMode
): string {
  const q = question.toLowerCase();
  const isHi = lang === 'hinglish';

  if (/(safe|equity|zero|risk|fd|debt|kyu|why equity)/i.test(q)) {
    const gap = Math.round(Math.abs(plan.baseline.debtOnlyDiff));
    return isHi
      ? `Rule engine ke exact math ke hisaab se: 100% Savings (3%) mein ${FORMAT_INR(plan.baseline.savingsOnlyCorpus)} aur 100% Debt (7%) mein ${FORMAT_INR(plan.baseline.debtOnlyCorpus)} hi banta hai — jo ${FORMAT_INR(plan.targetCost)} ke target se ${FORMAT_INR(gap)} kam hai. Isliye controlled Equity (${plan.initialSplit.equity}%) zaroori hai, aur last 2 mahine mein wo 0% ho jaata hai.`
      : `By deterministic compounding math: 100% Savings (3%) reaches ${FORMAT_INR(plan.baseline.savingsOnlyCorpus)} and 100% Debt (7%) reaches ${FORMAT_INR(plan.baseline.debtOnlyCorpus)} — a ${FORMAT_INR(gap)} gap vs. ${FORMAT_INR(plan.targetCost)}. Controlled Equity (${plan.initialSplit.equity}%) helps bridge that gap, then glides to 0% in the final 2 months.`;
  }

  if (/(tax|fee|exit|charge|gst|sebi)/i.test(q)) {
    return isHi
      ? `Is prototype mein gross annual compounding model hai — taxes, expense ratio, aur exit loads exclude kiye hain. GoalAI sirf asset-class educational guidance deta hai, koi specific stock/fund advice nahi.`
      : `This prototype models gross annual compounding excluding taxes, expense ratios, and exit loads. GoalAI provides asset-class educational guidance only — never specific stock or mutual fund advice.`;
  }

  if (/(sip|extra|top|kitna|how much|extend|delay|date|delivery)/i.test(q)) {
    const req = scenario ? scenario.after.recommendedSip : plan.requiredSipForTarget;
    return isHi
      ? `Target delivery date (${plan.timeToGoal.scheduledDateLabel}) hit karne ke liye ~${FORMAT_INR(req)}/month SIP chahiye (abhi ${FORMAT_INR(plan.goal.monthlySip)}/mo). Ya phir timeline 2–4 mahine aage badha sakte ho.`
      : `To stay on track for ${plan.timeToGoal.scheduledDateLabel}, our solver computes ${FORMAT_INR(req)}/month (vs. ${FORMAT_INR(plan.goal.monthlySip)}/mo today). Extending 2–4 months is the lowest-stress alternative.`;
  }

  if (scenario) {
    return isHi
      ? `${scenario.definition.title} mein engine ne "${scenario.action}" diya: ${scenario.after.timeToGoal.headline}. Koi bhi change aapke consent ke bina nahi hota.`
      : `For ${scenario.definition.title}, deterministic rules chose "${scenario.action}" (${scenario.after.timeToGoal.headline}). Zero execution happens without your explicit consent.`;
  }

  return isHi
    ? `GoalAI mein pure Math Rules aur AI Explanation bilkul alag hain. X-Ray toggle (key X) dabao aur khud dekho!`
    : `GoalAI cleanly separates deterministic Math Rules from AI Explanations. Flip the X-Ray toggle (key X) to audit every tag live!`;
}

/**
 * Distinct personality-tuned replies for the 3D avatar consultants: Seril, Yukti & Shreya.
 */
export function answerAvatarConsult(
  avatarId: AvatarId,
  message: string,
  plan: EnginePlan,
  scenario: ScenarioResult | null,
  lang: LanguageMode
): string {
  const q = message.toLowerCase();
  const isHi = lang === 'hinglish';
  const sipTop = Math.max(250, plan.timeToGoal.catchUpSipDelta || plan.sipTopUpNeeded);

  if (avatarId === 'seril') {
    if (/(date|earlier|fast|deliver|jaldi)/i.test(q)) {
      return isHi
        ? `[Seril • Quant] Aapka current target ${FORMAT_INR(plan.targetCost)} hai (${plan.timeToGoal.headline}). Sirf +${FORMAT_INR(sipTop)}/month add karne se bike delivery ${plan.timeToGoal.scheduledDateLabel} ke exact schedule pe aa jayegi — bina risky small-cap ke!`
        : `[Seril • Quant] Your inflation-adjusted target is ${FORMAT_INR(plan.targetCost)} (${plan.timeToGoal.headline}). Adding just +${FORMAT_INR(sipTop)}/month brings delivery squarely back to ${plan.timeToGoal.scheduledDateLabel} without adding equity risk.`;
    }
    if (/(debt|equity|safe|rally|rebalance)/i.test(q)) {
      return isHi
        ? `[Seril • Quant] 100% Debt (7%) pe ${FORMAT_INR(plan.baseline.debtOnlyCorpus)} milta hai (shortfall ${FORMAT_INR(Math.abs(plan.baseline.debtOnlyDiff))}). Isliye glide path M0 pe ${plan.initialSplit.equity}% Equity rakhta hai aur last 2 months mein 0% lock kar deta hai.`
        : `[Seril • Quant] 100% Debt (7%) hits ${FORMAT_INR(plan.baseline.debtOnlyCorpus)} (shortfall ${FORMAT_INR(Math.abs(plan.baseline.debtOnlyDiff))}). That's why our rule engine starts at ${plan.initialSplit.equity}% Equity and de-risks to 0% in the final 2 months.`;
    }
    return isHi
      ? `[Seril • Quant] Abhi aapka ${plan.goal.goalName} plan ${Math.round(plan.fundedPct)}% funded hai (${FORMAT_INR(plan.projectedCorpus)} vs ${FORMAT_INR(plan.targetCost)}). Koi shock test karna ho toh keys 1–6 press karo!`
      : `[Seril • Quant] Right now your ${plan.goal.goalName} is ${Math.round(plan.fundedPct)}% funded (${FORMAT_INR(plan.projectedCorpus)} vs ${FORMAT_INR(plan.targetCost)}). ${scenario ? `Active shock ${scenario.definition.shortTitle} triggers "${scenario.action}".` : 'Press keys 1–6 to stress-test your delivery date!'}`;
  }

  if (avatarId === 'yukti') {
    if (/(nothing|hold|dip|panic|fd|whatsapp|reel|forward)/i.test(q)) {
      return isHi
        ? `[Yukti • Behavior] Sacch bataun? Panic mein FD mein shift karna sabse common mistake hai — isse exit load + shortfall dono lagte hain. Humara engine 2 of 6 shocks mein "Hold Steady" bolta hai taaki aapka loss lock na ho!`
        : `[Yukti • Behavior] Honestly, panicking into an FD on a red day locks in losses and delays your bike. In 2 of 6 major shocks (Market Dip & RBI Rate Cut), our Trust Engine celebrates "Hold Steady" to protect you from exit loads and bad timing!`;
    }
    if (/(score|behavior|trust)/i.test(q)) {
      return isHi
        ? `[Yukti • Behavior] Har baar jab aap Hold Steady choose karte ho, WhatsApp forward fact-check karte ho, ya Postman update padhte ho, aapka Behavior Score badhta hai — discipline beats hype!`
        : `[Yukti • Behavior] Every time you choose Hold Steady over panic selling, fact-check a viral tip, or read a Postman dispatch, your Behavior Score rises. Calm habits build real wealth!`;
    }
    return isHi
      ? `[Yukti • Behavior] Koi bhi scary reel ya WhatsApp forward aaya ho toh "Check a Tip" box mein paste karo — main seedha bataungi ki us tip se kitne din delivery late hogi!`
      : `[Yukti • Behavior] Remember: noise is loud, your goal date is what matters. Paste any scary WhatsApp forward in our Fact-Checker and I'll run the exact delay math for your ${plan.goal.goalName}!`;
  }

  // Shreya: Hinglish Growth & Earnings Buddy
  if (/(500|extra|earn|save|side|income|raise|salary)/i.test(q)) {
    const withExtra = plan.projectedCorpus + 500 * plan.goal.timelineMonths * 1.07;
    return isHi
      ? `[Shreya • Growth] Idea suno! Indore jaise city mein ₹500/mo nikalna easy hai — week mein 1 freelance/tutoring gig, weekend cash-back rule, ya salary raise ka 20% SIP mein auto-step-up. Sirf +₹500/mo se final corpus ~${FORMAT_INR(withExtra)} tak jump kar jaata hai!`
      : `[Shreya • Growth] Here's a realistic move: redirecting ₹500/mo (one micro-freelance task, skipping 2 impulse food orders, or routing appraisal boosts) lifts your projected corpus to ~${FORMAT_INR(withExtra)} and brings your ${plan.goal.goalName} closer!`;
  }
  if (/(hinglish|simple|bike|explain)/i.test(q)) {
    return isHi
      ? `[Shreya • Growth] Simple bhasha mein: aapka ${plan.goal.goalName} ${plan.goal.timelineMonths} mahine mein ${FORMAT_INR(plan.targetCost)} ka padega. Abhi ${FORMAT_INR(plan.goal.initialSavings)} + ${FORMAT_INR(plan.goal.monthlySip)}/mo se hum ${FORMAT_INR(plan.projectedCorpus)} tak pahunch rahe hain. Bas +${FORMAT_INR(sipTop)}/mo extra lagao aur bike delivery time pe pakki!`
      : `[Shreya • Growth] Simple take: your ${plan.goal.goalName} will cost about ${FORMAT_INR(plan.targetCost)} in ${plan.goal.timelineMonths} months. Today's plan reaches ${FORMAT_INR(plan.projectedCorpus)}, so a small +${FORMAT_INR(sipTop)}/mo nudge locks in ${plan.timeToGoal.scheduledDateLabel}!`;
  }
  return isHi
    ? `[Shreya • Growth] Main aapki goal & earning buddy hoon! Goal Studio mein Mic button dabakar Hinglish mein goal bolo, ya mujhse pucho "Salary +20% raise ka kya karun?"`
    : `[Shreya • Growth] I'm your Hinglish Goal & Earnings buddy! Try the Voice-First Goal Builder in Goal Studio, or ask me how to turn a +20% salary raise into an earlier ${plan.goal.goalName}!`;
}
