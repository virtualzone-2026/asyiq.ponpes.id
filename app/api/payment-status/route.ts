import { MANUAL_ORDER, LEGACY_ORDER } from '@/lib/manual-payment';
import { readPaymentStatus } from '@/lib/manual-order-service';
import { configured, fail, manualClient, reply } from '@/lib/manual-payment-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:Request){
  const orderId=new URL(request.url).searchParams.get('order_id')||'';
  if(!MANUAL_ORDER.test(orderId)&&!LEGACY_ORDER.test(orderId))return fail('Nomor pesanan tidak valid.',400);
  if(!configured())return fail('Status pembayaran belum tersedia.',503);
  const result=await readPaymentStatus(manualClient,orderId);
  return reply(result.payload,result.status);
}
