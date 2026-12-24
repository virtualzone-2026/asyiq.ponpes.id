import { createClient } from '@supabase/supabase-js';

function createAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Konfigurasi Supabase belum lengkap.');
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}

let admin: ReturnType<typeof createAdmin> | undefined;

export function getSupabaseAdmin() {
  return admin ??= createAdmin();
}
