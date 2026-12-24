import { createFileRoute } from "@tanstack/react-router";
import { contentStatus } from "../../server/content.server";

// Used by the container health check and to see which content is being served.
export const Route = createFileRoute("/api/health")({
	server: {
		handlers: {
			GET: async () =>
				Response.json(
					{ status: "ok", content: await contentStatus() },
					{ headers: { "Cache-Control": "no-store" } },
				),
		},
	},
});
