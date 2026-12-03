import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/features/auth";

export const metadata: Metadata = { title: "Reset password" };

async function Content({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  return <ResetPasswordForm token={token} />;
}

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading your reset link…</p>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
