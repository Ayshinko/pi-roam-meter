// The plugin's texts people read.
import { meterPlugin } from "./plugin.ts";

const left = (value: number | null) => (value === null ? "–" : `${value}%`);

export const messages = meterPlugin.messages({
	en: {
		live: (now: number, average: number | null) =>
			average === null ? `⚡ ${now} tok/s` : `⚡ ${now} tok/s · avg ${average}`,
		average: (average: number) => `⚡ avg ${average} tok/s`,
		liveHint: "Live speed (estimated) and this task's average",
		averageHint: "Average decode speed of this task, without tools and prompt processing",
		quota: (fiveHour: number | null, week: number | null) => `5h ${left(fiveHour)} · week ${left(week)} left`,
		quotaHint: (fiveHour: string, week: string, at: string) =>
			`Claude subscription. 5h resets ${fiveHour}; week resets ${week}. Read at ${at}.`,
	},
	"zh-Hans": {
		live: (now: number, average: number | null) =>
			average === null ? `⚡ ${now} tok/s` : `⚡ ${now} tok/s · 均 ${average}`,
		average: (average: number) => `⚡ 均 ${average} tok/s`,
		liveHint: "实时速度（估算）和本次任务平均",
		averageHint: "本次任务的平均生成速度，不含工具和读提示词的时间",
		quota: (fiveHour: number | null, week: number | null) => `5h 剩 ${left(fiveHour)} · 周剩 ${left(week)}`,
		quotaHint: (fiveHour: string, week: string, at: string) =>
			`Claude 订阅额度。5 小时重置：${fiveHour}；每周重置：${week}。读取于 ${at}。`,
	},
});
