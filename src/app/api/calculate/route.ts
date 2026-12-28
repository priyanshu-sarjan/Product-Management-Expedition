import { NextResponse } from 'next/server';
import { generateScenarioExplanation } from '@/lib/ai-explainer';
import { buildEnginePlan, sanitizeGoal, simulateScenario } from '@/lib/engine';
import { AARAV_PERSONA, SCENARIO_DEFINITIONS } from '@/lib/personas';
import type { GoalProfile, ScenarioId } from '@/lib/types';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawGoal: GoalProfile = {
      ...AARAV_PERSONA,
      ...(body.goal ?? {}),
      assumptions: {
        ...AARAV_PERSONA.assumptions,
        ...(body.goal?.assumptions ?? {}),
      },
    };
    const goal = sanitizeGoal(rawGoal);

    const scenarioId: ScenarioId | undefined = body.scenarioId;
    if (
      scenarioId !== undefined &&
      !SCENARIO_DEFINITIONS.some((s) => s.id === scenarioId)
    ) {
      return NextResponse.json(
        { error: `Invalid scenarioId "${String(scenarioId)}"` },
        { status: 400 }
      );
    }

    const plan = buildEnginePlan(goal);
    const scenario = scenarioId ? simulateScenario(goal, scenarioId) : null;
    const explanation = scenario
      ? generateScenarioExplanation(scenario, goal.goalName)
      : null;

    return NextResponse.json({
      plan,
      scenario,
      explanation,
      computedAt: new Date().toISOString(),
      layers: {
        math: 'deterministic-engine-v2',
        language: 'ai-explainer-grounded-v2',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'Invalid calculation payload', detail: String(err) },
      { status: 400 }
    );
  }
}
