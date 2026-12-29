// Strata's GET /metrics read into a `Strata`, pure but for the request. Read only: it never starts or changes the server.
import type { Strata } from "./contract.ts";

const METRICS = "http://127.0.0.1:8080/metrics";

const number = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);

export function strataFrom(body: unknown): Strata {
	const { live = {}, requests } = (body ?? {}) as { live?: Record<string, unknown>; requests?: unknown };
	const speed = number(live.tok_s);
	if (live.state === "idle") {
		const last = Array.isArray(requests) ? (requests[0] as { decode_tok_s?: unknown } | undefined) : undefined;
		return { state: "idle", read: null, speed: number(last?.decode_tok_s) };
	}
	if (live.state === "reading") {
		const total = number(live.prompt_total);
		const read = number(live.prompt_read);
		const percent = total === null || total <= 0 || read === null ? null : Math.round((read / total) * 100);
		return { state: "reading", read: percent === null ? null : Math.min(100, Math.max(0, percent)), speed: null };
	}
	if (live.state === "generating") return { state: "generating", read: null, speed };
	return { state: "offline", read: null, speed: null };
}

export async function readStrata(): Promise<Strata> {
	try {
		const response = await fetch(METRICS, { signal: AbortSignal.timeout(1500) });
		if (response.ok) return strataFrom(await response.json());
	} catch {
		// Not running, or too slow to answer.
	}
	return { state: "offline", read: null, speed: null };
}
