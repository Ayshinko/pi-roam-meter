// The conversation's speed in the row below the session composer, measured from its live view.

import { defineFacet, type SessionId, Translations, withAbortSignal } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { AgentConversation, ConversationChoice } from "@earendil-works/pi-roam/v1/sessions";
import { type Access, type ConversationView, useAction, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useSessionModels } from "@earendil-works/pi-roam/v1/web/providers";
import { type ComposerButtonProps, composerPart } from "@earendil-works/pi-roam/v1/web/transcript";
import { useEffect, useEffectEvent, useState } from "react";
import { SessionStrata } from "./contract.ts";
import { type Speed, SpeedMeter } from "./core.ts";
import { messages } from "./messages.ts";
import { generating, observed } from "./observed.ts";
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
	const local = useLocalModel(session, conversation);
	if (reader === undefined || local === undefined) return null;
	return local ? <LocalSpeed reader={reader} session={session} /> : <CloudSpeed reader={reader} />;
}

/** Whether the conversation's model is a compatible endpoint's (Strata's); `undefined` while that loads. */
function useLocalModel(session: SessionId, conversation: ConversationKey): boolean | undefined {
	const choice = useHeld(ConversationChoice, { session, conversation }, ["model"]);
	const models = useSessionModels(session, "own");
	if (choice.kind !== "ready" || models.kind !== "ready") return undefined;
	const provider = choice.held.data.model?.provider;
	return models.rows.some((row) => row.provider === provider && row.providerName === "Compatible endpoint");
}

type Reader = Access<typeof AgentConversation, "read">;

/** Strata's own figures: exact, and what it does while it writes nothing. */
function LocalSpeed({ reader, session }: { reader: Reader; session: SessionId }) {
	const { t } = useMessages(messages);
	const { average } = useSpeed(reader);
	const hold = useHeld(SessionStrata, { session }, ["strata"]);
	if (hold.kind !== "ready") return null;
	const { state, read, speed } = hold.held.data.strata;
	if (state === "unknown") return null;
	const hints = [
		average === undefined ? undefined : t("average", Math.round(average)),
		state === "idle" && speed !== null ? t("last", Math.round(speed)) : undefined,
	];
	const text =
		state === "reading"
			? t("reading", read)
			: state === "generating" && speed !== null
				? t("speed", Math.round(speed))
				: t(state);
	return <span title={hints.filter((hint) => hint !== undefined).join("\n")}>{green(text)}</span>;
}

function CloudSpeed({ reader }: { reader: Reader }) {
	const { t } = useMessages(messages);
	const { live, average, busy } = useSpeed(reader);
	const text = live !== undefined ? t("speed", Math.round(live)) : t(busy ? "waiting" : "idle");
	return <span title={average === undefined ? "" : t("average", Math.round(average))}>{green(text)}</span>;
}

function useSpeed(reader: Reader): Speed & { readonly busy: boolean } {
	const action = useAction(reader);
	const [speed, setSpeed] = useState<Speed>({ live: undefined, average: undefined });
	const [busy, setBusy] = useState(false);
	const run = useEffectEvent(action.overlap);
	const view = reader.view;
	useEffect(() => {
		const meter = new SpeedMeter();
		const abort = new AbortController();
		let stop: (() => unknown) | undefined;
		const take = (value: unknown) => {
			if (value === null) return;
			setSpeed(meter.observe(observed(value as ConversationView), performance.now()));
			setBusy(generating(value as ConversationView));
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
	return { ...speed, busy };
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
