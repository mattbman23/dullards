import { createContext, useContext } from "react";

export const scenes = ["autumn", "winter", "spring", "summer"] as const;
export const kinds = ["fable", "teaching"] as const;
export type Scene = (typeof scenes)[number];
export type Kind = (typeof kinds)[number];

// One validated entry of src/data/collection.json; see src/data/README.md.
export type Entry = {
	id: string;
	kind: Kind;
	title: string;
	theme: string;
	scene: Scene;
	lines: string;
	story: string[];
};

export const artwork = (scene: string) => `/dullards-path/art/${scene}.webp`;
export const stripEmphasis = (text: string) => text.replace(/<\/?em>/g, "");

export function buildCollection(entries: Entry[]) {
	const items = entries.map((item) => {
		const quote = stripEmphasis(item.lines.replaceAll("|", " "));
		return {
			...item,
			quote,
			// Precomputed so search ignores the <em> notation and skips joining per keystroke.
			searchText: stripEmphasis(
				[item.theme, item.title, quote, ...item.story].join(" "),
			).toLowerCase(),
		};
	});
	return {
		items,
		ids: new Set(items.map((item) => item.id)),
		themes: ["All", ...new Set(items.map((item) => item.theme))],
	};
}

export type Collection = ReturnType<typeof buildCollection>;

export const CollectionContext = createContext<Collection | null>(null);

export function useCollection() {
	const collection = useContext(CollectionContext);
	if (!collection) throw new Error("useCollection needs a CollectionContext");
	return collection;
}
