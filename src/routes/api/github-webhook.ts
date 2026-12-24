import { createHmac, timingSafeEqual } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { config, refresh } from "../../server/content.server";

const reply = (status: number, body: Record<string, unknown>) =>
	Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

function signedBy(secret: string, body: string, signature: string | null) {
	const expected = Buffer.from(
		`sha256=${createHmac("sha256", secret).update(body).digest("hex")}`,
	);
	const received = Buffer.from(signature ?? "");
	return (
		received.length === expected.length && timingSafeEqual(received, expected)
	);
}

function pushTarget(body: string) {
	try {
		const payload: unknown = JSON.parse(body);
		if (typeof payload !== "object" || payload === null) return null;
		const ref = "ref" in payload ? payload.ref : null;
		const repository =
			"repository" in payload &&
			typeof payload.repository === "object" &&
			payload.repository !== null &&
			"full_name" in payload.repository
				? payload.repository.full_name
				: null;
		return typeof ref === "string" && typeof repository === "string"
			? { ref, repository }
			: null;
	} catch {
		return null;
	}
}

// GitHub push webhook: verifies the signature, then re-syncs content from the
// branch head. Configure it with content type application/json and push events.
export const Route = createFileRoute("/api/github-webhook")({
	server: {
		handlers: {
			POST: async ({ request }) => {
				if (!config.repo || !config.webhookSecret)
					return reply(404, { error: "Content sync is not configured" });
				const body = await request.text();
				if (
					!signedBy(
						config.webhookSecret,
						body,
						request.headers.get("x-hub-signature-256"),
					)
				)
					return reply(401, { error: "Invalid signature" });

				const event = request.headers.get("x-github-event");
				if (event === "ping") return reply(200, { ok: true });
				if (event !== "push") return reply(202, { ignored: event });
				const target = pushTarget(body);
				if (
					!target ||
					target.ref !== `refs/heads/${config.branch}` ||
					target.repository.toLowerCase() !== config.repo.toLowerCase()
				)
					return reply(202, { ignored: target?.ref ?? "unknown push" });

				const result = await refresh("webhook");
				return reply(result.error ? 502 : 200, result);
			},
		},
	},
});
