import { hydrate } from "@solidjs/web";
import type { Map as MapLibreMap } from "maplibre-gl";
import { afterEach, expect, test, vi } from "vitest";
import { Map } from "./map.js";
import { Marker } from "./marker.js";
import { EMPTY_STYLE } from "./test/render.js";

let dispose: (() => void) | undefined;
const host = document.createElement("div");
afterEach(() => {
	dispose?.();
	host.remove();
});

test("claims the server's <div>, then renders the children", async () => {
	// What the server's inline hydration script leaves behind.
	Object.assign(globalThis, { _$HY: { events: [], completed: new WeakSet(), r: {}, fe() {} } });
	host.innerHTML = '<div _hk=0 id="the-map" style="height:100px"></div>';
	document.body.append(host);
	const rendered = host.firstElementChild;
	let map: MapLibreMap | undefined;
	dispose = hydrate(
		() => (
			<Map id="the-map" containerStyle="height:100px" style={EMPTY_STYLE} ref={(m) => (map = m)}>
				<Marker lngLat={[0, 0]}>
					<b>Here</b>
				</Marker>
			</Map>
		),
		host,
	);
	expect(map?.getContainer()).toBe(rendered);
	expect([...host.children]).toEqual([rendered]);
	await vi.waitFor(() => expect(host.querySelector("b")?.textContent).toBe("Here"));
});
