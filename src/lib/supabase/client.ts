import { createBrowserClient } from "@supabase/ssr";
import { hasPublicSupabaseConfig, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";

export function createSupabaseBrowserClient() {
  if (!hasPublicSupabaseConfig || !supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  try {
    return createBrowserClient(supabaseUrl, supabaseAnonKey);
  } catch {
    return null;
  }
}
