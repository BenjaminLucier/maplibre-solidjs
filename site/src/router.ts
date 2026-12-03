import { createRouter } from "@solidjs/router";
import { lazy } from "solid-js";

export const Router = createRouter({
	base: import.meta.env.BASE_URL,
	routes: [
		{ path: "/", component: lazy(() => import("./pages/home"), { export: "Home" }) },
		{ path: "/guide", component: lazy(() => import("./pages/guide"), { export: "Guide" }) },
		{
			path: "/examples",
			component: lazy(() => import("./pages/examples"), { export: "Examples" }),
		},
		{
			path: "/examples/:id",
			component: lazy(() => import("./pages/example"), { export: "Example" }),
		},
		{ path: "/api", component: lazy(() => import("./pages/api"), { export: "Api" }) },
		{ path: "*404", component: lazy(() => import("./pages/not-found"), { export: "NotFound" }) },
	],
});

export const { paths } = Router;
