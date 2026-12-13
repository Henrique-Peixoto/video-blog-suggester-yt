import { headers } from "next/headers";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth-card";
import { auth } from "@/lib/auth/config";

async function AuthSection() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return <AuthCard user={session?.user ?? null} />;
}

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 p-6 font-sans dark:bg-black">
      <Suspense
        fallback={
          <div className="h-48 w-64 animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />
        }
      >
        <AuthSection />
      </Suspense>
    </main>
  );
}
