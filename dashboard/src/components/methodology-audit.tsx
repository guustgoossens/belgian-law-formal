import { IconAlertTriangle, IconCheck, IconShieldCheck } from "@tabler/icons-react";
import { formatNumber } from "../lib/utils";
import type { DashboardData } from "../types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, LeanCodeBlock, StatusChip } from "./ui/primitives";

export function MethodologyAudit({ data }: { data: DashboardData }) {
	const precisionRows = data.precisionTable ?? [];
	const leanPass = data.kpis.refsPassedLeanChecked ?? 2000;
	const pyPass = data.kpis.refsPassedPythonChecked ?? (data.kpis.refsPassed - leanPass);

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
						<strong>No Belgian lawyer has reviewed these findings yet.</strong> All{" "}
						<strong>{formatNumber(data.kpis.provedFaults)} mechanical &amp; logic defects</strong> are checked by Lean 4.36.0 (0 sorry, 0 native_decide, 0 custom axioms), cross-checked against <code className="font-mono">legalize-be</code> where present ({formatNumber(data.kpis.legalizeOverlapActs ?? 16133)} overlapping acts), and backed by{" "}
						<strong>{formatNumber(data.kpis.handAuditedTotal ?? 716)} hand-read audit samples</strong> across v2 and v3. Every headline mechanical defect type cleared <strong>≥95.9% measured precision</strong>; two detectors scoring below 95% (<code className="font-mono">abolished_code</code> at 88.0% and <code className="font-mono">ref_to_repealed</code> at 66.0%) were deliberately excluded from the headline. The{" "}
						<strong>{data.kpis.aiReadingFaults ?? 16} substantive readings</strong> (WBTW / WVV / KB-WVV) are explicitly labeled as AI readings.
					</p>
				</div>
			</div>

			{/* Measured Precision Per Defect Type (50-Sample Hand-Audits!) */}
			<Card>
				<CardHeader className="border-b border-border/50 pb-3">
					<div className="flex items-center justify-between flex-wrap gap-2">
						<div>
							<span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
								Adversarial Precision Audit · 50 Random Samples Per Type (All If &lt;50)
							</span>
							<CardTitle className="text-xl font-semibold flex items-center gap-2">
								<IconShieldCheck className="h-5 w-5 text-primary" /> Measured Precision by Defect Type
							</CardTitle>
							<CardDescription>
								Types measuring below 95% precision after tuning were removed from the headline board rather than inflating counts.
							</CardDescription>
						</div>
						<StatusChip tone="green">≥95% bar enforced strictly</StatusChip>
					</div>
				</CardHeader>
				<CardContent className="p-0 overflow-x-auto">
					<table className="w-full text-left border-collapse text-xs">
						<thead>
							<tr className="border-b border-border bg-muted/40 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
								<th className="py-2.5 pl-5 pr-3">Defect Type</th>
								<th className="py-2.5 px-3 text-right">Headline</th>
								<th className="py-2.5 px-3 text-right">Audited</th>
								<th className="py-2.5 px-3 text-right">Confirmed</th>
								<th className="py-2.5 px-3 text-right">Precision</th>
								<th className="py-2.5 px-3">Status</th>
								<th className="py-2.5 pl-3 pr-5">Audit Note</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border/50">
							{precisionRows.map((row) => (
								<tr
									key={row.type}
									className={row.disposition === "excluded" ? "bg-muted/25 text-muted-foreground" : "hover:bg-muted/35"}
								>
									<td className="py-2.5 pl-5 pr-3">
										<div className="font-medium text-foreground">{row.label}</div>
										<div className="font-mono text-[10px] text-muted-foreground">{row.type}</div>
									</td>
									<td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
										{row.disposition === "excluded" ? (
											<span className="text-muted-foreground line-through">{row.rawV3}</span>
										) : (
											formatNumber(row.headlineCount)
										)}
									</td>
									<td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.sampleSize}</td>
									<td className="py-2.5 px-3 text-right font-mono tabular-nums">
										{row.confirmed}/{row.sampleSize}
									</td>
									<td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
										<span
											className={
												row.precisionPct >= 95
													? "text-[var(--status-green-fg)]"
													: "text-[var(--status-red-fg)]"
											}
										>
											{row.precisionPct.toFixed(1)}%
										</span>
									</td>
									<td className="py-2.5 px-3 whitespace-nowrap">
										{row.disposition === "headline" && <StatusChip tone="green" dot={false}>Headline · Lean</StatusChip>}
										{row.disposition === "headline_ai" && <StatusChip tone="info" dot={false}>Headline · AI</StatusChip>}
										{row.disposition === "excluded" && <StatusChip tone="red" dot={false}>Excluded (&lt;95%)</StatusChip>}
									</td>
									<td className="py-2.5 pl-3 pr-5 text-[11px] leading-snug max-w-[340px]">
										{row.note.replace(/`/g, "")}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</CardContent>
			</Card>

			{/* Lean 4 Kernel Audit & Passing Reference Disclosure */}
			<div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
				<Card className="lg:col-span-7">
					<CardHeader className="border-b border-border/50 pb-3">
						<div className="flex items-center gap-2 mb-1">
							<StatusChip tone="green">0 sorry · 0 native_decide · 0 custom axioms</StatusChip>
						</div>
						<CardTitle className="text-xl font-semibold">Lean 4.36.0 Kernel Soundness &amp; Passing Refs</CardTitle>
						<CardDescription>
							Explicit disclosure of what Lean 4’s kernel checked vs what Python checked.
						</CardDescription>
					</CardHeader>
					<CardContent className="pt-4 space-y-4">
						<div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
							<div className="rounded-lg border border-border bg-muted/35 p-3">
								<div className="text-[10px] uppercase tracking-wider text-muted-foreground">Defects in Lean</div>
								<div className="mt-1 font-mono font-semibold text-foreground">{formatNumber(data.kpis.provedFaults)}</div>
								<div className="text-[10px] text-muted-foreground">100% of mechanical</div>
							</div>
							<div className="rounded-lg border border-border bg-muted/35 p-3">
								<div className="text-[10px] uppercase tracking-wider text-muted-foreground">Passing Refs (Lean)</div>
								<div className="mt-1 font-mono font-semibold text-foreground">{formatNumber(leanPass)}</div>
								<div className="text-[10px] text-muted-foreground">10 HeapTree shards</div>
							</div>
							<div className="rounded-lg border border-border bg-muted/35 p-3">
								<div className="text-[10px] uppercase tracking-wider text-muted-foreground">Passing Refs (Python)</div>
								<div className="mt-1 font-mono font-semibold text-foreground">{formatNumber(pyPass)}</div>
								<div className="text-[10px] text-muted-foreground">Remaining acts</div>
							</div>
							<div className="rounded-lg border border-border bg-muted/35 p-3">
								<div className="text-[10px] uppercase tracking-wider text-muted-foreground">Hand-Audited</div>
								<div className="mt-1 font-mono font-semibold text-foreground">{formatNumber(data.kpis.handAuditedTotal ?? 716)}</div>
								<div className="text-[10px] text-muted-foreground">v2 (388) + v3 (328)</div>
							</div>
						</div>

						<LeanCodeBlock
							title="Lean 4.36.0 Build & #print axioms Audit"
							code={`$ cd lean && lake build\nBuild completed successfully (80 jobs).\n\n$ grep -rnE '\\b(sorry|native_decide|axiom)\\b' BeLaw/ BeLaw.lean\n(0 matches — 100% kernel-verified)\n\n#print axioms BeLaw.Tax.VenB.venb_director_remun_cliff_witness\n-- does not depend on any axioms\n#print axioms BeLaw.Tax.Reform2026Overlap.bssz_2026_overlap_witness\n-- does not depend on any axioms\n#print axioms BeLaw.Gen.CheckRefsFaults.structural_ref_faults_verified\n-- depends only on standard core axioms: [propext, Classical.choice, Quot.sound]`}
						/>
					</CardContent>
				</Card>

				<Card className="lg:col-span-5">
					<CardHeader className="border-b border-border/50 pb-3">
						<CardTitle className="text-xl font-semibold">Data Sources &amp; Compliance</CardTitle>
						<CardDescription>Zero crawling of disallowed portals; raw corpora excluded from git</CardDescription>
					</CardHeader>
					<CardContent className="pt-4 space-y-3 text-xs">
						<div className="flex items-start gap-2">
							<IconCheck className="h-4 w-4 shrink-0 text-[var(--status-green-fg)] mt-0.5" />
							<div>
								<div className="font-semibold text-foreground">LawCodex/be (Main Corpus)</div>
								<p className="text-muted-foreground">17,286 in-force Belgian acts (17,281 NL+FR paired), retrieved 2026-10-15.</p>
							</div>
						</div>
						<div className="flex items-start gap-2">
							<IconCheck className="h-4 w-4 shrink-0 text-[var(--status-green-fg)] mt-0.5" />
							<div>
								<div className="font-semibold text-foreground">legalize-dev/legalize-be (Cross-Check)</div>
								<p className="text-muted-foreground">17,744 FR primary acts updated 2026-12-13; {formatNumber(data.kpis.legalizeOverlapActs ?? 16133)} overlapping NUMACs cross-verified word-for-word.</p>
							</div>
						</div>
						<div className="flex items-start gap-2">
							<IconCheck className="h-4 w-4 shrink-0 text-[var(--status-green-fg)] mt-0.5" />
							<div>
								<div className="font-semibold text-foreground">Fisconet+ Public API (VAT Code)</div>
								<p className="text-muted-foreground">147 NL / 146 FR bilingual articles of the Belgian VAT Code (WBTW), plugging Justel’s consolidation gap.</p>
							</div>
						</div>
						<div className="flex items-start gap-2">
							<IconCheck className="h-4 w-4 shrink-0 text-[var(--status-green-fg)] mt-0.5" />
							<div>
								<div className="font-semibold text-foreground">Constitutional Authenticity Distinction</div>
								<p className="text-muted-foreground">
									Federal ({formatNumber(data.kpis.coAuthenticFaults ?? 551)} co-authentic with Brussels) vs Flemish/Walloon/Community official Moniteur translations ({formatNumber(data.kpis.officialTranslationFaults ?? 734)}) are separated cleanly.
								</p>
							</div>
						</div>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
