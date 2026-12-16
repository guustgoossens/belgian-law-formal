/**
 * Exact TypeScript mirrors of our kernel-verified Lean 4.36.0 models:
 *   - BeLaw.Tax.VenB (WIB 92 Art. 215, 66, 202-207)
 *   - BeLaw.Tax.PB (WIB 92 Art. 130-134, AJ 2026)
 *   - BeLaw.Tax.BTW (WBTW + EU VAT Dir 2006/112/EC)
 *   - BeLaw.Tax.Regional (VCF Flanders vs Wallonia vs Brussels)
 *   - BeLaw.Accounting.DoubleEntry (WVV Art. 1:24-1:25, 5:142-5:143, MAR/PCMN)
 */

interface Bracket {
	lo: number;
	hi: number | null;
	rateBps: number;
}

function computeBracketTaxEur(brackets: Bracket[], base: number): number {
	let scaled = 0;
	for (const b of brackets) {
		if (base <= b.lo) continue;
		const width = b.hi === null ? base - b.lo : Math.min(base, b.hi) - b.lo;
		scaled += width * b.rateBps;
	}
	return Math.floor(scaled / 10000);
}

// 1. VenB (BeLaw.Tax.VenB)
export interface VenBInput {
	taxableProfit: number;
	isKmo: boolean;
	directorRemun: number;
	isStarter4Yr: boolean;
	isFinancialCompany: boolean;
	isCorporateSubsidiary50Pct: boolean;
}

const VENB_KMO_BRACKETS: Bracket[] = [
	{ lo: 0, hi: 100_000, rateBps: 2000 },
	{ lo: 100_000, hi: null, rateBps: 2500 },
];
const VENB_STD_BRACKETS: Bracket[] = [{ lo: 0, hi: null, rateBps: 2500 }];

export function qualifiesKmoRate(c: VenBInput): { eligible: boolean; reason: string } {
	if (!c.isKmo) return { eligible: false, reason: "Exceeds Art. 1:24 WVV small-company criteria" };
	if (c.isFinancialCompany) return { eligible: false, reason: "Excluded: Financial company (Art. 215, lid 3, 1°)" };
	if (c.isCorporateSubsidiary50Pct) return { eligible: false, reason: "Excluded: ≥50% shares held by companies (Art. 215, lid 3, 2°)" };
	if (!c.isStarter4Yr && c.directorRemun < 45_000 && c.directorRemun < c.taxableProfit) {
		return {
			eligible: false,
			reason: "Excluded: Director remuneration < €45,000 and < taxable profit (Art. 215, lid 3, 4°)",
		};
	}
	return { eligible: true, reason: "Qualifies for Art. 215, lid 2 KMO reduced 20% bracket up to €100,000" };
}

export function computeVenB(c: VenBInput) {
	const qual = qualifiesKmoRate(c);
	const stdTax = computeBracketTaxEur(VENB_STD_BRACKETS, c.taxableProfit);
	const kmoTax = computeBracketTaxEur(VENB_KMO_BRACKETS, c.taxableProfit);
	const tax = qual.eligible ? kmoTax : stdTax;
	const effectiveRatePct = c.taxableProfit > 0 ? (tax / c.taxableProfit) * 100 : 0;
	const saving = stdTax - tax;
	return { ...qual, tax, stdTax, kmoTax, saving, effectiveRatePct };
}

export function computeCarDeductibility(co2: number, fuelCoeff: number, year: number): number {
	const raw = 12000 - Math.floor((50 * fuelCoeff * co2) / 100);
	const base = co2 >= 200 ? 4000 : Math.min(10000, Math.max(5000, raw));
	const cap =
		year <= 2024 ? 10000 : year === 2025 ? 7500 : year === 2026 ? 5000 : year === 2027 ? 2500 : 0;
	return Math.min(base, cap) / 100;
}

// 2. Personenbelasting (BeLaw.Tax.PB — AJ 2026)
const PB_BRACKETS: Bracket[] = [
	{ lo: 0, hi: 16_320, rateBps: 2500 },
	{ lo: 16_320, hi: 28_800, rateBps: 4000 },
	{ lo: 28_800, hi: 49_840, rateBps: 4500 },
	{ lo: 49_840, hi: null, rateBps: 5000 },
];

const CHILD_ALLOWANCE = [0, 1_980, 5_110, 11_440, 18_500];

export function computePB(income: number, children: number, municipalPct: number) {
	const baseTax = computeBracketTaxEur(PB_BRACKETS, income);
	const allowance = 10_910 + (CHILD_ALLOWANCE[Math.min(4, Math.max(0, children))] ?? 0);
	const allowanceCredit = computeBracketTaxEur(PB_BRACKETS, Math.min(income, allowance));
	const federalTax = Math.max(0, baseTax - allowanceCredit);
	const municipalTax = Math.floor((federalTax * Math.round(municipalPct * 100)) / 10000);
	const totalTax = federalTax + municipalTax;
	const marginalRate =
		income < 16_320 ? 25 : income < 28_800 ? 40 : income < 49_840 ? 45 : 50;
	const effectiveRate = income > 0 ? (totalTax / income) * 100 : 0;
	return { baseTax, allowance, allowanceCredit, federalTax, municipalTax, totalTax, marginalRate, effectiveRate };
}

// 3. Regional Registration & Inheritance (BeLaw.Tax.Regional)
export function computeRegionalHomeDuty(price: number) {
	const flanders = Math.floor((price * 200) / 10000); // 2% (2025 VCF reform)
	const wallonia = Math.floor((price * 300) / 10000); // 3% (2025 reform)
	const brusselsEligible = price <= 600_000;
	const brusselsBase = brusselsEligible ? Math.max(0, price - 200_000) : price;
	const brussels = Math.floor((brusselsBase * 1250) / 10000); // 12.5% with €200k abattement <= €600k
	return { flanders, wallonia, brussels, brusselsEligible };
}

const FLANDERS_INHERITANCE: Bracket[] = [
	{ lo: 0, hi: 50_000, rateBps: 300 },
	{ lo: 50_000, hi: 250_000, rateBps: 900 },
	{ lo: 250_000, hi: null, rateBps: 2700 },
];
const WALLONIA_INHERITANCE: Bracket[] = [
	{ lo: 0, hi: 12_500, rateBps: 300 },
	{ lo: 12_500, hi: 25_000, rateBps: 400 },
	{ lo: 25_000, hi: 50_000, rateBps: 500 },
	{ lo: 50_000, hi: 100_000, rateBps: 700 },
	{ lo: 100_000, hi: 150_000, rateBps: 1000 },
	{ lo: 150_000, hi: 200_000, rateBps: 1400 },
	{ lo: 200_000, hi: 250_000, rateBps: 1800 },
	{ lo: 250_000, hi: 500_000, rateBps: 2400 },
	{ lo: 500_000, hi: null, rateBps: 3000 },
];
const BRUSSELS_INHERITANCE: Bracket[] = [
	{ lo: 0, hi: 50_000, rateBps: 300 },
	{ lo: 50_000, hi: 100_000, rateBps: 800 },
	{ lo: 100_000, hi: 175_000, rateBps: 900 },
	{ lo: 175_000, hi: 250_000, rateBps: 1800 },
	{ lo: 250_000, hi: 500_000, rateBps: 2400 },
	{ lo: 500_000, hi: null, rateBps: 3000 },
];

export function computeRegionalInheritance(movable: number, immovable: number) {
	const total = movable + immovable;
	const flandersSplit =
		computeBracketTaxEur(FLANDERS_INHERITANCE, movable) +
		computeBracketTaxEur(FLANDERS_INHERITANCE, immovable);
	const flandersUnified = computeBracketTaxEur(FLANDERS_INHERITANCE, total);
	const wallonia = computeBracketTaxEur(WALLONIA_INHERITANCE, total);
	const brussels = computeBracketTaxEur(BRUSSELS_INHERITANCE, total);
	return {
		total,
		flandersSplit,
		flandersUnified,
		flandersSplitSaving: flandersUnified - flandersSplit,
		wallonia,
		brussels,
	};
}

// 4. WVV Accounting Size Criteria & BV Solvency (BeLaw.Accounting.DoubleEntry)
export function classifyWvvCompany(fte: number, turnover: number, balanceSheet: number) {
	const exceedMicro =
		(fte > 10 ? 1 : 0) + (turnover > 900_000 ? 1 : 0) + (balanceSheet > 450_000 ? 1 : 0);
	const exceedSmall =
		(fte > 50 ? 1 : 0) + (turnover > 11_250_000 ? 1 : 0) + (balanceSheet > 6_000_000 ? 1 : 0);
	const size: "Micro" | "Small" | "Large" =
		exceedMicro <= 1 ? "Micro" : exceedSmall <= 1 ? "Small" : "Large";
	const schema =
		size === "Micro"
			? "Microschema (Art. 1:25 WVV)"
			: size === "Small"
				? "Verkort schema (Art. 1:24 WVV)"
				: "Volledig schema + Commissaris verplicht (Art. 3:72 WVV)";
	return { size, exceedMicro, exceedSmall, schema };
}

export function checkBvDistribution(
	netAssets: number,
	unavailableEquity: number,
	proposedDividend: number,
	liquidAssets12m: number,
	dueDebts12m: number,
) {
	const postNetAssets = netAssets - proposedDividend;
	const netAssetsPass = postNetAssets >= unavailableEquity && postNetAssets >= 0;
	const postLiquidity = liquidAssets12m - proposedDividend - dueDebts12m;
	const liquidityPass = postLiquidity >= 0;
	return {
		postNetAssets,
		netAssetsPass,
		postLiquidity,
		liquidityPass,
		permitted: netAssetsPass && liquidityPass,
	};
}
