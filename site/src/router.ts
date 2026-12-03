import { createRouter } from "@solidjs/router";
import { lazy } from "solid-js";

export const Router = createRouter({
	base: import.meta.env.BASE_URL,
	routes: [
		{ path: "/", component: lazy(() => import("./pages/home")) },
		{ path: "/guide", component: lazy(() => import("./pages/guide")) },
		{ path: "/examples", component: lazy(() => import("./pages/examples")) },
		{
			path: "/examples/:id",
			component: lazy(() => import("./pages/example")),
		},
		{ path: "/api", component: lazy(() => import("./pages/api")) },
		{ path: "*404", component: lazy(() => import("./pages/not-found")) },
	],
});

export const { paths } = Router;
