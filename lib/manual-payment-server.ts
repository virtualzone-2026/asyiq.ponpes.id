import { createClient } from '@sanity/client';
import { NextResponse } from 'next/server';

const token = process.env.SANITY_API_WRITE_TOKEN?.trim() || '';
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || 'production';
export const manualClient = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim() || 'lsnco71s',
  dataset, useCdn: false, apiVersion: '2026-09-30',
  token: token || undefined, timeout: 15000, maxRetries: 0,
  perspective: 'published',
});
export function configured() {
  // Preview deployments must never create or read private production orders.
  return Boolean(token) && !(process.env.VERCEL_ENV === 'preview' && dataset === 'production');
}
export const reply = (data: unknown, status = 200) => NextResponse.json(data, {
  status, headers: { 'Cache-Control': 'no-store, private', 'Referrer-Policy': 'no-referrer' },
});
export const fail = (error: string, status = 400) => reply({ success: false, error }, status);
export function sameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  return !origin || origin === new URL(req.url).origin;
}
