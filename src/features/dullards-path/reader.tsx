import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import { type ActionProps, Actions } from "./actions";
import { artwork, useCollection } from "./collection";
import { DisplayLine } from "./display-line";
import { Icon } from "./icons";

export function Reader({
	dialogRef,
	reading,
	setReading,
	onClose,
	actionProps,
	children,
}: {
	dialogRef: RefObject<HTMLDialogElement | null>;
	reading: number | null;
	setReading: (index: number | null) => void;
	onClose: () => void;
	actionProps: ActionProps;
	children?: ReactNode;
}) {
	const closeButton = useRef<HTMLButtonElement>(null);
	const { items: collection } = useCollection();
	const story = reading === null ? null : collection[reading];
	const next = ((reading ?? 0) + 1) % collection.length;

	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		if (reading !== null) {
			if (!dialog.open) dialog.showModal();
			dialog.scrollTop = 0;
			closeButton.current?.focus({ preventScroll: true });
		} else if (dialog.open) dialog.close();
	}, [reading, dialogRef]);

	return (
		// biome-ignore lint/a11y/useKeyWithClickEvents: Native modal dialog handles Escape and focus; this click handler only dismisses its backdrop.
		<dialog
			ref={dialogRef}
			id="reader"
			data-kind={story?.kind}
			aria-labelledby="storyTitle"
			onClose={() => {
				setReading(null);
				onClose();
			}}
			onClick={(event) => {
				if (event.target !== event.currentTarget) return;
				const rect = event.currentTarget.getBoundingClientRect();
				if (
					event.clientX < rect.left ||
					event.clientX > rect.right ||
					event.clientY < rect.top ||
					event.clientY > rect.bottom
				)
					event.currentTarget.close();
			}}
		>
			<div className="readerTools">
				<button
					type="button"
					ref={closeButton}
					className="round"
					aria-label={
						story?.kind === "teaching" ? "Close teaching" : "Close story"
					}
					onClick={() => dialogRef.current?.close()}
				>
					<Icon name="close" />
				</button>
			</div>
			<article id="story">
				{story && reading !== null && (
					<>
						<div
							className="banner"
							style={{ backgroundImage: `url(${artwork(story.scene)})` }}
						/>
						<div className="eyebrow">
							{story.kind === "teaching" ? "Life teaching" : "Original fable"} ·{" "}
							{story.theme}
						</div>
						<h2 id="storyTitle">{story.title}</h2>
						{story.story.map((paragraph) => (
							<p key={paragraph}>
								<DisplayLine line={paragraph} highlight={story.quote} />
							</p>
						))}
						<div className="story-foot">
							<div className="actions">
								<Actions key={reading} index={reading} {...actionProps} />
							</div>
							<button type="button" onClick={() => setReading(next)}>
								<Icon name="read" />
								{collection[next].kind === "teaching"
									? "Next teaching"
									: "Next story"}
							</button>
						</div>
					</>
				)}
			</article>
			{children}
		</dialog>
	);
}
