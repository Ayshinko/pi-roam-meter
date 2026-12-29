// The plugin's texts people read.
import { meterPlugin } from "./plugin.ts";

export const messages = meterPlugin.messages({
	en: {
		speed: (now: number) => `⚡ ${now} tok/s`,
		idle: "⚡ idle",
		waiting: "⚡ waiting",
		generating: "⚡ writing",
		reading: (percent: number | null) => (percent === null ? "⚡ reading" : `⚡ reading ${percent}%`),
		offline: "⚡ offline",
		average: (average: number) => `This task's average: ${average} tok/s`,
		last: (last: number) => `Last request: ${last} tok/s`,
	},
	"zh-Hans": {
		speed: (now: number) => `⚡ ${now} tok/s`,
		idle: "⚡ 空闲",
		waiting: "⚡ 等待",
		generating: "⚡ 生成中",
		reading: (percent: number | null) => (percent === null ? "⚡ 读取" : `⚡ 读取 ${percent}%`),
		offline: "⚡ 离线",
		average: (average: number) => `本次任务平均：${average} tok/s`,
		last: (last: number) => `上次请求：${last} tok/s`,
	},
});
