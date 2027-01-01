import { useState } from 'react';
import { useClient, useCurrentUser, type DocumentActionProps } from 'sanity';
import { confirmManualDonation } from '../../lib/manual-approval';
import { MANUAL_METHOD, MANUAL_PROVIDER, QRIS_RECIPIENT } from '../../lib/manual-payment';

export function ConfirmManualDonation(props:DocumentActionProps) {
  const client=useClient({apiVersion:'2026-09-30'}).withConfig({useCdn:false,perspective:'published'});
  const user=useCurrentUser();
  const [open,setOpen]=useState(false);
  const [reference,setReference]=useState('');
  const [amount,setAmount]=useState('');
  const [matched,setMatched]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const doc=props.published;
  if(!doc||doc.paymentMethod!==MANUAL_METHOD||doc.paymentProvider!==MANUAL_PROVIDER||doc.status!=='pending')return null;
  const canVerify=!!user?.roles.some(r=>r.name==='administrator');
  const reported=!!doc.manualReportedAt;
  const previewBlocked=process.env.NEXT_PUBLIC_MANUAL_PREVIEW==='1' && client.config().dataset==='production';
  function close(){if(busy)return;setOpen(false);setReference('');setAmount('');setMatched(false);setError('');}
  async function confirm(event:React.FormEvent){
    event.preventDefault();if(busy||!matched||!canVerify||!user||!reported||previewBlocked||!doc)return;
    setBusy(true);setError('');
    try{await confirmManualDonation(client,doc._id,reference,amount,user.id);setOpen(false);props.onComplete();}
    catch(e){setError(e instanceof Error?e.message:'Konfirmasi belum berhasil.');}
    finally{setBusy(false)}
  }
  return {
    label:'Verifikasi QRIS manual',
    disabled:!reported||!canVerify||previewBlocked||Boolean(props.draft),
    title:previewBlocked?'Verifikasi produksi tidak tersedia dari Preview.':!canVerify?'Hanya administrator Sanity yang dapat mengonfirmasi.':!reported?'Menunggu laporan donatur.':props.draft?'Pesanan memiliki draf; periksa sebelum verifikasi.':'Cocokkan dengan transaksi masuk GoPay Merchant.',
    onHandle:()=>setOpen(true),
    dialog:open?{type:'dialog' as const,header:'Verifikasi pembayaran QRIS',onClose:close,content:
      <form onSubmit={confirm} style={{display:'grid',gap:12,padding:16}}>
        <p>Periksa transaksi masuk di GoPay Merchant atas nama <strong>{QRIS_RECIPIENT}</strong>. Jangan mengonfirmasi hanya berdasarkan laporan atau tangkapan layar donatur.</p>
        <p>Nominal pesanan: <strong>Rp {Number(doc.amount).toLocaleString('id-ID')}</strong>. Referensi berakhir <strong>{String(doc.manualReferenceSuffix||'-')}</strong>.</p>
        <p>Waktu yang dilaporkan: {doc.manualPaidAt?new Date(String(doc.manualPaidAt)).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'}):'-'} WIB.</p>
        <label>Nomor referensi/RRN dalam riwayat merchant<input required value={reference} onChange={e=>setReference(e.target.value)} maxLength={100} style={{display:'block',width:'100%',padding:8,border:'1px solid #aaa'}} /></label>
        <label>Nominal yang diterima (rupiah)<input required type="number" min={500} max={10000000} step={1} value={amount} onChange={e=>setAmount(e.target.value)} style={{display:'block',width:'100%',padding:8,border:'1px solid #aaa'}} /></label>
        <label><input type="checkbox" checked={matched} onChange={e=>setMatched(e.target.checked)}/> Saya memastikan transaksi ini berhasil, waktu dan nominal cocok, dan belum digunakan untuk donasi lain.</label>
        {error&&<p role="alert" style={{color:'#b91c1c'}}>{error}</p>}
        <button type="submit" disabled={!matched||busy} style={{padding:12,background:'#047857',color:'#fff',opacity:(!matched||busy)?0.5:1}}>{busy?'Menyimpan…':'Konfirmasi donasi masuk'}</button>
        <button type="button" disabled={busy} onClick={close}>Batal</button>
      </form>
    }:null,
  };
}
