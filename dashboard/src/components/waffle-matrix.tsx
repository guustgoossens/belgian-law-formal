import { useMemo, useState } from "react";
import { FAMILY_META, JURISDICTION_LABELS, cn } from "../lib/utils";
import type { VerifiedFault } from "../types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, LawDbPill, StatusChip } from "./ui/primitives";

const FAMILY_ORDER = [
	"reference",
	"numbering",
	"outdated",
	"bilingual",
	"temporal",
	"wording",
	"logic",
];

export function WaffleMatrix({
	faults,
	onSelectFault,
}: {
	faults: VerifiedFault[];
	onSelectFault: (fault: VerifiedFault) => void;
}) {
	const [scope, setScope] = useState<"all" | "lawdb" | "broad">("all");
	const [activeFamily, setActiveFamily] = useState<string | null>(null);
	const [hovered, setHovered] = useState<VerifiedFault | null>(null);

	const scopedFaults = useMemo(() => {
		const filtered = faults.filter((f) => {
			if (scope === "lawdb") return f.inLawDb;
			if (scope === "broad") return !f.inLawDb;
			return true;
		});
		return [...filtered].sort(
			(a, b) => FAMILY_ORDER.indexOf(a.family) - FAMILY_ORDER.indexOf(b.family),
		);
	}, [faults, scope]);

	const countsByFamily = useMemo(() => {
		const map: Record<string, number> = {};
		for (const f of scopedFaults) {
			map[f.family] = (map[f.family] ?? 0) + 1;
		}
		return map;
	}, [scopedFaults]);

	return (
		<Card>
			<CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border/50 pb-4">
				<div>
					<div className="flex items-center gap-2 mb-1">
						<span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
							Every Square = 1 Kernel-Verified Defect
						</span>
						<StatusChip tone="info">{scopedFaults.length} squares</StatusChip>
					</div>
					<CardTitle className="text-2xl">
						The Belgian Statutory Defect Matrix
					</CardTitle>
					<CardDescription>
						Hover any square to inspect the exact statute and Lean 4 finding. Click to open full NL/FR quotes and kernel proof.
					</CardDescription>
				</div>

				<div className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/60 p-0.5 self-start sm:self-auto">
					{(
						[
							["all", "All Belgian Law"],
							["lawdb", "Pacium lawdb"],
							["broad", "Broad Federal & Regional"],
						] as const
					).map(([id, label]) => (
						<button
							key={id}
							type="button"
							onClick={() => setScope(id)}
							className={cn(
								"rounded-md px-2.5 py-1 text-[11px] transition-colors cursor-pointer",
								scope === id
									? "bg-card text-foreground font-medium border border-border shadow-[0_1px_2px_rgb(10_10_10/0.04)]"
									: "text-muted-foreground hover:text-foreground",
							)}
						>
							{label}
						</button>
					))}
				</div>
			</CardHeader>

			<CardContent className="pt-4">
				{/* Legend / interactive family filter chips */}
				<div className="mb-4 flex flex-wrap items-center gap-2">
					<button
						type="button"
						onClick={() => setActiveFamily(null)}
						className={cn(
							"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors cursor-pointer",
							activeFamily === null
								? "border-foreground/25 bg-foreground text-background font-medium"
								: "border-border bg-card text-muted-foreground hover:text-foreground",
						)}
					>
						All families ({scopedFaults.length})
					</button>
					{FAMILY_ORDER.map((fam) => {
						const count = countsByFamily[fam] ?? 0;
						if (count === 0) return null;
						const meta = FAMILY_META[fam];
						const selected = activeFamily === fam;
						return (
							<button
								key={fam}
								type="button"
								onClick={() => setActiveFamily(selected ? null : fam)}
								className={cn(
									"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-all cursor-pointer",
									selected
										? "border-foreground/30 bg-muted font-medium text-foreground ring-1 ring-ring/40"
										: "border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground",
								)}
							>
								<span
									className="h-2 w-2 rounded-[2px]"
									style={{ backgroundColor: meta.color }}
								/>
								<span>{meta.label}</span>
								<span className="tabular-nums opacity-75">{count}</span>
							</button>
						);
					})}
				</div>

				{/* Waffle Grid */}
				<div className="rounded-lg border border-border/70 bg-background p-4">
					<div className="flex flex-wrap gap-2">
						{scopedFaults.map((f) => {
							const meta = FAMILY_META[f.family] ?? FAMILY_META.reference;
							const dimmed = activeFamily !== null && f.family !== activeFamily;
							return (
								<button
									key={f.id}
									type="button"
									aria-label={`${f.id}: ${f.shortCode} ${f.artLabel} (${f.severity})`}
									onMouseEnter={() => setHovered(f)}
									onFocus={() => setHovered(f)}
									onClick={() => onSelectFault(f)}
									className={cn(
										"relative h-7 w-7 sm:h-8 sm:w-8 rounded-md transition-transform duration-100 cursor-pointer hover:scale-115 hover:z-10 focus:outline-none focus:ring-2 focus:ring-ring flex items-center justify-center text-[9px] font-mono font-semibold text-white/95 shadow-[0_1px_2px_rgb(10_10_10/0.08)]",
										dimmed && "opacity-15",
										f.severity === "high" && "ring-2 ring-offset-1 ring-offset-background ring-foreground/45",
									)}
									style={{ backgroundColor: meta.color }}
								>
									{f.severity === "high" ? "H" : f.severity === "medium" ? "M" : "L"}
								</button>
							);
						})}
					</div>
				</div>

				{/* Live Hover Bar */}
				<div className="mt-3 flex min-h-[54px] items-center justify-between gap-4 rounded-lg border border-border/60 bg-muted/40 px-3.5 py-2.5">
					{hovered ? (
						<>
							<div className="min-w-0 flex-1">
								<div className="flex flex-wrap items-center gap-2 mb-0.5">
									<span className="font-mono text-[11px] font-medium text-foreground">
										{hovered.id}
									</span>
									<span className="text-xs font-medium text-foreground">
										{hovered.shortCode} · {hovered.artLabel}
									</span>
									<span className="text-[10px] text-muted-foreground">
										{JURISDICTION_LABELS[hovered.jurisdiction] ?? hovered.jurisdiction}
									</span>
									{hovered.inLawDb && <LawDbPill />}
								</div>
								<p className="truncate text-xs text-muted-foreground">
									{hovered.summary}
								</p>
							</div>
							<button
								type="button"
								onClick={() => onSelectFault(hovered)}
								className="shrink-0 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
							>
								Inspect proof →
							</button>
						</>
					) : (
						<p className="text-xs text-muted-foreground">
							Hover any of the {scopedFaults.length} kernel-proved squares above to preview the statute, citation, and Lean 4 theorem.
						</p>
					)}
				</div>
			</CardContent>
		</Card>
	);
}
