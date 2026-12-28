// The speed measurement, pure: fed what the page sees of a conversation, it answers the live rate and the task's
// average. A task is one user message and every answer to it. Decode time runs from the first streamed content of an
// answer to its commit, so prompt processing and tools are never counted.

/** What the meter reads of one view of the conversation. */
export type Observed = {
	/** The newest user message's entry id. */
	readonly user: number | undefined;
	/** The committed answers in view, oldest first, with the output tokens the provider reported. */
	readonly answers: readonly { readonly id: number; readonly output: number }[];
	/** The streaming answer's text so far (text, thinking and tool arguments); `undefined` while none streams. */
	readonly partial: string | undefined;
};

/** What the meter shows: tokens per second, `undefined` where there is nothing to say. */
export type Speed = { readonly live: number | undefined; readonly average: number | undefined };

/** The window the live rate is taken over, in milliseconds. */
const WINDOW = 2500;
/** The shortest span a live rate is told for: a first burst says nothing. */
const MIN_SPAN = 400;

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
	#current: { readonly start: number | undefined } | undefined;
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
			const start = this.#current?.start;
			// The commit that stores an answer also ends its stream: the one being timed is the first new one.
			const answer = fresh[0]!;
			if (start !== undefined && answer.output > 0 && now > start) {
				this.#output += answer.output;
				this.#decodeMs += now - start;
			}
			this.#current = undefined;
			this.#samples = [];
		}
		if (view.partial === undefined) {
			this.#current = undefined;
			this.#samples = [];
		} else if (view.partial.length > 0) {
			this.#current ??= { start: first ? undefined : now };
			this.#samples.push({ at: now, tokens: estimateTokens(view.partial) });
		}
		return this.speed(now);
	}

	speed(now: number): Speed {
		this.#samples = this.#samples.filter((sample) => now - sample.at <= WINDOW);
		const oldest = this.#samples[0];
		const newest = this.#samples.at(-1);
		const span = oldest === undefined ? 0 : now - oldest.at;
		return {
			live:
				oldest === undefined || newest === undefined || span < MIN_SPAN
					? undefined
					: ((newest.tokens - oldest.tokens) * 1000) / span,
			average: this.#decodeMs > 0 ? (this.#output * 1000) / this.#decodeMs : undefined,
		};
	}
}
