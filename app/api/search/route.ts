import { searchContent } from '@/lib/search';
import { clientPublik as sanityClient } from '@/lib/sanity';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';

    if (!q.trim()) {
      return NextResponse.json({ success: true, data: [] });
    }

    const results = await searchContent(sanityClient, q);
    return NextResponse.json({ success: true, data: results });
  } catch (error) {
    console.error('Search API Route error:', error);
    return NextResponse.json({ success: false, error: 'Pencarian gagal.' }, { status: 500 });
  }
}