import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { paths, type Section, sections } from "./sections";

export function Header({
	section,
	onSearch,
}: {
	section: Section;
	onSearch: () => void;
}) {
	const [night, setNight] = useState<boolean | null>(null);
	const [menuOpen, setMenuOpen] = useState(false);

	// mode.js applies the stored mode before hydration; adopt it here.
	useEffect(() => {
		setNight(document.documentElement.dataset.mode === "night");
	}, []);

	useEffect(() => {
		if (night === null) return;
		document.documentElement.dataset.mode = night ? "night" : "day";
		document
			.querySelector('meta[name="theme-color"]')
			?.setAttribute("content", night ? "#191d21" : "#faf3e6");
	}, [night]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: Close the menu whenever the section changes.
	useEffect(() => setMenuOpen(false), [section]);

	useEffect(() => {
		const keydown = (event: KeyboardEvent) => {
			if (event.key === "Escape") setMenuOpen(false);
		};
		const click = (event: MouseEvent) => {
			if (
				event.target instanceof Element &&
				!event.target.closest('[data-action="menu"]')
			)
				setMenuOpen(false);
		};
		window.addEventListener("keydown", keydown);
		document.addEventListener("click", click);
		return () => {
			window.removeEventListener("keydown", keydown);
			document.removeEventListener("click", click);
		};
	}, []);

	return (
		<header>
			<Link className="brand" to="/">
				<img alt="" src="/dullards-path/mark.svg" />
				Dullard’s Path
			</Link>
			<nav
				id="menu"
				aria-label="Main"
				className={menuOpen ? "open" : undefined}
			>
				{sections.map((item) => (
					<Link key={item} to={paths[item]} activeOptions={{ exact: true }}>
						{item[0].toUpperCase() + item.slice(1)}
					</Link>
				))}
			</nav>
			<div className="utilities">
				<button
					type="button"
					aria-label="Search the collection"
					title="Search"
					onClick={onSearch}
				>
					<Icon name="search" />
				</button>
				<span className="divider" />
				<button
					type="button"
					aria-label={night ? "Day mode" : "Night mode"}
					title={night ? "Day mode" : "Night mode"}
					onClick={() => {
						setNight(!night);
						try {
							localStorage.setItem("path-mode", night ? "day" : "night");
						} catch {
							/* Keep the mode for this visit. */
						}
					}}
				>
					<Icon name={night ? "sun" : "moon"} />
				</button>
				<button
					type="button"
					data-action="menu"
					aria-expanded={menuOpen}
					aria-controls="menu"
					aria-label="Menu"
					onClick={() => setMenuOpen(!menuOpen)}
				>
					<Icon name={menuOpen ? "close" : "bars"} />
				</button>
			</div>
		</header>
	);
}
