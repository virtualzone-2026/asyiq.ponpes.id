import { MANUAL_METHOD, MANUAL_PROVIDER } from './manual-payment';

export const DEFAULT_COMMISSION_RATE = 0.1;

// Preserve the existing profile convention: 10 or 0.1 = 10%.
export function normalizeCommissionRate(input?: number | null): number {
  const rate=Number(input);
  if (!Number.isFinite(rate) || rate<=0) return DEFAULT_COMMISSION_RATE;
  return Math.min(rate>1 ? rate/100 : rate,1);
}

export function manualCommissionSnapshot(amount:number,profileRate?:number|null) {
  const manualCommissionRate=normalizeCommissionRate(profileRate);
  return {manualCommissionRate,manualCommissionAmount:Math.round(amount*manualCommissionRate)};
}

type Profile = {_id:string;status?:string};
// Only published approval is effective; multiple approved records are ambiguous.
export function resolveCommissionProfile<T extends Profile>(candidates?:T[]|null):T|null {
  const published=(candidates??[]).filter(p=>p?._id&&!p._id.startsWith('drafts.'));
  const approved=published.filter(p=>p.status==='approved');
  return approved.length===1?approved[0]:approved.length===0&&published.length===1?published[0]:null;
}

// Used by both financial endpoints. New manual gifts follow the immutable document ID
// if the fundraiser changes phone; older gifts retain the pre-existing phone lookup.
export const FUNDRAISER_PHONE_MATCH=`(
  phone == $phoneInternational || phone == $phoneLocal || phone == $phonePlus ||
  phone == $phoneRaw || phone == $phoneDigits
)`;
export const COMMISSION_DONATION_MATCH=`(
  fundraiserPhone == $phoneInternational || fundraiserPhone == $phoneLocal ||
  fundraiserPhone == $phonePlus || fundraiserPhone == $phoneRaw || fundraiserPhone == $phoneDigits ||
  manualFundraiserId in *[_type == "fundraiser" && !(_id in path("drafts.**")) && ${FUNDRAISER_PHONE_MATCH}]._id
)`;
export const COMMISSION_DONATION_FIELDS=`amount, status, paymentMethod, paymentProvider,
  manualFundraiserStatus, manualVerifiedAt, manualFundraiserId, manualCommissionRate, manualCommissionAmount`;

export type CommissionDonation = {
  amount?:number; status?:string; paymentMethod?:string|null; paymentProvider?:string|null;
  manualFundraiserStatus?:string|null; manualVerifiedAt?:string|null; manualFundraiserId?:string|null;
  manualCommissionRate?:number|null; manualCommissionAmount?:number|null;
};

// Successful legacy gifts retain their existing aggregate calculation (no migration).
// Manual gifts earn commission only if credited by the administrator at verification.
// PR #3 recorded 10% rounded per gift; preserve that known increment for pre-fix
// manual records explicitly marked credited, without retroactively repricing them.
export function summarizeFundraiserCommission<T extends CommissionDonation>(
  items:readonly T[],profileId:string,profileRate?:number|null
) {
  const donations:T[]=[];
  let totalEarnings=0, legacyEarnings=0, manualCommission=0;
  for (const item of items) {
    if(item.status!=='success') continue;
    const amount=Number(item.amount??0);
    if(!Number.isFinite(amount)||amount<=0) continue;
    const manual=item.paymentProvider===MANUAL_PROVIDER||item.paymentMethod===MANUAL_METHOD||item.manualFundraiserStatus!=null||item.manualFundraiserId!=null;
    if(manual){
      if(item.manualFundraiserStatus!=='credited'||!item.manualVerifiedAt) continue;
      const id=item.manualFundraiserId;
      const rate=item.manualCommissionRate;
      const fee=item.manualCommissionAmount;
      if(id==null&&rate==null&&fee==null){
        // Old manual credit was actually incremented at 10%, not today's profile rate.
        manualCommission+=Math.round(amount*DEFAULT_COMMISSION_RATE);
      } else {
        // Invalid or incomplete snapshots must not create an entitlement.
        if(id!==profileId||typeof rate!=='number'||!Number.isFinite(rate)||rate<=0||rate>1||
            typeof fee!=='number'||!Number.isSafeInteger(fee)||fee<0||fee!==Math.round(amount*rate)) continue;
        manualCommission+=fee;
      }
    } else {
      legacyEarnings+=amount;
    }
    donations.push(item);
    totalEarnings+=amount;
  }
  const commissionRate=normalizeCommissionRate(profileRate);
  return {donations,totalEarnings,commissionRate,totalCommission:Math.max(0,Math.round(legacyEarnings*commissionRate)+manualCommission)};
}

// Shared payout balance, preserving the legacy feePaid/history overlap rule.
export function summarizeCommissionBalance(totalCommission:number,withdrawals:readonly {amount?:number;status?:string}[],feePaid?:number|null) {
  let paidFromHistory=0, pendingWithdrawal=0;
  for(const item of withdrawals){
    const status=String(item.status??'').trim().toLowerCase();
    const amount=Number(item.amount??0);
    if(status!=='paid'&&status!=='completed'&&status!=='pending'&&status!=='approved') continue;
    if(!Number.isFinite(amount)||amount<0) throw new Error('Riwayat pencairan perlu diperiksa.');
    if(status==='paid'||status==='completed') paidFromHistory+=amount;
    else pendingWithdrawal+=amount;
  }
  const legacyFeePaid=Number(feePaid??0);
  if(!Number.isFinite(legacyFeePaid)||legacyFeePaid<0||!Number.isFinite(totalCommission)) throw new Error('Saldo komisi perlu diperiksa.');
  const totalWithdrawn=Math.max(legacyFeePaid,paidFromHistory);
  return {totalWithdrawn,pendingWithdrawal,availableCommission:Math.max(0,totalCommission-totalWithdrawn-pendingWithdrawal)};
}
