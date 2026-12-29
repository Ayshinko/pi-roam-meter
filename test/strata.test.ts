import assert from "node:assert/strict";
import { test } from "node:test";
import { strataFrom } from "../strata.ts";

test("reads what Strata is doing", () => {
	const requests = [{ decode_tok_s: 234.6 }];
	assert.deepEqual(strataFrom({ live: { state: "idle", tok_s: null }, requests }), {
		state: "idle",
		read: null,
		speed: 234.6,
	});
	assert.deepEqual(strataFrom({ live: { state: "reading", prompt_read: 420, prompt_total: 1000 }, requests }), {
		state: "reading",
		read: 42,
		speed: null,
	});
	assert.deepEqual(strataFrom({ live: { state: "generating", tok_s: 45.2 }, requests }), {
		state: "generating",
		read: null,
		speed: 45.2,
	});
});
