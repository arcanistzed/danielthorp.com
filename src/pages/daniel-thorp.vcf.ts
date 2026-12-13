import type { APIRoute } from "astro";
import { readFileSync } from "node:fs";
import { profiles } from "../data/social";

// A contact card to save Daniel to a phone or address book. vCard 3.0, which
// iOS, Android, Outlook, and macOS all import; the photo is embedded so it
// arrives with the card. public/_headers serves it as a download.

// Read from the project root: the build bundles this file elsewhere, so a path
// relative to it would not survive.
const photo = readFileSync("public/daniel-thorp.jpg").toString("base64");

/** Escape a text value as vCard requires (RFC 2426). */
const text = (value: string) => value.replace(/[\\,;]/g, match => `\\${match}`);

/** Lines may be at most 75 octets; longer ones continue after CRLF and a space. */
function fold(line: string) {
	const parts: string[] = [];
	let part = "";
	for (const char of line) {
		if (Buffer.byteLength(part + char) > (parts.length ? 74 : 75)) {
			parts.push(part);
			part = "";
		}
		part += char;
	}
	return [...parts, part].join("\r\n ");
}

const lines = [
	"BEGIN:VCARD",
	"VERSION:3.0",
	"N:Thorp;Daniel;;;",
	"FN:Daniel Thorp",
	`ORG:${text("Incanta Technologies Inc.")}`,
	"TITLE:Founder and CEO",
	"EMAIL;TYPE=INTERNET,PREF:daniel@danielthorp.com",
	"URL:https://danielthorp.com/",
	"ADR;TYPE=WORK:;;;Ottawa;ON;;Canada",
	...profiles.map(profile => `X-SOCIALPROFILE;TYPE=${profile.label.toLowerCase()}:${profile.href}`),
	`NOTE:${text("Founder and CEO of Incanta. Software Engineering at the University of Ottawa.")}`,
	`PHOTO;ENCODING=b;TYPE=JPEG:${photo}`,
	"END:VCARD",
];

export const GET: APIRoute = () =>
	new Response(lines.map(fold).join("\r\n") + "\r\n", {
		headers: { "Content-Type": "text/vcard; charset=utf-8" },
	});
