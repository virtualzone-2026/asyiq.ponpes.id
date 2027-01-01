'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { QRIS_IMAGE, QRIS_RECIPIENT } from '@/lib/manual-payment';
interface Payment { orderId: string; amount: number; status: 'pending'|'review'|'completed'|'canceled'; manual: boolean; needsCorrection?: boolean; isSandbox: boolean|null }
const rupiah = (n:number) => `Rp ${n.toLocaleString('id-ID')}`;
export default function PaymentPage() {return <Suspense fallback={<p role="status" className="p-8 text-center">Memuat pesanan…</p>}><OrderRoute/></Suspense>;}
function OrderRoute(){const orderId=useSearchParams().get('order_id')?.trim()||'';return <OrderDetails key={orderId} orderId={orderId}/>;}
function OrderDetails({orderId}:{orderId:string}){
  const [payment,setPayment]=useState<Payment|null>(null);
  const [error,setError]=useState(orderId?'':'Nomor pesanan tidak tersedia.');
  const [reference,setReference]=useState('');
  const [paidAt,setPaidAt]=useState('');
  const [sending,setSending]=useState(false);
  const [reportError,setReportError]=useState('');
  const [reported,setReported]=useState(false);
  const [reload,setReload]=useState(0);
  useEffect(()=>{
    if(!orderId)return;
    const controller=new AbortController();
    let timer: ReturnType<typeof setTimeout>|undefined;
    async function check(){
      let retry=true;
      try{
        const res=await fetch(`/api/payment-status?order_id=${encodeURIComponent(orderId)}`,{cache:'no-store',signal:controller.signal});
        const data=await res.json();
        if(controller.signal.aborted)return;
        if(!res.ok||!data.success){
          setPayment(null);setError(data.error||'Status belum dapat diperiksa.');
          retry=![400,404,409,410].includes(res.status);return;
        }
        setPayment(data);setError('');
        if(data.status==='pending' && data.needsCorrection===true) setReported(false);
        if(data.status==='completed'){
          retry=false;
          if(data.isSandbox===false)window.location.replace(`/thank-you?order_id=${encodeURIComponent(orderId)}`);
        }
        if(data.status==='canceled')retry=false;
      }catch{if(!controller.signal.aborted){setError('Koneksi terganggu. Jangan membayar ulang.');setPayment(null);}}
      finally{if(!controller.signal.aborted&&retry)timer=setTimeout(()=>{void check()},15000);}
    }
    void check();return()=>{controller.abort();clearTimeout(timer)};
  },[orderId,reload]);
  async function report(event:React.FormEvent){
    event.preventDefault();if(sending||reported)return;
    setSending(true);setReportError('');
    try{
      const res=await fetch('/api/manual-payment-report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId,reference,paidAt}),signal:AbortSignal.timeout(20000)});
      const data=await res.json();
      if(!res.ok||!data.success){setReportError(data.error||'Laporan belum terkirim.');return;}
      setReported(true);setReference('');setPaidAt('');setReload(n=>n+1);
    }catch{setReportError('Koneksi terputus. Periksa status sebelum mengirim ulang. Jangan membayar ulang.');}
    finally{setSending(false);}
  }
  return <div className="min-h-screen bg-gray-50 px-4 py-8 text-gray-900">
    <section className="mx-auto max-w-lg rounded-2xl border bg-white p-5 shadow-sm space-y-5">
      <h1 className="text-2xl font-bold">Selesaikan Donasi</h1>
      {error&&<p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}
      {!payment&&!error&&<p role="status">Memuat pesanan…</p>}
      {orderId&&<p className="break-all text-xs text-gray-500">No. pesanan: {orderId}. Simpan tautan halaman ini untuk memeriksa status.</p>}
      {payment&&<>
        <div className="rounded-xl bg-gray-50 p-4"><p>Nominal donasi</p><strong className="text-2xl">{rupiah(payment.amount)}</strong></div>
        {payment.manual&&payment.status==='pending'&&!reported&&<>
          {!payment.needsCorrection ? <div className="text-center space-y-2">
            <p className="font-bold">1. Bayar melalui QRIS resmi lembaga</p>
            <Image src={QRIS_IMAGE} width={1129} height={1600} alt={`QRIS GoPay resmi ${QRIS_RECIPIENT}`} unoptimized className="mx-auto h-auto w-full max-w-[320px] rounded-lg"/>
            <a href={QRIS_IMAGE} download="QRIS-Asyiqul-Quran.jpeg" className="inline-block text-emerald-700 underline">Simpan gambar QRIS</a>
            <p className="text-sm text-gray-600">Periksa nama penerima <strong>{QRIS_RECIPIENT}</strong> dan masukkan nominal tepat {rupiah(payment.amount)}. Jika sudah membayar, jangan scan untuk membayar lagi.</p>
          </div> : <p role="status" className="rounded-lg bg-amber-50 p-4">Pengurus meminta perbaikan laporan karena data transaksi belum cocok. Jika sudah membayar, jangan membayar ulang. Periksa kembali referensi dan waktu pada bukti pembayaran Anda.</p>}
          <form onSubmit={report} className="space-y-3 border-t pt-4">
            <h2 className="font-semibold">2. Laporkan pembayaran</h2>
            <p className="text-sm text-gray-600">Ambil nomor referensi/RRN dari detail transaksi berhasil. Pengurus akan mencocokkannya dengan transaksi masuk. Jangan kirim PIN, OTP, atau data rekening.</p>
            <label className="block text-sm font-semibold">Nomor referensi/RRN <input required minLength={6} maxLength={100} value={reference} onChange={e=>setReference(e.target.value)} className="mt-1 block w-full rounded border p-2" autoComplete="off"/></label>
            <label className="block text-sm font-semibold">Tanggal dan waktu pembayaran (WIB) <input required type="datetime-local" value={paidAt} onChange={e=>setPaidAt(e.target.value)} className="mt-1 block w-full rounded border p-2"/></label>
            {reportError&&<p role="alert" className="text-sm text-red-700">{reportError}</p>}
            <button disabled={sending} className="w-full rounded-lg bg-emerald-700 p-3 font-semibold text-white disabled:opacity-50">{sending?'Mengirim…':'Saya sudah membayar – kirim konfirmasi'}</button>
          </form>
        </>}
        {(payment.status==='review'||(reported&&payment.status==='pending'))&&<p role="status" className="rounded-lg bg-amber-50 p-4 text-amber-900">Laporan diterima, menunggu verifikasi pengurus. Donasi belum dikonfirmasi. Jangan membayar ulang; simpan tautan ini untuk mengecek status.</p>}
        {payment.status==='canceled'&&<p role="status" className="text-red-700">Pesanan ditutup. Jika dana telah terpotong, hubungi pengurus; jangan membayar ulang.</p>}
        {payment.status==='completed'&&<p role="status" className="text-emerald-700">{payment.isSandbox===false?'Donasi terverifikasi. Membuka halaman terima kasih…':'Transaksi lama/percobaan telah selesai.'}</p>}
      </>}
      <button onClick={()=>setReload(n=>n+1)} className="text-sm text-emerald-700 underline">Periksa ulang status</button>
      <div><Link href="/bantuan" className="text-sm underline">Bantuan pembayaran</Link></div>
      <Link href="/" className="text-sm underline">Kembali ke beranda</Link>
    </section>
  </div>;
}
