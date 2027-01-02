import type { SanityClient } from '@sanity/client';
import { manualCommissionSnapshot } from './fundraiser-commission';
import { MANUAL_METHOD, MANUAL_ORDER, MANUAL_PROVIDER, normalizeReference, parseAmount, referenceHash } from './manual-payment';

type Order = {_id:string;_rev:string;orderId:string;paymentMethod:string;paymentProvider:string;status:string;amount:number;slug:string;programId:string;donorName?:string;fundraiserPhone?:string;manualReportedAt?:string;manualReferenceHash?:string;manualPaidAt?:string};
type Program = {_id:string;_rev:string;slug?:{current?:string};collectedRaw?:number;donors?:{_key?:string;orderId?:string}[]};
type Fundraiser = {_id:string;_rev:string;status?:string;commissionRate?:number};

function requireCondition(value: unknown, message:string): asserts value {
  if (!value) throw new Error(message);
}
export async function confirmManualDonation(client:SanityClient, id:string, reference:string, verifiedAmount:unknown, verifier:string) {
  const cleaned=normalizeReference(reference);
  const amount=parseAmount(verifiedAmount);
  requireCondition(cleaned && amount !== null && verifier, 'Masukkan referensi dan nominal dari riwayat merchant.');
  const order=await client.getDocument<Order>(id);
  requireCondition(order && id===`donationTransaction.${order.orderId}` && MANUAL_ORDER.test(order.orderId) && order.paymentProvider===MANUAL_PROVIDER && order.paymentMethod===MANUAL_METHOD, 'Bukan pesanan QRIS manual.');
  requireCondition(order.status==='pending' && order.manualReportedAt && order.manualPaidAt && order.manualReferenceHash, 'Pesanan belum dilaporkan atau sudah selesai.');
  const hash=await referenceHash(cleaned);
  requireCondition(hash===order.manualReferenceHash && amount===order.amount, 'Referensi atau nominal dari merchant tidak cocok dengan laporan donatur.');
  requireCondition(Number.isFinite(Date.parse(order.manualPaidAt)), 'Waktu pembayaran tidak valid.');
  const program=await client.getDocument<Program>(order.programId);
  requireCondition(program && program.slug?.current===order.slug && !program._id.startsWith('drafts.'), 'Program asal tidak ditemukan atau berubah; periksa sebelum mengonfirmasi.');
  requireCondition((typeof program.collectedRaw==='number' && Number.isSafeInteger(program.collectedRaw) && program.collectedRaw>=0 && Number.isSafeInteger(program.collectedRaw+amount)) || (program.collectedRaw===undefined && (!program.donors||program.donors.length===0)), 'Total program perlu diperiksa sebelum diperbarui.');
  const donorKey=`donor-${order.orderId}`;
  requireCondition(!program.donors?.some(d=>d._key===donorKey||d.orderId===order.orderId), 'Donasi telah tercatat di program. Jangan konfirmasi ulang.');
  let fundraiser:Fundraiser|undefined;
  let fundraiserStatus='none';
  if (order.fundraiserPhone) {
    const raw=order.fundraiserPhone.replace(/\D/g,'');
    const international=raw.startsWith('0')?`62${raw.slice(1)}`:raw.startsWith('8')?`62${raw}`:raw;
    const local=international.startsWith('62')?`0${international.slice(2)}`:raw;
    const variants=[raw,international,local, `+${international}`];
    const found=await client.fetch<Fundraiser[]>(`*[_type=="fundraiser" && status=="approved" && !(_id in path("drafts.**")) && phone in $variants][0...2]{_id,_rev,status,commissionRate}`,{variants});
    requireCondition(found.length<=1,'Nomor fundraiser ganda; periksa sebelum mengonfirmasi.');
    fundraiser=found.find(f=>f.status==='approved'&&!f._id.startsWith('drafts.'));
    fundraiserStatus=fundraiser?'credited':'not_approved_or_missing';
  }

  const commission=fundraiser?manualCommissionSnapshot(amount,fundraiser.commissionRate):undefined;
  const verifiedAt=new Date().toISOString();
  // Strict create (not createIfNotExists) is a cross-order one-payment lock.
  // All ledger mutations are in the same transaction; any conflict rolls all back.
  const mutation=client.transaction()
    .create({_id:`manualPaymentClaim.${hash}`,_type:'manualPaymentClaim',orderId:order.orderId,verifiedAt})
    .patch(order._id,p=>p.ifRevisionId(order._rev).set({
      status:'success',manualVerifiedAt:verifiedAt,manualVerifiedBy:verifier,
      paidAt:order.manualPaidAt,completedAt:verifiedAt,manualFundraiserStatus:fundraiserStatus,
      ...(fundraiser&&commission?{manualFundraiserId:fundraiser._id,...commission}:{}),
      sheetSyncStatus:'manual',whatsappReceiptStatus:'manual',
    }))
    .patch(program._id,p=>p.ifRevisionId(program._rev).setIfMissing({collectedRaw:0,donors:[]}).inc({collectedRaw:amount}).append('donors',[{
      _key:donorKey,_type:'donor',orderId:order.orderId,name:order.donorName||'Hamba Allah',amount,
      date:new Date(order.manualPaidAt!).toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'long',year:'numeric'}),
      paymentMethod:'QRIS',
    }]));
  if(fundraiser&&commission) mutation.patch(fundraiser._id,p=>p.ifRevisionId(fundraiser!._rev).setIfMissing({totalDanaDihimpun:0,sisaSaldoFee:0,totalTransaksiSukses:0}).inc({totalDanaDihimpun:amount,sisaSaldoFee:commission.manualCommissionAmount,totalTransaksiSukses:1}));
  try {
    await mutation.commit({visibility:'sync'});
  } catch {
    // A commit can report a timeout after succeeding. Read only the order to distinguish.
    const updated=await client.getDocument<Order & {manualVerifiedAt?:string}>(id).catch(()=>null);
    if(updated?.status==='success'&&updated.manualVerifiedAt)return;
    throw new Error('Konfirmasi belum tersimpan. Referensi mungkin sudah dipakai atau data berubah. Muat ulang dan periksa riwayat merchant; jangan konfirmasi ganda.');
  }
}
