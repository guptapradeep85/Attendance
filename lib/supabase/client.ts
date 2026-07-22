import { createBrowserClient as createSupabaseBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "@/lib/supabase/env";

export function createBrowserClient() {
  const env = getSupabaseEnv();
  if (!env)
    throw new Error(
      "Supabase is not configured. Add the required environment variables.",
    );
  return createSupabaseBrowserClient<Database>(env.url, env.anonKey);
}
