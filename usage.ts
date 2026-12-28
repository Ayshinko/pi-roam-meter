// Anthropic's OAuth usage endpoint (the one Claude Code polls; not a documented public API), read into a `Quota`.
import type { Quota } from "./contract.ts";

const URL = "https://api.anthropic.com/api/oauth/usage";

type Limit = { utilization?: unknown; resets_at?: unknown } | null | undefined;

function windowOf(limit: Limit): Quota["fiveHour"] {
	if (typeof limit?.utilization !== "number") return null;
	const left = Math.min(100, Math.max(0, 100 - limit.utilization));
	return { left, resets: typeof limit.resets_at === "string" ? limit.resets_at : "" };
}

/** The endpoint's answer as a `Quota` read at `at`. */
export function quotaOf(body: unknown, at: number): Quota {
	const answer = (body ?? {}) as { five_hour?: Limit; seven_day?: Limit };
	return { fiveHour: windowOf(answer.five_hour), week: windowOf(answer.seven_day), at };
}

/** Reads the quota with a subscription's access token, which is sent to Anthropic only. */
export async function readUsage(token: string): Promise<Quota> {
	const response = await fetch(URL, {
		headers: { authorization: `Bearer ${token}`, "anthropic-beta": "oauth-2025-04-20" },
		signal: AbortSignal.timeout(10_000),
	});
	if (!response.ok) throw new Error(`usage endpoint answered ${response.status}`);
	return quotaOf(await response.json(), Date.now());
}
