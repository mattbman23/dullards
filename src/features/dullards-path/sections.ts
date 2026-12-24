export const sections = ["home", "quotes", "stories", "saved"] as const;
export type Section = (typeof sections)[number];

export const names: Record<Section, string> = {
	home: "Quotes & Stories",
	quotes: "Quotes",
	stories: "Stories & Teachings",
	saved: "Saved",
};

export const paths = {
	home: "/",
	quotes: "/quotes",
	stories: "/stories",
	saved: "/saved",
} as const satisfies Record<Section, string>;

export const sectionFromPath = (pathname: string): Section =>
	sections.find((section) => paths[section] === pathname) ?? "home";

export const pageTitle = (section: Section) =>
	`Dullard’s Path — ${names[section]}`;
