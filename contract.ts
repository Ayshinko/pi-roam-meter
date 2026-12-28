// The Claude subscription's quota as the session's worker serves it to the page. Data only: every facet imports it.
import { int, nul, num, obj, Session, SessionId, type Static, str, union } from "@earendil-works/pi-roam/v1";
import { meterPlugin } from "./plugin.ts";

/** One limit window: the percent left, and when it starts over (`""`: not said). */
const Window = union([obj({ left: num(), resets: str() }), nul()]);

export const Quota = obj({ fiveHour: Window, week: Window, at: int() });
export type Quota = Static<typeof Quota>;

/** The quota of the Claude subscription the session's agents use; `null` while there is none to show. */
export const MeterQuota = meterPlugin.remote("quota", {
	version: 1,
	params: { session: SessionId },
	hostAddress: ({ session }) => Session({ session }),
	admission: obj({}),
	state: { quota: union([Quota, nul()]) },
	ticks: { read: { gives: ["quota"] } },
});
