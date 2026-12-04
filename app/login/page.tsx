import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginCard } from "@/components/auth/login-card";
import { createClient, getSupabaseServerEnv } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

function getSafeNextPath(value: string | undefined): string {
  return value?.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\")
    ? value
    : "/archive";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const safeNext = getSafeNextPath(params.next);
  const { url, key } = getSupabaseServerEnv();

  if (url && key) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) redirect(safeNext);
  }

  return (
    <div className="lyceum-marble-sheen flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <LoginCard nextPath={safeNext} authError={params.error ?? null} />
    </div>
  );
}
