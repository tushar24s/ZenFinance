import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function resolveRequestUserId(): Promise<string | null> {
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return null;
  }

  try {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user?.id) {
      return null;
    }

    return data.user.id;
  } catch {
    return null;
  }
}
