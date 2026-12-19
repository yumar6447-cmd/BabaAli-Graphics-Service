import "server-only";

export function getServerEnv() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY ?? "";

  return {
    supabaseUrl,
    supabaseAnonKey,
    serviceRoleKey,
    paystackSecretKey,
    isAdminConfigured: Boolean(supabaseUrl && supabaseAnonKey && serviceRoleKey),
    isPaystackConfigured: Boolean(paystackSecretKey),
  };
}
