// In-page links glide to their section with an ease-in-out curve that takes
// a little longer for longer jumps, instead of the browser's quick default.
// Any wheel, touch or key input stops the glide; reduced motion jumps at once.
// Dispatches "glide-start" (detail: { from, to, duration } in px and ms) and
// "glide-end" on window, so sound can follow the movement.

const still = matchMedia("(prefers-reduced-motion: reduce)");
let frame = 0;

const easeInOutCubic = (t: number) =>
	t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

function stop() {
	if (frame) window.dispatchEvent(new Event("glide-end"));
	cancelAnimationFrame(frame);
	frame = 0;
}

function glide(to: number, done: () => void) {
	stop();
	const from = window.scrollY;
	const distance = to - from;
	if (still.matches || Math.abs(distance) < 2) {
		window.scrollTo({ top: to, behavior: "instant" });
		done();
		return;
	}
	const duration = Math.min(1300, Math.max(600, 500 + Math.abs(distance) * 0.12));
	const start = performance.now();
	window.dispatchEvent(
		new CustomEvent("glide-start", { detail: { from, to, duration } }),
	);
	const step = (now: number) => {
		const t = Math.min(1, (now - start) / duration);
		window.scrollTo({ top: from + distance * easeInOutCubic(t), behavior: "instant" });
		if (t < 1) frame = requestAnimationFrame(step);
		else {
			frame = 0;
			window.dispatchEvent(new Event("glide-end"));
			done();
		}
	};
	frame = requestAnimationFrame(step);
}

/**
 * Make a link target visible before gliding to it: clear a filter that hides
 * it, and open it if it is a closed disclosure (a project card or a role).
 */
export function reveal(target: Element) {
	// The section's own script clears its filter quietly (see "show-all").
	if (target.closest("[hidden]")) target.closest("section")?.dispatchEvent(new Event("show-all"));
	const details = target.matches("details") ? target : target.querySelector(":scope > details");
	if (details instanceof HTMLDetailsElement) details.open = true;
}

/** Glide to an element on the page, revealing it first; used by in-page links and scripts. */
export function glideTo(target: HTMLElement, push = true) {
	reveal(target);
	const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
	const top = target.getBoundingClientRect().top + window.scrollY - margin;
	const max = document.documentElement.scrollHeight - window.innerHeight;
	if (push) history.pushState(null, "", `#${target.id}`);
	glide(Math.max(0, Math.min(top, max)), () => {
		// Move focus with the view so keyboard users continue from here.
		const focusable = target.querySelector<HTMLElement>(":scope > details > summary") ?? target;
		if (focusable === target && !target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
		focusable.focus({ preventScroll: true });
	});
}

export function installSmoothScroll() {
	// A link from elsewhere straight to one project or role opens it.
	if (location.hash.length > 1) {
		let id = location.hash.slice(1);
		try {
			id = decodeURIComponent(id);
		} catch {} // A malformed escape: look the hash up as it is.
		const target = document.getElementById(id);
		if (target?.querySelector(":scope > details")) {
			reveal(target);
			// The browser has already jumped, but opening the card and late
			// fonts and images move it; land on it again once the page is laid out.
			const land = () => target.scrollIntoView({ block: "start" });
			if (document.readyState === "complete") land();
			else window.addEventListener("load", land, { once: true });
		}
	}

	for (const type of ["wheel", "touchstart", "keydown"]) {
		window.addEventListener(type, () => frame && stop(), { passive: true });
	}

	document.addEventListener("click", event => {
		if (event.defaultPrevented || event.button !== 0) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		if (!(event.target instanceof Element)) return;
		const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
		if (!link) return;
		const id = link.getAttribute("href")!.slice(1);
		const target = id ? document.getElementById(id) : null;
		if (id && !target) return;
		event.preventDefault();

		if (target) {
			glideTo(target);
			return;
		}
		history.pushState(null, "", location.pathname);
		glide(0, () => {});
	});
}
