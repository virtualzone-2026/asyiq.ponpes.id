import { getPrograms } from '@/lib/programs';
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const data = await getPrograms();
    return NextResponse.json(
      {
        success: true,
        data,
        meta: {
          count: data.length,
          fetchedAt: new Date().toISOString(),
        },
      },
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control':
            'no-store, no-cache, must-revalidate, proxy-revalidate',
          Pragma: 'no-cache',
          Expires: '0',
        },
      }
    );
  } catch (error: unknown) {
    console.error(
      '🔥 Sanity Fetch Error [/api/programs]:',
      error
    );

    return NextResponse.json({ success: false, error: 'Program belum dapat dimuat.', data: [] }, { status: 500 });
  }
}
