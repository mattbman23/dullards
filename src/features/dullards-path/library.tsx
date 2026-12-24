import { Link } from "@tanstack/react-router";
import { type Ref, useState } from "react";
import { type ActionProps, Actions } from "./actions";
import { artwork, useCollection } from "./collection";
import { DisplayLine } from "./display-line";
import { Icon } from "./icons";
import { names, type Section } from "./sections";

// Rendered with a per-section key, so the filter and query reset between sections.
export function Library({
	section,
	ready,
	unavailable,
	removeUnavailable,
	searchRef,
	openStory,
	actionProps,
}: {
	section: Exclude<Section, "home">;
	ready: boolean;
	unavailable: string[];
	removeUnavailable: (ids: string[]) => void;
	searchRef: Ref<HTMLInputElement>;
	openStory: (index: number) => void;
	actionProps: ActionProps;
}) {
	const [filter, setFilter] = useState("All");
	const [query, setQuery] = useState("");
	const { saved } = actionProps;
	const needle = query.toLowerCase().trim();

	const { items: collection, themes } = useCollection();
	const matches = collection.flatMap((item, index) => {
		if (section === "saved" && !saved.has(item.id)) return [];
		if (filter !== "All" && filter !== item.theme) return [];
		if (!item.searchText.includes(needle)) return [];
		return [{ ...item, index }];
	});
	const emptySaved =
		section === "saved" && saved.size - unavailable.length === 0;
	const missing = section === "saved" && unavailable.length;

	return (
		<main id="library">
			<div className="wrap">
				<div className="heading">
					<h1 id="category">{names[section]}</h1>
					<label className="lookup" hidden={emptySaved}>
						<Icon name="search" />
						<input
							ref={searchRef}
							type="search"
							id="term"
							placeholder="Search quotes and stories"
							aria-label="Search quotes and stories"
							value={query}
							onChange={(event) => setQuery(event.target.value)}
						/>
					</label>
				</div>
				{/* biome-ignore lint/a11y/useSemanticElements: Preserve the original theme toolbar layout without fieldset defaults. */}
				<div
					id="themes"
					aria-label="Filter by theme"
					role="group"
					hidden={emptySaved}
				>
					{themes.map((theme) => (
						<button
							type="button"
							key={theme}
							aria-pressed={filter === theme}
							onClick={() => setFilter(theme)}
						>
							{theme}
						</button>
					))}
				</div>
				{missing ? (
					<p className="unavailable">
						{missing === 1
							? "1 saved entry is no longer published."
							: `${missing} saved entries are no longer published.`}{" "}
						<button
							type="button"
							onClick={() => removeUnavailable(unavailable)}
						>
							Remove {missing === 1 ? "it" : "them"}
						</button>
					</p>
				) : null}
				<div id="results">
					{matches.map((item) =>
						section === "stories" ? (
							<article
								className="entry story-entry"
								key={item.id}
								data-kind={item.kind}
							>
								<button type="button" onClick={() => openStory(item.index)}>
									<img src={artwork(item.scene)} alt="" loading="lazy" />
									<span className="eyebrow">{item.theme}</span>
									<strong>{item.title}</strong>
									<p>
										<DisplayLine line={item.story[0]} />
									</p>
								</button>
							</article>
						) : (
							<article className="entry" key={item.id} data-kind={item.kind}>
								<span className="eyebrow">{item.theme}</span>
								<button
									type="button"
									className="quoteText"
									onClick={() => openStory(item.index)}
								>
									{item.quote}
								</button>
								<button
									type="button"
									className="source"
									onClick={() => openStory(item.index)}
								>
									— {item.title}
								</button>
								<div className="actions">
									<Actions index={item.index} {...actionProps} />
								</div>
							</article>
						),
					)}
					{/* Saved bookmarks load after hydration; avoid flashing the empty state. */}
					{!matches.length && (section !== "saved" || ready) && (
						<div className="empty">
							<h2>{emptySaved ? "No saved quotes yet" : "No matches"}</h2>
							<p>
								{emptySaved
									? "Use the bookmark beside a quote to keep it and its full text in this browser."
									: "Try a different word or theme."}
							</p>
							{emptySaved ? (
								<Link to="/quotes">Browse quotes</Link>
							) : (
								<button
									type="button"
									onClick={() => {
										setQuery("");
										setFilter("All");
									}}
								>
									Clear filters
								</button>
							)}
						</div>
					)}
				</div>
			</div>
		</main>
	);
}
