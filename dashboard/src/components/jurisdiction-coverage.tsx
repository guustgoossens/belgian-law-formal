import { IconAlertCircle, IconArrowUpRight, IconSearch } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { AREA_LABELS, JURISDICTION_LABELS, formatNumber } from "../lib/utils";
import type { ActTypeStat, AreaStat, CoverageGap, InstrumentRow, JurisdictionStat } from "../types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, StatusChip } from "./ui/primitives";

export function JurisdictionCoverage({
	jurisdictions,
	actTypes = [],
	areas = [],
	coverageGaps = [],
	instruments,
	totalActs,
	totalArticles,
}: {
	jurisdictions: JurisdictionStat[];
	actTypes?: ActTypeStat[];
	areas?: AreaStat[];
	coverageGaps?: CoverageGap[];
	instruments: InstrumentRow[];
	totalActs: number;
	totalArticles: number;
}) {
	const [search, setSearch] = useState("");
	const [jFilter, setJFilter] = useState("all");

	const filtered = useMemo(() => {
		const q = search.trim().toLowerCase();
		return instruments.filter((row) => {
			if (jFilter !== "all" && row.jurisdiction !== jFilter) return false;
			if (!q) return true;
			return (
				row.shortCode.toLowerCase().includes(q) ||
				row.title.toLowerCase().includes(q) ||
				row.normKey.toLowerCase().includes(q)
			);
		});
	}, [instruments, search, jFilter]);

	return (
		<div className="space-y-5">
			{/* All 6 Belgian Regions & Communities (Brussels fixed: 2,122 acts!) */}
			<div>
				<span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
					Full Primary-Law Coverage · {formatNumber(totalActs)} Acts · {formatNumber(totalArticles)} Articles
				</span>
				<h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
					Coverage by Belgian Region &amp; Community
				</h2>
			</div>

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{jurisdictions.map((j) => {
					const active = jFilter === j.id;
					return (
						<button
							key={j.id}
							type="button"
							onClick={() => setJFilter(active ? "all" : j.id)}
							className="text-left cursor-pointer"
						>
							<Card
								className={`h-full transition-colors ${active ? "border-foreground/40 ring-1 ring-ring/40" : "hover:border-foreground/20"}`}
							>
								<CardHeader className="pb-2">
									<div className="flex items-center justify-between gap-2">
										<StatusChip tone="info" dot={false}>{j.code}</StatusChip>
										<span className="font-mono text-[10px] text-muted-foreground">
											{formatNumber(j.refsChecked)} refs
										</span>
									</div>
									<CardTitle className="text-lg font-semibold mt-1">{j.name}</CardTitle>
									<CardDescription className="line-clamp-2 text-[11px]">{j.desc}</CardDescription>
								</CardHeader>
								<CardContent className="pt-1">
									<div className="grid grid-cols-3 gap-2 border-t border-border/50 pt-3 text-xs">
										<div>
											<div className="text-[10px] text-muted-foreground">Acts</div>
											<div className="font-mono font-semibold text-foreground">{formatNumber(j.norms)}</div>
										</div>
										<div>
											<div className="text-[10px] text-muted-foreground">Articles</div>
											<div className="font-mono font-semibold text-foreground">{formatNumber(j.articles)}</div>
										</div>
										<div>
											<div className="text-[10px] text-muted-foreground">Defects</div>
											<div className="font-mono font-semibold text-foreground">{formatNumber(j.faults)}</div>
										</div>
									</div>
								</CardContent>
							</Card>
						</button>
					);
				})}
			</div>

			{/* Act Type & Area of Law Breakdowns */}
			<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
				<Card>
					<CardHeader className="border-b border-border/50 pb-3">
						<CardTitle className="text-lg font-semibold">By Instrument Type</CardTitle>
						<CardDescription>LawCodex/be primary legislation + Fisconet+ bilingual WBTW</CardDescription>
					</CardHeader>
					<CardContent className="p-0">
						<table className="w-full text-left border-collapse text-xs">
							<thead>
								<tr className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
									<th className="py-2 pl-4 pr-2">Type</th>
									<th className="py-2 px-2 text-right">Acts</th>
									<th className="py-2 pl-2 pr-4 text-right">Articles</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border/50">
								{actTypes.map((t) => (
									<tr key={t.id} className="hover:bg-muted/35">
										<td className="py-2 pl-4 pr-2 font-medium text-foreground">{t.label}</td>
										<td className="py-2 px-2 text-right font-mono tabular-nums">{formatNumber(t.acts)}</td>
										<td className="py-2 pl-2 pr-4 text-right font-mono tabular-nums text-muted-foreground">
											{formatNumber(t.articles)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="border-b border-border/50 pb-3">
						<CardTitle className="text-lg font-semibold">By Area of Law</CardTitle>
						<CardDescription>All {formatNumber(totalActs)} acts classified across 10 legal domains</CardDescription>
					</CardHeader>
					<CardContent className="p-0">
						<table className="w-full text-left border-collapse text-xs">
							<thead>
								<tr className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
									<th className="py-2 pl-4 pr-2">Area of Law</th>
									<th className="py-2 px-2 text-right">Acts</th>
									<th className="py-2 pl-2 pr-4 text-right">Defects</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border/50">
								{areas.map((a) => (
									<tr key={a.id} className="hover:bg-muted/35">
										<td className="py-2 pl-4 pr-2 font-medium text-foreground">{a.label}</td>
										<td className="py-2 px-2 text-right font-mono tabular-nums">{formatNumber(a.acts)}</td>
										<td className="py-2 pl-2 pr-4 text-right font-mono tabular-nums text-muted-foreground">
											{formatNumber(a.faults)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</CardContent>
				</Card>
			</div>

			{/* What Is NOT Covered and Why */}
			{coverageGaps.length > 0 && (
				<Card>
					<CardHeader className="border-b border-border/50 pb-3">
						<CardTitle className="text-lg font-semibold flex items-center gap-2">
							<IconAlertCircle className="h-4.5 w-4.5 text-[var(--status-amber-fg)]" />
							What Is Not Covered — and Why
						</CardTitle>
						<CardDescription>
							Explicit scope boundaries so numbers are never overstated as “all of Belgian law.”
						</CardDescription>
					</CardHeader>
					<CardContent className="pt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
						{coverageGaps.map((g) => (
							<div key={g.title} className="rounded-lg border border-border bg-background p-3 text-xs space-y-1">
								<div className="font-semibold text-foreground">{g.title}</div>
								<p className="text-muted-foreground leading-relaxed">{g.reason}</p>
							</div>
						))}
					</CardContent>
				</Card>
			)}

			{/* Top Defect-Bearing Instruments Table */}
			<Card>
				<CardHeader className="border-b border-border/50 pb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
							Acts With Confirmed Headline Defects
						</span>
						<CardTitle className="text-xl font-semibold">
							Top {instruments.length} Defect-Bearing Instruments
						</CardTitle>
						<CardDescription>
							Click a region card above or search by NUMAC/title to inspect instruments with confirmed headline defects.
						</CardDescription>
					</div>
					<div className="relative w-full sm:w-64">
						<IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
						<input
							type="text"
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							placeholder="Filter by NUMAC or title..."
							className="h-8 w-full rounded-md border border-border bg-background pl-8 pr-3 text-xs focus:border-ring focus:outline-none"
						/>
					</div>
				</CardHeader>
				<CardContent className="p-0">
					<div className="max-h-[420px] overflow-auto">
						<table className="w-full text-left border-collapse">
							<thead className="sticky top-0 bg-card z-10">
								<tr className="border-b border-border bg-muted/40 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
									<th className="py-2.5 pl-5 pr-3">NUMAC &amp; Title</th>
									<th className="py-2.5 px-3">Region</th>
									<th className="py-2.5 px-3">Area</th>
									<th className="py-2.5 px-3 text-right">Defects</th>
									<th className="py-2.5 pl-3 pr-5 text-right">ELI</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border/50 text-xs">
								{filtered.slice(0, 120).map((r) => (
									<tr key={`${r.shortCode}-${r.normKey}`} className="hover:bg-muted/45">
										<td className="py-2 pl-5 pr-3">
											<div className="font-mono text-[11px] font-semibold text-foreground">{r.shortCode}</div>
											<div className="truncate max-w-[360px] text-[11px] text-muted-foreground">{r.title}</div>
										</td>
										<td className="py-2 px-3 text-[11px] text-muted-foreground whitespace-nowrap">
											{JURISDICTION_LABELS[r.jurisdiction] ?? r.jurisdiction}
										</td>
										<td className="py-2 px-3 text-[11px] text-muted-foreground whitespace-nowrap">
											{r.area ? (AREA_LABELS[r.area] ?? r.area) : "—"}
										</td>
										<td className="py-2 px-3 text-right font-mono tabular-nums">
											<StatusChip tone={r.faults >= 10 ? "red" : "amber"} dot={false}>
												{r.faults}
											</StatusChip>
										</td>
										<td className="py-2 pl-3 pr-5 text-right whitespace-nowrap">
											{r.sourceUrl ? (
												<a
													href={r.sourceUrl}
													target="_blank"
													rel="noreferrer"
													className="inline-flex items-center gap-0.5 text-[11px] text-primary hover:underline"
												>
													Open <IconArrowUpRight className="h-3 w-3" />
												</a>
											) : (
												"—"
											)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
