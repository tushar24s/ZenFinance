import { createClient } from "@supabase/supabase-js";
import {
  hasAdminSupabaseConfig,
  supabaseServiceRoleKey,
  supabaseUrl,
} from "@/lib/supabase/config";

export const hasSupabaseAdmin = hasAdminSupabaseConfig;

export const supabaseAdmin = hasSupabaseAdmin
  ? createClient(supabaseUrl as string, supabaseServiceRoleKey as string, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;
