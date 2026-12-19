import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import {
  createLocalSupabaseClient,
  isLocalDevSandboxEnabled,
} from "@/lib/local-dev-db";

export function createPublicSupabaseClient(): SupabaseClient | null {
  const { supabaseUrl, supabaseAnonKey, isSupabaseConfigured } = getPublicEnv();
  if (!isSupabaseConfigured) {
    if (isLocalDevSandboxEnabled()) {
      return createLocalSupabaseClient({
        actingUserId: null,
        isAdminClient: true,
      }) as unknown as SupabaseClient;
    }
    return null;
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
