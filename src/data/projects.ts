// Projects shown in the "Projects" section, ordered by significance and
// recency. Not exhaustive, and it leaves out work built during internships.
// A project links its source only when the repository is public; give it a
// `url` instead (or as well) when it has a live site.

export type Category = "products" | "hackthehill" | "civic" | "tabletop";

export const categories: [Category, string][] = [
	["products", "Products"],
	["hackthehill", "Hack the Hill"],
	["civic", "Civic"],
	["tabletop", "Tabletop"],
];

interface ProjectBase {
	name: string;
	category: Category;
	/** One short result shown on the closed card, so a skim picks it up. */
	highlight?: string;
	summary: string;
	tags: string[];
}

/** The card's anchor, such as "project-track-the-hack", for links to one project. */
export const projectId = (project: { name: string }) =>
	`project-${project.name
		.toLowerCase()
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "")}`;

/** Every project links somewhere: its public repository, its live site, or both. */
export type Project = ProjectBase &
	(
		| {
				/** The GitHub repository, as owner/name. Leave it out for a private one. */
				repo: string;
				/** Where the project is live, if it is public and running. */
				url?: string;
		  }
		| { repo?: undefined; url: string }
	);

export const projects: Project[] = [
	{
		name: "Incanta",
		highlight: "Founded October 2026 · first demonstrator, Aerlattice",
		url: "https://incanta.ca/",
		category: "products",
		summary:
			"The Canadian defence technology company I founded in Ottawa in 2026 and lead as CEO. Incanta builds software that makes sense of complexity and supports informed decisions. Its first project, Aerlattice, is a demonstrator for planning, deconflicting, and monitoring uncrewed aircraft in shared airspace.",
		tags: ["Founder and CEO", "Defence technology"],
	},
	{
		name: "ScreenCaddie",
		highlight: "Capstone project · I’m the project manager",
		url: "https://screencaddie.pages.dev/",
		category: "products",
		summary:
			"My Software Engineering capstone, built with three classmates, where I’m the project manager. You say what you want to learn, such as drawing a flowchart, and ScreenCaddie writes the steps from web pages and files you add. A floating panel points at the next control and checks your work on screen, but you do every click yourself. A free early build runs on Windows 11, with lessons in English or French.",
		tags: ["TypeScript", "AI", "Browser extension", "Windows"],
	},
	{
		name: "Babillard",
		highlight: "Three people pick a topic, a group chat opens",
		repo: "arcanistzed/babillard",
		url: "https://babillard.app/",
		category: "products",
		summary:
			"Pick a topic you want to talk about. When three people in your city pick the same one, a group chat opens so you can plan a time to meet, and you can also match one-on-one with someone who chose it. There’s no feed and no followers, and chats are end-to-end encrypted. It’s starting in Ottawa and Gatineau, on Android.",
		tags: ["TypeScript", "Expo", "React Native", "Cloudflare Workers", "Durable Objects"],
	},
	{
		name: "AudioReading",
		highlight: "Reads papers aloud at up to 5× speed, offline",
		url: "https://audioreading.ca/",
		category: "products",
		summary:
			"A free Android app that reads PDFs and web pages aloud and skips the clutter: citations, footnotes, headers, page numbers, and reference lists. It reads two-column papers one column at a time, at up to five times normal speed, and works offline once the voices are downloaded. I built it because I take in text best by listening to it fast. A Chrome extension sends pages to the phone.",
		tags: ["TypeScript", "Kotlin", "Expo", "Chrome extension"],
	},
	{
		name: "Track the Hack",
		highlight: "Principal developer across several editions",
		repo: "HacktheHill/track-the-hack",
		category: "hackthehill",
		summary:
			"A full-stack event management platform covering registration, check-ins, judging, schedules, maps, attendance tracking, and participant resources. What began as my first substantial full-stack project has grown through several editions of Hack the Hill. I designed its original architecture and have been its principal developer, working alongside contributors over the years.",
		tags: ["TypeScript", "Next.js", "React", "MySQL"],
	},
	{
		name: "UOSU elections portal",
		highlight: "One voting link, used in record-turnout elections",
		repo: "arcanistzed/uosu-elections-portal",
		category: "civic",
		summary:
			"At a town hall I hosted after the 2024 elections, students asked for one link they could use to vote by signing in with their uOttawa account. The portal provides a single, shareable voting link using uOttawa credentials, avoiding reliance on individually emailed ballot links and the cost of purchasing an equivalent integration from the election vendor. It was subsequently used in elections that achieved record turnout.",
		tags: ["Next.js", "Microsoft Entra ID", "ElectionBuddy"],
	},
	{
		name: "Bulk email",
		highlight: "About 50,000 emails in one campaign",
		repo: "HacktheHill/bulk-email",
		category: "hackthehill",
		summary:
			"A reusable system for composing and sending large volumes of personalised emails using React Email. I’ve refined it over several years, and it has delivered tens of thousands of messages for Hack the Hill. A version was also used to send approximately 50,000 emails during my UOSU presidential campaign.",
		tags: ["TypeScript", "React Email"],
	},
	{
		name: "Track the Hack bot",
		repo: "HacktheHill/track-the-hack-bot",
		category: "hackthehill",
		summary:
			"Hack the Hill’s Discord bot. It spots tasks in the organisers’ server and creates them in OpenProject, schedules messages, syncs roles across servers, and handles hacker verification. I’m the main developer.",
		tags: ["TypeScript", "Discord"],
	},
	{
		name: "Hack the Hill website",
		repo: "HacktheHill/hackathon-website",
		category: "hackthehill",
		summary:
			"The hackathon’s public site. I built much of the 2023 version, including its rebuild in Astro, and the 2026 version.",
		tags: ["TypeScript", "Astro", "Next.js"],
	},
	{
		name: "Live turnout counter",
		repo: "arcanistzed/election-buddy-voter-turnout",
		category: "civic",
		summary:
			"A lightweight dashboard displaying live voter turnout during UOSU elections. Originally developed for the 2024 election, it remains in use.",
		tags: ["TypeScript"],
	},
	{
		name: "Email list manager",
		repo: "HacktheHill/email-list-manager",
		category: "hackthehill",
		summary:
			"Manages Hack the Hill’s mailing list, with subscribe and unsubscribe links and consent records for CASL compliance.",
		tags: ["TypeScript", "Cloudflare Workers", "D1"],
	},
	{
		name: "Hack the Hill III photo album",
		repo: "HacktheHill/photo-album",
		category: "hackthehill",
		summary:
			"A lightweight photo gallery built for Hack the Hill III, featuring fast browsing, categorised albums, and clear licensing information before downloads.",
		tags: ["Astro", "React", "Cloudflare Workers", "R2"],
	},
	{
		name: "Reimbursement automation",
		repo: "HacktheHill/reimbursement-form-automation",
		category: "hackthehill",
		summary:
			"Turns reimbursement form submissions into QuickBooks Online bills once two verified signatures are in. I built it while I was Operations Director.",
		tags: ["TypeScript", "QuickBooks API"],
	},
	{
		name: "ESS 101 Week contracts",
		repo: "arcanistzed/101week-contracts",
		category: "civic",
		summary:
			"A simple bilingual portal for collecting contract signatures, built when I was VP Internal of the Engineering Students’ Society.",
		tags: ["TypeScript"],
	},
	{
		name: "Capital Technology Network website",
		repo: "HacktheHill/org-website",
		category: "hackthehill",
		summary:
			"The nonprofit’s site, with events and a blog, which I maintain.",
		tags: ["JavaScript"],
	},
	{
		name: "PDF Sheet",
		highlight: "59 forks from the community",
		repo: "arcanistzed/pdf-sheet",
		category: "tabletop",
		summary:
			"Exports a Foundry character sheet to a PDF, for any game system. It was simple and built so anyone could extend it, and a community grew around it (59 forks).",
		tags: ["JavaScript"],
	},
	{
		name: "Module Compatibility Checker",
		repo: "arcanistzed/mcc",
		category: "tabletop",
		summary:
			"Checks a module list against the next major Foundry version. Widely used, and my first Svelte interface, which I’m still proud of.",
		tags: ["JavaScript", "Svelte"],
	},
	{
		name: "Simultaneous Combat System",
		repo: "arcanistzed/scs",
		category: "tabletop",
		summary:
			"A small, good-looking interface that let people try a different combat system. My first paid commission.",
		tags: ["JavaScript"],
	},
	{
		name: "Custom Fonts",
		repo: "arcanistzed/custom-fonts",
		category: "tabletop",
		summary:
			"Use your own fonts or Google Fonts in journals, canvas text, or the whole interface. A simple fix that a lot of people used.",
		tags: ["JavaScript"],
	},
];
