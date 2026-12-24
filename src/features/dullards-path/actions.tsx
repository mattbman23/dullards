import { useEffect, useRef, useState } from "react";
import { useCollection } from "./collection";
import { Icon } from "./icons";

export type ActionProps = {
	saved: ReadonlySet<string>;
	toggleSave: (index: number) => void;
	copyQuote: (index: number) => Promise<boolean>;
};

export function Actions({
	index,
	saved,
	toggleSave,
	copyQuote,
	openStory,
}: ActionProps & {
	index: number;
	openStory?: (index: number) => void;
}) {
	const [copied, setCopied] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	useEffect(() => () => clearTimeout(timer.current), []);
	const { items: collection } = useCollection();
	const item = collection[index];
	const isSaved = saved.has(item.id);
	const label = isSaved ? "Remove from saved" : "Save quote";
	return (
		<>
			{openStory && (
				<button
					type="button"
					className="primary"
					onClick={() => openStory(index)}
				>
					<Icon name="read" />
					{item.kind === "teaching" ? "Read teaching" : "Read the story"}
				</button>
			)}
			<button
				type="button"
				className="round"
				data-action="save"
				aria-label={label}
				title={label}
				aria-pressed={isSaved}
				onClick={() => toggleSave(index)}
			>
				<Icon name="save" />
			</button>
			<button
				type="button"
				className="round"
				aria-label="Copy quote"
				title="Copy quote"
				onClick={async () => {
					if (await copyQuote(index)) {
						setCopied(true);
						clearTimeout(timer.current);
						timer.current = setTimeout(() => setCopied(false), 1800);
					}
				}}
			>
				<Icon name={copied ? "ok" : "copy"} />
			</button>
		</>
	);
}
