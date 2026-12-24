import { createFileRoute } from "@tanstack/react-router";
import { pageTitle } from "../../features/dullards-path/sections";

export const Route = createFileRoute("/_collection/saved")({
	head: () => ({ meta: [{ title: pageTitle("saved") }] }),
});
