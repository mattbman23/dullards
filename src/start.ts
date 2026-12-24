import { createStart } from "@tanstack/react-start";
import { pageCache } from "./server/page-cache";

export const startInstance = createStart(() => ({
	requestMiddleware: [pageCache],
}));
