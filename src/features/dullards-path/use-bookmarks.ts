import { useEffect, useState } from "react";
import { legacyOrder } from "./legacy-bookmarks";

const storageKey = "path-saved";

// Earlier versions stored positions; ids for entries no longer published are
// kept so the saved view can report them instead of silently dropping them.
function migrate(entry: unknown) {
	if (typeof entry === "number") return legacyOrder[entry] ?? [];
	return typeof entry === "string" ? entry : [];
}

function persist(saved: ReadonlySet<string>) {
	try {
		localStorage.setItem(storageKey, JSON.stringify([...saved]));
		return true;
	} catch {
		return false;
	}
}

export function useBookmarks() {
	const [saved, setSaved] = useState<ReadonlySet<string>>(() => new Set());
	// Storage is read after hydration, so the saved view waits before calling itself empty.
	const [ready, setReady] = useState(false);

	useEffect(() => {
		try {
			const stored: unknown = JSON.parse(
				localStorage.getItem(storageKey) || "[]",
			);
			if (Array.isArray(stored)) {
				const next = new Set(stored.flatMap(migrate));
				setSaved(next);
				if (stored.some((entry) => typeof entry === "number")) persist(next);
			}
		} catch {
			/* Storage may be unavailable; saving still works for this visit. */
		}
		setReady(true);
	}, []);

	function toggle(id: string) {
		const next = new Set(saved);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		setSaved(next);
		return { added: next.has(id), persisted: persist(next) };
	}

	function remove(ids: string[]) {
		const next = new Set(saved);
		for (const id of ids) next.delete(id);
		setSaved(next);
		persist(next);
	}

	return { saved, ready, toggle, remove };
}
