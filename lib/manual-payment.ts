export const MANUAL_METHOD = 'manual_qris';
export const MANUAL_PROVIDER = 'gopay_manual';
export const QRIS_IMAGE = '/images/qris-gopay-lembaga.jpeg';
export const QRIS_RECIPIENT = 'PPM AASYIQUL QURAN SIRAMP';
export const MIN_AMOUNT = 500;
export const MAX_AMOUNT = 10_000_000;
export const MANUAL_ORDER = /^INV-QRIS-\d{13}-[a-f0-9]{32}$/;
export const LEGACY_ORDER = /^INV-[A-Z]+-\d{13}-[a-f0-9]{12}$/;

export function parseAmount(value: unknown): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' && /^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(value.trim()) ? Number(value.trim().replace(/\./g, '')) : NaN;
  return Number.isSafeInteger(n) && n >= MIN_AMOUNT && n <= MAX_AMOUNT ? n : null;
}
export function normalizeReference(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 100) return null;
  const ref = value.trim().toUpperCase().replace(/[\s-]/g, '');
  return /^[A-Z0-9]{6,64}$/.test(ref) ? ref : null;
}
export async function referenceHash(value: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}
export function parseWibDate(value: unknown): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const time = Date.parse(value + ':00+07:00');
  if (!Number.isFinite(time) || time > Date.now() + 5 * 60_000) return null;
  // Reject normalized dates such as February 31.
  const canonical = new Date(time + 7 * 3600_000).toISOString().slice(0, 16);
  return canonical === value ? new Date(time).toISOString() : null;
}
export function manualStatus(t: { status?: string; manualReportedAt?: string; manualVerifiedAt?: string }) {
  if (t.status === 'success' && t.manualVerifiedAt) return 'completed';
  if (t.status === 'failed') return 'canceled';
  return t.manualReportedAt ? 'review' : 'pending';
}
export function phone(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 40) return null;
  if (!value.trim()) return '';
  if (!/^[+\d\s().-]+$/.test(value)) return null;
  const digits = value.replace(/\D/g, '');
  return digits.length >= 9 && digits.length <= 15 ? digits : null;
}
