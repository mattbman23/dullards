import { createFileRoute } from "@tanstack/react-router";
import { pageTitle } from "../../features/dullards-path/sections";

export const Route = createFileRoute("/_collection/quotes")({
	head: () => ({ meta: [{ title: pageTitle("quotes") }] }),
});
