// Interactive command line for the Projects section. Hidden until this script
// runs, so visitors without JavaScript (or anyone who ignores it) keep using
// the filter buttons and cards as before.

import { categories, projectId, projects, type Project } from "../data/projects";
import { glideTo } from "./smooth-scroll";
import { beep, key } from "./sound";

const MAX_LINES = 80;
const MAX_HISTORY = 50;

const COMMANDS = [
	"help",
	"ls",
	"filter",
	"open",
	"cat",
	"site",
	"source",
	"whoami",
	"contact",
	"vcard",
	"history",
	"clear",
] as const;

const ARG_COMMANDS = new Set(["ls", "filter", "open", "cat", "site", "source"]);

const HELP_LINES: [string, string][] = [
	["ls [category]", "list projects (and filter by category)"],
	["filter <cat|all>", "filter the project cards below"],
	["open <project>", "jump to and open a project card"],
	["cat <project>", "print a project's summary"],
	["site <project>", "open a project's live site"],
	["source <project>", "open a project's GitHub repo"],
	["whoami", "about Daniel Thorp"],
	["contact", "jump to the contact section"],
	["vcard", "download contact card (.vcf)"],
	["history", "show recent commands"],
	["clear", "clear output"],
];

const WHOAMI =
	"Daniel Thorp: founder and CEO of Incanta, final-year Software Engineering student at the University of Ottawa.";

export interface TerminalHooks {
	applyFilter: (kind: string, silent?: boolean) => void;
	activeFilter: () => string;
}

const projectSlug = (project: Project) => projectId(project).replace(/^project-/, "");

const stripQuotes = (value: string) => {
	const trimmed = value.trim();
	if (
		trimmed.length >= 2 &&
		((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
			(trimmed.startsWith("'") && trimmed.endsWith("'")))
	) {
		return trimmed.slice(1, -1).trim();
	}
	return trimmed;
};

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

function resolveCategory(query: string): { id: string; label: string } | null {
	if (stripQuotes(query) === "*") return { id: "all", label: "All" };
	const clean = normalize(stripQuotes(query));
	if (!clean) return null;
	if (clean === "all") return { id: "all", label: "All" };

	const exact = categories.find(([id, label]) => id === clean || normalize(label) === clean);
	if (exact) return { id: exact[0], label: exact[1] };

	const prefix = categories.filter(
		([id, label]) => id.startsWith(clean) || normalize(label).startsWith(clean),
	);
	return prefix.length === 1 ? { id: prefix[0][0], label: prefix[0][1] } : null;
}

type ProjectLookup =
	| { kind: "match"; project: Project }
	| { kind: "ambiguous"; matches: Project[] }
	| { kind: "none" };

function resolveProject(query: string): ProjectLookup {
	const clean = stripQuotes(query).toLowerCase();
	if (!clean) return { kind: "none" };
	const slugQuery = clean.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

	const exact = projects.find(
		p =>
			p.name.toLowerCase() === clean ||
			projectSlug(p) === clean ||
			(slugQuery !== "" && projectSlug(p) === slugQuery),
	);
	if (exact) return { kind: "match", project: exact };

	const repoExact = projects.find(p => p.repo?.split("/")[1]?.toLowerCase() === clean);
	if (repoExact) return { kind: "match", project: repoExact };

	const prefix = projects.filter(
		p =>
			p.name.toLowerCase().startsWith(clean) ||
			(slugQuery !== "" && projectSlug(p).startsWith(slugQuery)),
	);
	if (prefix.length === 1) return { kind: "match", project: prefix[0] };
	if (prefix.length > 1) return { kind: "ambiguous", matches: prefix };

	const partial = projects.filter(
		p =>
			p.name.toLowerCase().includes(clean) ||
			(slugQuery !== "" && projectSlug(p).includes(slugQuery)) ||
			(p.repo?.toLowerCase().includes(clean) ?? false),
	);
	if (partial.length === 1) return { kind: "match", project: partial[0] };
	if (partial.length > 1) return { kind: "ambiguous", matches: partial };

	return { kind: "none" };
}

function longestCommonPrefix(items: string[]): string {
	if (items.length === 0) return "";
	let prefix = items[0];
	for (let i = 1; i < items.length; i++) {
		let j = 0;
		while (
			j < prefix.length &&
			j < items[i].length &&
			prefix[j].toLowerCase() === items[i][j].toLowerCase()
		) {
			j++;
		}
		prefix = prefix.slice(0, j);
		if (!prefix) break;
	}
	return prefix;
}

function complete(raw: string): { value: string; candidates?: string[] } | null {
	if (!raw.trim()) return null;

	const spaceIndex = raw.search(/\s/);
	if (spaceIndex === -1) {
		const prefix = raw.toLowerCase();
		const matches = COMMANDS.filter(cmd => cmd.startsWith(prefix));
		if (matches.length === 0) return null;
		if (matches.length === 1) {
			const cmd = matches[0];
			const next = ARG_COMMANDS.has(cmd) ? `${cmd} ` : cmd;
			return next === raw ? null : { value: next };
		}
		const lcp = longestCommonPrefix(matches);
		return lcp.length > raw.length ? { value: lcp } : { value: raw, candidates: [...matches] };
	}

	const cmdToken = raw.slice(0, spaceIndex);
	const cmd = cmdToken.toLowerCase();
	const arg = raw.slice(spaceIndex + 1).trimStart();
	const argLower = arg.toLowerCase();

	let matches: string[] = [];
	if (cmd === "ls" || cmd === "filter") {
		const pool = ["all", ...categories.map(([id]) => id)];
		matches = pool.filter(item => item.startsWith(argLower));
	} else if (cmd === "open" || cmd === "cat" || cmd === "site" || cmd === "source") {
		matches = projects
			.filter(
				p =>
					p.name.toLowerCase().startsWith(argLower) ||
					projectSlug(p).startsWith(argLower),
			)
			.map(p => p.name);
	} else {
		return null;
	}

	if (matches.length === 0) return null;
	if (matches.length === 1) {
		const next = `${cmdToken} ${matches[0]}`;
		return next === raw ? null : { value: next };
	}

	const lcp = longestCommonPrefix(matches);
	if (lcp.length > arg.length) return { value: `${cmdToken} ${lcp}` };
	return { value: raw, candidates: matches };
}

export function installTerminal(section: HTMLElement, hooks: TerminalHooks) {
	const terminal = section.querySelector<HTMLElement>(".terminal");
	const form = terminal?.querySelector<HTMLFormElement>(".terminal-form");
	const input = terminal?.querySelector<HTMLInputElement>(".terminal-input");
	const log = terminal?.querySelector<HTMLElement>(".terminal-log");
	if (!terminal || !form || !input || !log) return;

	// Reveal the prompt only once the script is wired up.
	terminal.hidden = false;

	const history: string[] = [];
	let historyIndex = 0;
	let draft = "";

	function trimLog() {
		while (log!.childElementCount > MAX_LINES) {
			log!.firstElementChild?.remove();
		}
		log!.scrollTop = log!.scrollHeight;
	}

	function appendLine(text: string, className?: string) {
		const line = document.createElement("div");
		line.className = className ? `term-line ${className}` : "term-line";
		line.textContent = text;
		log!.append(line);
		trimLog();
	}

	function appendEcho(raw: string) {
		const line = document.createElement("div");
		line.className = "term-line term-echo";
		const prompt = document.createElement("span");
		prompt.className = "term-prompt";
		prompt.textContent = "~/projects $ ";
		const cmd = document.createElement("span");
		cmd.textContent = raw;
		line.append(prompt, cmd);
		log!.append(line);
		trimLog();
	}

	function appendLinkLine(prefix: string, href: string, label: string, download?: string) {
		const line = document.createElement("div");
		line.className = "term-line";
		const link = document.createElement("a");
		link.href = href;
		link.textContent = label;
		if (download) {
			link.download = download;
		} else {
			link.target = "_blank";
			link.rel = "noopener noreferrer";
		}
		line.append(prefix, link);
		log!.append(line);
		trimLog();
	}

	function appendProjectRow(project: Project) {
		const line = document.createElement("div");
		line.className = "term-line";
		const category = document.createElement("span");
		category.className = "term-muted";
		category.textContent = ` [${project.category}]`;
		line.append(project.name, category);
		log!.append(line);
		trimLog();
	}

	function listCategoryIds() {
		return ["all", ...categories.map(([id]) => id)].join(", ");
	}

	function lookupOrExplain(query: string, usage: string): Project | null {
		if (!query) {
			appendLine(`Usage: ${usage} (try Tab or "ls")`, "term-error");
			return null;
		}
		const result = resolveProject(query);
		if (result.kind === "match") return result.project;
		if (result.kind === "ambiguous") {
			appendLine(
				`Multiple matches for "${query}": ${result.matches.map(p => p.name).join(", ")}`,
				"term-error",
			);
			return null;
		}
		appendLine(`No project matching "${query}" (try "ls")`, "term-error");
		return null;
	}

	function execute(raw: string): boolean {
		const trimmed = raw.trim();
		if (!trimmed) return true;

		if (history[history.length - 1] !== trimmed) {
			history.push(trimmed);
			if (history.length > MAX_HISTORY) history.shift();
		}
		historyIndex = history.length;
		draft = "";

		const spaceIndex = trimmed.search(/\s/);
		const cmd = (spaceIndex === -1 ? trimmed : trimmed.slice(0, spaceIndex)).toLowerCase();
		const arg = spaceIndex === -1 ? "" : trimmed.slice(spaceIndex + 1).trim();

		if (cmd === "clear") {
			log!.replaceChildren();
			return true;
		}

		appendEcho(trimmed);

		switch (cmd) {
			case "help":
			case "?": {
				for (const [usage, desc] of HELP_LINES) {
					const line = document.createElement("div");
					line.className = "term-line";
					const cmdSpan = document.createElement("span");
					cmdSpan.className = "term-accent";
					cmdSpan.textContent = usage;
					const descSpan = document.createElement("span");
					descSpan.className = "term-muted";
					descSpan.textContent = `  ${desc}`;
					line.append(cmdSpan, descSpan);
					log!.append(line);
				}
				appendLine("Tab completes commands, categories, and projects; ↑/↓ walks history.", "term-muted");
				trimLog();
				return true;
			}

			case "ls": {
				if (!arg) {
					for (const project of projects) appendProjectRow(project);
					return true;
				}
				const category = resolveCategory(arg);
				if (!category) {
					appendLine(`ls: unknown category "${arg}" (try: ${listCategoryIds()})`, "term-error");
					return false;
				}
				hooks.applyFilter(category.id, true);
				const list =
					category.id === "all"
						? projects
						: projects.filter(p => p.category === category.id);
				for (const project of list) appendProjectRow(project);
				return true;
			}

			case "filter": {
				if (!arg) {
					appendLine(
						`Active filter: ${hooks.activeFilter()}. Available: ${listCategoryIds()}.`,
						"term-muted",
					);
					return true;
				}
				const category = resolveCategory(arg);
				if (!category) {
					appendLine(
						`filter: unknown category "${arg}" (try: ${listCategoryIds()})`,
						"term-error",
					);
					return false;
				}
				hooks.applyFilter(category.id, true);
				const count =
					category.id === "all"
						? projects.length
						: projects.filter(p => p.category === category.id).length;
				appendLine(
					category.id === "all"
						? `Showing all ${count} projects.`
						: `Showing ${count} projects in ${category.label}.`,
				);
				return true;
			}

			case "open": {
				const project = lookupOrExplain(arg, "open <project>");
				if (!project) return false;
				const card = document.getElementById(projectId(project));
				if (!card) {
					appendLine(`Could not find card for ${project.name}.`, "term-error");
					return false;
				}
				// Print before measuring so the scroll target accounts for log height.
				appendLine(`Opening ${project.name}...`, "term-muted");
				glideTo(card);
				return true;
			}

			case "cat": {
				const project = lookupOrExplain(arg, "cat <project>");
				if (!project) return false;
				appendLine(`${project.name} [${project.category}]`, "term-accent");
				if (project.highlight) appendLine(`> ${project.highlight}`, "term-muted");
				appendLine(project.summary);
				return true;
			}

			case "site": {
				const project = lookupOrExplain(arg, "site <project>");
				if (!project) return false;
				if (!project.url) {
					appendLine(
						`${project.name} has no live site.${project.repo ? ` Try "source ${project.name}".` : ""}`,
						"term-error",
					);
					return false;
				}
				window.open(project.url, "_blank", "noopener,noreferrer");
				appendLinkLine("Opening ", project.url, project.url);
				return true;
			}

			case "source": {
				const project = lookupOrExplain(arg, "source <project>");
				if (!project) return false;
				if (!project.repo) {
					appendLine(
						`${project.name} has no public source repository.${project.url ? ` Try "site ${project.name}".` : ""}`,
						"term-error",
					);
					return false;
				}
				const url = `https://github.com/${project.repo}`;
				window.open(url, "_blank", "noopener,noreferrer");
				appendLinkLine("Opening ", url, url);
				return true;
			}

			case "whoami": {
				appendLine(WHOAMI);
				return true;
			}

			case "contact": {
				const contact = document.getElementById("contact");
				if (!contact) {
					appendLine("Contact: daniel@danielthorp.com");
					return true;
				}
				appendLine("Jumping to #contact...", "term-muted");
				glideTo(contact);
				return true;
			}

			case "vcard": {
				const href = "/daniel-thorp.vcf";
				const link = document.createElement("a");
				link.href = href;
				link.download = "daniel-thorp.vcf";
				document.body.append(link);
				link.click();
				link.remove();
				appendLinkLine("Downloading ", href, href, "daniel-thorp.vcf");
				return true;
			}

			case "history": {
				for (let i = 0; i < history.length; i++) {
					appendLine(`${String(i + 1).padStart(2, " ")}  ${history[i]}`);
				}
				return true;
			}

			case "sudo": {
				appendLine("Nice try.");
				return false;
			}

			case "exit":
			case "quit":
			case "logout": {
				appendLine("There’s nowhere to log out to. Scroll on whenever you’re ready.");
				return true;
			}

			case "pwd": {
				appendLine("/home/daniel/projects");
				return true;
			}

			case "cd": {
				if (!arg || arg === "~" || arg === "." || arg === "..") {
					appendLine('Staying in ~/projects. Try "contact" to jump to #contact.', "term-muted");
					return true;
				}
				appendLine(`cd: try "open ${arg}" or "cat ${arg}".`, "term-muted");
				return false;
			}

			case "echo": {
				appendLine(arg);
				return true;
			}

			case "rm": {
				appendLine("rm: read-only filesystem.", "term-error");
				return false;
			}

			default: {
				appendLine(`command not found: ${cmd} (try help)`, "term-error");
				return false;
			}
		}
	}

	form.addEventListener("submit", event => {
		event.preventDefault();
		const value = input.value;
		input.value = "";
		if (!value.trim()) return;
		const ok = execute(value);
		beep(ok);
	});

	input.addEventListener("input", () => {
		historyIndex = history.length;
	});

	input.addEventListener("keydown", event => {
		// Let Shift+Tab and unmodified Tab on an empty line move focus normally,
		// so keyboard visitors are never trapped inside the prompt.
		if (event.key === "Tab") {
			if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
			const result = complete(input.value);
			if (!result) return;
			event.preventDefault();
			event.stopPropagation();
			input.value = result.value;
			if (result.candidates) {
				appendLine(result.candidates.join("  "), "term-muted");
			}
			key();
			return;
		}

		// Keep typing, history, Escape and Enter out of window-level listeners
		// (the hero intro skip and smooth-scroll's keydown cancellation).
		event.stopPropagation();

		if (event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === "l") {
			event.preventDefault();
			log.replaceChildren();
			beep(true);
			return;
		}

		if (event.key === "ArrowUp") {
			event.preventDefault();
			if (history.length === 0) return;
			if (historyIndex === history.length) draft = input.value;
			if (historyIndex > 0) {
				historyIndex--;
				input.value = history[historyIndex];
				input.setSelectionRange(input.value.length, input.value.length);
				key();
			}
			return;
		}

		if (event.key === "ArrowDown") {
			event.preventDefault();
			if (historyIndex >= history.length) return;
			historyIndex++;
			input.value = historyIndex === history.length ? draft : history[historyIndex];
			input.setSelectionRange(input.value.length, input.value.length);
			key();
			return;
		}

		if (event.key === "Escape") {
			if (input.value) {
				event.preventDefault();
				input.value = "";
				key();
			}
			return;
		}

		if (
			!event.ctrlKey &&
			!event.metaKey &&
			!event.altKey &&
			(event.key.length === 1 || event.key === "Backspace")
		) {
			key();
		}
	});
}
