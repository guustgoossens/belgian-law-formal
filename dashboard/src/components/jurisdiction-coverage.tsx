import { IconArrowUpRight, IconDatabase, IconLanguage, IconSearch } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { JURISDICTION_LABELS, formatNumber } from "../lib/utils";
import type { InstrumentRow, JurisdictionStat } from "../types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, LawDbPill, StatusChip } from "./ui/primitives";

export function JurisdictionCoverage({
	jurisdictions,
	instruments,
}: {
	jurisdictions: JurisdictionStat[];
	instruments: InstrumentRow[];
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
			{/* Jurisdiction cards */}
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
								className={`h-full transition-colors ${active ? "border-foreground/30 ring-1 ring-ring/40" : "hover:border-foreground/20"}`}
							>
								<CardHeader className="pb-2">
									<div className="flex items-center justify-between gap-2">
										<StatusChip tone="info" dot={false}>{j.code}</StatusChip>
										{j.lawdbNorms > 0 && <LawDbPill label={`${j.lawdbNorms} in lawdb`} />}
									</div>
									<CardTitle className="text-xl mt-1">{j.name}</CardTitle>
									<CardDescription className="line-clamp-2">{j.desc}</CardDescription>
								</CardHeader>
								<CardContent className="pt-1">
									<div className="grid grid-cols-3 gap-2 border-t border-border/50 pt-3 text-xs">
										<div>
											<div className="text-[10px] text-muted-foreground">Instruments</div>
											<div className="font-mono font-semibold text-foreground">{formatNumber(j.norms)}</div>
										</div>
										<div>
											<div className="text-[10px] text-muted-foreground">Articles</div>
											<div className="font-mono font-semibold text-foreground">{formatNumber(j.articles)}</div>
										</div>
										<div>
											<div className="text-[10px] text-muted-foreground">Faults</div>
											<div className="font-mono font-semibold text-foreground">{formatNumber(j.faults)}</div>
										</div>
									</div>
								</CardContent>
							</Card>
						</button>
					);
				})}
			</div>

			{/* Complete Instruments Registry */}
			<Card>
				<CardHeader className="border-b border-border/50 pb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
							Corpus Inventory · Broad Belgian Law + Live Pacium LawDB
						</span>
						<CardTitle className="text-2xl">
							All {instruments.length} Formally Indexed Legal Instruments
						</CardTitle>
						<CardDescription>
							Click a jurisdiction card above or filter below to inspect articles, NL/FR parity coverage, and verified fault counts per code.
						</CardDescription>
					</div>
					<div className="relative w-full sm:w-64">
						<IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
						<input
							type="text"
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							placeholder="Filter instruments..."
							className="h-8 w-full rounded-md border border-border bg-background pl-8 pr-3 text-xs focus:border-ring focus:outline-none"
						/>
					</div>
				</CardHeader>
				<CardContent className="p-0">
					<div className="max-h-[480px] overflow-auto">
						<table className="w-full text-left border-collapse">
							<thead className="sticky top-0 bg-card z-10">
								<tr className="border-b border-border bg-muted/40 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
									<th className="py-2.5 pl-5 pr-3">Code &amp; Instrument</th>
									<th className="py-2.5 px-3">Jurisdiction</th>
									<th className="py-2.5 px-3 text-right">Articles</th>
									<th className="py-2.5 px-3 text-right">NL+FR</th>
									<th className="py-2.5 px-3 text-right">Refs</th>
									<th className="py-2.5 px-3 text-right">Faults</th>
									<th className="py-2.5 pl-3 pr-5 text-right">Portal</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border/50 text-xs">
								{filtered.slice(0, 120).map((r) => (
									<tr key={`${r.shortCode}-${r.normKey}`} className="hover:bg-muted/45">
										<td className="py-2.5 pl-5 pr-3">
											<div className="flex items-center gap-1.5 flex-wrap">
												<span className="font-semibold text-foreground">{r.shortCode}</span>
												{r.inLawDb && <LawDbPill label="lawdb" />}
												{r.origin === "justel" && (
													<span className="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-[9px] text-muted-foreground">
														<IconLanguage className="h-2.5 w-2.5" /> Justel
													</span>
												)}
												{r.origin === "vlaamseCodex" && (
													<span className="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-[9px] text-muted-foreground">
														<IconDatabase className="h-2.5 w-2.5" /> Vlaamse Codex
													</span>
												)}
											</div>
											<div className="truncate max-w-[360px] text-[11px] text-muted-foreground">
												{r.title}
											</div>
										</td>
										<td className="py-2.5 px-3 text-[11px] text-muted-foreground whitespace-nowrap">
											{JURISDICTION_LABELS[r.jurisdiction] ?? r.jurisdiction}
										</td>
										<td className="py-2.5 px-3 text-right font-mono tabular-nums">{formatNumber(r.articles)}</td>
										<td className="py-2.5 px-3 text-right font-mono tabular-nums text-muted-foreground">
											{r.bilingualArticles > 0 ? formatNumber(r.bilingualArticles) : "—"}
										</td>
										<td className="py-2.5 px-3 text-right font-mono tabular-nums text-muted-foreground">
											{r.refsChecked > 0 ? formatNumber(r.refsChecked) : "—"}
										</td>
										<td className="py-2.5 px-3 text-right font-mono tabular-nums">
											{r.faults > 0 ? (
												<StatusChip tone={r.faults >= 20 ? "red" : "amber"} dot={false}>
													{r.faults}
												</StatusChip>
											) : (
												<span className="text-muted-foreground">0</span>
											)}
										</td>
										<td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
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
