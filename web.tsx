// The conversation's speed in the row below the session composer, measured from its live view.

import { defineFacet, type SessionId, Translations, withAbortSignal } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { AgentConversation } from "@earendil-works/pi-roam/v1/sessions";
import { type Access, type ConversationView, useAction, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type ComposerButtonProps, composerPart } from "@earendil-works/pi-roam/v1/web/transcript";
import { useEffect, useEffectEvent, useState } from "react";
import { type Speed, SpeedMeter } from "./core.ts";
import { messages } from "./messages.ts";
import { observed } from "./observed.ts";
import { meterPlugin } from "./plugin.ts";

export default defineFacet((_host, self) => {
	composerPart(self, { slot: "footer", part: meterPlugin.id("meter"), component: Meter });
	self.contribute(Translations, messages.translations);
});

const STYLE = { display: "inline-flex", gap: "0.75em", fontSize: "12px", whiteSpace: "nowrap" } as const;

function Meter({ where }: ComposerButtonProps) {
	const { session, conversation } = where;
	if (session === undefined || conversation === undefined) return null;
	return (
		<span data-meter style={STYLE}>
			<SpeedFigure key={`${session}/${conversation}`} session={session} conversation={conversation} />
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
	if (live !== undefined)
		return <span title={t("liveHint")}>{green(t("live", Math.round(live), rounded(average)))}</span>;
	if (average !== undefined) return <span title={t("averageHint")}>{green(t("average", Math.round(average)))}</span>;
	return null;
}

/** Matrix green: the bright one on a dark page, a darker one that stays readable on a light page. */
const GREEN = { color: "light-dark(#008f11, #00ff41)", fontVariantNumeric: "tabular-nums" } as const;

/** `text` with its numbers in green, the words around them dimmed. */
function green(text: string) {
	return text.split(/(\d+)/).map((part, at) => (
		// biome-ignore lint/suspicious/noArrayIndexKey: the parts of one text, never reordered
		<span key={at} style={at % 2 === 1 ? GREEN : DIM}>
			{part}
		</span>
	));
}

const DIM = { opacity: 0.65, whiteSpace: "pre" } as const;

const rounded = (value: number | undefined) => (value === undefined ? null : Math.round(value));
