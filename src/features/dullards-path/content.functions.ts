import { createServerFn } from "@tanstack/react-start";
import { getContent } from "../../server/content.server";

export const getCollection = createServerFn({ method: "GET" }).handler(
	async () => {
		const { version, entries } = await getContent();
		return { version, entries };
	},
);
