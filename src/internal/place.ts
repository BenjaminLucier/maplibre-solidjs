import type { Map as MapLibreMap } from "maplibre-gl";

/** For each layer about to be re-created, the layer above it that stays. */
const above = new WeakMap<MapLibreMap, Map<string, string>>();

/**
 * Remembers where `layers` (current id to next id) are, before they are taken off the map to be
 * added again, since `addLayer` without a `beforeId` puts a layer on top. `order` is the map's
 * layers, without any that can't be the one that stays.
 */
export function keepPlace(
	map: MapLibreMap,
	layers: ReadonlyMap<string, string>,
	order = map.getLayersOrder(),
): void {
	const places = above.get(map) ?? new Map<string, string>();
	above.set(map, places);
	let stays: string | undefined;
	for (const id of order.toReversed()) {
		const next = layers.get(id);
		if (next === undefined) stays = id;
		else if (stays === undefined) places.delete(next);
		else places.set(next, stays);
	}
}

/** The layer to add `id` before, to put it back where it was. */
export function takePlace(map: MapLibreMap, id: string): string | undefined {
	const place = above.get(map)?.get(id);
	forgetPlace(map, id);
	return place !== undefined && map.getLayer(place) ? place : undefined;
}

export function forgetPlace(map: MapLibreMap, id: string): void {
	above.get(map)?.delete(id);
}
