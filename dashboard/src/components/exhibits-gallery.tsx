import { IconArrowUpRight, IconCode, IconLanguage, IconScale } from "@tabler/icons-react";
import { FAMILY_META, JURISDICTION_LABELS } from "../lib/utils";
import type { VerifiedFault } from "../types";
import { Card, CardContent, LawDbPill, StatusChip } from "./ui/primitives";

function severityTone(sev?: string): "red" | "amber" | "muted" {
	if (sev === "high") return "red";
	if (sev === "medium") return "amber";
	return "muted";
}

export function ExhibitsGallery({
	exhibits,
	onSelectFault,
}: {
	exhibits: VerifiedFault[];
	onSelectFault: (fault: VerifiedFault) => void;
}) {
	return (
		<div className="space-y-4">
			<div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
						Highest-Severity Confirmed Exhibits · Kernel-Proved &amp; Adversarially Refuted
					</span>
					<h2 className="font-heading text-3xl text-foreground tracking-tight">
						Strongest Statutory Defects Found in Belgian Law
					</h2>
				</div>
				<p className="text-xs text-muted-foreground max-w-md">
					Every exhibit survived adversarial refutation against live co-authentic NL &amp; FR statutory text. No human Belgian lawyer has reviewed these yet.
				</p>
			</div>

			<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
				{exhibits.slice(0, 12).map((ex) => {
					const meta = FAMILY_META[ex.family] ?? FAMILY_META.reference;
					const hasBothLangs = Boolean(ex.excerptNl && ex.excerptFr);
					return (
						<Card
							key={ex.id}
							className="group flex flex-col justify-between transition-colors hover:border-foreground/20"
						>
							<CardContent className="pt-4 pb-4 flex flex-col gap-3 flex-1">
								{/* Top badges row */}
								<div className="flex flex-wrap items-center justify-between gap-2">
									<div className="flex flex-wrap items-center gap-1.5">
										<span className="font-mono text-[10px] font-semibold text-muted-foreground">
											{ex.id}
										</span>
										<StatusChip tone={severityTone(ex.severity)}>
											{ex.severity.toUpperCase()}
										</StatusChip>
										<span
											className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
											style={{ backgroundColor: meta.chipBg, color: meta.chipFg }}
										>
											<span
												className="h-1.5 w-1.5 rounded-full"
												style={{ backgroundColor: meta.dot }}
											/>
											{ex.kindLabel}
										</span>
										{ex.inLawDb && <LawDbPill />}
									</div>
									<span className="text-[10px] text-muted-foreground">
										{JURISDICTION_LABELS[ex.jurisdiction] ?? ex.jurisdiction}
									</span>
								</div>

								{/* Title & summary */}
								<div>
									<h3 className="font-heading text-xl leading-snug text-foreground">
										{ex.shortCode} · {ex.artLabel}
									</h3>
									<p className="mt-1 text-xs leading-relaxed text-foreground/85">
										{ex.summary}
									</p>
								</div>

								{/* Official Statutory Excerpt(s) */}
								{hasBothLangs ? (
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
										<div
											className="rounded-md border border-border/60 bg-muted/30 p-2.5 text-[11px] leading-relaxed text-foreground/80"
											style={{ borderLeft: "2px solid var(--source-regulatory-bar)" }}
										>
											<div className="mb-1 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
												<IconLanguage className="h-3 w-3" /> NL (Co-authentic)
											</div>
											<p className="line-clamp-4">{ex.excerptNl}</p>
										</div>
										<div
											className="rounded-md border border-border/60 bg-muted/30 p-2.5 text-[11px] leading-relaxed text-foreground/80"
											style={{ borderLeft: "2px solid var(--source-knowledge-bar)" }}
										>
											<div className="mb-1 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
												<IconLanguage className="h-3 w-3" /> FR (Co-authentic)
											</div>
											<p className="line-clamp-4">{ex.excerptFr}</p>
										</div>
									</div>
								) : ex.excerptNl || ex.excerptFr ? (
									<div
										className="rounded-md border border-border/60 bg-muted/30 p-2.5 text-[11px] leading-relaxed text-foreground/80"
										style={{ borderLeft: "2px solid var(--source-regulatory-bar)" }}
									>
										<p className="line-clamp-3 font-serif italic">
											“{ex.excerptNl || ex.excerptFr}”
										</p>
									</div>
								) : null}

								{/* Footer actions */}
								<div className="mt-auto flex items-center justify-between gap-2 border-t border-border/50 pt-3">
									<div className="flex items-center gap-1.5 min-w-0">
										<IconCode className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
										<span className="truncate font-mono text-[10px] text-muted-foreground">
											{ex.basis === "adversarialReading" ? "Read + Adversarially Refuted" : ex.leanTheorem}
										</span>
									</div>
									<div className="flex items-center gap-2 shrink-0">
										{ex.sourceUrl && (
											<a
												href={ex.sourceUrl}
												target="_blank"
												rel="noreferrer"
												className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-foreground"
											>
												Source <IconArrowUpRight className="h-3 w-3" />
											</a>
										)}
										<button
											type="button"
											onClick={() => onSelectFault(ex)}
											className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
										>
											<IconScale className="h-3 w-3" /> Inspect
										</button>
									</div>
								</div>
							</CardContent>
						</Card>
					);
				})}
			</div>
		</div>
	);
}
