import { IconAlertTriangle, IconCheck, IconDatabase, IconShieldCheck } from "@tabler/icons-react";
import type { DashboardData } from "../types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, LeanCodeBlock, StatusChip } from "./ui/primitives";

const BENCHMARK_ROWS = [
	{
		project: "Pacium BeLaw (This Project)",
		jurisdiction: "Belgium (Fed + VLG + WAL + BRU + EU + CBN)",
		bitemporal: true,
		bilingual: true,
		taxAccountingLogic: true,
		refutationPass: true,
		billLinter: true,
		liveDb: "Live lawdb + Justel + Fisconet+ WBTW + Codex",
	},
	{
		project: "lexifina/lean-us-law",
		jurisdiction: "United States (Federal + 27 States)",
		bitemporal: false,
		bilingual: false,
		taxAccountingLogic: false,
		refutationPass: true,
		billLinter: true,
		liveDb: "Static XML snapshot",
	},
	{
		project: "dg996/dvns-law",
		jurisdiction: "Italy (State + Regions, 1861–2026)",
		bitemporal: true,
		bilingual: false,
		taxAccountingLogic: false,
		refutationPass: true,
		billLinter: false,
		liveDb: "Normattiva scrape",
	},
	{
		project: "degrootruben/lean-dutch-law",
		jurisdiction: "Netherlands (BWB)",
		bitemporal: false,
		bilingual: false,
		taxAccountingLogic: false,
		refutationPass: false,
		billLinter: false,
		liveDb: "KOOP BWB XML",
	},
	{
		project: "richardsondx/lean-canadian-law",
		jurisdiction: "Canada (Federal EN + FR)",
		bitemporal: false,
		bilingual: true,
		taxAccountingLogic: true,
		refutationPass: false,
		billLinter: false,
		liveDb: "Justice Laws XML",
	},
];

export function MethodologyAudit({ data }: { data: DashboardData }) {
	return (
		<div className="space-y-5">
			{/* Epistemic Honesty Banner */}
			<div
				className="rounded-lg border p-4 flex items-start gap-3"
				style={{
					backgroundColor: "var(--status-amber-bg)",
					borderColor: "var(--status-amber-dot)",
				}}
			>
				<IconAlertTriangle className="h-5 w-5 shrink-0 mt-0.5" style={{ color: "var(--status-amber-fg)" }} />
				<div className="space-y-1 text-xs leading-relaxed">
					<div className="font-semibold" style={{ color: "var(--status-amber-fg)" }}>
						Epistemic Scope &amp; Lawyer-Review Notice
					</div>
					<p className="text-foreground/90">
						All <strong>{data.kpis.totalFaults} confirmed statutory defects</strong> ({data.kpis.highSeverity} high · {data.kpis.mediumSeverity} medium · {data.kpis.lowSeverity} low) passed an adversarial AI refutation pass against live co-authentic NL &amp; FR texts, and all <strong>{data.kpis.dbCopyFaults} database/copy issues</strong> plus <strong>{data.kpis.refutedCandidates} parser misreads</strong> were separated out. However, <strong>no Belgian lawyer has reviewed these findings yet</strong> — have a Belgian tax/corporate lawyer verify the high &amp; medium findings before external publication. Substantive article-by-article reading covered <strong>WBTW (all 147 articles)</strong>, <strong>WVV Books 1/3/5</strong>, and <strong>KB-WVV Book 3</strong>; other codes received kernel/mechanical checks + adversarial refutation.
					</p>
				</div>
			</div>

			{/* Pacium LawDB Copy Hygiene Audit */}
			<Card>
				<CardHeader className="border-b border-border/50 pb-3">
					<div className="flex items-center justify-between flex-wrap gap-2">
						<div>
							<span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
								Database Copy Hygiene · Separated from Statutory Law Defects
							</span>
							<CardTitle className="text-2xl flex items-center gap-2">
								<IconDatabase className="h-5 w-5 text-primary" /> Pacium LawDB Audit ({data.kpis.dbCopyFaults} Copy / Ingest Findings)
							</CardTitle>
							<CardDescription>
								Concrete ingest gaps and stale copies detected in Pacium’s live Convex <code className="font-mono">lawdb</code> — including 21 stale <code className="font-mono">W.Venn.</code> citations in <code className="font-mono">1992041032</code> that are already fixed in live Fisconet+.
							</CardDescription>
						</div>
						<StatusChip tone="info">{data.lawdbHygiene.length} systemic + {data.dbCopyFaultDetails.length} per-article copy faults</StatusChip>
					</div>
				</CardHeader>
				<CardContent className="pt-4 space-y-3">
					<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
						{data.lawdbHygiene.map((item) => (
							<div key={item.id} className="rounded-lg border border-border bg-background p-3.5 space-y-1.5 text-xs">
								<div className="flex items-center justify-between gap-2">
									<span className="font-mono text-[10px] font-semibold text-muted-foreground">{item.id}</span>
									<StatusChip tone={item.severity === "high" ? "red" : item.severity === "medium" ? "amber" : "muted"} dot={false}>
										{item.severity.toUpperCase()} priority
									</StatusChip>
								</div>
								<div className="font-semibold text-foreground">{item.title}</div>
								<p className="text-muted-foreground leading-relaxed">{item.evidence}</p>
								<div className="pt-1 text-[11px] text-foreground/85 border-t border-border/50">
									<span className="font-medium">Fix:</span> {item.remediation}
								</div>
							</div>
						))}
					</div>
				</CardContent>
			</Card>

			<div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
				<Card className="lg:col-span-7">
					<CardHeader className="border-b border-border/50 pb-3">
						<div className="flex items-center gap-2 mb-1">
							<StatusChip tone="green">0 sorry · 0 native_decide · 0 custom axioms</StatusChip>
						</div>
						<CardTitle className="text-2xl">Lean 4.36.0 Kernel Soundness &amp; Refutation Funnel</CardTitle>
						<CardDescription>
							Every structural batch and all {data.kpis.taxAccountingTheorems} Belgian tax &amp; accounting theorems are checked directly by Lean 4’s trusted kernel (zero Mathlib).
						</CardDescription>
					</CardHeader>
					<CardContent className="pt-4 space-y-4">
						<div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
							<div className="rounded-lg border border-border bg-muted/35 p-3">
								<div className="text-[10px] uppercase tracking-wider text-muted-foreground">Parser Filtered</div>
								<div className="mt-1 font-mono font-semibold text-foreground">{data.kpis.parserFilteredNoise.toLocaleString()}</div>
							</div>
							<div className="rounded-lg border border-border bg-muted/35 p-3">
								<div className="text-[10px] uppercase tracking-wider text-muted-foreground">Adversarially Refuted</div>
								<div className="mt-1 font-mono font-semibold text-foreground">{data.kpis.refutedCandidates} + ~52</div>
							</div>
							<div className="rounded-lg border border-border bg-muted/35 p-3">
								<div className="text-[10px] uppercase tracking-wider text-muted-foreground">DB-Copy Faults</div>
								<div className="mt-1 font-mono font-semibold text-foreground">{data.kpis.dbCopyFaults}</div>
							</div>
							<div className="rounded-lg border border-border bg-muted/35 p-3">
								<div className="text-[10px] uppercase tracking-wider text-muted-foreground">Confirmed Law</div>
								<div className="mt-1 font-mono font-semibold text-status-green-fg">{data.kpis.totalFaults}</div>
							</div>
						</div>

						<LeanCodeBlock
							title="Lean 4.36.0 Build & Zero-Axiom Audit"
							code={`$ cd packages/lawdb-formal/lean && lake build\nBuild completed successfully (162 jobs).\n\n$ grep -rnE '\\b(sorry|native_decide|axiom)\\b' BeLaw/ BeLaw.lean\n(0 matches — 100% kernel-verified)\n\n-- Modules:\n--   BeLaw/Kernel/{Basic,Tree,Temporal,Refs,Bilingual,TextAudit,Competence}.lean\n--   BeLaw/Logic/{Kernel,Schemes,BillLinter}.lean\n--   BeLaw/Tax/{VenB,PB,BTW,Regional,CapitalAndEdgeCases}.lean  (44 theorems)\n--   BeLaw/Accounting/DoubleEntry.lean                          (13 theorems)\n--   BeLaw/Gen/{Norms_00..16,Corpus,CheckRefs_000..040,CheckBilingual,CheckText}.lean`}
						/>
					</CardContent>
				</Card>

				<Card className="lg:col-span-5">
					<CardHeader className="border-b border-border/50 pb-3">
						<CardTitle className="text-xl flex items-center gap-2">
							<IconShieldCheck className="h-5 w-5 text-primary" /> Sample Refuted Candidates
						</CardTitle>
						<CardDescription>Examples caught by the adversarial refutation pass (excluded from headline counts)</CardDescription>
					</CardHeader>
					<CardContent className="pt-3 max-h-[320px] overflow-y-auto divide-y divide-border/50 text-xs">
						{data.refutedSample.slice(0, 12).map((r) => (
							<div key={r.candKey ?? r.id} className="py-2 space-y-0.5">
								<div className="flex items-center justify-between gap-2">
									<span className="font-medium text-foreground">{r.shortCode} · {r.artLabel}</span>
									<StatusChip tone="muted" dot={false}>Refuted</StatusChip>
								</div>
								<div className="font-mono text-[10px] text-muted-foreground">{r.rawRef}</div>
								<p className="text-[11px] text-muted-foreground leading-snug">{r.refutationNote}</p>
							</div>
						))}
					</CardContent>
				</Card>
			</div>

			{/* Comparison Matrix */}
			<Card>
				<CardHeader className="border-b border-border/50 pb-3">
					<CardTitle className="text-2xl">Comparison Across Formalized Legal Systems</CardTitle>
					<CardDescription>
						Combining the best ideas from US (<code className="font-mono">lexifina</code>), Italy (<code className="font-mono">dvns-law</code>), Netherlands (<code className="font-mono">lean-dutch-law</code>), and Canada (<code className="font-mono">lean-canadian-law</code>), upgraded with adversarial refutation &amp; Belgian accounting proofs.
					</CardDescription>
				</CardHeader>
				<CardContent className="p-0 overflow-x-auto">
					<table className="w-full text-left border-collapse text-xs">
						<thead>
							<tr className="border-b border-border bg-muted/40 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
								<th className="py-2.5 pl-5 pr-3">Project</th>
								<th className="py-2.5 px-3">Jurisdiction</th>
								<th className="py-2.5 px-3">Bitemporal</th>
								<th className="py-2.5 px-3">Bilingual NL/FR</th>
								<th className="py-2.5 px-3">Accounting Proofs</th>
								<th className="py-2.5 px-3">Adversarial Refutation</th>
								<th className="py-2.5 pl-3 pr-5">Source Architecture</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border/50">
							{BENCHMARK_ROWS.map((row, i) => (
								<tr key={row.project} className={i === 0 ? "bg-highlight/30 font-medium" : "hover:bg-muted/40"}>
									<td className="py-2.5 pl-5 pr-3 text-foreground">{row.project}</td>
									<td className="py-2.5 px-3 text-muted-foreground">{row.jurisdiction}</td>
									<td className="py-2.5 px-3">{row.bitemporal ? <IconCheck className="h-4 w-4 text-status-green-fg" /> : "—"}</td>
									<td className="py-2.5 px-3">{row.bilingual ? <IconCheck className="h-4 w-4 text-status-green-fg" /> : "—"}</td>
									<td className="py-2.5 px-3">{row.taxAccountingLogic ? <IconCheck className="h-4 w-4 text-status-green-fg" /> : "—"}</td>
									<td className="py-2.5 px-3">{row.refutationPass ? <IconCheck className="h-4 w-4 text-status-green-fg" /> : "—"}</td>
									<td className="py-2.5 pl-3 pr-5 text-muted-foreground">{row.liveDb}</td>
								</tr>
							))}
						</tbody>
					</table>
				</CardContent>
			</Card>
		</div>
	);
}
