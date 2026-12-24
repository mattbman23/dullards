import { createFileRoute } from "@tanstack/react-router";
import { getCollection } from "../features/dullards-path/content.functions";
import { DullardsPath } from "../features/dullards-path/dullards-path";

// One layout for every section, so the carousel position and reader survive navigation.
export const Route = createFileRoute("/_collection")({
	loader: () => getCollection(),
	// Load content once per visit; positions in the carousel and reader then stay
	// stable even if a sync publishes new content meanwhile.
	staleTime: Number.POSITIVE_INFINITY,
	component: DullardsPath,
});
