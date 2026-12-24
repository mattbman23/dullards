import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import collectionCss from "../features/dullards-path/collection.css?url";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ title: "Dullard’s Path — Quotes & Stories" },
			{ name: "theme-color", content: "#faf3e6" },
			{
				name: "description",
				content:
					"Explore quotes, original fables, and life teachings from Dullard’s Path, illustrated across four seasonal landscapes.",
			},
		],
		links: [
			{ rel: "icon", href: "/dullards-path/mark.svg" },
			{
				rel: "preload",
				as: "font",
				type: "font/woff2",
				crossOrigin: "anonymous",
				href: "/dullards-path/fonts/CormorantGaramond_400Regular.woff2",
			},
			{ rel: "stylesheet", href: appCss },
			{ rel: "stylesheet", href: collectionCss },
		],
	}),
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<HeadContent />
				<script src="/dullards-path/mode.js" />
			</head>
			<body>
				{children}
				<Scripts />
			</body>
		</html>
	);
}
