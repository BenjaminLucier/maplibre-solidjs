import { dynamic, insert, isServer, type JSX } from "@solidjs/web";
import {
	LngLat,
	Map as MapLibreMap,
	type MapOptions,
	type StyleOptions,
	type StyleSpecification,
	type StyleSwapOptions,
} from "maplibre-gl";
import {
	createEffect,
	createMemo,
	createSignal,
	isHydrating,
	onCleanup,
	onSettled,
	untrack,
} from "solid-js";
import { MapContext, type MapContextValue } from "./context.js";
import { changedKeys, equal } from "./internal/equal.js";
import { bindEvents } from "./internal/events.js";
import { keepPlace, takePlace } from "./internal/place.js";
import { attempt } from "./internal/reconcile.js";
import { applyRef } from "./internal/ref.js";
import type { AllowUndefined } from "./internal/types.js";
import { MAP_EVENTS, type MapEventProps } from "./map-events.js";
import {
	MAP_CAMERA_OPTIONS,
	MAP_HANDLER_DEFAULTS,
	MAP_OPTION_KINDS,
	MAP_OPTION_SETTERS,
	MAP_PROPERTIES,
	type MapPropertyProps,
} from "./map-options.js";
import { registerMap } from "./provider.js";

export type MapProps = AllowUndefined<Omit<MapOptions, "container">> &
	MapPropertyProps &
	MapEventProps & {
		/**
		 * An existing element (or its id) to render the map into. Without it, `<Map>` renders its own
		 * `<div>`, styled with `class`, `id` and `containerStyle`.
		 */
		container?: HTMLElement | string;
		/**
		 * The `<div>`'s id, and the name `useMapById` finds the map by inside
		 * a `<MapProvider>`. The map is registered under its first value;
		 * changing `id` later renames the `<div>` but not the registration, so
		 * to reach the map by another id, render a new `<Map>` with it.
		 */
		id?: string;
		class?: string;
		/**
		 * CSS for the map's `<div>`. (`style` is MapLibre's map style.) The element needs a size for
		 * the map to show.
		 */
		containerStyle?: JSX.CSSProperties | string;
		/** Receives the `maplibregl.Map` as soon as it is constructed. */
		ref?: JSX.Ref<MapLibreMap>;
		/**
		 * Sources, layers, markers and the rest. They are rendered inside the map's container, and wait
		 * for the style to load before adding anything to it.
		 */
		children?: JSX.Element;
	};

const renderDiv = dynamic(() => "div", { static: true });

/**
 * The map's `<div>`. As JSX it would compile to a client-only template that runs on import, so
 * importing the published build on a server would throw, and it couldn't claim the server's `<div>`
 * while hydrating.
 */
function renderContainer(props: MapProps): JSX.Element {
	return renderDiv({
		get id() {
			return props.id;
		},
		get class() {
			return props.class;
		},
		get style() {
			return props.containerStyle;
		},
	});
}

/**
 * A MapLibre map. Takes every `MapOptions` option as a prop, and every map event as an `on*` prop
 * (`onLoad`, `onMoveEnd`, ...).
 *
 * The map is constructed when the component is created. After that, changed props are applied the
 * way MapLibre allows: through setters (`setMaxBounds`, `setPixelRatio`, ...), by enabling or
 * disabling interaction handlers, with `jumpTo` for camera props, `fitBounds` for `bounds`, and
 * `setStyle` for `style`. Options MapLibre can't change after construction keep their first value.
 * See `MAP_OPTION_KINDS` for which is which.
 *
 * Camera props are applied only when they change, and only if the map isn't already there, so a
 * prop fed from `onMove` doesn't fight user interaction.
 *
 * A new `style` is applied with MapLibre's diffing, and the sources and layers declared by
 * components are carried over into it.
 */
export function Map(props: MapProps): JSX.Element {
	if (isServer) return renderContainer(props);

	const external = untrack(() => props.container);
	const element = external === undefined ? (renderContainer(props) as HTMLDivElement) : undefined;
	const container = element ?? (external as HTMLElement | string);

	const applied: Partial<MapOptions> = {};
	for (const key of Object.keys(MAP_OPTION_KINDS) as (keyof MapOptions)[]) {
		const value = untrack(() => props[key as keyof MapProps]);
		if (value !== undefined) (applied as Record<string, unknown>)[key] = value;
	}
	const owned = { sources: new Set<string>(), layers: new Set<string>() };
	// While a style is rebuilt from scratch, `map.style` is already the new, empty one.
	let loaded: MapLibreMap["style"] | undefined;
	let customLayers: string[] = [];
	const carry = (prev: StyleSpecification | undefined, next: StyleSpecification) => {
		const style = carryOver(owned, prev, next);
		if (prev && loaded) {
			customLayers = keepCustomLayers(map, owned, loaded.getLayersOrder(), prev, style);
		}
		return style;
	};
	const map = new MapLibreMap({
		...applied,
		container,
		transformStyle: (prev, next) =>
			carry(prev, untrack(() => props.transformStyle)?.(prev, next) ?? next),
	});

	// MapLibre fires style events from calls components make as they are disposed.
	const written = { ownedWrite: true };
	const [styleLoaded, setStyleLoaded] = createSignal(false, written);
	const [styleVersion, setStyleVersion] = createSignal(0, written);
	const [styleRevision, setStyleRevision] = createSignal(0, written);
	const [styleData, setStyleData] = createSignal(0, written);
	const touch = () => setStyleVersion((v) => v + 1);
	const changed = () => {
		setStyleData((v) => v + 1);
		touch();
	};
	map.on("styledataloading", () => setStyleLoaded(false));
	map.on("style.load", () => {
		loaded = map.style;
		// A rebuilt style has dropped them: their components add them back in place.
		for (const id of customLayers) {
			if (map.getLayer(id)) map.moveLayer(id, takePlace(map, id));
		}
		customLayers = [];
		setStyleLoaded(true);
		setStyleRevision((r) => r + 1);
		changed();
	});
	map.on("styledata", () => {
		if (map.isStyleLoaded()) setStyleLoaded(true);
		changed();
	});

	const ctx: MapContextValue = {
		map,
		ready: createMemo(() => (styleLoaded() ? map : new Promise<MapLibreMap>(() => {}))),
		styleVersion,
		styleRevision,
		styleData,
		touch,
		owned,
	};

	bindEvents(() => map, props, MAP_EVENTS, { immediate: true });
	registerMap(
		untrack(() => props.id),
		ctx,
	);
	applyOptions(ctx, props, applied, carry);
	applyRef(
		untrack(() => props.ref),
		map,
	);
	onCleanup(() => map.remove());

	// The server renders no children, so there is nothing for them to claim while the page hydrates.
	const [hydrated, setHydrated] = createSignal(!isHydrating());
	onSettled(() => {
		setHydrated(true);
	});
	const content = () => (
		<MapContext value={ctx}>{hydrated() ? props.children : undefined}</MapContext>
	);
	if (!element) return content();
	// Insert before a marker: without one, Solid owns all of the element's children and clears
	// MapLibre's canvas and controls when they change.
	const marker = element.appendChild(document.createTextNode(""));
	insert(element, content, marker);
	return element;
}

/** Keeps the map in line with props that changed after construction. */
function applyOptions(
	{ map, ready, styleRevision }: MapContextValue,
	props: MapProps,
	applied: Record<string, unknown>,
	carry: (prev: StyleSpecification | undefined, next: StyleSpecification) => StyleSpecification,
): void {
	// Each effect compares with the value last applied, so only props that actually changed reach
	// MapLibre.
	const changes = (keys: readonly string[], next: Record<string, unknown>) =>
		keys.filter((key) => {
			if (equal(applied[key], next[key])) return false;
			applied[key] = next[key];
			return true;
		});
	const read = (keys: readonly string[]) => () =>
		Object.fromEntries(keys.map((key) => [key, props[key as keyof MapProps]]));

	const setterKeys = Object.keys(MAP_OPTION_SETTERS) as (keyof typeof MAP_OPTION_SETTERS)[];
	createEffect(read(setterKeys), (next) => {
		const changed = changes(setterKeys, next);
		// MapLibre rejects a minimum above the current maximum, so a range moving up starts with its
		// maximum. setterKeys has each minimum first, which is right for a range moving down.
		if (Number(next["minZoom"]) > map.getMaxZoom()) moveToFront(changed, "maxZoom");
		if (Number(next["minPitch"]) > map.getMaxPitch()) moveToFront(changed, "maxPitch");
		for (const key of changed) {
			const setter = map[MAP_OPTION_SETTERS[key as keyof typeof MAP_OPTION_SETTERS]] as (
				value: unknown,
			) => void;
			attempt(map, () => setter.call(map, next[key] ?? SETTER_DEFAULTS[key]?.() ?? null));
		}
	});

	const handlerKeys = Object.keys(MAP_HANDLER_DEFAULTS) as (keyof typeof MAP_HANDLER_DEFAULTS)[];
	createEffect(read(handlerKeys), (next) => {
		for (const key of changes(handlerKeys, next)) {
			const value = next[key] ?? MAP_HANDLER_DEFAULTS[key as keyof typeof MAP_HANDLER_DEFAULTS];
			const handler = map[key as keyof typeof MAP_HANDLER_DEFAULTS] as {
				enable(options?: unknown): void;
				disable(): void;
			};
			attempt(map, () => {
				// scrollZoom ignores new options while it is enabled.
				if (value === false || key === "scrollZoom") handler.disable();
				if (value !== false) handler.enable(typeof value === "object" ? value : undefined);
			});
		}
	});

	const propertyKeys = Object.keys(MAP_PROPERTIES) as (keyof MapPropertyProps)[];
	createEffect(read(propertyKeys), (next) => {
		for (const key of changes(propertyKeys, next)) {
			const apply = MAP_PROPERTIES[key as keyof MapPropertyProps] as (
				map: MapLibreMap,
				value: unknown,
			) => void;
			attempt(map, () => apply(map, next[key]));
		}
	});

	createEffect(read(MAP_CAMERA_OPTIONS), (next) => {
		const camera: Record<string, unknown> = {};
		for (const key of changes(MAP_CAMERA_OPTIONS, next)) {
			const value = next[key];
			if (value !== undefined && !atCamera(map, key, value)) camera[key] = value;
		}
		if (Object.keys(camera).length > 0) attempt(map, () => map.jumpTo(camera));
	});

	createEffect(read(["bounds", "fitBoundsOptions"]), (next) => {
		applied["fitBoundsOptions"] = next["fitBoundsOptions"];
		if (changes(["bounds"], next).length > 0 && next["bounds"] !== undefined) {
			attempt(map, () =>
				map.fitBounds(
					next["bounds"] as MapOptions["bounds"] & {},
					next["fitBoundsOptions"] as MapOptions["fitBoundsOptions"],
				),
			);
		}
	});

	const initialState = applied["globalState"];
	let appliedRevision = 0;
	createEffect(
		() => {
			ready();
			return { ...read(["globalState"])(), revision: styleRevision() };
		},
		(next: Record<string, unknown>) => {
			const prev = applied["globalState"] as Record<string, unknown> | undefined;
			const state = next["globalState"] as Record<string, unknown> | undefined;
			// A new style starts from the state the map was constructed with, so set every key again.
			const keys =
				next["revision"] === appliedRevision
					? changedKeys(prev, state)
					: Object.keys({ ...(initialState as typeof prev), ...prev, ...state });
			appliedRevision = next["revision"] as number;
			applied["globalState"] = state;
			for (const key of keys) {
				attempt(map, () => map.setGlobalStateProperty(key, state?.[key] ?? null));
			}
		},
	);

	createEffect(
		read(["style", "validateStyle", "localIdeographFontFamily", "transformStyle"]),
		(next) => {
			if (changes(["style"], next).length === 0) return;
			const transform = next["transformStyle"] as MapOptions["transformStyle"];
			// With a transformStyle, MapLibre waits for the current style to load before it switches,
			// which never happens after a failed load. Until then there is nothing to carry over.
			const carried: StyleSwapOptions["transformStyle"] = (prev, style) =>
				carry(prev, transform?.(prev, style) ?? style);
			const options = {
				transformStyle: map.getStyle() ? carried : transform,
			} as StyleSwapOptions & StyleOptions;
			if (next["validateStyle"] !== undefined) {
				options.validate = next["validateStyle"] as boolean;
			}
			if (next["localIdeographFontFamily"] !== undefined) {
				options.localIdeographFontFamily = next["localIdeographFontFamily"] as string;
			}
			attempt(map, () =>
				map.setStyle((next["style"] as StyleSpecification | string | undefined) ?? null, options),
			);
		},
	);
}

function moveToFront(keys: string[], key: string): void {
	const index = keys.indexOf(key);
	if (index > 0) keys.unshift(...keys.splice(index, 1));
}

/**
 * MapLibre's defaults, for setter props that are removed, where passing `null` to the setter
 * doesn't already restore them.
 */
const SETTER_DEFAULTS: Record<string, (() => unknown) | undefined> = {
	zoomSnap: () => 0,
	pixelRatio: () => devicePixelRatio,
	centerClampedToGround: () => true,
	// setRenderWorldCopies(null) turns world copies off.
	renderWorldCopies: () => true,
};

const EPSILON = 1e-9;

/** Whether the map's camera already has this value. */
function atCamera(map: MapLibreMap, key: string, value: unknown): boolean {
	switch (key) {
		case "center": {
			const center = LngLat.convert(value as LngLat);
			const current = map.getCenter();
			return (
				Math.abs(center.lng - current.lng) < EPSILON && Math.abs(center.lat - current.lat) < EPSILON
			);
		}
		case "zoom":
			return Math.abs(map.getZoom() - (value as number)) < EPSILON;
		case "bearing":
			return Math.abs(map.getBearing() - (value as number)) < EPSILON;
		case "pitch":
			return Math.abs(map.getPitch() - (value as number)) < EPSILON;
		case "roll":
			return Math.abs(map.getRoll() - (value as number)) < EPSILON;
		case "elevation":
			return Math.abs(map.getCenterElevation() - (value as number)) < EPSILON;
		default:
			return false;
	}
}

/**
 * Copies the sources and layers components own from the outgoing style into the incoming one, so
 * `setStyle`'s diff keeps them instead of removing them. Each layer goes before the first layer
 * that followed it before and exists in the new style, which keeps the relative order.
 */
function carryOver(
	owned: MapContextValue["owned"],
	prev: StyleSpecification | undefined,
	next: StyleSpecification,
): StyleSpecification {
	if (!prev) return next;
	const sources = { ...next.sources };
	for (const id of owned.sources) {
		const source = prev.sources[id];
		if (source && !(id in sources)) sources[id] = source;
	}
	const layers = [...next.layers];
	const present = new Set(layers.map((layer) => layer.id));
	prev.layers.forEach((layer, index) => {
		if (!owned.layers.has(layer.id) || present.has(layer.id)) return;
		if ("source" in layer && typeof layer.source === "string" && !(layer.source in sources)) return;
		const anchor = prev.layers.slice(index + 1).find((later) => present.has(later.id));
		const at = anchor ? layers.findIndex((l) => l.id === anchor.id) : layers.length;
		layers.splice(at, 0, layer);
		present.add(layer.id);
	});
	return { ...next, sources, layers };
}

/**
 * Remembers where components' custom layers go in the incoming style, by the same rule as
 * `carryOver`, and returns their ids from the bottom up. MapLibre leaves custom layers out of the
 * serialized style, so `carryOver` can't place them, and a diff adds new layers on top of them.
 */
function keepCustomLayers(
	map: MapLibreMap,
	owned: MapContextValue["owned"],
	order: string[],
	prev: StyleSpecification,
	next: StyleSpecification,
): string[] {
	const serialized = new Set(prev.layers.map((layer) => layer.id));
	const present = new Set(next.layers.map((layer) => layer.id));
	const custom = order.filter((id) => owned.layers.has(id) && !serialized.has(id));
	keepPlace(
		map,
		new globalThis.Map(custom.map((id) => [id, id])),
		order.filter((id) => present.has(id) || custom.includes(id)),
	);
	return custom;
}
