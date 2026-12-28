import { NextResponse } from 'next/server';
import { answerFollowUpQuestion } from '@/lib/ai-explainer';
import { buildEnginePlan, sanitizeGoal, simulateScenario } from '@/lib/engine';
import { AARAV_PERSONA, SCENARIO_DEFINITIONS } from '@/lib/personas';
import type { GoalProfile, LanguageMode, ScenarioId } from '@/lib/types';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const question = typeof body.question === 'string' ? body.question.trim() : '';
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

    const answer = answerFollowUpQuestion(question, plan, scenario, lang);
    return NextResponse.json({
      answer,
      groundedOn: {
        targetCost: plan.targetCost,
        projectedCorpus: plan.projectedCorpus,
        scenario: scenario?.definition.id ?? null,
      },
      estimatedTokens: 210,
      estimatedCostInr: 0.06,
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'AI explanation unavailable', detail: String(err) },
      { status: 400 }
    );
  }
}
