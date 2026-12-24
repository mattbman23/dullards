import { useEffect, useRef, useState } from "react";
import { type ActionProps, Actions } from "./actions";
import { artwork, scenes, useCollection } from "./collection";
import { DisplayLine } from "./display-line";
import { Icon } from "./icons";

const visibleSteps = 8;

// Only the current painting loads with the page; the others follow once it has
// loaded, so later scenes still cross-fade instead of appearing mid-download.
function usePaintedScenes(current: string) {
	const [painted, setPainted] = useState<ReadonlySet<string>>(
		() => new Set([current]),
	);
	useEffect(() => {
		setPainted((previous) =>
			previous.has(current) ? previous : new Set(previous).add(current),
		);
	}, [current]);
	useEffect(() => {
		const paintAll = () => setPainted(new Set(scenes));
		if (document.readyState === "complete") paintAll();
		else window.addEventListener("load", paintAll, { once: true });
		return () => window.removeEventListener("load", paintAll);
	}, []);
	return painted;
}

export function Carousel({
	current,
	animated,
	hidden,
	feature,
	openStory,
	actionProps,
}: {
	current: number;
	animated: boolean;
	hidden: boolean;
	feature: (index: number) => void;
	openStory: (index: number) => void;
	actionProps: ActionProps;
}) {
	const touchStart = useRef<{ x: number; y: number } | null>(null);
	const { items: collection } = useCollection();
	const fable = collection[current];
	const painted = usePaintedScenes(fable.scene);
	const firstStep = Math.max(
		0,
		Math.min(current - 3, collection.length - visibleSteps),
	);

	return (
		<main
			id="home"
			aria-label="Featured quotes"
			aria-roledescription="carousel"
			hidden={hidden}
			onTouchStart={(event) => {
				const touch = event.touches[0];
				touchStart.current = { x: touch.clientX, y: touch.clientY };
			}}
			onTouchCancel={() => {
				touchStart.current = null;
			}}
			onTouchEnd={(event) => {
				if (!touchStart.current) return;
				const touch = event.changedTouches[0];
				const dx = touch.clientX - touchStart.current.x;
				const dy = touch.clientY - touchStart.current.y;
				if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5)
					feature(current + (dx > 0 ? -1 : 1));
				touchStart.current = null;
			}}
		>
			<div id="paint" aria-hidden="true">
				{scenes
					.filter((scene) => painted.has(scene))
					.map((scene) => (
						<img
							key={scene}
							src={artwork(scene)}
							alt=""
							className={fable.scene === scene ? "visible" : undefined}
							fetchPriority={fable.scene === scene ? "high" : "low"}
						/>
					))}
			</div>
			<section className="page" data-kind={fable.kind}>
				<div id="verse" aria-live="polite" aria-atomic="true">
					<div key={current} className={animated ? "enter" : undefined}>
						<div className="eyebrow">
							<Icon name="sprig" />
							On {fable.theme}
						</div>
						<h1>
							{fable.lines.split("|").map((line) => (
								<span key={line}>
									<DisplayLine line={line} />{" "}
								</span>
							))}
						</h1>
						<button
							type="button"
							className="attribution"
							onClick={() => openStory(current)}
						>
							{fable.title}
						</button>
					</div>
				</div>
				<div className="actions" id="controls">
					<Actions
						key={current}
						index={current}
						{...actionProps}
						openStory={openStory}
					/>
				</div>
				<div className="pager">
					<button
						type="button"
						className="round"
						aria-label="Previous quote"
						onClick={() => feature(current - 1)}
					>
						<Icon name="prev" />
					</button>
					<div id="steps">
						{collection
							.slice(firstStep, firstStep + visibleSteps)
							.map((item, offset) => {
								const index = firstStep + offset;
								return (
									<button
										type="button"
										key={item.id}
										aria-label={`Quote ${index + 1} of ${collection.length}, ${item.title}`}
										title={item.title}
										aria-current={current === index ? "true" : undefined}
										onClick={() => feature(index)}
									/>
								);
							})}
					</div>
					<button
						type="button"
						className="round"
						aria-label="Next quote"
						onClick={() => feature(current + 1)}
					>
						<Icon name="next" />
					</button>
				</div>
			</section>
		</main>
	);
}
