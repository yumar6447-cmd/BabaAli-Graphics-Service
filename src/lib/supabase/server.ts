import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getPublicEnv } from "@/lib/env";
import {
  createLocalSupabaseClient,
  getLocalSessionUserId,
  isLocalDevSandboxEnabled,
} from "@/lib/local-dev-db";

export async function createServerSupabaseClient(): Promise<SupabaseClient | null> {
  const { supabaseUrl, supabaseAnonKey, isSupabaseConfigured } = getPublicEnv();
  if (!isSupabaseConfigured) {
    if (isLocalDevSandboxEnabled()) {
      const uid = await getLocalSessionUserId();
      return createLocalSupabaseClient({
        actingUserId: uid,
        isAdminClient: false,
      }) as unknown as SupabaseClient;
    }
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where setting cookies is ignored;
          // proxy.ts handles session cookie refreshes.
        }
      },
    },
  });
}
