import { IconAlertOctagon, IconFileDiff, IconGitBranch } from "@tabler/icons-react";
import { useState } from "react";
import { JURISDICTION_LABELS, cn } from "../lib/utils";
import type { BillLinterTarget } from "../types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, LawDbPill, LeanCodeBlock, StatusChip } from "./ui/primitives";

export function BillLinter({ targets }: { targets: BillLinterTarget[] }) {
	const [selectedKey, setSelectedKey] = useState(targets[0]?.key ?? "");
	const [op, setOp] = useState<"repeal" | "renumber">("repeal");

	const selected = targets.find((t) => t.key === selectedKey) ?? targets[0];
	if (!selected) return null;

	const uniqueCodesAffected = new Set(selected.callers.map((c) => c.fromShortCode)).size;

	return (
		<div className="space-y-4">
			<div>
				<span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
					Pre-Enactment Impact Analysis · BeLaw.Logic.BillLinter
				</span>
				<h2 className="font-heading text-3xl text-foreground tracking-tight">
					Belgian Legislative Bill &amp; Amendment Linter
				</h2>
				<p className="mt-1 text-xs text-muted-foreground max-w-2xl">
					Inspired by Lexifina’s Congress Bill Linter and Pacium’s <code className="font-mono">lawdb</code> blast-radius engine: select any heavily-cited Belgian article below and simulate repealing or renumbering it before parliamentary vote to compute every inbound statutory citation that would break.
				</p>
			</div>

			<div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
				{/* Left: Top cited Belgian articles */}
				<Card className="lg:col-span-5">
					<CardHeader className="border-b border-border/50 pb-3">
						<CardTitle className="text-xl">Highest-Blast-Radius Belgian Articles</CardTitle>
						<CardDescription>Select a target provision to simulate an amendment</CardDescription>
					</CardHeader>
					<CardContent className="p-0 max-h-[460px] overflow-y-auto divide-y divide-border/50">
						{targets.slice(0, 20).map((t) => {
							const active = t.key === selected.key;
							return (
								<button
									key={t.key}
									type="button"
									onClick={() => setSelectedKey(t.key)}
									className={cn(
										"w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer",
										active ? "bg-muted" : "hover:bg-muted/50",
									)}
								>
									<div className="min-w-0">
										<div className="flex items-center gap-1.5 flex-wrap">
											<span className="text-xs font-semibold text-foreground">
												{t.shortCode} · {t.artLabel}
											</span>
											{t.inLawDb && <LawDbPill label="lawdb" />}
										</div>
										<div className="truncate text-[11px] text-muted-foreground">
											{t.normTitle}
										</div>
									</div>
									<StatusChip tone={t.inboundCount >= 20 ? "red" : "amber"} dot={false}>
										{t.inboundCount} refs
									</StatusChip>
								</button>
							);
						})}
					</CardContent>
				</Card>

				{/* Right: Live blast radius output */}
				<Card className="lg:col-span-7 flex flex-col">
					<CardHeader className="border-b border-border/50 pb-3">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<div>
								<CardTitle className="text-2xl">
									Simulated Amendment: {selected.shortCode} {selected.artLabel}
								</CardTitle>
								<CardDescription>{selected.normTitle}</CardDescription>
							</div>
							<div className="inline-flex rounded-md border border-border bg-muted/60 p-0.5 text-[11px]">
								<button
									type="button"
									onClick={() => setOp("repeal")}
									className={cn(
										"rounded px-2.5 py-1 cursor-pointer",
										op === "repeal" ? "bg-card font-medium text-foreground border border-border" : "text-muted-foreground",
									)}
								>
									Repeal Article
								</button>
								<button
									type="button"
									onClick={() => setOp("renumber")}
									className={cn(
										"rounded px-2.5 py-1 cursor-pointer",
										op === "renumber" ? "bg-card font-medium text-foreground border border-border" : "text-muted-foreground",
									)}
								>
									Renumber Article
								</button>
							</div>
						</div>
					</CardHeader>

					<CardContent className="pt-4 space-y-4 flex-1">
						{/* Blast Radius Alert */}
						<div
							className="rounded-lg border p-3.5 flex items-start gap-3"
							style={{
								backgroundColor: "var(--status-red-bg)",
								borderColor: "var(--status-red-dot)",
							}}
						>
							<IconAlertOctagon className="h-5 w-5 shrink-0 mt-0.5" style={{ color: "var(--status-red-fg)" }} />
							<div className="space-y-0.5">
								<div className="text-xs font-semibold" style={{ color: "var(--status-red-fg)" }}>
									LINT FAILED — {selected.inboundCount} live Belgian cross-references would immediately break
								</div>
								<p className="text-[11px] text-foreground/85">
									{op === "repeal" ? "Repealing" : "Renumbering"} <strong>{selected.shortCode} {selected.artLabel}</strong> without consequential amendments breaks {selected.inboundCount} verified inbound citations across {uniqueCodesAffected} Belgian legal instrument{uniqueCodesAffected === 1 ? "" : "s"}.
								</p>
							</div>
						</div>

						{selected.excerpt && (
							<div
								className="rounded-md border border-border/60 bg-muted/30 p-3 text-xs leading-relaxed text-foreground/85"
								style={{ borderLeft: "2px solid var(--source-regulatory-bar)" }}
							>
								<div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
									<IconFileDiff className="h-3.5 w-3.5" /> Target Provision Excerpt
								</div>
								<p className="line-clamp-3">{selected.excerpt}</p>
							</div>
						)}

						{/* Broken callers table */}
						<div>
							<div className="mb-2 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
								<span className="flex items-center gap-1.5">
									<IconGitBranch className="h-3.5 w-3.5" /> Affected Inbound Provisions (showing {selected.callers.length} of {selected.inboundCount})
								</span>
							</div>
							<div className="max-h-[210px] overflow-y-auto rounded-lg border border-border/70 divide-y divide-border/50 text-xs">
								{selected.callers.map((c, idx) => (
									<div key={`${c.fromShortCode}-${c.fromArtId}-${idx}`} className="flex items-center justify-between px-3 py-2 hover:bg-muted/40">
										<div className="flex items-center gap-2 min-w-0">
											<span className="font-medium text-foreground">{c.fromShortCode}</span>
											<span className="text-muted-foreground">{c.fromLabel}</span>
											<span className="text-[10px] text-muted-foreground">
												({JURISDICTION_LABELS[c.jurisdiction] ?? c.jurisdiction})
											</span>
										</div>
										<code className="font-mono text-[10px] text-status-red-fg shrink-0">
											breaks “{c.rawRef}”
										</code>
									</div>
								))}
							</div>
						</div>

						<LeanCodeBlock
							title="BeLaw/Logic/BillLinter.lean"
							code={`#eval blastRadiusCount allRefs (.${op === "repeal" ? "repealArticle" : "renumberArticle"} normCode artCode "${selected.shortCode}" "${selected.artId}"${op === "renumber" ? ' "art_new"' : ""})\n-- => ${selected.inboundCount} broken live cross-references detected pre-enactment`}
						/>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
