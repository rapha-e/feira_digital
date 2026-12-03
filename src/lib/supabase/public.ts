import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { FALLBACK_SUPABASE_ANON_KEY, FALLBACK_SUPABASE_URL } from "./config";

/**
 * Cliente Supabase stateless (somente leitura pública, sem cookies).
 * Permite cache/ISR em rotas públicas (`/[slug]`, `/sitemap.xml`) sem forçar renderização dinâmica.
 */
export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || FALLBACK_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || FALLBACK_SUPABASE_ANON_KEY;

  return createSupabaseClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
