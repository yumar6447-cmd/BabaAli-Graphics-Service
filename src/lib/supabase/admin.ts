import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env.server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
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

/**
 * Returns the service-role Supabase client when SUPABASE_SERVICE_ROLE_KEY is
 * configured, or falls back to the caller's authenticated RLS session client.
 * Never weakens security: RLS policies enforce admin/trainer/student access.
 */
export async function createPrivilegedSupabaseClient(): Promise<SupabaseClient | null> {
  const serviceClient = createAdminSupabaseClient();
  if (serviceClient) return serviceClient;
  return await createServerSupabaseClient();
}
