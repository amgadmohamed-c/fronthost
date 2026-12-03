"use client";

import { ArrowLeft, Hammer } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { buttonStyles, EmptyState, PageHeader } from "@/shared/ui";
import { hrefFor, sectionLabel } from "../domain/nav";

export function ComingSoon() {
  const { leagueId, section } = useParams<{ leagueId: string; section: string }>();
  const label = sectionLabel(section);
  return (
    <>
      <PageHeader eyebrow="On the build plan" title={label} />
      <EmptyState
        className="py-16"
        icon={<Hammer />}
        title={`Coming in Tier B`}
        body={`${label} is designed and queued for the next build tier. Your team, the market and the table are live now.`}
        action={
          <Link href={hrefFor(leagueId, "")} className={buttonStyles({ variant: "secondary" })}>
            <ArrowLeft aria-hidden className="size-4" /> Back to overview
          </Link>
        }
      />
    </>
  );
}
