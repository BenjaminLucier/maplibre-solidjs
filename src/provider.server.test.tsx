import { Loading, renderToStream } from "@solidjs/web";
import { expect, test } from "vitest";
import { Map } from "./map.js";
import { MapProvider, useMapById } from "./provider.js";

function Zoom() {
	const map = useMapById("main");
	return <output>{map().getZoom()}</output>;
}

test("useMapById leaves its <Loading> fallback in place and lets the response finish", async () => {
	const html = await renderToStream(() => (
		<MapProvider>
			<Map id="main" />
			<Loading fallback={<p>Loading map</p>}>
				<Zoom />
			</Loading>
		</MapProvider>
	));
	expect(html).toContain("<p>Loading map</p>");
	expect(html).not.toContain("<output>");
});
