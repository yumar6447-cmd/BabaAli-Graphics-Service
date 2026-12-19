import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env.server";
import {
  createLocalSupabaseClient,
  isLocalDevSandboxEnabled,
} from "@/lib/local-dev-db";

export function createAdminSupabaseClient(): SupabaseClient | null {
  const { supabaseUrl, serviceRoleKey, isAdminConfigured } = getServerEnv();
  if (!isAdminConfigured) {
    if (isLocalDevSandboxEnabled()) {
      return createLocalSupabaseClient({
        actingUserId: null,
        isAdminClient: true,
      }) as unknown as SupabaseClient;
    }
    return null;
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
