// The plugin's texts people read.
import { meterPlugin } from "./plugin.ts";

export const messages = meterPlugin.messages({
	en: {
		live: (now: number, average: number | null) =>
			average === null ? `⚡ ${now} tok/s` : `⚡ ${now} tok/s · avg ${average}`,
		average: (average: number) => `⚡ avg ${average} tok/s`,
		liveHint: "Live speed (estimated) and this task's average",
		averageHint: "Average decode speed of this task, without tools and prompt processing",
	},
	"zh-Hans": {
		live: (now: number, average: number | null) =>
			average === null ? `⚡ ${now} tok/s` : `⚡ ${now} tok/s · 均 ${average}`,
		average: (average: number) => `⚡ 均 ${average} tok/s`,
		liveHint: "实时速度（估算）和本次任务平均",
		averageHint: "本次任务的平均生成速度，不含工具和读提示词的时间",
	},
});
