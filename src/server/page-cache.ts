import { createMiddleware } from "@tanstack/react-start";
import { paths } from "../features/dullards-path/sections";

// The section pages are the same for every visitor (bookmarks and night mode live
// in the browser), so each is rendered once per content version and reused until
// a sync changes the content. ETags let browsers and proxies revalidate cheaply.

type Page = { status: number; body: string; headers: Headers };

const pages = new Set<string>(Object.values(paths));
const rendered = new Map<string, Promise<Page>>();
// Distinguishes deploys: new assets mean new HTML even when content is unchanged.
const boot = Date.now().toString(36);

let watching = false;

export const pageCache = createMiddleware().server(
	async ({ request, next }) => {
		const url = new URL(request.url);
		// Skipped in development, where code edits would otherwise serve stale HTML.
		if (
			import.meta.env.DEV ||
			request.method !== "GET" ||
			url.search ||
			!pages.has(url.pathname)
		)
			return next();

		// Loaded here so this module, which start.ts also pulls into the client
		// build, never imports the server-only store at the top level.
		const { getContent, onContentChange } = await import("./content.server");
		if (!watching) {
			watching = true;
			onContentChange(() => rendered.clear());
		}
		const { version } = await getContent();
		const etag = `"${boot}-${version}"`;
		const caching = { ETag: etag, "Cache-Control": "public, no-cache" };
		if (request.headers.get("if-none-match") === etag)
			return new Response(null, { status: 304, headers: caching });

		const key = `${version} ${url.pathname}`;
		let page = rendered.get(key);
		const hit = Boolean(page);
		if (!page) {
			page = (async () => {
				const { response } = await next();
				return {
					status: response.status,
					body: await response.text(),
					headers: response.headers,
				};
			})();
			rendered.set(key, page);
			page.catch(() => rendered.delete(key));
		}
		const { status, body, headers } = await page;
		if (status !== 200) {
			rendered.delete(key);
			return new Response(body, { status, headers });
		}
		const out = new Headers(headers);
		out.delete("content-length");
		for (const [name, value] of Object.entries(caching)) out.set(name, value);
		out.set("X-Page-Cache", hit ? "hit" : "miss");
		return new Response(body, { status, headers: out });
	},
);
