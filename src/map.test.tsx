import { Loading, render } from "@solidjs/web";
import { Map as MapLibreMap } from "maplibre-gl";
import { createEffect, createSignal } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { useMap } from "./context.js";
import { Map, type MapProps } from "./map.js";
import type { MAP_OPTION_SETTERS } from "./map-options.js";
import { EMPTY_STYLE, type Rendered, renderMap, styleLoaded, tick } from "./test/render.js";

interface SetterCase {
	/** A value that differs from MapLibre's default. */
	value: unknown;
	/** What the option looks like on a map, through its getter or its effect. */
	read(map: MapLibreMap): unknown;
}

/** Reads `zoom` back after asking for zoom 5, to see what the camera allowed. */
const zoomAfterJump = (map: MapLibreMap) => {
	map.jumpTo({ zoom: 5 });
	return map.getZoom();
};

/**
 * One case per setter option. `satisfies` makes it exhaustive, so a new setter fails type checking
 * until it has a case here.
 */
const SETTER_CASES = {
	zoomSnap: { value: 0.5, read: (map) => map.getZoomSnap() },
	maxBounds: {
		value: [
			[-10, -10],
			[10, 10],
		],
		read: (map) => map.getMaxBounds()?.toArray() ?? null,
	},
	minZoom: { value: 3, read: (map) => map.getMinZoom() },
	maxZoom: { value: 8, read: (map) => map.getMaxZoom() },
	minPitch: { value: 10, read: (map) => map.getMinPitch() },
	maxPitch: { value: 40, read: (map) => map.getMaxPitch() },
	anisotropicFilterPitch: {
		value: 5,
		read: (map) => map.getAnisotropicFilterPitch(),
	},
	renderWorldCopies: {
		value: false,
		read: (map) => map.getRenderWorldCopies(),
	},
	// No getter: ask the request manager what it does with a URL.
	transformRequest: {
		value: (url: string) => ({ url: `${url}?transformed` }),
		read: (map) =>
			(
				map as unknown as {
					_requestManager: {
						transformRequest(url: string, type: string): unknown;
					};
				}
			)._requestManager.transformRequest("https://example.com/", "Unknown"),
	},
	// No getter: see whether the camera still gets the zoom it asks for.
	transformCameraUpdate: {
		value: () => ({ zoom: 1 }),
		read: zoomAfterJump,
	},
	transformConstrain: {
		value: (center: unknown) => ({ center, zoom: 2 }),
		read: zoomAfterJump,
	},
	pixelRatio: {
		value: devicePixelRatio + 1,
		read: (map) => map.getPixelRatio(),
	},
	centerClampedToGround: {
		value: false,
		read: (map) => map.getCenterClampedToGround(),
	},
} satisfies Record<keyof typeof MAP_OPTION_SETTERS, SetterCase>;

let rendered: Rendered | undefined;
afterEach(() => {
	rendered?.dispose();
	rendered = undefined;
});

describe("Map", () => {
	test("constructs a map in its own container and hands it to ref", async () => {
		rendered = renderMap(undefined, { class: "the-map", id: "map-id" });
		const { map, host } = rendered;
		expect(map).toBeInstanceOf(MapLibreMap);
		const container = host.querySelector("#map-id");
		expect(container?.classList.contains("the-map")).toBe(true);
		expect(map.getContainer()).toBe(container);
		await styleLoaded(map);
		expect(map.getCanvas().width).toBeGreaterThan(0);
	});

	test("keeps MapLibre's own elements beside its children", async () => {
		// Components that render nothing (sources, layers, controls) resolve to an array of nulls,
		// which must not clear the container.
		const Nothing = () => null;
		rendered = renderMap(() => (
			<>
				<Nothing />
				<Nothing />
			</>
		));
		const { map } = rendered;
		await styleLoaded(map);
		const container = map.getContainer();
		expect(container.querySelector(".maplibregl-canvas")).not.toBeNull();
		expect(container.querySelector(".maplibregl-ctrl-top-left")).not.toBeNull();
	});

	test("pans when the mouse drags it", async () => {
		// MapLibre listens for the rest of a drag on its container's document, so the container must
		// belong to this document when the map is built.
		rendered = renderMap(undefined, { center: [0, 0], zoom: 3 });
		const { map } = rendered;
		await styleLoaded(map);
		const canvas = map.getCanvas();
		const box = canvas.getBoundingClientRect();
		const at = (dx: number, buttons: number): MouseEventInit => ({
			bubbles: true,
			clientX: box.left + box.width / 2 + dx,
			clientY: box.top + box.height / 2,
			buttons,
		});
		canvas.dispatchEvent(new MouseEvent("mousedown", at(0, 1)));
		for (const dx of [20, 40, 60]) {
			document.body.dispatchEvent(new MouseEvent("mousemove", at(dx, 1)));
			await new Promise(requestAnimationFrame);
		}
		document.body.dispatchEvent(new MouseEvent("mouseup", at(60, 0)));
		await vi.waitFor(() => expect(map.getCenter().lng).toBeLessThan(0));
	});

	test("renders into an existing container", async () => {
		const element = document.createElement("div");
		element.style.cssText = "width: 200px; height: 100px";
		document.body.append(element);
		let map: MapLibreMap | undefined;
		const dispose = render(
			() => <Map container={element} style={EMPTY_STYLE} ref={(m) => (map = m)} />,
			document.body,
		);
		expect(map?.getContainer()).toBe(element);
		dispose();
		element.remove();
	});

	test("passes construction options to MapLibre", () => {
		rendered = renderMap(undefined, {
			zoom: 3,
			center: [10, 20],
			maxZoom: 12,
			scrollZoom: false,
		});
		const { map } = rendered;
		expect(map.getZoom()).toBe(3);
		expect(map.getCenter().toArray()).toEqual([10, 20]);
		expect(map.getMaxZoom()).toBe(12);
		expect(map.scrollZoom.isEnabled()).toBe(false);
	});

	test("applies changed setter options", async () => {
		const [maxZoom, setMaxZoom] = createSignal<number | undefined>(12);
		const [renderWorldCopies, setRenderWorldCopies] = createSignal<boolean | undefined>(true);
		rendered = renderMap(undefined, {
			get maxZoom() {
				return maxZoom();
			},
			get renderWorldCopies() {
				return renderWorldCopies();
			},
		});
		const { map } = rendered;
		setMaxZoom(8);
		setRenderWorldCopies(false);
		await tick();
		expect(map.getMaxZoom()).toBe(8);
		expect(map.getRenderWorldCopies()).toBe(false);
		setMaxZoom(undefined);
		// MapLibre reads null as false here, not as its default of true.
		setRenderWorldCopies(undefined);
		await tick();
		expect(map.getMaxZoom()).toBe(22);
		expect(map.getRenderWorldCopies()).toBe(true);
	});

	test.each(Object.entries(SETTER_CASES) as [keyof typeof MAP_OPTION_SETTERS, SetterCase][])(
		"restores MapLibre's default when %s is removed",
		async (key, setterCase) => {
			const fresh = renderMap();
			const expected = setterCase.read(fresh.map);
			fresh.dispose();
			// Boxed: createSignal reads a function as a derivation, not a value.
			const [value, setValue] = createSignal<{ value: unknown }>({
				value: setterCase.value,
			});
			const props: Record<string, unknown> = {};
			Object.defineProperty(props, key, {
				get: () => value().value,
				enumerable: true,
			});
			rendered = renderMap(undefined, props as Partial<MapProps>);
			const { map } = rendered;
			await styleLoaded(map);
			// The value must make a difference, or this test proves nothing.
			expect(setterCase.read(map)).not.toEqual(expected);
			setValue({ value: undefined });
			await tick();
			expect(setterCase.read(map)).toEqual(expected);
		},
	);

	test.each([
		["minZoom", "maxZoom", [0, 5], [8, 12]],
		["minZoom", "maxZoom", [8, 12], [0, 5]],
		["minPitch", "maxPitch", [0, 20], [30, 60]],
		["minPitch", "maxPitch", [30, 60], [0, 20]],
	] as const)("moves the %s to %s range from %j to %j", async (min, max, from, to) => {
		const [range, setRange] = createSignal<readonly [number, number]>(from);
		const onError = vi.fn();
		rendered = renderMap(undefined, {
			get [min]() {
				return range()[0];
			},
			get [max]() {
				return range()[1];
			},
			onError,
		});
		const { map } = rendered;
		setRange(to);
		await tick();
		const actual =
			min === "minZoom"
				? [map.getMinZoom(), map.getMaxZoom()]
				: [map.getMinPitch(), map.getMaxPitch()];
		expect(actual).toEqual(to);
		expect(onError).not.toHaveBeenCalled();
	});

	test("enables and disables interaction handlers", async () => {
		const [dragPan, setDragPan] = createSignal<boolean | undefined>(true);
		const [cooperativeGestures, setCooperativeGestures] = createSignal(false);
		rendered = renderMap(undefined, {
			get dragPan() {
				return dragPan();
			},
			get cooperativeGestures() {
				return cooperativeGestures();
			},
		});
		const { map } = rendered;
		setDragPan(false);
		setCooperativeGestures(true);
		await tick();
		expect(map.dragPan.isEnabled()).toBe(false);
		expect(map.cooperativeGestures.isEnabled()).toBe(true);
		setDragPan(undefined);
		await tick();
		expect(map.dragPan.isEnabled()).toBe(true);
	});

	test("applies changed scrollZoom options while it is enabled", async () => {
		const [scrollZoom, setScrollZoom] = createSignal<MapProps["scrollZoom"]>(true);
		rendered = renderMap(undefined, {
			center: [0, 0],
			zoom: 3,
			get scrollZoom() {
				return scrollZoom();
			},
		});
		const { map } = rendered;
		await styleLoaded(map);
		setScrollZoom({ around: "center" });
		await tick();
		const box = map.getCanvas().getBoundingClientRect();
		map.getCanvas().dispatchEvent(
			new WheelEvent("wheel", {
				bubbles: true,
				cancelable: true,
				clientX: box.left + 20,
				clientY: box.top + 20,
				deltaY: -200,
			}),
		);
		await vi.waitFor(() => expect(map.getZoom()).toBeGreaterThan(3.1));
		expect(map.getCenter().lng).toBeCloseTo(0);
		expect(map.getCenter().lat).toBeCloseTo(0);
	});

	test("moves the camera for changed camera props only", async () => {
		const [zoom, setZoom] = createSignal(2);
		const [center, setCenter] = createSignal<[number, number]>([0, 0]);
		rendered = renderMap(undefined, {
			get zoom() {
				return zoom();
			},
			get center() {
				return center();
			},
		});
		const { map } = rendered;
		setZoom(5);
		await tick();
		expect(map.getZoom()).toBe(5);

		// The user zooms; then only the center prop changes. The zoom prop didn't change, so the user's
		// zoom stays.
		map.setZoom(7);
		setCenter([30, 10]);
		await tick();
		expect(map.getCenter().toArray()).toEqual([30, 10]);
		expect(map.getZoom()).toBe(7);
	});

	test("doesn't move a map that is already where a prop says", async () => {
		const [zoom, setZoom] = createSignal(2);
		rendered = renderMap(undefined, {
			get zoom() {
				return zoom();
			},
			onZoomEnd: (event) => setZoom(event.target.getZoom()),
		});
		const { map } = rendered;
		const jumpTo = vi.spyOn(map, "jumpTo");
		map.zoomTo(4, { animate: false });
		await tick();
		expect(zoom()).toBe(4);
		expect(jumpTo).not.toHaveBeenCalled();
	});

	test("fits changed bounds", async () => {
		const [bounds, setBounds] = createSignal<[number, number, number, number]>([0, 0, 10, 10]);
		rendered = renderMap(undefined, {
			get bounds() {
				return bounds();
			},
		});
		const { map } = rendered;
		const fitBounds = vi.spyOn(map, "fitBounds");
		setBounds([20, 20, 30, 30]);
		await tick();
		expect(fitBounds).toHaveBeenCalledWith([20, 20, 30, 30], undefined);
	});

	test("sets changed global state properties", async () => {
		const [state, setState] = createSignal<Record<string, unknown>>({
			a: 1,
			b: 2,
		});
		rendered = renderMap(undefined, {
			get globalState() {
				return state();
			},
		});
		const { map } = rendered;
		await styleLoaded(map);
		const set = vi.spyOn(map, "setGlobalStateProperty");
		setState({ a: 1, c: 3 });
		await tick();
		expect(set.mock.calls).toEqual(
			expect.arrayContaining([
				["b", null],
				["c", 3],
			]),
		);
		expect(set).toHaveBeenCalledTimes(2);
	});

	test("keeps changed global state when the style is rebuilt", async () => {
		const [state, setState] = createSignal<Record<string, unknown>>({ a: 1, b: 2 });
		rendered = renderMap(undefined, {
			get globalState() {
				return state();
			},
		});
		const { map } = rendered;
		await styleLoaded(map);
		setState({ a: 5 });
		await tick();
		expect(map.getGlobalState()).toEqual({ a: 5, b: null });
		map.setStyle(EMPTY_STYLE, { diff: false });
		await map.once("style.load");
		await tick();
		expect(map.getGlobalState()).toEqual({ a: 5, b: null });
	});

	test("calls event props, including events fired during load", async () => {
		const onLoad = vi.fn();
		const onStyleLoad = vi.fn();
		rendered = renderMap(undefined, { onLoad, onStyleLoad });
		await rendered.map.once("load");
		expect(onStyleLoad).toHaveBeenCalledOnce();
		expect(onLoad).toHaveBeenCalledOnce();
	});

	test("swaps, adds and removes event handlers", async () => {
		const first = vi.fn();
		const second = vi.fn();
		const [handler, setHandler] = createSignal<((e: unknown) => void) | undefined>(() => first);
		rendered = renderMap(undefined, {
			get onResize() {
				return handler();
			},
		});
		const { map } = rendered;
		map.fire("resize");
		setHandler(() => second);
		await tick();
		map.fire("resize");
		setHandler(undefined);
		await tick();
		map.fire("resize");
		expect(first).toHaveBeenCalledOnce();
		expect(second).toHaveBeenCalledOnce();
	});

	test("removes the map on unmount", async () => {
		const onRemove = vi.fn();
		rendered = renderMap(undefined, { onRemove });
		await styleLoaded(rendered.map);
		rendered.dispose();
		rendered = undefined;
		expect(onRemove).toHaveBeenCalledOnce();
	});

	test("switches styles", async () => {
		const [style, setStyle] = createSignal(EMPTY_STYLE);
		rendered = renderMap(undefined, {
			get style() {
				return style();
			},
		});
		const { map } = rendered;
		await styleLoaded(map);
		setStyle({
			version: 8,
			sources: {},
			layers: [{ id: "background", type: "background" }],
		});
		await vi.waitFor(() => expect(map.getLayer("background")).toBeDefined());
	});

	test("switches to a working style after one that failed to load", async () => {
		const [style, setStyle] = createSignal<MapProps["style"]>("data:application/json,not-a-style");
		rendered = renderMap(undefined, {
			get style() {
				return style();
			},
		});
		const { map } = rendered;
		await map.once("error");
		setStyle({ version: 8, sources: {}, layers: [{ id: "background", type: "background" }] });
		await vi.waitFor(() => expect(map.getLayer("background")).toBeDefined());
	});
});

describe("useMap", () => {
	test("is pending until the style loads", async () => {
		const seen: MapLibreMap[] = [];
		function Child() {
			const map = useMap();
			createEffect(
				() => map(),
				(map) => {
					seen.push(map);
				},
			);
			return null;
		}
		rendered = renderMap(() => <Child />);
		expect(seen).toEqual([]);
		await styleLoaded(rendered.map);
		expect(seen).toEqual([rendered.map]);
	});

	test("applies map properties outside MapOptions, and resets removed ones", async () => {
		const [debug, setDebug] = createSignal<boolean | undefined>(true);
		const [fov, setFov] = createSignal<number | undefined>(20);
		const [padding, setPadding] = createSignal<
			{ top: number; bottom: number; left: number; right: number } | undefined
		>({ top: 10, bottom: 0, left: 30, right: 0 });
		rendered = renderMap(undefined, {
			get showTileBoundaries() {
				return debug();
			},
			get verticalFieldOfView() {
				return fov();
			},
			get padding() {
				return padding();
			},
		});
		const { map } = rendered;
		await styleLoaded(map);
		expect(map.showTileBoundaries).toBe(true);
		expect(map.getVerticalFieldOfView()).toBeCloseTo(20);
		expect(map.getPadding()).toMatchObject({ top: 10, left: 30 });
		const defaultFov = new MapLibreMap({
			container: document.createElement("div"),
			style: EMPTY_STYLE,
		});
		const expectedFov = defaultFov.getVerticalFieldOfView();
		defaultFov.remove();
		setDebug(undefined);
		setFov(undefined);
		setPadding(undefined);
		await tick();
		expect(map.showTileBoundaries).toBe(false);
		expect(map.getVerticalFieldOfView()).toBeCloseTo(expectedFov);
		expect(map.getPadding()).toMatchObject({ top: 0, left: 0 });
	});

	test("suspends a <Loading> boundary until the map is ready", async () => {
		function Zoom() {
			const map = useMap();
			return <output>{map().getZoom()}</output>;
		}
		rendered = renderMap(
			() => (
				<Loading fallback={<p>loading</p>}>
					<Zoom />
				</Loading>
			),
			{ zoom: 3 },
		);
		const { host, map } = rendered;
		expect(host.querySelector("p")?.textContent).toBe("loading");
		await styleLoaded(map);
		await vi.waitFor(() => expect(host.querySelector("output")?.textContent).toBe("3"));
	});

	test("throws outside a <Map>", () => {
		function Child() {
			useMap();
			return null;
		}
		expect(() => render(() => <Child />, document.createElement("div"))).toThrow();
	});
});
