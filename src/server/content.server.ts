import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import bundled from "../data/collection.json";
import type { Entry } from "../features/dullards-path/collection";
import { validateCollection } from "./validate-collection";

// Content comes from, in order of preference: GitHub (CONTENT_REPO at the branch
// head, fetched by commit SHA), the last good snapshot on disk, then the copy
// bundled at build time. A failed or invalid fetch never replaces good content.

const env = process.env;
export const config = {
	repo: env.CONTENT_REPO?.trim() || null,
	branch: env.CONTENT_BRANCH?.trim() || "main",
	path: env.CONTENT_PATH?.trim() || "src/data/collection.json",
	token: env.GITHUB_TOKEN?.trim() || null,
	webhookSecret: env.GITHUB_WEBHOOK_SECRET?.trim() || null,
	snapshotDir: env.CONTENT_SNAPSHOT_DIR?.trim() || null,
	reconcileSeconds: Number(env.CONTENT_RECONCILE_SECONDS) || 86400,
	// Overridable so the sync can be tested against a local stand-in for GitHub.
	apiUrl: env.GITHUB_API_URL?.trim() || "https://api.github.com",
	rawUrl: env.GITHUB_RAW_URL?.trim() || "https://raw.githubusercontent.com",
};

type Content = {
	entries: Entry[];
	version: string;
	sha: string | null;
	source: "bundled" | "snapshot" | "github";
	updatedAt: string;
};

const versionOf = (entries: Entry[]) =>
	createHash("sha256")
		.update(JSON.stringify(entries))
		.digest("hex")
		.slice(0, 16);

const fromBundle = (): Content => {
	const entries = validateCollection(bundled);
	return {
		entries,
		version: versionOf(entries),
		sha: null,
		source: "bundled",
		updatedAt: new Date().toISOString(),
	};
};

let current = fromBundle();
let lastCheckedAt: string | null = null;
let lastError: string | null = null;
let started: Promise<void> | undefined;
let queue: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();

const snapshotFile = () =>
	config.snapshotDir && join(config.snapshotDir, "collection.snapshot.json");

async function loadSnapshot() {
	const file = snapshotFile();
	if (!file) return;
	try {
		const saved: unknown = JSON.parse(await readFile(file, "utf8"));
		if (typeof saved !== "object" || saved === null || !("entries" in saved))
			throw new Error("snapshot has no entries");
		const entries = validateCollection(saved.entries);
		const sha =
			"sha" in saved && typeof saved.sha === "string" ? saved.sha : null;
		replace({
			entries,
			version: versionOf(entries),
			sha,
			source: "snapshot",
			updatedAt:
				"updatedAt" in saved && typeof saved.updatedAt === "string"
					? saved.updatedAt
					: new Date().toISOString(),
		});
	} catch (error) {
		if (error instanceof Error && "code" in error && error.code === "ENOENT")
			return;
		console.error(`[content] Ignoring unreadable snapshot: ${message(error)}`);
	}
}

async function saveSnapshot(content: Content) {
	const file = snapshotFile();
	if (!file || !config.snapshotDir) return;
	await mkdir(config.snapshotDir, { recursive: true });
	// Write then rename, so a crash never leaves a half-written snapshot.
	const temporary = `${file}.${process.pid}.tmp`;
	await writeFile(
		temporary,
		JSON.stringify({
			sha: content.sha,
			updatedAt: content.updatedAt,
			entries: content.entries,
		}),
	);
	await rename(temporary, file);
}

function replace(next: Content) {
	const changed = next.version !== current.version;
	current = next;
	if (changed) for (const listener of listeners) listener();
}

const message = (error: unknown) =>
	error instanceof Error ? error.message : String(error);

async function github(url: string, accept: string) {
	const response = await fetch(url, {
		headers: {
			Accept: accept,
			"User-Agent": "dullards-path-content-sync",
			...(config.token && { Authorization: `Bearer ${config.token}` }),
		},
		signal: AbortSignal.timeout(4000),
	});
	if (!response.ok)
		throw new Error(`${response.status} ${response.statusText} from ${url}`);
	return response;
}

// The branch head comes from the API rather than the webhook payload, so
// out-of-order deliveries and force-pushes still settle on the real head. Raw
// files are fetched by SHA because branch URLs are cached for minutes.
async function sync(reason: string) {
	if (!config.repo) return { changed: false, error: null };
	lastCheckedAt = new Date().toISOString();
	try {
		let changed = false;
		const sha = (
			await (
				await github(
					`${config.apiUrl}/repos/${config.repo}/commits/${encodeURIComponent(config.branch)}`,
					"application/vnd.github.sha",
				)
			).text()
		).trim();
		if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error("unexpected commit SHA");
		if (sha !== current.sha) {
			const raw: unknown = await (
				await github(
					`${config.rawUrl}/${config.repo}/${sha}/${config.path}`,
					"application/json",
				)
			).json();
			const entries = validateCollection(raw);
			const previous = current.version;
			replace({
				entries,
				version: versionOf(entries),
				sha,
				source: "github",
				updatedAt: new Date().toISOString(),
			});
			changed = current.version !== previous;
			await saveSnapshot(current);
			console.log(
				`[content] ${reason}: ${sha.slice(0, 7)} ${changed ? `now version ${current.version}` : "unchanged"}`,
			);
		}
		lastError = null;
		return { changed, error: null };
	} catch (error) {
		lastError = `${new Date().toISOString()} ${reason}: ${message(error)}`;
		console.error(`[content] ${lastError}`);
		return { changed: false, error: message(error) };
	}
}

// Syncs run one at a time, so overlapping webhooks cannot interleave.
export function refresh(reason: string) {
	const run = queue.then(() => sync(reason));
	queue = run;
	return run;
}

function start() {
	started ??= (async () => {
		await loadSnapshot();
		if (!config.repo) return;
		void refresh("startup");
		setInterval(
			() => void refresh("reconcile"),
			config.reconcileSeconds * 1000,
		).unref();
	})();
	return started;
}

export async function getContent() {
	await start();
	return current;
}

export function onContentChange(listener: () => void) {
	listeners.add(listener);
}

export async function contentStatus() {
	await start();
	return {
		source: current.source,
		sha: current.sha,
		version: current.version,
		entries: current.entries.length,
		updatedAt: current.updatedAt,
		sync: config.repo
			? {
					repo: config.repo,
					branch: config.branch,
					path: config.path,
					webhook: Boolean(config.webhookSecret),
					reconcileSeconds: config.reconcileSeconds,
					lastCheckedAt,
					lastError,
				}
			: null,
	};
}
