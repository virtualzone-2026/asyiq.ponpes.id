import type { SanityClient } from '@sanity/client';
import { randomUUID } from 'node:crypto';
import { MANUAL_METHOD, MANUAL_PROVIDER, MANUAL_ORDER, LEGACY_ORDER, parseAmount, phone, normalizeReference, parseWibDate, referenceHash, manualStatus } from './manual-payment';
type Result = { status:number; payload:Record<string,unknown> };
const fail=(error:string,status=400):Result=>({status,payload:{success:false,error}});
const ok=(data:Record<string,unknown>):Result=>({status:200,payload:{success:true,...data}});
const object=(value:unknown):value is Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value);

export async function createManualOrder(client:SanityClient, body:unknown):Promise<Result> {
  if(!object(body))return fail('Format data transaksi tidak valid.');
  if(body.paymentMethod!==MANUAL_METHOD)return fail('Metode lama sudah tidak tersedia. Muat ulang halaman program untuk donasi QRIS.',410);
  const slug=typeof body.slug==='string'?body.slug.trim():'';
  const donorName=typeof body.donorName==='string'?body.donorName.trim()||'Hamba Allah':'Hamba Allah';
  const donorPhone=phone(body.donorPhone??'');
  const fundraiserPhone=phone(body.fundraiserPhone??'');
  const amount=parseAmount(body.amount);
  if(!slug||slug.length>200||donorName.length>150||donorPhone===null||fundraiserPhone===null||amount===null)return fail('Data program, donatur, atau nominal tidak valid.');
  try{
    const programs=await client.fetch<{_id:string;title?:string}[]>(`*[_type == "program" && slug.current == $slug][0...2]{_id,title}`,{slug});
    if(programs.length!==1)return fail('Program donasi tidak ditemukan.',404);
    const orderId=`INV-QRIS-${Date.now()}-${randomUUID().replace(/-/g,'')}`;
    const createdAt=new Date().toISOString();
    await client.create({_id:`donationTransaction.${orderId}`,_type:'donationTransaction',orderId,
      paymentMethod:MANUAL_METHOD,paymentProvider:MANUAL_PROVIDER,slug,programId:programs[0]._id,programName:programs[0].title||slug,
      amount,totalAmount:amount,donorName,donorPhone,fundraiserPhone,status:'pending',creationStatus:'created',isSandbox:false,
      createdAt,createdAtWib:new Date(createdAt).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'}),
      siteName:'Pondok Pesantren Aasyiqul Quran',siteUrl:'https://asyiq.ponpes.id'}, {visibility:'sync'});
    return ok({orderId,paymentMethod:MANUAL_METHOD,amount,paymentUrl:`/payment?order_id=${encodeURIComponent(orderId)}`});
  }catch{return fail('Pesanan belum dapat dibuat. Silakan coba lagi sebelum melakukan pembayaran.',503);}
}

type PublicOrder={orderId:string;paymentMethod:string;paymentProvider?:string;amount:number;status?:string;isSandbox?:boolean;manualReportedAt?:string;manualVerifiedAt?:string;manualNeedsCorrection?:boolean;lastVerifiedStatus?:string};
export async function readPaymentStatus(client:SanityClient,orderId:string):Promise<Result>{
  if(!MANUAL_ORDER.test(orderId)&&!LEGACY_ORDER.test(orderId))return fail('Nomor pesanan tidak valid.',400);
  try{
    const matches=await client.fetch<PublicOrder[]>(`*[_type=="donationTransaction" && orderId==$orderId][0...2]{orderId,paymentMethod,paymentProvider,amount,status,isSandbox,manualReportedAt,manualVerifiedAt,manualNeedsCorrection,lastVerifiedStatus}`,{orderId});
    if(matches.length!==1)return fail('Pesanan tidak ditemukan atau perlu diperiksa pengurus.',404);
    const t=matches[0];
    if(t.paymentProvider===MANUAL_PROVIDER&&t.paymentMethod===MANUAL_METHOD&&MANUAL_ORDER.test(orderId)){
      return ok({orderId,amount:t.amount,totalAmount:t.amount,paymentMethod:MANUAL_METHOD,status:manualStatus(t),isSandbox:false,manual:true,needsCorrection:t.manualNeedsCorrection===true});
    }
    if(LEGACY_ORDER.test(orderId)&&(t.status==='success'||t.status==='completed'||t.status==='sandbox_completed'||t.lastVerifiedStatus==='completed')){
      return ok({orderId,amount:t.amount,paymentMethod:t.paymentMethod,status:'completed',isSandbox:t.isSandbox??null,manual:false});
    }
    return fail('Metode pembayaran lama sudah tidak tersedia. Jika dana telah terpotong, jangan membayar ulang; hubungi pengurus dengan nomor pesanan ini.',410);
  }catch{return fail('Status belum dapat diperiksa. Jangan membayar ulang.',503);}
}

export async function submitManualReport(client:SanityClient,body:unknown):Promise<Result>{
  if(!object(body))return fail('Data tidak valid.');
  const orderId=typeof body.orderId==='string'?body.orderId:'';
  const ref=normalizeReference(body.reference);
  const paidAt=parseWibDate(body.paidAt);
  if(!MANUAL_ORDER.test(orderId)||!ref||!paidAt)return fail('Nomor pesanan, referensi pembayaran, atau waktu WIB tidak valid.');
  try{
    const t=await client.getDocument<{_id:string;_rev:string;status:string;paymentProvider:string;paymentMethod:string;manualReportedAt?:string;createdAt:string}>(`donationTransaction.${orderId}`);
    if(!t||t.paymentProvider!==MANUAL_PROVIDER||t.paymentMethod!==MANUAL_METHOD)return fail('Pesanan tidak ditemukan.',404);
    if(t.status!=='pending'||t.manualReportedAt)return fail('Laporan sudah dikirim atau pesanan sudah ditutup. Jangan bayar ulang.',409);
    if(Date.parse(paidAt)<Date.parse(t.createdAt)-60_000)return fail('Waktu pembayaran tidak boleh lebih awal dari pesanan.');
    await client.patch(t._id).ifRevisionId(t._rev).set({manualReferenceHash:await referenceHash(ref),manualReferenceSuffix:ref.slice(-4),manualNeedsCorrection:false,manualPaidAt:paidAt,manualReportedAt:new Date().toISOString()}).commit({visibility:'sync'});
    return ok({status:'review'});
  }catch{return fail('Laporan belum dapat disimpan. Muat ulang status pesanan sebelum mengirim ulang.',503);}
}
