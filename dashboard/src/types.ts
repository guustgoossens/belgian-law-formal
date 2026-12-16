export interface DashboardKpis {
	normsVerified: number;
	lawcodexActs?: number;
	legalizeOverlapActs?: number;
	fisconetWbtwArticles?: number;
	lawdbNormsVerified: number;
	lawdbAtRestSnippets: number;
	lawdbAtRestSources: number;
	articlesVerified: number;
	liveArticles: number;
	repealedArticles: number;
	futureArticles?: number;
	bilingualArticles: number;
	refsExtracted: number;
	refsKernelChecked: number;
	refsPassed: number;
	refsPassedLeanChecked?: number;
	refsPassedPythonChecked?: number;
	totalFaults: number;
	provedFaults: number;
	aiReadingFaults?: number;
	coAuthenticFaults?: number;
	officialTranslationFaults?: number;
	highSeverity: number;
	mediumSeverity: number;
	lowSeverity: number;
	bilingualFaults: number;
	dbCopyFaults: number;
	refutedCandidates: number;
	excludedSub95Candidates?: number;
	handAuditedTotal?: number;
	parserFilteredNoise: number;
	taxAccountingTheorems: number;
	leanModules: number;
	leanTheorems: number;
}

export interface JurisdictionStat {
	id: string;
	name: string;
	code: string;
	desc: string;
	norms: number;
	lawdbNorms: number;
	articles: number;
	refsChecked: number;
	faults: number;
}

export interface ActTypeStat {
	id: string;
	label: string;
	acts: number;
	articles: number;
}

export interface AreaStat {
	id: string;
	label: string;
	acts: number;
	faults: number;
}

export interface PrecisionRow {
	type: string;
	label: string;
	family: string;
	rawV3: number;
	headlineCount: number;
	sampleSize: number;
	confirmed: number;
	refuted: number;
	precisionPct: number;
	disposition: "headline" | "headline_ai" | "excluded";
	basis: string;
	note: string;
}

export interface CoverageGap {
	title: string;
	reason: string;
}

export interface InstrumentRow {
	shortCode: string;
	normKey: string;
	title: string;
	jurisdiction: string;
	area?: string;
	normType: string;
	authority: string;
	origin: string;
	inLawDb: boolean;
	articles: number;
	bilingualArticles: number;
	refsChecked: number;
	faults: number;
	sourceUrl: string;
}

export interface VerifiedFault {
	id: string;
	candKey?: string;
	family: string;
	kind: string;
	kindLabel: string;
	severity: "high" | "medium" | "low";
	certainty: "proved" | "probable";
	basis: string;
	jurisdiction: string;
	area?: string;
	authenticity?: "co_authentic" | "official_translation";
	shortCode: string;
	normKey: string;
	normTitle: string;
	artId: string;
	artLabel: string;
	inLawDb: boolean;
	inLegalizeBe?: boolean;
	bothCopiesAgree?: boolean;
	rawRef: string;
	targetCode: string;
	targetArtId: string;
	summary: string;
	excerptNl: string;
	excerptFr: string;
	sourceUrl: string;
	sourceUrlFr?: string;
	leanTheorem?: string;
	leanSnippet?: string;
	refutationVerdict?: string;
	refutationNote?: string;
}

export interface LawDbHygieneItem {
	id: string;
	severity: "high" | "medium" | "low";
	title: string;
	impact: string;
	evidence: string;
	remediation: string;
}

export interface BillLinterCaller {
	fromShortCode: string;
	fromArtId: string;
	fromLabel: string;
	jurisdiction: string;
	rawRef: string;
	inLawDb: boolean;
}

export interface BillLinterTarget {
	key: string;
	shortCode: string;
	normTitle: string;
	jurisdiction: string;
	artId: string;
	artLabel: string;
	inLawDb: boolean;
	excerpt: string;
	inboundCount: number;
	callers: BillLinterCaller[];
}

export interface FormalModuleInfo {
	id: string;
	module: string;
	title: string;
	domain: string;
	theorems: Array<{
		name: string;
		statement: string;
		tactic: string;
	}>;
}

export interface DashboardData {
	generatedAt: string;
	asOfDate: string;
	leanToolchain: string;
	kpis: DashboardKpis;
	severityCounts: Record<string, number>;
	familyCounts: Record<string, number>;
	kindCounts: Record<string, number>;
	jurisdictions: JurisdictionStat[];
	actTypes?: ActTypeStat[];
	areas?: AreaStat[];
	precisionTable?: PrecisionRow[];
	coverageGaps?: CoverageGap[];
	instruments: InstrumentRow[];
	exhibits: VerifiedFault[];
	faults: VerifiedFault[];
	lawdbHygiene: LawDbHygieneItem[];
	dbCopyFaultDetails: VerifiedFault[];
	refutedSample: VerifiedFault[];
	billLinterTargets: BillLinterTarget[];
	formalModules: FormalModuleInfo[];
}
