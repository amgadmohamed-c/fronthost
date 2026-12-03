"use client";

import { Eye, Save } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button, Card, ErrorState, LoadingRegion, Skeleton, TextField } from "@/shared/ui";
import type { RuleConfig, RuleOverrides } from "../domain/types";
import { usePreviewRules, usePublishRules, useRuleVersions, useRules } from "../hooks/use-admin";
import { PanelTitle, formatDay } from "./admin-parts";

export function RulesTab({ leagueId }: { leagueId: string }) {
  const rules = useRules(leagueId);
  const versions = useRuleVersions(leagueId);

  if (rules.isPending)
    return (
      <LoadingRegion label="Loading rules" className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Skeleton className="h-96 w-full rounded-panel" />
        <Skeleton className="h-72 w-full rounded-panel" />
      </LoadingRegion>
    );
  if (rules.isError) return <ErrorState title="Rules didn't load" message={rules.error.message} onRetry={() => rules.refetch()} />;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
      <RulesEditor leagueId={leagueId} rules={rules.data} />
      <Card>
        <PanelTitle title="Version history" description="Every published change is kept." />
        {versions.isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-control" />
            ))}
          </div>
        ) : versions.isError ? (
          <ErrorState title="History didn't load" message={versions.error.message} onRetry={() => versions.refetch()} />
        ) : (
          <ol className="divide-y divide-line">
            {versions.data.map((version) => (
              <li key={version.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="font-medium">Version {version.version}</p>
                  <p className="text-[0.75rem] text-subtle">Global v{version.globalVersion}</p>
                </div>
                <span className="text-[0.8125rem] text-muted">{formatDay(version.createdAt)}</span>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}

function RulesEditor({ leagueId, rules }: { leagueId: string; rules: RuleConfig }) {
  const preview = usePreviewRules(leagueId);
  const publish = usePublishRules(leagueId);
  const [budget, setBudget] = useState(rules.initialBudget.toFixed(2));
  const [freeTransfers, setFreeTransfers] = useState(String(rules.freeTransfersPerGameweek));
  const [penalty, setPenalty] = useState(String(rules.extraTransferPenaltyPoints));
  const [captain, setCaptain] = useState(rules.captainMultiplier.toFixed(1));
  const [selfCaptain, setSelfCaptain] = useState(rules.selfCaptainMultiplier.toFixed(1));
  const [subs, setSubs] = useState(String(rules.maxSubstitutes));

  const overrides = (): RuleOverrides => ({
    initialBudget: Number(budget),
    freeTransfersPerGameweek: Number(freeTransfers),
    extraTransferPenaltyPoints: Number(penalty),
    captainMultiplier: Number(captain),
    selfCaptainMultiplier: Number(selfCaptain),
    maxSubstitutes: Number(subs),
  });

  const onPreview = (e: FormEvent) => {
    e.preventDefault();
    preview.mutate(overrides());
  };

  const onPublish = () => publish.mutate(overrides());

  return (
    <Card>
      <PanelTitle
        title="League rules"
        description={`Current version ${rules.version}${rules.published ? " · published" : " · draft"}. Preview before publishing; open gameweeks keep the old rules.`}
      />
      <form onSubmit={onPreview} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField label="Initial budget" type="number" min={0} step={0.01} value={budget} onChange={(e) => setBudget(e.target.value)} required hint="Credits each manager starts with." />
          <TextField label="Free transfers / gameweek" type="number" min={0} step={1} value={freeTransfers} onChange={(e) => setFreeTransfers(e.target.value)} required />
          <TextField label="Extra transfer penalty" type="number" min={0} step={1} value={penalty} onChange={(e) => setPenalty(e.target.value)} required hint="Points deducted per extra transfer." />
          <TextField label="Max substitutes" type="number" min={0} step={1} value={subs} onChange={(e) => setSubs(e.target.value)} required />
          <TextField label="Captain multiplier" type="number" min={1} step={0.1} value={captain} onChange={(e) => setCaptain(e.target.value)} required />
          <TextField label="Self-captain multiplier" type="number" min={1} step={0.1} value={selfCaptain} onChange={(e) => setSelfCaptain(e.target.value)} required />
        </div>
        <p className="text-[0.8125rem] text-muted">
          Formation: {rules.startersCount} starters and {rules.maxSubstitutes} substitute{rules.maxSubstitutes === 1 ? "" : "s"} (set by the squad model, not editable here).
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="secondary" loading={preview.isPending}>
            <Eye aria-hidden className="size-4" />
            Preview changes
          </Button>
          <Button loading={publish.isPending} onClick={onPublish}>
            <Save aria-hidden className="size-4" />
            Publish version {rules.version + 1}
          </Button>
        </div>
      </form>

      {preview.data && (
        <div className="mt-5 rounded-panel border border-line bg-surface-hover/60 p-4">
          <p className="text-[0.75rem] font-medium tracking-[0.06em] text-muted uppercase">Resolved preview</p>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
            <RuleFact label="Budget" value={preview.data.initialBudget.toFixed(2)} />
            <RuleFact label="Free transfers" value={preview.data.freeTransfersPerGameweek} />
            <RuleFact label="Extra penalty" value={preview.data.extraTransferPenaltyPoints} />
            <RuleFact label="Captain" value={`×${preview.data.captainMultiplier}`} />
            <RuleFact label="Self-captain" value={`×${preview.data.selfCaptainMultiplier}`} />
            <RuleFact label="Substitutes" value={preview.data.maxSubstitutes} />
          </dl>
        </div>
      )}
    </Card>
  );
}

function RuleFact({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className="text-[0.75rem] text-subtle">{label}</dt>
      <dd className="font-display font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
