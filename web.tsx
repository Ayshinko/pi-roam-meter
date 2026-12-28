// The meter in the row below the session composer: the conversation's speed, measured from its live view, and the
// Claude subscription's quota from the session's worker.

import { defineFacet, type SessionId, Translations, withAbortSignal } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { AgentConversation } from "@earendil-works/pi-roam/v1/sessions";
import { type Access, type ConversationView, useAction, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type ComposerButtonProps, composerPart } from "@earendil-works/pi-roam/v1/web/transcript";
import { useEffect, useEffectEvent, useState } from "react";
import { MeterQuota } from "./contract.ts";
import { type Speed, SpeedMeter } from "./core.ts";
import { messages } from "./messages.ts";
import { observed } from "./observed.ts";
import { meterPlugin } from "./plugin.ts";

export default defineFacet((_host, self) => {
	composerPart(self, { slot: "footer", part: meterPlugin.id("meter"), component: Meter });
	self.contribute(Translations, messages.translations);
});

const STYLE = { display: "inline-flex", gap: "0.75em", fontSize: "12px", opacity: 0.65, whiteSpace: "nowrap" } as const;

function Meter({ where }: ComposerButtonProps) {
	const { session, conversation } = where;
	if (session === undefined || conversation === undefined) return null;
	return (
		<span data-meter style={STYLE}>
			<SpeedFigure key={`${session}/${conversation}`} session={session} conversation={conversation} />
			<QuotaFigure session={session} />
		</span>
	);
}

function SpeedFigure({ session, conversation }: { session: SessionId; conversation: ConversationKey }) {
	const hold = useHeld(AgentConversation, { session, conversation }, []);
	const reader = hold.kind === "ready" ? hold.held.can.read : undefined;
	return reader === undefined ? null : <SpeedOf reader={reader} />;
}

function SpeedOf({ reader }: { reader: Access<typeof AgentConversation, "read"> }) {
	const { t } = useMessages(messages);
	const action = useAction(reader);
	const [speed, setSpeed] = useState<Speed>({ live: undefined, average: undefined });
	const run = useEffectEvent(action.overlap);
	const view = reader.view;
	useEffect(() => {
		const meter = new SpeedMeter();
		const abort = new AbortController();
		let stop: (() => unknown) | undefined;
		const take = (value: unknown) => {
			if (value !== null) setSpeed(meter.observe(observed(value as ConversationView), performance.now()));
		};
		void run((ctx) => view.watch(withAbortSignal(abort.signal, ctx))).then((watched) => {
			if (watched.kind !== "done") return;
			const handle = watched.value;
			if (abort.signal.aborted) return void handle.stop();
			stop = () => handle.stop();
			take(handle.value);
			handle.start(async (call) => {
				if (!abort.signal.aborted && call.kind === "value") take(call.value);
			});
		});
		// A stall lets the live rate run out though no value arrives.
		const timer = setInterval(() => setSpeed(meter.speed(performance.now())), 500);
		return () => {
			clearInterval(timer);
			abort.abort();
			void stop?.();
		};
	}, [view]);
	const { live, average } = speed;
	if (live !== undefined) return <span title={t("liveHint")}>{t("live", Math.round(live), rounded(average))}</span>;
	if (average !== undefined) return <span title={t("averageHint")}>{t("average", Math.round(average))}</span>;
	return null;
}

const rounded = (value: number | undefined) => (value === undefined ? null : Math.round(value));

function QuotaFigure({ session }: { session: SessionId }) {
	const { t } = useMessages(messages);
	const hold = useHeld(MeterQuota, { session }, ["quota"]);
	const quota = hold.kind === "ready" ? hold.held.data.quota : null;
	if (quota === null) return null;
	const { fiveHour, week, at } = quota;
	const resets = (when: string) => (when === "" ? "–" : new Date(when).toLocaleString());
	const hint = t(
		"quotaHint",
		resets(fiveHour?.resets ?? ""),
		resets(week?.resets ?? ""),
		new Date(at).toLocaleTimeString(),
	);
	return (
		<span title={hint}>
			{t(
				"quota",
				fiveHour === null ? null : Math.round(fiveHour.left),
				week === null ? null : Math.round(week.left),
			)}
		</span>
	);
}
