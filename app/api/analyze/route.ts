import { NextRequest, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';

const evidenceSchema = z.object({
  brandName: z.string(),
  materials: z.string(),
  construction: z.string(),
  warranty: z.string(),
  traceability: z.string(),
  makerVisibility: z.string(),
  wageEvidence: z.string(),
  certifications: z.array(z.string()),
  packaging: z.string(),
  environmentalReporting: z.string(),
});

export async function POST(request: NextRequest) {
  try {
    const { content } = await request.json();

    const { object } = await generateObject({
      model: google('gemini-1.5-flash'),
      schema: evidenceSchema,
      prompt: `Extract jewelry sustainability evidence from this content:

${content}

Find:
- Brand name
- Materials (metal purity, hallmarks, recycled content)
- Construction method (hand-forged, machine-made, etc)
- Warranty terms (lifetime, years, coverage)
- Material traceability (sourcing transparency %)
- Maker visibility (artisan names, location)
- Wage evidence (living wage, fair wage policies)
- Certifications (RJC, B Corp, Fairtrade, etc)
- Packaging (FSC, recycled materials)
- Environmental reporting (annual reports, policies)

Return "Not found" if information is missing.`,
    });

    return NextResponse.json({ success: true, evidence: object });
  } catch (error: any) {
    console.error('Analysis error:', error);
    return NextResponse.json({ 
      error: 'Failed to analyze content',
      details: error.message 
    }, { status: 500 });
  }
}

