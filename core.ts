// The speed measurement, pure: fed what the page sees of a conversation, it answers the live rate and the task's
// average. A task is one user message and every answer to it. Decode time runs from the first streamed content of an
// answer to its commit, so prompt processing and tools are never counted.

/** What the meter reads of one view of the conversation. */
export type Observed = {
	/** The newest user message's entry id. */
	readonly user: number | undefined;
	/** The committed answers in view, oldest first, with the output tokens the provider reported. */
	readonly answers: readonly { readonly id: number; readonly output: number }[];
	/** The streaming answer's text so far (text, thinking and tool arguments; `""` once a block opened without any);
	 * `undefined` while the model has produced none. */
	readonly partial: string | undefined;
};

/** What the meter shows: tokens per second, `undefined` where there is nothing to say. */
export type Speed = { readonly live: number | undefined; readonly average: number | undefined };

/** The window the live rate is taken over, in milliseconds. */
const WINDOW = 2500;
/** The shortest span a live rate is told for: a first burst says nothing. */
const MIN_SPAN = 1000;
/** The shortest answer counted in the average: its timing is mostly the delay between updates. */
const MIN_DECODE = 500;
/** Reported tokens beyond this many times the visible ones mean most were made out of sight, outside the timed span. */
const HIDDEN = 2;

const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/g;

/** A token estimate for the live rate: a CJK character about one token, other text four characters each. */
export function estimateTokens(text: string): number {
	const cjk = text.match(CJK)?.length ?? 0;
	return cjk + (text.length - cjk) / 4;
}

export class SpeedMeter {
	#user: number | undefined;
	#seen: number | undefined;
	#started = false;
	/** The streaming answer: when its content first showed (`undefined`: it was under way already, so it isn't timed). */
	#current: { readonly start: number | undefined; readonly visible: number } | undefined;
	#samples: { readonly at: number; readonly tokens: number }[] = [];
	#output = 0;
	#decodeMs = 0;

	observe(view: Observed, now: number): Speed {
		const first = !this.#started;
		this.#started = true;
		if (view.user !== this.#user) {
			this.#user = view.user;
			if (!first) {
				this.#output = 0;
				this.#decodeMs = 0;
			}
		}
		const fresh = view.answers.filter((answer) => this.#seen !== undefined && answer.id > this.#seen);
		this.#seen = Math.max(this.#seen ?? 0, ...view.answers.map((answer) => answer.id));
		if (fresh.length > 0) {
			// The commit that stores an answer also ends its stream: the one being timed is the first new one.
			const answer = fresh[0]!;
			const { start, visible = 0 } = this.#current ?? {};
			if (start !== undefined && answer.output > 0 && now - start >= MIN_DECODE) {
				// Thinking a provider hides or sends summarized is in the reported count but not in the timed span.
				this.#output += answer.output > visible * HIDDEN ? visible : answer.output;
				this.#decodeMs += now - start;
			}
			this.#current = undefined;
			this.#samples = [];
		}
		if (view.partial === undefined) {
			this.#current = undefined;
			this.#samples = [];
		} else {
			// Timed from the first block opening, which may come well before its first text.
			const visible = estimateTokens(view.partial);
			this.#current = {
				start: this.#current === undefined ? (first ? undefined : now) : this.#current.start,
				visible,
			};
			if (visible > 0) this.#samples.push({ at: now, tokens: visible });
		}
		return this.speed(now);
	}

	speed(now: number): Speed {
		// The newest sample older than the window stays as its start: a burst after a stall counts over the stall too.
		const within = this.#samples.findIndex((sample) => now - sample.at <= WINDOW);
		this.#samples = this.#samples.slice(within === -1 ? this.#samples.length - 1 : Math.max(0, within - 1));
		const oldest = this.#samples[0];
		const newest = this.#samples.at(-1);
		const span = oldest === undefined ? 0 : now - oldest.at;
		const stale = newest === undefined || now - newest.at > WINDOW;
		return {
			live:
				oldest === undefined || newest === undefined || stale || span < MIN_SPAN
					? undefined
					: ((newest.tokens - oldest.tokens) * 1000) / span,
			average: this.#decodeMs > 0 ? (this.#output * 1000) / this.#decodeMs : undefined,
		};
	}
}
