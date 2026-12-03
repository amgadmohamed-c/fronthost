import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyEmailView } from "@/features/auth";

export const metadata: Metadata = { title: "Verify email" };

async function Content({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  return <VerifyEmailView token={token} />;
}

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading your verification link…</p>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
