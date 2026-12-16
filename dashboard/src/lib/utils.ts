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

export function formatEur(n: number, decimals = 0): string {
	return new Intl.NumberFormat("nl-BE", {
		style: "currency",
		currency: "EUR",
		minimumFractionDigits: decimals,
		maximumFractionDigits: decimals,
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
		description: "Dangling internal article citation or non-existent § paragraph in both NL & FR.",
	},
	numbering: {
		label: "Duplicate Numbering",
		color: "#e8871e",
		chipBg: "var(--status-amber-bg)",
		chipFg: "var(--status-amber-fg)",
		dot: "var(--status-amber-dot)",
		description: "Two distinct live articles declared consecutively under the same number in NL & FR.",
	},
	outdated: {
		label: "Abolished Code",
		color: "#c145a0",
		chipBg: "var(--source-forum-tint)",
		chipFg: "var(--source-forum-glyph)",
		dot: "#c145a0",
		description: "Citations of abolished codes (excluded from headline at 88.0% precision).",
	},
	bilingual: {
		label: "NL/FR Divergence",
		color: "#26b2c8",
		chipBg: "var(--status-info-bg)",
		chipFg: "var(--status-info-fg)",
		dot: "var(--status-info-dot)",
		description: "Dutch & French texts disagree on dates, cited articles, amounts, percentages, or deadlines.",
	},
	temporal: {
		label: "Impossible Date",
		color: "#14b8a6",
		chipBg: "var(--status-teal-bg)",
		chipFg: "var(--status-teal-fg)",
		dot: "#14b8a6",
		description: "Non-existent Gregorian calendar date published verbatim (e.g. 00 Dec 2016, 31 Sept 2021).",
	},
	wording: {
		label: "Wording / Placeholder",
		color: "#747474",
		chipBg: "var(--muted)",
		chipFg: "var(--muted-foreground)",
		dot: "#959595",
		description: "Doubled consecutive French word verified in both copies, or unfilled legislative placeholder.",
	},
	logic: {
		label: "Formal Logic Fault",
		color: "#267a5f",
		chipBg: "var(--status-green-bg)",
		chipFg: "var(--status-green-fg)",
		dot: "var(--status-green-dot)",
		description: "Constructive Lean 4 proof: overlapping enacted tax brackets & >100% EMTR statutory cliffs.",
	},
};

export const JURISDICTION_LABELS: Record<string, string> = {
	beFed: "Federal",
	beVlg: "Flanders",
	beWal: "Wallonia",
	beBru: "Brussels",
	beCf: "French Comm.",
	beDg: "German Comm.",
	eu: "EU Directive",
	cbn: "CBN / CNC",
};

export const REGION_ORDER = ["beFed", "beVlg", "beWal", "beBru", "beCf", "beDg"] as const;

export const AREA_LABELS: Record<string, string> = {
	tax_finance: "Tax & Finance",
	constitutional_admin: "Constitutional & Admin",
	education_culture: "Education & Culture",
	labor_social: "Labor & Social",
	justice_civil_penal: "Justice, Civil & Penal",
	company_economy: "Company & Economy",
	environment_spatial: "Environment & Spatial",
	foreign_defense: "Foreign & Defense",
	health_care: "Health & Care",
	mobility_infra: "Mobility & Infra",
};

export const AREA_ORDER = [
	"tax_finance",
	"constitutional_admin",
	"education_culture",
	"labor_social",
	"justice_civil_penal",
	"company_economy",
	"environment_spatial",
	"foreign_defense",
	"health_care",
	"mobility_infra",
] as const;
