import assert from "node:assert/strict";
import { test } from "node:test";
import { estimateTokens, SpeedMeter } from "../core.ts";
import { quotaOf } from "../usage.ts";

test("times an answer from its first content to its commit", () => {
	const meter = new SpeedMeter();
	meter.observe({ user: 1, answers: [], partial: undefined }, 0);
	meter.observe({ user: 2, answers: [], partial: undefined }, 100);
	meter.observe({ user: 2, answers: [], partial: "a".repeat(40) }, 1000);
	const live = meter.observe({ user: 2, answers: [], partial: "a".repeat(240) }, 2000);
	assert.equal(live.live, 50);
	const done = meter.observe({ user: 2, answers: [{ id: 3, output: 120 }], partial: undefined }, 3000);
	assert.deepEqual(done, { live: undefined, average: 60 });
	const next = meter.observe({ user: 4, answers: [{ id: 3, output: 120 }], partial: undefined }, 4000);
	assert.equal(next.average, undefined);
});

test("leaves out an answer already under way when the page opened", () => {
	const meter = new SpeedMeter();
	meter.observe({ user: 1, answers: [{ id: 2, output: 9 }], partial: "hello" }, 0);
	const done = meter.observe(
		{
			user: 1,
			answers: [
				{ id: 2, output: 9 },
				{ id: 3, output: 500 },
			],
			partial: undefined,
		},
		500,
	);
	assert.equal(done.average, undefined);
});

test("estimates CJK and Latin text", () => {
	assert.equal(estimateTokens("你好世界"), 4);
	assert.equal(estimateTokens("abcdefgh"), 2);
});

test("reads the usage endpoint's answer", () => {
	assert.deepEqual(quotaOf({ five_hour: { utilization: 4, resets_at: "x" }, seven_day: null }, 7), {
		fiveHour: { left: 96, resets: "x" },
		week: null,
		at: 7,
	});
});
