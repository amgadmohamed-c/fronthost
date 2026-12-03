/**
 * Mock-mode helpers shared by every feature's mock repository.
 *
 * Force designed states with a query param (persisted for the browser tab):
 *   ?mock=empty   -> repositories return empty collections / no team
 *   ?mock=error   -> repositories throw
 *   ?mock=slow    -> 2.5s latency (inspect skeletons)
 *   ?mock=off     -> back to normal
 * Or set NEXT_PUBLIC_MOCK_STATE=empty|error|slow at build/dev time.
 */
export type MockMode = "normal" | "empty" | "error" | "slow";

const KEY = "hoomies:mock";
const MODES: MockMode[] = ["normal", "empty", "error", "slow"];

export function getMockMode(): MockMode {
  const envMode = process.env.NEXT_PUBLIC_MOCK_STATE as MockMode | undefined;
  if (typeof window === "undefined") return envMode ?? "normal";
  try {
    const param = new URLSearchParams(window.location.search).get("mock");
    if (param === "off") {
      sessionStorage.removeItem(KEY);
      return envMode ?? "normal";
    }
    if (param && MODES.includes(param as MockMode)) {
      sessionStorage.setItem(KEY, param);
      return param as MockMode;
    }
    const stored = sessionStorage.getItem(KEY) as MockMode | null;
    if (stored && MODES.includes(stored)) return stored;
  } catch {
    /* storage blocked: fall through */
  }
  return envMode ?? "normal";
}

export class MockError extends Error {
  constructor(message = "The mock server is having a bad day. Try again.") {
    super(message);
    this.name = "MockError";
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Simulated latency (300–600ms) + forced states. `empty` returns the provided empty value. */
export async function mockCall<T>(
  produce: () => T,
  options: { empty?: () => T; honorEmpty?: boolean; honorError?: boolean } = {},
): Promise<T> {
  const mode = getMockMode();
  await wait(mode === "slow" ? 2500 : 300 + Math.random() * 300);
  if (mode === "error" && options.honorError !== false) throw new MockError();
  if (mode === "empty" && options.honorEmpty !== false && options.empty) return options.empty();
  // structuredClone so callers can never mutate fixtures
  return structuredClone(produce());
}
