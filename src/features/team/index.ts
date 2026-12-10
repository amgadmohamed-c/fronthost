export type { FormationCode, MyTeam, SignablePlayer, Slot, SlotRole, SquadPlayer, TeamRules } from "./domain/types";
export { SQUAD_RULES, squadSize, canEditTeam } from "./domain/types";
export {
  applySubstitution,
  buildLineup,
  canSubstitute,
  canSwap,
  countByLine,
  isInSquad,
  isLegalLineup,
  isLegalSquad,
  legalFormations,
  lineBounds,
  lineupIssue,
  lineLimits,
  parseFormation,
  planSeat,
  previewSwap,
  resolveFormation,
  roundMoney,
  squadPlayers,
  substitutionBlockReason,
  substitutionOptions,
  swapBlockReason,
  swapCandidates,
} from "./domain/lineup";
export type { FormationShape, LineLimit, LineLimits, Lineup, SeatPlan, SubstitutionOption, SwapPreview } from "./domain/lineup";
export { repairPlan, sellSquadPlayers, shapeCaps } from "./domain/repair";
export type { FilledSlot, SquadRepair, SquadSale } from "./domain/repair";
export { useMyTeam, useCreateTeam, useSetCaptain, useSignPlayer, useSellPlayers, useRepairSquad, useSubstitutePlayer } from "./hooks/use-team";
export { MyTeamView } from "./components/my-team-view";
export { TeamSnapshot } from "./components/team-snapshot";
export { LivePitch } from "./components/live-pitch";
export { TeamSummaryStrip } from "./components/team-summary";
