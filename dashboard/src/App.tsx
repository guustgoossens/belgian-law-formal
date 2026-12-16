import {
	IconBook2,
	IconCalculator,
	IconFileDiff,
	IconLayoutGrid,
	IconListSearch,
	IconMoon,
	IconShieldCheck,
	IconSun,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { BillLinter } from "./components/bill-linter";
import { ExhibitsGallery } from "./components/exhibits-gallery";
import { FaultDrawer } from "./components/fault-drawer";
import { FaultExplorer } from "./components/fault-explorer";
import { JurisdictionCoverage } from "./components/jurisdiction-coverage";
import { MethodologyAudit } from "./components/methodology-audit";
import { TaxAccountingLab } from "./components/tax-accounting-lab";
import {
	AnimatedTabs,
	Card,
	CardContent,
	LawDbPill,
	RegulatoryGlyph,
	StatusChip,
} from "./components/ui/primitives";
import { WaffleMatrix } from "./components/waffle-matrix";
import rawData from "./data/dashboard-data.json";
import { formatNumber } from "./lib/utils";
import type { DashboardData, VerifiedFault } from "./types";

const data = rawData as unknown as DashboardData;

type PrimaryTab = "overview" | "explorer" | "lab" | "linter" | "corpus" | "audit";

export function App() {
	const [activeTab, setActiveTab] = useState<PrimaryTab>("overview");
	const [selectedFault, setSelectedFault] = useState<VerifiedFault | null>(null);
	const [dark, setDark] = useState(false);

	useEffect(() => {
		document.documentElement.classList.toggle("dark", dark);
	}, [dark]);

	const kpis = [
		{
			label: "Instruments Verified",
			value: formatNumber(data.kpis.normsVerified),
			sub: `${data.kpis.lawdbNormsVerified} wired to Pacium lawdb + full Fisconet+ WBTW`,
		},
		{
			label: "Statutory Articles",
			value: formatNumber(data.kpis.articlesVerified),
			sub: `${formatNumber(data.kpis.bilingualArticles)} co-authentic NL + FR pairs checked`,
		},
		{
			label: "Confirmed Law Defects",
			value: formatNumber(data.kpis.totalFaults),
			sub: `${data.kpis.highSeverity} high · ${data.kpis.mediumSeverity} med · ${data.kpis.lowSeverity} low (after refutation)`,
		},
		{
			label: "LawDB / Copy Hygiene",
			value: formatNumber(data.kpis.dbCopyFaults),
			sub: `Separated from law faults · ${data.kpis.refutedCandidates} parser hits refuted`,
		},
		{
			label: "Tax & Accounting Proofs",
			value: formatNumber(data.kpis.taxAccountingTheorems),
			sub: `VenB · VVPRbis · PB · BTW · Regional · WVV & MAR`,
		},
	];

	return (
		<div className="min-h-screen bg-background text-foreground">
			{/* Top Bar — Pacium warm paper chrome */}
			<header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
				<div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
					<div className="flex items-center gap-2.5 min-w-0">
						<div
							className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
							style={{
								backgroundColor: "var(--source-regulatory-tint)",
								borderColor: "var(--source-regulatory-tint-border)",
								color: "var(--source-regulatory-glyph)",
							}}
						>
							<RegulatoryGlyph className="h-3.5 w-3.5" />
						</div>
						<div className="min-w-0">
							<div className="flex items-center gap-2">
								<span className="font-heading text-lg leading-none text-foreground">
									Pacium LawDB
								</span>
								<span className="hidden sm:inline text-border">/</span>
								<span className="hidden sm:inline text-xs text-muted-foreground">
									Belgian Law &amp; Accounting in Lean 4
								</span>
							</div>
						</div>
					</div>

					<div className="flex items-center gap-2">
						<div className="hidden md:flex items-center gap-1.5">
							<StatusChip tone="green">0 sorry · 0 axioms</StatusChip>
							<LawDbPill label={`Lean 4.36.0 · ${data.asOfDate}`} />
						</div>
						<button
							type="button"
							onClick={() => setDark((d) => !d)}
							aria-label="Toggle theme"
							className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
						>
							{dark ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
						</button>
					</div>
				</div>
			</header>

			{/* Main editorial container */}
			<main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
				{/* Editorial Hero */}
				<section className="space-y-5">
					<div className="max-w-3xl space-y-2.5">
						<div className="flex flex-wrap items-center gap-2">
							<LawDbPill label="Belgian Federal · Regional · EU · Accounting" />
							<StatusChip tone="teal" dot={false}>
								162/162 Lake Jobs Passing
							</StatusChip>
						</div>
						<h1 className="font-heading text-4xl sm:text-5xl leading-[1.06] tracking-tight text-foreground">
							Belgian Law &amp; Accounting, Formally Verified in Lean 4.
						</h1>
						<p className="text-sm leading-relaxed text-muted-foreground max-w-2xl">
							Combining Pacium’s live bitemporal <code className="font-mono text-foreground/90">lawdb</code> corpus with live co-authentic Dutch &amp; French federal codes (WBTW via Fisconet+, Grondwet, WVV, KB/WVV, WER, NBW) and Vlaamse Codex decrees — verified in pure Lean 4.36.0 with an adversarial refutation pass separating enacted law defects from database-copy issues.
						</p>
					</div>

					{/* 5 Pacium KPI Cards */}
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
						{kpis.map((k) => (
							<Card key={k.label} className="bg-card">
								<CardContent className="pt-4 pb-4">
									<div className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
										{k.label}
									</div>
									<div className="mt-1.5 font-heading text-4xl leading-none tracking-tight text-foreground tabular-nums">
										{k.value}
									</div>
									<div className="mt-2 text-[11px] leading-snug text-muted-foreground">
										{k.sub}
									</div>
								</CardContent>
							</Card>
						))}
					</div>

					{/* Navigation Bar */}
					<div className="pt-1 overflow-x-auto">
						<AnimatedTabs<PrimaryTab>
							active={activeTab}
							onChange={setActiveTab}
							tabs={[
								{ id: "overview", label: "Overview & Matrix", icon: <IconLayoutGrid className="h-3.5 w-3.5" /> },
								{ id: "explorer", label: "Fault Explorer", icon: <IconListSearch className="h-3.5 w-3.5" />, badge: data.kpis.totalFaults },
								{ id: "lab", label: "Tax & Accounting Lab", icon: <IconCalculator className="h-3.5 w-3.5" />, badge: data.kpis.taxAccountingTheorems },
								{ id: "linter", label: "Bill Linter", icon: <IconFileDiff className="h-3.5 w-3.5" /> },
								{ id: "corpus", label: "Jurisdictions & LawDB", icon: <IconBook2 className="h-3.5 w-3.5" />, badge: data.kpis.normsVerified },
								{ id: "audit", label: "LawDB Hygiene & Audit", icon: <IconShieldCheck className="h-3.5 w-3.5" />, badge: data.kpis.dbCopyFaults },
							]}
						/>
					</div>
				</section>

				{/* Tab Content */}
				{activeTab === "overview" && (
					<div className="space-y-8">
						<WaffleMatrix faults={data.faults} onSelectFault={setSelectedFault} />
						<ExhibitsGallery exhibits={data.exhibits} onSelectFault={setSelectedFault} />
					</div>
				)}

				{activeTab === "explorer" && (
					<FaultExplorer faults={data.faults} onSelectFault={setSelectedFault} />
				)}

				{activeTab === "lab" && <TaxAccountingLab modules={data.formalModules} />}

				{activeTab === "linter" && <BillLinter targets={data.billLinterTargets} />}

				{activeTab === "corpus" && (
					<JurisdictionCoverage
						jurisdictions={data.jurisdictions}
						instruments={data.instruments}
					/>
				)}

				{activeTab === "audit" && <MethodologyAudit data={data} />}
			</main>

			{/* Footer */}
			<footer className="mt-12 border-t border-border bg-card/60">
				<div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
					<div className="flex items-center gap-2">
						<span style={{ color: "var(--source-regulatory-glyph)" }}>
							<RegulatoryGlyph className="h-3 w-3" />
						</span>
						<span>
							Pacium LawDB Formal Verification · Built in Core Lean 4.36.0 (Zero Mathlib · Zero Sorry · Zero Custom Axioms)
						</span>
					</div>
					<span className="font-mono text-[11px]">
						Snapshot {data.asOfDate} · {data.kpis.leanModules} Lean Modules
					</span>
				</div>
			</footer>

			{/* Global Slide-over Proof Inspector */}
			<FaultDrawer fault={selectedFault} onClose={() => setSelectedFault(null)} />
		</div>
	);
}

export default App;
