import { NextResponse } from 'next/server';
import { evaluateFinfluencerTip, sanitizeGoal } from '@/lib/engine';
import { AARAV_PERSONA } from '@/lib/personas';
import type { GoalProfile } from '@/lib/types';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const claim = typeof body.claim === 'string' ? body.claim.trim() : '';
    if (!claim) {
      return NextResponse.json({ error: 'Please paste a tip or forward to verify.' }, { status: 400 });
    }
    const goal: GoalProfile = sanitizeGoal({
      ...AARAV_PERSONA,
      ...(body.goal ?? {}),
      assumptions: {
        ...AARAV_PERSONA.assumptions,
        ...(body.goal?.assumptions ?? {}),
      },
    });

    const result = evaluateFinfluencerTip(goal, claim);
    return NextResponse.json({
      result,
      estimatedTokens: 240,
      estimatedCostInr: 0.07,
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'Unable to evaluate tip', detail: String(err) },
      { status: 400 }
    );
  }
}
