import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const { evidence, productUrl } = await request.json();
    
    // D - Durability (0-30)
    const d1 = calculateMaterialScore(evidence.materials);
    const d2 = calculateConstructionScore(evidence.construction);
    const d3 = calculateWarrantyScore(evidence.warranty);
    const dScore = d1 + d2 + d3;
    
    // M - Material Sourcing (0-25)
    const mScore = calculateTraceabilityScore(evidence.traceability);
    
    // L - Labor Practices (0-20)
    const l1 = calculateMakerVisibilityScore(evidence.makerVisibility);
    const l2 = calculateWageScore(evidence.wageEvidence);
    const lScore = l1 + l2;
    
    // C - Certifications (unlimited)
    const cScore = calculateCertificationScore(evidence.certifications);
    
    // E - Environment (0-10)
    const e1 = calculatePackagingScore(evidence.packaging);
    const e2 = calculateReportingScore(evidence.environmentalReporting);
    const eScore = Math.min(e1 + e2, 10);
    
    const totalScore = dScore + mScore + lScore + cScore + eScore;
    
    // Generate flags
    const flags = generateFlags(evidence);
    
    // Save to database
    const { data, error } = await supabase.from('assessments').insert({
      product_url: productUrl,
      brand_name: evidence.brandName,
      d_score: dScore,
      m_score: mScore,
      l_score: lScore,
      c_score: cScore,
      e_score: eScore,
      total_score: totalScore,
      evidence_json: evidence,
      flags: flags
    }).select().single();
    
    if (error) throw error;
    
    return NextResponse.json({ success: true, assessment: data });
  } catch (error: any) {
    console.error('Scoring error:', error);
    return NextResponse.json({ 
      error: 'Failed to calculate score',
      details: error.message 
    }, { status: 500 });
  }
}

function calculateMaterialScore(materials: string): number {
  const lower = materials.toLowerCase();
  if (lower.includes('not found')) return 0;
  if (lower.includes('platinum') || lower.includes('24k')) return 12;
  if (lower.includes('18k gold') || lower.includes('recycled')) return 11;
  if (lower.includes('14k')) return 10;
  if (lower.includes('sterling') || lower.includes('.925')) return 11;
  return 5;
}

function calculateConstructionScore(construction: string): number {
  const lower = construction.toLowerCase();
  if (lower.includes('not found')) return 0;
  if (lower.includes('hand') && lower.includes('forged')) return 8;
  if (lower.includes('cnc') || lower.includes('precision')) return 7;
  if (lower.includes('machine')) return 6;
  return 3;
}

function calculateWarrantyScore(warranty: string): number {
  const lower = warranty.toLowerCase();
  if (lower.includes('not found')) return 0;
  if (lower.includes('lifetime')) return 6;
  if (lower.includes('10 year')) return 5;
  if (lower.includes('5 year')) return 4;
  if (lower.includes('year')) return 3;
  return 1;
}

function calculateTraceabilityScore(traceability: string): number {
  const lower = traceability.toLowerCase();
  if (lower.includes('not found') || lower.includes('no')) return 0;
  if (lower.includes('99') || lower.includes('100')) return 25;
  if (lower.includes('90')) return 23;
  if (lower.includes('75')) return 20;
  return 8;
}

function calculateMakerVisibilityScore(visibility: string): number {
  const lower = visibility.toLowerCase();
  if (lower.includes('not found')) return 0;
  if (lower.includes('artisan') && lower.includes('name')) return 12;
  if (lower.includes('workshop') && lower.includes('location')) return 10;
  if (lower.includes('country') && lower.includes('city')) return 8;
  if (lower.includes('country')) return 4;
  return 2;
}

function calculateWageScore(wage: string): number {
  const lower = wage.toLowerCase();
  if (lower.includes('not found')) return 0;
  if (lower.includes('certified') || lower.includes('b corp') || lower.includes('sa8000')) return 8;
  if (lower.includes('published') && lower.includes('wage')) return 6;
  if (lower.includes('living wage')) return 4;
  if (lower.includes('fair wage')) return 3;
  return 0;
}

function calculateCertificationScore(certs: string[]): number {
  let score = 0;
  const tier1 = ['b corp', 'rjc', 'fairtrade', 'fairmined', 'sa8000', 'iso 14001'];
  const tier2 = ['fsc', 'oeko-tex', 'kimberley', 'carbon neutral'];
  
  certs.forEach(cert => {
    const lower = cert.toLowerCase();
    if (tier1.some(t => lower.includes(t))) score += 10;
    else if (tier2.some(t => lower.includes(t))) score += 5;
    else if (!lower.includes('not found')) score += 3;
  });
  
  return score;
}

function calculatePackagingScore(packaging: string): number {
  const lower = packaging.toLowerCase();
  if (lower.includes('not found')) return 0;
  if (lower.includes('fsc') && lower.includes('recycled')) return 5;
  if (lower.includes('fsc') || lower.includes('recycled')) return 4;
  if (lower.includes('sustainable')) return 3;
  return 0;
}

function calculateReportingScore(reporting: string): number {
  const lower = reporting.toLowerCase();
  if (lower.includes('not found')) return 0;
  if (lower.includes('gri') || lower.includes('annual')) return 5;
  if (lower.includes('report')) return 4;
  if (lower.includes('policy')) return 3;
  return 0;
}

function generateFlags(evidence: any): any[] {
  const flags = [];
  
  if (evidence.materials.toLowerCase().includes('not found')) {
    flags.push({ component: 'D1', type: 'No Evidence', message: 'Material information missing' });
  }
  if (evidence.traceability.toLowerCase().includes('not found')) {
    flags.push({ component: 'M', type: 'No Evidence', message: 'Traceability data missing' });
  }
  if (evidence.makerVisibility.toLowerCase().includes('not found')) {
    flags.push({ component: 'L1', type: 'No Evidence', message: 'Maker visibility missing' });
  }
  if (evidence.wageEvidence.toLowerCase().includes('not found')) {
    flags.push({ component: 'L2', type: 'No Evidence', message: 'Wage evidence missing' });
  }
  
  return flags;
}

