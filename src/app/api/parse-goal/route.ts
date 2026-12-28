import { NextResponse } from 'next/server';
import { parseGoalNaturalLanguage } from '@/lib/ai-explainer';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text) {
      return NextResponse.json({ error: 'Goal text is required' }, { status: 400 });
    }
    const parsed = parseGoalNaturalLanguage(text);
    return NextResponse.json({
      parsed,
      source: 'goalai-nlp-parser',
      estimatedTokens: 185,
      estimatedCostInr: 0.05,
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'Could not parse goal', detail: String(err) },
      { status: 400 }
    );
  }
}
