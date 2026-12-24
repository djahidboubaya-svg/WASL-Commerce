import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AuthorizationError } from "./tenant";

export interface PlatformAdminContext {
  userId: string;
  email: string;
  fullName: string;
}

export async function requirePlatformAdmin(): Promise<PlatformAdminContext> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new AuthorizationError("Authentication required.", 401);
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("id, email, full_name, platform_role, is_active")
    .eq("id", user.id)
    .single();

  if (
    profileError ||
    !profile ||
    !profile.is_active ||
    profile.platform_role !== "super_admin"
  ) {
    throw new AuthorizationError("Platform Super Admin access required.", 403);
  }

  return {
    userId: profile.id,
    email: profile.email,
    fullName: profile.full_name,
  };
}

export async function isCurrentUserPlatformAdmin(): Promise<boolean> {
  try {
    await requirePlatformAdmin();
    return true;
  } catch {
    return false;
  }
}
