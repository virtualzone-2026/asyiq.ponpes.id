import test from 'node:test';
import assert from 'node:assert/strict';
import type { SanityClient } from '@sanity/client';
import { MANUAL_ORDER, MANUAL_METHOD, MANUAL_PROVIDER, parseAmount, parseWibDate, referenceHash, normalizeReference, manualStatus, phone } from '../lib/manual-payment';
import { confirmManualDonation } from '../lib/manual-approval';

const orderId='INV-QRIS-1735689600000-0123456789abcdef0123456789abcdef';
const id='donationTransaction.'+orderId;
const ref='TEST123456789';
test('only safe whole-rupiah amounts within existing QRIS limits',()=>{
  for(const v of [0,499,10000001,1000.5,Infinity,'1e3','1,000','1.50','Rp 500'])assert.equal(parseAmount(v),null);
  assert.equal(parseAmount(500),500);assert.equal(parseAmount('10.000.000'),10000000);
});
test('manual capability IDs cannot be confused with Pakasir invoices',()=>{
  assert.equal(MANUAL_ORDER.test(orderId),true);assert.equal(MANUAL_ORDER.test('INV-QRIS-1735689600000-0123456789ab'),false);
});
test('no raw references or invalid times accepted',async()=>{
  assert.equal(normalizeReference(' test-123456789 '),ref);
  assert.equal(normalizeReference('<script>'),null);
  assert.equal((await referenceHash(ref)).length,64);
  assert.equal(parseWibDate('2026-02-31T10:00'),null);assert.equal(parseWibDate('2099-01-01T10:00'),null);
  assert.equal(parseWibDate('2026-01-01T10:30'),'2026-01-01T03:30:00.000Z');
  assert.equal(phone('abc0812'),null);assert.equal(phone('0812 3456 7890'),'081234567890');
});
test('report and unverified success never count as verified payment',()=>{
  assert.equal(manualStatus({status:'pending'}),'pending');
  assert.equal(manualStatus({status:'pending',manualReportedAt:'now'}),'review');
  assert.equal(manualStatus({status:'success'}),'pending');
  assert.equal(manualStatus({status:'success',manualVerifiedAt:'now'}),'completed');
});
type MockOrder={_id:string;_rev:string;orderId:string;paymentMethod:string;paymentProvider:string;status:string;amount:number;slug:string;programId:string;donorName:string;fundraiserPhone:string;manualReportedAt:string;manualPaidAt:string;manualReferenceHash:string};
async function mock(overrides:Partial<MockOrder>={},duplicate=false,referrer=true){
 const order:MockOrder={_id:id,_rev:'rev1',orderId,paymentMethod:MANUAL_METHOD,paymentProvider:MANUAL_PROVIDER,status:'pending',amount:10000,slug:'fixture',programId:'testProgram',donorName:'Hamba Allah',fundraiserPhone:referrer?'081234567890':'',manualReportedAt:'2026-01-01T04:00:00Z',manualPaidAt:'2026-01-01T03:30:00Z',manualReferenceHash:await referenceHash(ref),...overrides};
 const program={_id:'testProgram',_rev:'rev2',slug:{current:'fixture'},collectedRaw:8000,donors:[]};
 const ops:{type:string;id?:string;value?:unknown}[]=[];
 const commits:{visibility?:string}[]=[];
 let created=false;
 const tx={
  create(value:{_id:string}){ops.push({type:'create',value});return tx;},
  patch(id:string,fn:(p:object)=>unknown){
   const p={ifRevisionId(value:string){ops.push({type:'revision',id,value});return p;},set(value:object){ops.push({type:'set',id,value});return p;},setIfMissing(value:object){ops.push({type:'default',id,value});return p;},inc(value:object){ops.push({type:'inc',id,value});return p;},append(field:string,value:unknown[]){ops.push({type:'append:'+field,id,value});return p;}};
   fn(p);return tx;
  },
  async commit(options:{visibility?:string}){if(duplicate)throw new Error('document exists');created=true;commits.push(options);}
 };
 const client={getDocument:async(key:string)=>key===id?order:key===program._id?program:null,fetch:async()=>referrer?[{_id:'fundraiser',_rev:'rev3',status:'approved'}]:[],transaction:()=>tx} as unknown as SanityClient;
 return {client,ops,commits,wasCommitted:()=>created};
}
test('confirmation commits unique receipt lock, order, campaign, and fundraiser atomically',async()=>{
 const m=await mock();
 await confirmManualDonation(m.client,id,ref,'10000','admin-fixture');
 assert.equal(m.commits.length,1);
 assert.equal(m.ops[0].type,'create');
 assert.match((m.ops[0].value as {_id:string})._id,/^manualPaymentClaim\.[a-f0-9]{64}$/);
 assert.ok(m.ops.some(o=>o.id===id&&o.type==='set'&&(o.value as {status:string}).status==='success'));
 assert.deepEqual(m.ops.find(o=>o.id==='testProgram'&&o.type==='inc')?.value,{collectedRaw:10000});
 assert.deepEqual(m.ops.find(o=>o.id==='fundraiser'&&o.type==='inc')?.value,{totalDanaDihimpun:10000,sisaSaldoFee:1000,totalTransaksiSukses:1});
});
test('wrong amount/ref, missing report, legacy or verified documents cannot mutate',async()=>{
 for(const [fields,reference,amount] of [[{},'WRONG12345',10000],[{},ref,20000],[{manualReportedAt:''},ref,10000],[{paymentProvider:'pakasir'},ref,10000],[{status:'success'},ref,10000]] as const){
  const m=await mock(fields);
  await assert.rejects(()=>confirmManualDonation(m.client,id,reference,amount,'admin-fixture'));
  assert.equal(m.ops.length,0);assert.equal(m.wasCommitted(),false);
 }
});
test('duplicate reference or revision conflict fails without committing ledger',async()=>{
 const m=await mock({},true);
 await assert.rejects(()=>confirmManualDonation(m.client,id,ref,10000,'admin-fixture'),/belum tersimpan/);
 assert.equal(m.wasCommitted(),false);assert.equal(m.commits.length,0);
});
test('no referral never creates commission',async()=>{
 const m=await mock({},false,false);
 await confirmManualDonation(m.client,id,ref,10000,'admin-fixture');
 assert.equal(m.ops.some(o=>o.id==='fundraiser'),false);
});

import { createManualOrder, submitManualReport, readPaymentStatus } from '../lib/manual-order-service';
test('fixture donor checkout → report → administrator verification → verified status, without any live services',async()=>{
 const db=new Map<string,Record<string,unknown>>();
 db.set('program-fixture',{_id:'program-fixture',_rev:'p1',slug:{current:'fixture'},title:'Program fiktif',collectedRaw:0,donors:[]});
 // Mock the exact interface and apply patches only when tests request a commit.
 const clone=(x:Record<string,unknown>)=>structuredClone(x);
 const mutations:string[]=[];
 function patch(id:string){
  let rev:string|undefined;let set:Record<string,unknown>={};let inc:Record<string,number>={};let defaults:Record<string,unknown>={};let appended:unknown[]=[];
  const p={ifRevisionId(v:string){rev=v;return p;},set(v:Record<string,unknown>){set=v;return p;},setIfMissing(v:Record<string,unknown>){defaults=v;return p;},inc(v:Record<string,number>){inc=v;return p;},append(_field:string,v:unknown[]){appended=v;return p;},apply(target:Map<string,Record<string,unknown>>){const doc=target.get(id);assert.ok(doc);if(rev!==undefined&&doc._rev!==rev)throw Error('conflict');for(const [k,v] of Object.entries(defaults))if(doc[k]===undefined)doc[k]=v;Object.assign(doc,set);for(const [k,v]of Object.entries(inc))doc[k]=Number(doc[k])+v;if(appended.length)doc.donors=[...(doc.donors as unknown[]||[]),...appended];doc._rev=String(Math.random());mutations.push(id);},async commit(){p.apply(db);}};
  return p;
 }
 const client={async fetch(query:string,params:Record<string,unknown>){if(query.includes('_type == "program"'))return Array.from(db.values()).filter(d=>(d.slug as {current?:string}|undefined)?.current===params.slug);return Array.from(db.values()).filter(d=>d.orderId===params.orderId&&d._type==='donationTransaction');},async create(doc:Record<string,unknown>){db.set(String(doc._id),{...doc,_rev:'o1'});mutations.push(String(doc._id));},async getDocument(id:string){const d=db.get(id);return d?clone(d):null;},patch,transaction(){const actions:((target:Map<string,Record<string,unknown>>)=>void)[]=[];const tx={create(doc:Record<string,unknown>){actions.push(target=>{if(target.has(String(doc._id)))throw Error('duplicate');target.set(String(doc._id),doc)});return tx;},patch(id:string,fn:(p:ReturnType<typeof patch>)=>unknown){const p=patch(id);fn(p);actions.push(target=>p.apply(target));return tx;},async commit(){const target=new Map([...db].map(([k,v])=>[k,clone(v)]));actions.forEach(action=>action(target));db.clear();target.forEach((v,k)=>db.set(k,v));}};return tx}} as unknown as SanityClient;
 const bad=await createManualOrder(client,{slug:'fixture',amount:5000,paymentMethod:'qris'});assert.equal(bad.status,410);assert.equal(mutations.length,0);
 const created=await createManualOrder(client,{slug:'fixture',amount:7500,paymentMethod:MANUAL_METHOD});
 assert.equal(created.status,200);const newId=String(created.payload.orderId);assert.match(newId,MANUAL_ORDER);
 assert.equal((await readPaymentStatus(client,newId)).payload.status,'pending');
 const nowWib=new Date(Date.now()+7*3600000).toISOString().slice(0,16);
 const report=await submitManualReport(client,{orderId:newId,reference:ref,paidAt:nowWib});
 assert.equal(report.status,200);assert.equal((await readPaymentStatus(client,newId)).payload.status,'review');
 assert.equal(db.get('program-fixture')?.collectedRaw,0);
 assert.equal((await submitManualReport(client,{orderId:newId,reference:ref,paidAt:nowWib})).status,409);
 const pendingDoc=db.get('donationTransaction.'+newId)!;
 assert.equal(pendingDoc.manualReferenceHash,await referenceHash(ref));assert.equal(pendingDoc.manualReference,undefined);
 await confirmManualDonation(client,'donationTransaction.'+newId,ref,7500,'fixture-admin');
 assert.equal((await readPaymentStatus(client,newId)).payload.status,'completed');
 assert.equal(db.get('program-fixture')?.collectedRaw,7500);
 const publicStatus=await readPaymentStatus(client,newId);assert.equal(publicStatus.payload.manualReferenceHash,undefined);assert.equal(publicStatus.payload.donorName,undefined);
 await assert.rejects(()=>confirmManualDonation(client,'donationTransaction.'+newId,ref,7500,'fixture-admin'));
 assert.equal(db.get('program-fixture')?.collectedRaw,7500);
});
