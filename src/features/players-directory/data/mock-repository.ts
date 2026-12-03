import { MockError, mockCall } from "@/shared/lib/mock";
import {
  hasPendingApplication,
  type Application,
  type DirectoryPage,
  type DirectoryPlayer,
  type DirectoryQuery,
} from "../domain/types";
import type { PlayersDirectoryRepository } from "./repository";
import { directoryFixtures } from "./fixtures";

const players: DirectoryPlayer[] = structuredClone(directoryFixtures);
const requested = new Set<string>();

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

/** The mock keeps applications in memory for the session so the form feels live. */
const applications: Application[] = [
  {
    id: "app-1",
    status: "REJECTED",
    note: "Put me down as a defender — I played left back at school.",
    decisionNote: "We're full at the back this season. Try again next window.",
    decidedAt: daysAgo(12),
    createdAt: daysAgo(14),
  },
];

let seq = applications.length;

function paginate(items: DirectoryPlayer[], page: number, limit: number): DirectoryPage {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    items: items.slice((safePage - 1) * limit, safePage * limit),
    page: safePage,
    limit,
    total,
    totalPages,
  };
}

export const mockPlayersDirectoryRepository: PlayersDirectoryRepository = {
  listPlayers: (leagueId, query: DirectoryQuery) =>
    mockCall<DirectoryPage>(
      () => {
        void leagueId;
        const { q, position = "ALL", includeArchived = false } = query;
        const needle = q?.trim().toLowerCase();
        const filtered = players
          .filter((p) => includeArchived || !p.archived)
          .filter((p) => position === "ALL" || p.position === position)
          .filter((p) => !needle || p.name.toLowerCase().includes(needle))
          .sort((a, b) => a.name.localeCompare(b.name));
        return paginate(filtered, query.page, query.limit);
      },
      { empty: () => ({ items: [], page: 1, limit: query.limit, total: 0, totalPages: 1 }) },
    ),

  listMyApplications: (leagueId) =>
    mockCall<Application[]>(
      () => {
        void leagueId;
        return applications;
      },
      { empty: () => [] },
    ),

  apply: (leagueId, note: string) =>
    mockCall<Application>(() => {
      void leagueId;
      if (hasPendingApplication(applications)) throw new MockError("You already have an application in review.");
      const application: Application = {
        id: `app-${++seq}`,
        status: "PENDING",
        note: note.trim() || null,
        decisionNote: null,
        decidedAt: null,
        createdAt: new Date().toISOString(),
      };
      applications.unshift(application);
      return application;
    }),

  requestLink: (leagueId, playerId: string) =>
    mockCall<void>(() => {
      void leagueId;
      const player = players.find((p) => p.id === playerId);
      if (!player) throw new MockError("We couldn't find that player.");
      if (player.linkedUserId) throw new MockError(`${player.name} has already been claimed.`);
      if (player.archived) throw new MockError(`${player.name} is archived and can't be claimed.`);
      if (requested.has(playerId)) throw new MockError("You've already asked to claim this player.");
      requested.add(playerId);
    }),
};
