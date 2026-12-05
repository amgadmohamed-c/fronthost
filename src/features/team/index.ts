export type { FormationCode, MyTeam, SignablePlayer, Slot, SquadPlayer, TeamRules } from "./domain/types";
export { SQUAD_RULES, squadSize } from "./domain/types";
export { buildLineup, countByLine, isInSquad, lineBounds, planSeat, resolveFormation, roundMoney, squadPlayers } from "./domain/lineup";
export type { FormationShape, Lineup, SeatPlan } from "./domain/lineup";
export { useMyTeam, useCreateTeam, useSetCaptain, useSignPlayer } from "./hooks/use-team";
export { MyTeamView } from "./components/my-team-view";
export { TeamSnapshot } from "./components/team-snapshot";
export { LivePitch } from "./components/live-pitch";
export { TeamSummaryStrip } from "./components/team-summary";
