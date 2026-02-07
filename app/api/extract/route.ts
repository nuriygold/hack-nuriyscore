import { NextRequest, NextResponse } from 'next/server';
import FirecrawlApp from '@mendable/firecrawl-js';

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    
    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    const firecrawl = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY });
    
    // Scrape the URL
    const scrapeResult = await firecrawl.scrapeUrl(url, {
      formats: ['markdown', 'html']
    });

    return NextResponse.json({
      success: true,
      content: scrapeResult.markdown || scrapeResult.html,
      metadata: scrapeResult.metadata
    });

  } catch (error: any) {
    console.error('Extraction error:', error);
    return NextResponse.json({ 
      error: 'Failed to extract content',
      details: error.message 
    }, { status: 500 });
  }
}

