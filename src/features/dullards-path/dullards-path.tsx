import { getRouteApi, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { ActionProps } from "./actions";
import { Carousel } from "./carousel";
import {
	buildCollection,
	CollectionContext,
	useCollection,
} from "./collection";
import { Header } from "./header";
import { Symbols } from "./icons";
import { Library } from "./library";
import { Reader } from "./reader";
import { paths, sectionFromPath, sections } from "./sections";
import { useBookmarks } from "./use-bookmarks";

const collectionRoute = getRouteApi("/_collection");

// Content comes from the layout loader, so it can change on the server without a rebuild.
export function DullardsPath() {
	const { entries } = collectionRoute.useLoaderData();
	const collection = useMemo(() => buildCollection(entries), [entries]);
	return (
		<CollectionContext value={collection}>
			<CollectionPage />
		</CollectionContext>
	);
}

function CollectionPage() {
	const { items: collection, ids } = useCollection();
	const wrap = (index: number) =>
		(index + collection.length) % collection.length;
	const { pathname, hash } = useLocation({
		select: (location) => ({
			pathname: location.pathname,
			hash: location.hash,
		}),
	});
	const section = sectionFromPath(pathname);
	const navigate = useNavigate();
	const bookmarks = useBookmarks();
	const [current, setCurrent] = useState(0);
	const [animated, setAnimated] = useState(false);
	const [reading, setReading] = useState<number | null>(null);
	const [notice, setNotice] = useState("");
	const reader = useRef<HTMLDialogElement>(null);
	const term = useRef<HTMLInputElement>(null);
	const focusSearch = useRef(false);
	const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
		undefined,
	);

	useEffect(() => () => clearTimeout(noticeTimer.current), []);

	// Earlier links used /#quotes, /#stories and /#saved; send them to the real pages.
	useEffect(() => {
		const legacy = sections.find((item) => item === hash);
		if (pathname === "/" && legacy && legacy !== "home")
			void navigate({ to: paths[legacy], replace: true });
	}, [pathname, hash, navigate]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: Runs on every section change.
	useEffect(() => {
		setReading(null);
		window.scrollTo(0, 0);
		if (focusSearch.current) {
			term.current?.focus();
			term.current?.select();
			focusSearch.current = false;
		}
	}, [section]);

	function feature(index: number) {
		setAnimated(true);
		setCurrent(wrap(index));
	}

	function message(text: string) {
		clearTimeout(noticeTimer.current);
		setNotice(text);
		noticeTimer.current = setTimeout(() => setNotice(""), 2100);
	}

	function toggleSave(index: number) {
		const item = collection[index];
		const { added, persisted } = bookmarks.toggle(item.id);
		message(
			added
				? persisted
					? item.kind === "teaching"
						? "Quote and teaching saved"
						: "Quote and story saved"
					: "Saved for this visit"
				: "Removed from saved",
		);
	}

	async function copyQuote(index: number) {
		const item = collection[index];
		const text = `“${item.quote}”\n— ${item.title}, Dullard’s Path`;
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			const field = document.createElement("textarea");
			const container = reader.current?.open ? reader.current : document.body;
			container.append(field);
			field.value = text;
			field.select();
			let success = false;
			try {
				success = document.execCommand("copy");
			} catch {
				/* Use the manual fallback below. */
			}
			field.remove();
			if (!success) {
				window.prompt("Copy this quote", text);
				return false;
			}
		}
		message("Quote copied");
		return true;
	}

	function search() {
		if (section !== "quotes") {
			focusSearch.current = true;
			void navigate({ to: "/quotes" });
		} else {
			term.current?.focus();
			term.current?.select();
		}
	}

	const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
		if (event.metaKey || event.ctrlKey || event.altKey || reader.current?.open)
			return;
		if (
			event.target instanceof HTMLElement &&
			(event.target.matches("input, textarea") ||
				event.target.isContentEditable)
		)
			return;
		if (event.key === "/") {
			event.preventDefault();
			search();
		}
		if (section !== "home") return;
		if (event.key === "ArrowRight") feature(current + 1);
		if (event.key === "ArrowLeft") feature(current - 1);
	});

	useEffect(() => {
		const keydown = (event: KeyboardEvent) => onKeyDown(event);
		window.addEventListener("keydown", keydown);
		return () => window.removeEventListener("keydown", keydown);
	}, []);

	const actionProps: ActionProps = {
		saved: bookmarks.saved,
		toggleSave,
		copyQuote,
	};
	const status = <output id="notice">{notice}</output>;

	return (
		<>
			<Symbols />
			<Header section={section} onSearch={search} />
			<Carousel
				current={current}
				animated={animated}
				hidden={section !== "home"}
				feature={feature}
				openStory={setReading}
				actionProps={actionProps}
			/>
			{section !== "home" && (
				<Library
					key={section}
					section={section}
					ready={bookmarks.ready}
					unavailable={[...bookmarks.saved].filter((id) => !ids.has(id))}
					removeUnavailable={bookmarks.remove}
					searchRef={term}
					openStory={setReading}
					actionProps={actionProps}
				/>
			)}
			<Reader
				dialogRef={reader}
				reading={reading}
				setReading={setReading}
				onClose={() => setNotice("")}
				actionProps={actionProps}
			>
				{reading !== null && status}
			</Reader>
			{reading === null && status}
		</>
	);
}
