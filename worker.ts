// Asks the local Strata server what it is doing, only while a page shows it.
import { defineFacet } from "@earendil-works/pi-roam/v1";
import { admitBySessionAccess } from "@earendil-works/pi-roam/v1/worker";
import { SessionStrata, type Strata } from "./contract.ts";
import { readStrata } from "./strata.ts";

const EVERY = 1000;

export default defineFacet((host) => {
	host.serve(
		SessionStrata,
		(_params, _principal, _admitted, self) => {
			const latest = self.writable<Strata>({ state: "unknown", read: null, speed: null });
			let asking = false;
			const ask = async () => {
				if (asking) return;
				asking = true;
				const next = await readStrata();
				asking = false;
				if (JSON.stringify(next) !== JSON.stringify(latest.value)) latest.set(next);
			};
			self.open(
				async () => {
					void ask();
					return setInterval(() => void ask(), EVERY);
				},
				(timer) => clearInterval(timer),
			);
			return { strata: () => self.derive([latest], ([value]) => value) };
		},
		{ admit: admitBySessionAccess(SessionStrata) },
	);
});
