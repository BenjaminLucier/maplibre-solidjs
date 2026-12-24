import { execFile } from "node:child_process";
import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { build } from "vite";
import { afterAll, beforeAll, expect, test } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const outDir = `${root}node_modules/.tmp/server-import-test`;

beforeAll(async () => {
	await build({
		root,
		logLevel: "error",
		mode: "production",
		build: { outDir, emptyOutDir: true },
	});
});
afterAll(() => rm(outDir, { recursive: true, force: true }));

test("the published build imports and renders in Node", async () => {
	const script = `
		import { renderToString } from "@solidjs/web";
		import { Map } from ${JSON.stringify(`${outDir}/index.js`)};
		process.stdout.write(
			renderToString(() => Map({ id: "the-map", class: "map", containerStyle: { width: "400px" } })),
		);
	`;
	const { stdout } = await promisify(execFile)(
		process.execPath,
		["--input-type=module", "--eval", script],
		{ cwd: root },
	);
	expect(stdout).toBe('<div _hk=0 id="the-map" class="map" style="width:400px"></div>');
});
