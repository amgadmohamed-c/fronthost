"use client";

import { ClipboardList, Users } from "lucide-react";
import { useState } from "react";
import { PageHeader, Tabs, tabPanelProps } from "@/shared/ui";
import { hasPendingApplication } from "../domain/types";
import { useMyApplications } from "../hooks/use-directory";
import { DirectoryList } from "./directory-list";
import { MyApplications } from "./my-applications";

type Tab = "directory" | "applications";

export function PlayersDirectoryView({ leagueId }: { leagueId: string }) {
  const [tab, setTab] = useState<Tab>("directory");
  const applications = useMyApplications(leagueId);
  const pending = applications.data ? hasPendingApplication(applications.data) : false;

  return (
    <>
      <PageHeader
        eyebrow="Players"
        title="The league, in person."
        description="Every real player in this league. Claim your own player record, or apply to be added if you're not on the sheet yet."
      />

      <Tabs<Tab>
        label="Players sections"
        idBase="players-directory"
        className="mb-4"
        value={tab}
        onChange={setTab}
        items={[
          { value: "directory", label: (
            <>
              <Users aria-hidden className="size-4" /> Directory
            </>
          ) },
          { value: "applications", label: (
            <>
              <ClipboardList aria-hidden className="size-4" /> {pending ? "Your application" : "Apply"}
            </>
          ) },
        ]}
      />

      <div {...tabPanelProps("players-directory", tab)}>
        {tab === "directory" ? <DirectoryList leagueId={leagueId} /> : <MyApplications leagueId={leagueId} />}
      </div>
    </>
  );
}
