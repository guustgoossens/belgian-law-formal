import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export const springs = {
	fast: { type: "spring" as const, duration: 0.08, bounce: 0 },
	moderate: { type: "spring" as const, duration: 0.16, bounce: 0.15 },
	slow: { type: "spring" as const, duration: 0.24, bounce: 0.15 },
};

export function formatNumber(n: number): string {
	return new Intl.NumberFormat("en-US").format(n);
}

export function formatEur(n: number): string {
	return new Intl.NumberFormat("nl-BE", {
		style: "currency",
		currency: "EUR",
		maximumFractionDigits: 0,
	}).format(n);
}

export const FAMILY_META: Record<
	string,
	{ label: string; color: string; chipBg: string; chipFg: string; dot: string; description: string }
> = {
	reference: {
		label: "Broken Reference",
		color: "#d64045",
		chipBg: "var(--status-red-bg)",
		chipFg: "var(--status-red-fg)",
		dot: "var(--status-red-dot)",
		description: "Internal or external statutory citation pointing to a non-existent provision.",
	},
	numbering: {
		label: "Numbering Defect",
		color: "#e8871e",
		chipBg: "var(--status-amber-bg)",
		chipFg: "var(--status-amber-fg)",
		dot: "var(--status-amber-dot)",
		description: "Duplicate article designation declared multiple times in the same consolidated code.",
	},
	outdated: {
		label: "Abolished Code",
		color: "#c145a0",
		chipBg: "var(--source-forum-tint)",
		chipFg: "var(--source-forum-glyph)",
		dot: "#c145a0",
		description: "Live statute still citing abolished W.Venn. (1999), Wet Boekhouding 1975, or Handelswetboek.",
	},
	bilingual: {
		label: "NL/FR Parity Drift",
		color: "#26b2c8",
		chipBg: "var(--status-info-bg)",
		chipFg: "var(--status-info-fg)",
		dot: "var(--status-info-dot)",
		description: "Co-authentic Dutch & French federal texts disagree on article presence or numeric figures.",
	},
	temporal: {
		label: "Temporal / Sunset",
		color: "#14b8a6",
		chipBg: "var(--status-teal-bg)",
		chipFg: "var(--status-teal-fg)",
		dot: "#14b8a6",
		description: "Live reference targeting a provision scheduled to expire or break in 2027–2028.",
	},
	wording: {
		label: "Wording Typo",
		color: "#747474",
		chipBg: "var(--muted)",
		chipFg: "var(--muted-foreground)",
		dot: "#959595",
		description: "Doubled consecutive words ('de de', 'het het') in official statutory text.",
	},
	logic: {
		label: "Formal Logic Fault",
		color: "#267a5f",
		chipBg: "var(--status-green-bg)",
		chipFg: "var(--status-green-fg)",
		dot: "var(--status-green-dot)",
		description: "Constructive Lean 4 counterexample: statutory tax cliffs (>100% EMTR) & circular ref cycles.",
	},
};

export const JURISDICTION_LABELS: Record<string, string> = {
	beFed: "BE Federal",
	beVlg: "BE-VLG Flanders",
	beWal: "BE-WAL Wallonia",
	beBru: "BE-BRU Brussels",
	eu: "EU Directive",
	cbn: "CBN / CNC",
};
