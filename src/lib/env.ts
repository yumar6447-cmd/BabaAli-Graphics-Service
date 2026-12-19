export function getPublicEnv() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const paystackPublicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? "";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  return {
    supabaseUrl,
    supabaseAnonKey,
    paystackPublicKey,
    appUrl,
    isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
    isPaystackPublicConfigured: Boolean(paystackPublicKey),
  };
}
