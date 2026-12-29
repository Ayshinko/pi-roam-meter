// What the local Strata server is doing, as the session's worker serves it to the page (which may be on a phone, where
// 127.0.0.1 is another machine). Data only: every facet imports it.
import { int, nul, num, obj, oneOf, Session, SessionId, type Static, union } from "@earendil-works/pi-roam/v1";
import { meterPlugin } from "./plugin.ts";

export const Strata = obj({
	/** `unknown`: not asked yet; `offline`: not running, or without a model. */
	state: oneOf("unknown", "offline", "idle", "reading", "generating"),
	/** Percent of the prompt read, while reading. */
	read: union([int(), nul()]),
	/** Tokens per second now; idle: the last request's. */
	speed: union([num(), nul()]),
});
export type Strata = Static<typeof Strata>;

/** Asked for only while a page shows it. */
export const SessionStrata = meterPlugin.remote("strata", {
	version: 1,
	params: { session: SessionId },
	hostAddress: ({ session }) => Session({ session }),
	admission: obj({}),
	state: { strata: Strata },
	ticks: { read: { gives: ["strata"] } },
});
