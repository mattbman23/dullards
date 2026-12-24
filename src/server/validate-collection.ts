import {
	type Entry,
	kinds,
	type Scene,
	scenes,
} from "../features/dullards-path/collection";

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);
const isScene = (value: unknown): value is Scene =>
	scenes.some((scene) => scene === value);
const isKind = (value: unknown): value is Entry["kind"] =>
	kinds.some((kind) => kind === value);
const text = (value: unknown) =>
	typeof value === "string" && value.trim() ? value : null;

// Content arrives from GitHub at runtime, so it is checked field by field and
// rejected as a whole on the first problem; the previous content keeps serving.
export function validateCollection(raw: unknown): Entry[] {
	if (!Array.isArray(raw) || raw.length === 0)
		throw new Error("collection must be a non-empty array");
	const ids = new Set<string>();
	return raw.map((value, index) => {
		const where = `entry ${index}${isRecord(value) && typeof value.id === "string" ? ` "${value.id}"` : ""}`;
		const fail = (problem: string) => {
			throw new Error(`${where}: ${problem}`);
		};
		if (!isRecord(value)) return fail("must be an object");
		const id = text(value.id);
		const title = text(value.title);
		const theme = text(value.theme);
		const lines = text(value.lines);
		const { kind, scene, story } = value;
		if (!id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
			return fail("id must be lowercase words joined by hyphens");
		if (ids.has(id)) return fail("duplicate id");
		if (!isKind(kind)) return fail(`kind must be one of ${kinds.join(", ")}`);
		if (!title) return fail("title is required");
		if (!theme || /\s/.test(theme)) return fail("theme must be a single word");
		if (!isScene(scene))
			return fail(`scene must be one of ${scenes.join(", ")}`);
		if (!lines) return fail("lines is required");
		if (
			!Array.isArray(story) ||
			story.length === 0 ||
			!story.every((paragraph) => typeof paragraph === "string")
		)
			return fail("story must be a non-empty list of paragraphs");
		ids.add(id);
		return { id, kind, title, theme, scene, lines, story };
	});
}
