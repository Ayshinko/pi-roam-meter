// A conversation's view (Durable's) as the meter reads it.
import type { ConversationView } from "@earendil-works/pi-roam/v1/web";
import type { Observed } from "./core.ts";

type Block = { type?: string; text?: string; thinking?: string; arguments?: unknown };

function streamed(content: readonly Block[]): string {
	return content
		.map((block) => {
			if (block.type === "text") return block.text ?? "";
			if (block.type === "thinking") return block.thinking ?? "";
			return block.type === "toolCall" ? JSON.stringify(block.arguments ?? {}) : "";
		})
		.join("");
}

export function observed(view: ConversationView): Observed {
	let user: number | undefined;
	const answers: { id: number; output: number }[] = [];
	for (const entry of view.entries) {
		for (const message of entry.model ?? []) {
			if (message.role === "user" && entry.head === undefined) user = entry.id;
			if (message.role === "assistant") answers.push({ id: entry.id, output: message.usage.output });
		}
	}
	const live = view.docs["pi.live"] as { generation?: { message?: { content?: readonly Block[] } } } | undefined;
	const content = live?.generation?.message?.content;
	return { user, answers, partial: content === undefined || content.length === 0 ? undefined : streamed(content) };
}

/** Whether an answer is asked for or streaming. */
export function generating(view: ConversationView): boolean {
	return (view.docs["pi.live"] as { generation?: unknown } | undefined)?.generation !== undefined;
}
