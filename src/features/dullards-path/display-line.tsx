import { Fragment } from "react";

// Only the bundled <em> notation is interpreted; the story text stays selectable.
// The highlight is located in the plain text, so it may span emphasized fragments.
export function DisplayLine({
	line,
	highlight,
}: {
	line: string;
	highlight?: string;
}) {
	const parts = line
		.split(/(<em>.*?<\/em>)/g)
		.filter(Boolean)
		.map((part) =>
			part.startsWith("<em>")
				? { text: part.slice(4, -5), emphasized: true }
				: { text: part, emphasized: false },
		);
	const start = highlight
		? parts
				.map((part) => part.text)
				.join("")
				.indexOf(highlight)
		: -1;
	const end = start < 0 || !highlight ? -1 : start + highlight.length;
	let offset = 0;
	return parts.map((part, index) => {
		const from = offset;
		offset += part.text.length;
		const clamp = (position: number) =>
			Math.min(Math.max(position - from, 0), part.text.length);
		const [markStart, markEnd] = [clamp(start), clamp(end)];
		const content =
			markStart < markEnd ? (
				<>
					{part.text.slice(0, markStart)}
					<mark>{part.text.slice(markStart, markEnd)}</mark>
					{part.text.slice(markEnd)}
				</>
			) : (
				part.text
			);
		return (
			// biome-ignore lint/suspicious/noArrayIndexKey: These text fragments never reorder.
			<Fragment key={index}>
				{part.emphasized ? <em>{content}</em> : content}
			</Fragment>
		);
	});
}
