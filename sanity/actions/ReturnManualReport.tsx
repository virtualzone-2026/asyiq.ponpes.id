import { useState } from 'react';
import { useClient, useCurrentUser, type DocumentActionProps } from 'sanity';
import { MANUAL_PROVIDER, MANUAL_METHOD, MANUAL_ORDER } from '../../lib/manual-payment';

export function ReturnManualReport(props:DocumentActionProps) {
  const client=useClient({apiVersion:'2026-09-30'}).withConfig({useCdn:false,perspective:'published'});
  const user=useCurrentUser();
  const [open,setOpen]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const d=props.published;
  if(!d||d.paymentProvider!==MANUAL_PROVIDER||d.paymentMethod!==MANUAL_METHOD||d.status!=='pending'||!d.manualReportedAt)return null;
  const permitted=!!user?.roles.some(r=>r.name==='administrator')&&!(process.env.NEXT_PUBLIC_MANUAL_PREVIEW==='1'&&client.config().dataset==='production');
  async function returnReport(){
    if(!permitted||busy||!d||props.draft)return;
    setBusy(true);setError('');
    try{
      const fresh=await client.getDocument(d._id);
      if(!fresh||fresh.paymentProvider!==MANUAL_PROVIDER||fresh.paymentMethod!==MANUAL_METHOD||fresh.status!=='pending'||!fresh.manualReportedAt||!MANUAL_ORDER.test(String(fresh.orderId)))throw new Error('Data pesanan berubah.');
      await client.patch(fresh._id).ifRevisionId(fresh._rev).unset(['manualReportedAt','manualPaidAt','manualReferenceHash','manualReferenceSuffix']).set({manualNeedsCorrection:true,manualCorrectionAt:new Date().toISOString()}).commit({visibility:'sync'});
      setOpen(false);props.onComplete();
    }catch{setError('Laporan belum dapat dikembalikan. Muat ulang pesanan.');}
    finally{setBusy(false);}
  }
  return {label:'Minta perbaikan laporan',disabled:!permitted||Boolean(props.draft),onHandle:()=>setOpen(true),
    dialog:open?{type:'dialog' as const,header:'Kembalikan laporan (tanpa membatalkan pembayaran)',onClose:()=>{if(!busy)setOpen(false)},content:<div style={{padding:16,display:'grid',gap:12}}><p>Gunakan jika referensi atau waktu pembayaran tidak cocok. Donatur akan diminta memperbaiki laporan, bukan membayar lagi.</p>{error&&<p role="alert">{error}</p>}<button disabled={busy} onClick={()=>void returnReport()} style={{padding:10,background:'#047857',color:'white'}}>{busy?'Menyimpan…':'Kembalikan laporan'}</button><button disabled={busy} onClick={()=>setOpen(false)}>Batal</button></div>}:null};
}
