import {
	IconArrowUpRight,
	IconChevronLeft,
	IconChevronRight,
	IconFilter,
	IconSearch,
	IconX,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { FAMILY_META, JURISDICTION_LABELS, cn } from "../lib/utils";
import type { VerifiedFault } from "../types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, LawDbPill, StatusChip } from "./ui/primitives";

const PAGE_SIZE = 25;

function severityTone(sev?: string): "red" | "amber" | "muted" {
	if (sev === "high") return "red";
	if (sev === "medium") return "amber";
	return "muted";
}

export function FaultExplorer({
	faults,
	onSelectFault,
}: {
	faults: VerifiedFault[];
	onSelectFault: (fault: VerifiedFault) => void;
}) {
	const [query, setQuery] = useState("");
	const [severity, setSeverity] = useState("all");
	const [family, setFamily] = useState("all");
	const [jurisdiction, setJurisdiction] = useState("all");
	const [scope, setScope] = useState<"all" | "lawdb" | "broad">("all");
	const [page, setPage] = useState(1);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		return faults.filter((f) => {
			if (severity !== "all" && f.severity !== severity) return false;
			if (family !== "all" && f.family !== family) return false;
			if (jurisdiction !== "all" && f.jurisdiction !== jurisdiction) return false;
			if (scope === "lawdb" && !f.inLawDb) return false;
			if (scope === "broad" && f.inLawDb) return false;
			if (!q) return true;
			return (
				f.id.toLowerCase().includes(q) ||
				f.shortCode.toLowerCase().includes(q) ||
				f.normTitle.toLowerCase().includes(q) ||
				f.artLabel.toLowerCase().includes(q) ||
				f.rawRef.toLowerCase().includes(q) ||
				f.summary.toLowerCase().includes(q) ||
				f.kindLabel.toLowerCase().includes(q)
			);
		});
	}, [faults, query, severity, family, jurisdiction, scope]);

	const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
	const safePage = Math.min(page, totalPages);
	const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

	const resetFilters = () => {
		setQuery("");
		setSeverity("all");
		setFamily("all");
		setJurisdiction("all");
		setScope("all");
		setPage(1);
	};

	const hasActiveFilters =
		query !== "" || severity !== "all" || family !== "all" || jurisdiction !== "all" || scope !== "all";

	return (
		<Card>
			<CardHeader className="border-b border-border/50 pb-4">
				<div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
							Adversarially Confirmed Statutory Defects · Database Copy Faults Separated
						</span>
						<CardTitle className="text-2xl">
							Searchable Belgian Fault Explorer
						</CardTitle>
						<CardDescription>
							All {faults.length} confirmed statutory defects across WBTW, WVV, KB/WVV, WER, WIB 92, VCF, and Vlaamse Codex after refuting parser false positives and separating LawDB copy faults.
						</CardDescription>
					</div>
					<div className="text-xs text-muted-foreground tabular-nums">
						Showing <span className="font-medium text-foreground">{filtered.length}</span> of {faults.length} confirmed faults
					</div>
				</div>

				{/* Filter toolbar */}
				<div className="mt-3 flex flex-wrap items-center gap-2">
					<div className="relative flex-1 min-w-[220px]">
						<IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
						<input
							type="text"
							value={query}
							onChange={(e) => {
								setQuery(e.target.value);
								setPage(1);
							}}
							placeholder="Search code (WBTW, WVV, KB-WVV, WER, WIB92, VCF), article, ref..."
							className="h-8 w-full rounded-md border border-border bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none"
						/>
					</div>

					<select
						value={severity}
						onChange={(e) => {
							setSeverity(e.target.value);
							setPage(1);
						}}
						className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus:border-ring focus:outline-none"
					>
						<option value="all">All severities</option>
						<option value="high">High severity</option>
						<option value="medium">Medium severity</option>
						<option value="low">Low severity</option>
					</select>

					<select
						value={family}
						onChange={(e) => {
							setFamily(e.target.value);
							setPage(1);
						}}
						className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus:border-ring focus:outline-none"
					>
						<option value="all">All families</option>
						{Object.entries(FAMILY_META).map(([k, v]) => (
							<option key={k} value={k}>
								{v.label}
							</option>
						))}
					</select>

					<select
						value={jurisdiction}
						onChange={(e) => {
							setJurisdiction(e.target.value);
							setPage(1);
						}}
						className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus:border-ring focus:outline-none"
					>
						<option value="all">All jurisdictions</option>
						{Object.entries(JURISDICTION_LABELS).map(([k, v]) => (
							<option key={k} value={k}>
								{v}
							</option>
						))}
					</select>

					<select
						value={scope}
						onChange={(e) => {
							setScope(e.target.value as "all" | "lawdb" | "broad");
							setPage(1);
						}}
						className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus:border-ring focus:outline-none"
					>
						<option value="all">All sources</option>
						<option value="lawdb">Pacium lawdb only</option>
						<option value="broad">Broad BE / Fisconet+ only</option>
					</select>

					{hasActiveFilters && (
						<button
							type="button"
							onClick={resetFilters}
							className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-muted/60 px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
						>
							<IconX className="h-3.5 w-3.5" /> Reset
						</button>
					)}
				</div>
			</CardHeader>

			<CardContent className="p-0">
				<div className="overflow-x-auto">
					<table className="w-full text-left border-collapse">
						<thead>
							<tr className="border-b border-border bg-muted/35 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
								<th className="py-2.5 pl-5 pr-3">ID &amp; Sev</th>
								<th className="py-2.5 px-3">Statute &amp; Article</th>
								<th className="py-2.5 px-3">Defect Type</th>
								<th className="py-2.5 px-3">Jurisdiction</th>
								<th className="py-2.5 px-3">Finding</th>
								<th className="py-2.5 pl-3 pr-5 text-right">Action</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border/50 text-xs">
							{pageItems.map((f) => {
								const meta = FAMILY_META[f.family] ?? FAMILY_META.reference;
								return (
									<tr
										key={f.id}
										onClick={() => onSelectFault(f)}
										className="transition-colors hover:bg-muted/50 cursor-pointer"
									>
										<td className="py-2.5 pl-5 pr-3 whitespace-nowrap">
											<div className="flex items-center gap-1.5">
												<span className="font-mono text-[11px] text-muted-foreground">{f.id}</span>
												<StatusChip tone={severityTone(f.severity)} dot={false}>
													{f.severity}
												</StatusChip>
											</div>
										</td>
										<td className="py-2.5 px-3">
											<div className="flex items-center gap-1.5 flex-wrap">
												<span className="font-medium text-foreground">{f.shortCode}</span>
												<span className="text-muted-foreground">{f.artLabel}</span>
												{f.inLawDb && <LawDbPill label="lawdb" />}
											</div>
											<div className="truncate max-w-[260px] text-[11px] text-muted-foreground">
												{f.normTitle}
											</div>
										</td>
										<td className="py-2.5 px-3 whitespace-nowrap">
											<span
												className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium"
												style={{ backgroundColor: meta.chipBg, color: meta.chipFg }}
											>
												<span
													className="h-1.5 w-1.5 rounded-full"
													style={{ backgroundColor: meta.dot }}
												/>
												{f.kindLabel}
											</span>
										</td>
										<td className="py-2.5 px-3 whitespace-nowrap text-[11px] text-muted-foreground">
											{JURISDICTION_LABELS[f.jurisdiction] ?? f.jurisdiction}
										</td>
										<td className="py-2.5 px-3 max-w-[340px]">
											<div className="truncate text-foreground/90 font-mono text-[11px]">
												{f.rawRef}
											</div>
											<div className="truncate text-[11px] text-muted-foreground">
												{f.summary}
											</div>
										</td>
										<td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
											<span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
												Inspect <IconArrowUpRight className="h-3 w-3" />
											</span>
										</td>
									</tr>
								);
							})}
							{pageItems.length === 0 && (
								<tr>
									<td colSpan={6} className="py-10 text-center text-xs text-muted-foreground">
										<IconFilter className="mx-auto mb-2 h-5 w-5 opacity-50" />
										No confirmed statutory faults match these filters.
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>

				{/* Pagination */}
				<div className="flex items-center justify-between border-t border-border/50 px-5 py-3 text-xs text-muted-foreground">
					<span className="tabular-nums">
						Page {safePage} of {totalPages}
					</span>
					<div className="flex items-center gap-1.5">
						<button
							type="button"
							disabled={safePage <= 1}
							onClick={() => setPage((p) => Math.max(1, p - 1))}
							className={cn(
								"inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2 text-xs",
								safePage <= 1 ? "opacity-40 cursor-not-allowed" : "hover:bg-muted cursor-pointer",
							)}
						>
							<IconChevronLeft className="h-3.5 w-3.5" /> Prev
						</button>
						<button
							type="button"
							disabled={safePage >= totalPages}
							onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
							className={cn(
								"inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2 text-xs",
								safePage >= totalPages ? "opacity-40 cursor-not-allowed" : "hover:bg-muted cursor-pointer",
							)}
						>
							Next <IconChevronRight className="h-3.5 w-3.5" />
						</button>
					</div>
				</div>
			</CardContent>
		</Card>
	);
}
