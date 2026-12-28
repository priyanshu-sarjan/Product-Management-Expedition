import { NextResponse } from 'next/server';
import { answerAvatarConsult } from '@/lib/ai-explainer';
import { buildEnginePlan, sanitizeGoal, simulateScenario } from '@/lib/engine';
import { AARAV_PERSONA, SCENARIO_DEFINITIONS } from '@/lib/personas';
import type { AvatarId, GoalProfile, LanguageMode, ScenarioId } from '@/lib/types';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const avatarId: AvatarId =
      body.avatarId === 'yukti' || body.avatarId === 'shreya' ? body.avatarId : 'seril';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const lang: LanguageMode = body.lang === 'hinglish' ? 'hinglish' : 'en';
    const goal: GoalProfile = sanitizeGoal({
      ...AARAV_PERSONA,
      ...(body.goal ?? {}),
      assumptions: {
        ...AARAV_PERSONA.assumptions,
        ...(body.goal?.assumptions ?? {}),
      },
    });
    const rawScenarioId: ScenarioId | undefined = body.scenarioId;
    const scenarioId =
      rawScenarioId && SCENARIO_DEFINITIONS.some((s) => s.id === rawScenarioId)
        ? rawScenarioId
        : undefined;

    const plan = buildEnginePlan(goal);
    const scenario = scenarioId ? simulateScenario(goal, scenarioId) : null;
    const reply = answerAvatarConsult(avatarId, message, plan, scenario, lang);

    return NextResponse.json({
      avatarId,
      reply,
      groundedMetrics: {
        deliveryDate: plan.timeToGoal.projectedDateLabel,
        targetCost: plan.targetCost,
        projectedCorpus: plan.projectedCorpus,
      },
      estimatedTokens: 225,
      estimatedCostInr: 0.06,
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'Avatar consultation unavailable', detail: String(err) },
      { status: 400 }
    );
  }
}
