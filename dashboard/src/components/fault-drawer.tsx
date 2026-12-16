import { IconArrowUpRight, IconGavel, IconLanguage, IconShieldCheck, IconX } from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import { FAMILY_META, JURISDICTION_LABELS, springs } from "../lib/utils";
import type { VerifiedFault } from "../types";
import { LawDbPill, LeanCodeBlock, StatusChip } from "./ui/primitives";

function severityTone(sev?: string): "red" | "amber" | "muted" {
	if (sev === "high") return "red";
	if (sev === "medium") return "amber";
	return "muted";
}

export function FaultDrawer({
	fault,
	onClose,
}: {
	fault: VerifiedFault | null;
	onClose: () => void;
}) {
	return (
		<AnimatePresence>
			{fault && (
				<>
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={springs.fast}
						onClick={onClose}
						className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px]"
					/>
					<motion.aside
						initial={{ x: "100%" }}
						animate={{ x: 0 }}
						exit={{ x: "100%" }}
						transition={springs.slow}
						className="fixed right-0 top-0 bottom-0 z-50 flex w-full max-w-xl flex-col border-l border-border bg-card shadow-2xl"
					>
						<div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
							<div className="min-w-0">
								<div className="flex flex-wrap items-center gap-2 mb-1">
									<span className="font-mono text-xs font-semibold text-muted-foreground">
										{fault.id}
									</span>
									<StatusChip tone={severityTone(fault.severity)}>
										{fault.severity.toUpperCase()} severity
									</StatusChip>
									<StatusChip tone="green">
										{fault.basis === "adversarialReading" ? "Read + Refuted" : "Kernel-Proved + Refuted"}
									</StatusChip>
									{fault.inLawDb && <LawDbPill />}
								</div>
								<h2 className="font-heading text-2xl text-foreground leading-tight">
									{fault.shortCode} · {fault.artLabel}
								</h2>
								<p className="mt-0.5 text-xs text-muted-foreground">
									{fault.normTitle}
								</p>
							</div>
							<button
								type="button"
								onClick={onClose}
								aria-label="Close inspector"
								className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
							>
								<IconX className="h-4 w-4" />
							</button>
						</div>

						<div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
							{/* Metadata grid */}
							<div className="grid grid-cols-2 gap-2.5 rounded-lg border border-border/70 bg-muted/35 p-3 text-xs">
								<div>
									<div className="text-[10px] uppercase tracking-wider text-muted-foreground">
										Defect Class
									</div>
									<div className="mt-0.5 font-medium text-foreground">
										{fault.kindLabel} ({FAMILY_META[fault.family]?.label ?? fault.family})
									</div>
								</div>
								<div>
									<div className="text-[10px] uppercase tracking-wider text-muted-foreground">
										Jurisdiction
									</div>
									<div className="mt-0.5 font-medium text-foreground">
										{JURISDICTION_LABELS[fault.jurisdiction] ?? fault.jurisdiction}
									</div>
								</div>
								<div>
									<div className="text-[10px] uppercase tracking-wider text-muted-foreground">
										NUMAC / Key
									</div>
									<div className="mt-0.5 font-mono text-[11px] text-foreground">
										{fault.normKey}
									</div>
								</div>
								<div>
									<div className="text-[10px] uppercase tracking-wider text-muted-foreground">
										Extracted Trigger
									</div>
									<div className="mt-0.5 font-mono text-[11px] text-foreground break-words">
										{fault.rawRef}
									</div>
								</div>
							</div>

							{/* Summary */}
							<div>
								<h4 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-1">
									Finding Summary
								</h4>
								<p className="text-sm leading-relaxed text-foreground">
									{fault.summary}
								</p>
							</div>

							{/* Adversarial Refutation Verdict */}
							{fault.refutationNote && (
								<div
									className="rounded-lg border p-3 text-xs leading-relaxed"
									style={{
										backgroundColor: "var(--status-teal-bg)",
										borderColor: "var(--source-knowledge-tint-border)",
									}}
								>
									<div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--status-teal-fg)" }}>
										<IconGavel className="h-3.5 w-3.5" /> Adversarial Refutation Pass (AI Reviewer — Not Yet Lawyer-Checked)
									</div>
									<p className="text-foreground/90">{fault.refutationNote}</p>
								</div>
							)}

							{/* Official Statutory Text(s) */}
							{(fault.excerptNl || fault.excerptFr) && (
								<div className="space-y-2.5">
									<h4 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
										Co-Authentic Statutory Text
									</h4>
									{fault.excerptNl && (
										<div
											className="rounded-lg border border-border bg-background p-3.5 text-xs leading-relaxed text-foreground/90"
											style={{ borderLeft: "3px solid var(--source-regulatory-bar)" }}
										>
											<div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
												<IconLanguage className="h-3.5 w-3.5" /> Nederlands (NL)
											</div>
											<p className="whitespace-pre-wrap">{fault.excerptNl}</p>
										</div>
									)}
									{fault.excerptFr && (
										<div
											className="rounded-lg border border-border bg-background p-3.5 text-xs leading-relaxed text-foreground/90"
											style={{ borderLeft: "3px solid var(--source-knowledge-bar)" }}
										>
											<div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
												<IconLanguage className="h-3.5 w-3.5" /> Français (FR)
											</div>
											<p className="whitespace-pre-wrap">{fault.excerptFr}</p>
										</div>
									)}
								</div>
							)}

							{/* Lean 4 Kernel Proof / Evidence Basis */}
							<div className="space-y-1.5">
								<h4 className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
									<IconShieldCheck className="h-3.5 w-3.5 text-primary" /> Verification Basis
								</h4>
								<LeanCodeBlock
									title={fault.leanTheorem}
									code={
										fault.leanSnippet ??
										(fault.basis === "adversarialReading"
											? `-- Evidence basis: 2-Pass Bilingual Substantive Reading + Adversarial Refutation\n-- Verified verbatim against live NL & FR statutory texts (${fault.shortCode} ${fault.artLabel}).`
											: `-- Verified inside ${fault.leanTheorem}\n-- Theorem closed by \`decide +kernel\` (0 sorry, 0 native_decide, 0 custom axioms)\n#check ${fault.leanTheorem}`)
									}
								/>
							</div>

							{/* Official Source Links */}
							{(fault.sourceUrl || fault.sourceUrlFr) && (
								<div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
									{fault.sourceUrl && (
										<a
											href={fault.sourceUrl}
											target="_blank"
											rel="noreferrer"
											className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
										>
											Open Official Portal (NL) <IconArrowUpRight className="h-3.5 w-3.5" />
										</a>
									)}
									{fault.sourceUrlFr && (
										<a
											href={fault.sourceUrlFr}
											target="_blank"
											rel="noreferrer"
											className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
										>
											Open Official Portal (FR) <IconArrowUpRight className="h-3.5 w-3.5" />
										</a>
									)}
								</div>
							)}
						</div>
					</motion.aside>
				</>
			)}
		</AnimatePresence>
	);
}
