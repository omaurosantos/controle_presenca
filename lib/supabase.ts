import "server-only";

import { createClient } from "@supabase/supabase-js";

export function createSupabaseAdminClient() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY nas variáveis de ambiente.",
    );
  }

  // The service-role key stays server-side and lets API routes perform the
  // transactional writes while RLS remains closed to public clients.
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export function isSupabaseConfigError(error: unknown) {
  return (
    error instanceof Error &&
    error.message.includes("SUPABASE_URL") &&
    error.message.includes("SUPABASE_SERVICE_ROLE_KEY")
  );
}
