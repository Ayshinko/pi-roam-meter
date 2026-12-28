// The quota on a session's worker: it takes the access token from the Claude subscription the agents hold (refreshed by
// Pi Roam itself, never read from a file or stored here), asks Anthropic for the usage every few minutes, and serves the
// percentages to the session's pages.
import { BACKGROUND_CONTEXT, contribute, defineFacet, reportError } from "@earendil-works/pi-roam/v1";
import { ModelProvider } from "@earendil-works/pi-roam/v1/providers";
import { admitBySessionAccess } from "@earendil-works/pi-roam/v1/worker";
import { type InterfaceHeld, thingHarness } from "@earendil-works/pi-roam/v1/worker/harness";
import { MeterQuota, type Quota } from "./contract.ts";
import { meterPlugin } from "./plugin.ts";
import { readUsage } from "./usage.ts";

const EVERY = 5 * 60_000;

const Latest = meterPlugin.registry<Quota | null, Quota | null>("latest", { version: 1 });

export default defineFacet((host) => {
	host.serve(Latest, { compose: (table) => table[0]?.value ?? null });
	host.serve(
		MeterQuota,
		(_params, _principal, _admitted, self) => {
			const latest = self.registry(Latest);
			return { quota: () => self.derive([latest], ([value]) => value) };
		},
		{ admit: admitBySessionAccess(MeterQuota) },
	);
	contribute(host, meterPlugin.id("poll"), (object) => {
		const latest = object.writable<Quota | null>(null);
		object.contribute(Latest, latest);
		let subscription: InterfaceHeld<typeof ModelProvider> | undefined;

		const refresh = async () => {
			const held = subscription;
			const authorize = held?.ref.authorize;
			if (authorize === undefined) return;
			try {
				const { auth } = await authorize({}, BACKGROUND_CONTEXT);
				if (auth.apiKey === undefined) return;
				const quota = await readUsage(auth.apiKey);
				if (subscription?.thing === held?.thing) latest.set(quota);
			} catch (error) {
				// The last figures stay; the page shows their age.
				reportError("meter: the Claude quota", error);
			}
		};

		thingHarness(object, ModelProvider, (things) => {
			const found = things.findLast((each) => {
				const info = each.ref.info.value;
				return info.providerType === "anthropic" && info.method === "oauth" && each.ref.authorize !== undefined;
			});
			const changed = found?.thing !== subscription?.thing;
			subscription = found;
			if (changed) {
				if (found === undefined) latest.set(null);
				else void refresh();
			}
			return {};
		});
		object.open(
			async () => setInterval(() => void refresh(), EVERY),
			(timer) => clearInterval(timer),
		);
	});
});
