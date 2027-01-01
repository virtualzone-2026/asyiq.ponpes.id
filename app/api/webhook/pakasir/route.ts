import { NextResponse } from 'next/server';
// Pakasir has ceased operations. Never mutate historical transactions via this endpoint.
export const dynamic = 'force-dynamic';
export async function POST() {
  return NextResponse.json({success:false,error:'Pembayaran Pakasir sudah tidak tersedia.'}, {status:410,headers:{'Cache-Control':'no-store'}});
}
