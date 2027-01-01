import { createManualOrder } from '@/lib/manual-order-service';
import { configured, fail, manualClient, reply, sameOrigin } from '@/lib/manual-payment-server';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function POST(request:Request){
  if(!sameOrigin(request))return fail('Permintaan tidak valid.',403);
  if(!configured())return fail('Pembuatan pesanan saat ini tidak tersedia.',503);
  const result=await createManualOrder(manualClient,await request.json().catch(()=>null));
  return reply(result.payload,result.status);
}
