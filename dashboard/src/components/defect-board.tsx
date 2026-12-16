import {
	IconAdjustments,
	IconArchive,
	IconArrowLeft,
	IconArrowUpRight,
	IconCheck,
	IconChevronDown,
	IconHash,
	IconHourglass,
	IconLanguage,
	IconLinkOff,
	IconMathFunction,
	IconSearch,
	IconTypography,
	type TablerIcon,
} from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { FAMILY_META, JURISDICTION_LABELS, cn, springs } from "../lib/utils";
import type { VerifiedFault } from "../types";
import { RegulatoryGlyph } from "./ui/primitives";

type Tier = VerifiedFault["severity"];
type GroupBy = "tier" | "family" | "code";
type Source = "all" | "lawdb" | "other";
type Basis = "all" | "kernelProved" | "adversarialReading";

const TIERS: Tier[] = ["high", "medium", "low"];
const TIER_LABEL: Record<Tier, string> = { high: "High", medium: "Medium", low: "Low" };
const TIER_DOT: Record<Tier, string> = {
	high: "var(--status-red-dot)",
	medium: "var(--status-amber-dot)",
	low: "var(--ui-400)",
};

const FAMILY_ORDER = ["reference", "bilingual", "outdated", "numbering", "logic", "temporal", "wording"];
const FAMILY_ICON: Record<string, TablerIcon> = {
	reference: IconLinkOff,
	numbering: IconHash,
	outdated: IconArchive,
	bilingual: IconLanguage,
	temporal: IconHourglass,
	wording: IconTypography,
	logic: IconMathFunction,
};
const FAMILY_SHORT: Record<string, string> = {
	reference: "Broken reference",
	numbering: "Numbering",
	outdated: "Abolished code",
	bilingual: "NL/FR mismatch",
	temporal: "Sunset",
	wording: "Typo",
	logic: "Logic",
};

const FAMILY_PLAIN: Record<string, string> = {
	reference: "A law cites an article that does not exist.",
	bilingual: "The Dutch and French texts, both official, say different things.",
	outdated: "A law in force still cites an abolished code, such as the old Companies Code.",
	numbering: "The same article number appears twice in one code.",
	logic: "Lean found a case where the rule contradicts itself, or where earning €1 more costs over €1 in tax.",
	temporal: "A reference points to a provision that is set to expire.",
	wording: "A doubled word in the official text, such as \u201cde de\u201d.",
};

function FamilyIcon({ family, className }: { family: string; className?: string }) {
	const Icon = FAMILY_ICON[family] ?? IconLinkOff;
	return <Icon className={className} stroke={1.75} />;
}

function tierRank(t: Tier) {
	return TIERS.indexOf(t);
}

/* ------------------------------------------------------------------ */

export interface BoardStats {
	laws: number;
	articles: number;
	refs: number;
	rejected: number;
	asOf: string;
}

export function DefectBoard({ faults, stats }: { faults: VerifiedFault[]; stats: BoardStats }) {
	const [query, setQuery] = useState("");
	const [tiers, setTiers] = useState<Set<Tier>>(new Set());
	const [families, setFamilies] = useState<Set<string>>(new Set());
	const [source, setSource] = useState<Source>("all");
	const [basis, setBasis] = useState<Basis>("all");
	const [groupBy, setGroupBy] = useState<GroupBy>("tier");
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [hoverId, setHoverId] = useState<string | null>(null);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		return faults
			.filter((f) => tiers.size === 0 || tiers.has(f.severity))
			.filter((f) => families.size === 0 || families.has(f.family))
			.filter((f) => (source === "all" ? true : source === "lawdb" ? f.inLawDb : !f.inLawDb))
			.filter((f) => basis === "all" || f.basis === basis)
			.filter(
				(f) =>
					!q ||
					`${f.shortCode} ${f.artLabel} ${f.kindLabel} ${f.summary} ${f.normTitle}`
						.toLowerCase()
						.includes(q),
			)
			.sort(
				(a, b) =>
					tierRank(a.severity) - tierRank(b.severity) ||
					FAMILY_ORDER.indexOf(a.family) - FAMILY_ORDER.indexOf(b.family) ||
					a.shortCode.localeCompare(b.shortCode),
			);
	}, [faults, query, tiers, families, source, basis]);

	const groups = useMemo(() => {
		const keyOf = (f: VerifiedFault) =>
			groupBy === "tier" ? f.severity : groupBy === "family" ? f.family : f.shortCode;
		const map = new Map<string, VerifiedFault[]>();
		for (const f of filtered) {
			const k = keyOf(f);
			map.set(k, [...(map.get(k) ?? []), f]);
		}
		const keys = [...map.keys()];
		if (groupBy === "tier") keys.sort((a, b) => tierRank(a as Tier) - tierRank(b as Tier));
		else if (groupBy === "family")
			keys.sort((a, b) => FAMILY_ORDER.indexOf(a) - FAMILY_ORDER.indexOf(b));
		else keys.sort((a, b) => (map.get(b)?.length ?? 0) - (map.get(a)?.length ?? 0));
		return keys.map((k) => ({ key: k, items: map.get(k) ?? [] }));
	}, [filtered, groupBy]);

	const listOrder = useMemo(() => groups.flatMap((g) => g.items), [groups]);
	const selected = faults.find((f) => f.id === selectedId) ?? null;

	const tierCounts = useMemo(() => {
		const m: Record<string, number> = {};
		for (const f of faults) m[f.severity] = (m[f.severity] ?? 0) + 1;
		return m;
	}, [faults]);
	const familyCounts = useMemo(() => {
		const m: Record<string, number> = {};
		for (const f of faults) m[f.family] = (m[f.family] ?? 0) + 1;
		return m;
	}, [faults]);

	const activeFilters =
		(tiers.size > 0 ? 1 : 0) +
		(families.size > 0 ? 1 : 0) +
		(source !== "all" ? 1 : 0) +
		(basis !== "all" ? 1 : 0);

	const clearAll = () => {
		setTiers(new Set());
		setFamilies(new Set());
		setSource("all");
		setBasis("all");
		setQuery("");
	};

	// Keyboard: arrows walk the list, Escape closes.
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if ((e.target as HTMLElement)?.tagName === "INPUT") return;
			if (e.key === "Escape") setSelectedId(null);
			if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "j" || e.key === "k") {
				e.preventDefault();
				const i = listOrder.findIndex((f) => f.id === selectedId);
				const step = e.key === "ArrowDown" || e.key === "j" ? 1 : -1;
				const next = listOrder[Math.min(listOrder.length - 1, Math.max(0, i + step))];
				if (next) setSelectedId(next.id);
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [listOrder, selectedId]);

	const toggle = <T,>(set: Set<T>, value: T, apply: (s: Set<T>) => void) => {
		const next = new Set(set);
		if (next.has(value)) next.delete(value);
		else next.add(value);
		apply(next);
	};

	return (
		<div className="flex h-full min-h-0 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
			{/* Left: the board */}
			<section className="flex min-w-0 shrink-0 flex-col md:min-h-0 md:flex-1 md:shrink">
				{/* Action title + tier tally */}
				<div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-5 pt-5 pb-4">
					<div className="max-w-3xl">
						<h1 className="font-heading text-[28px] leading-[1.15] tracking-tight text-balance">
							Checking {stats.laws} Belgian tax and accounting laws found {faults.length} defects in the
							enacted text, {tierCounts.high ?? 0} of them high-impact
						</h1>
						<p className="mt-1.5 text-xs text-muted-foreground">
							{stats.articles.toLocaleString("en-US")} articles and{" "}
							{stats.refs.toLocaleString("en-US")} cross-references checked in Lean 4 ·{" "}
							{stats.rejected} false alarms rejected on review · federal, Flemish, Walloon, Brussels and EU
							· {stats.asOf}
							{filtered.length !== faults.length && (
								<span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-foreground">
									Showing {filtered.length} of {faults.length}
								</span>
							)}
						</p>
					</div>
					<div className="flex items-center gap-1">
						{TIERS.map((t) => (
							<button
								key={t}
								type="button"
								onClick={() => toggle(tiers, t, setTiers)}
								className={cn(
									"inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors cursor-pointer",
									tiers.has(t)
										? "bg-foreground text-background"
										: "text-muted-foreground hover:bg-muted hover:text-foreground",
								)}
							>
								<span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: TIER_DOT[t] }} />
								{TIER_LABEL[t]}
								<span className="tabular-nums opacity-70">{tierCounts[t] ?? 0}</span>
							</button>
						))}
					</div>
				</div>

				{/* Toolbar */}
				<div className="flex items-center gap-2 border-y border-border px-5 py-2">
					<div className="relative flex-1 max-w-64">
						<IconSearch className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
						<input
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							placeholder="Search code, article…"
							className="h-7 w-full rounded-md border border-border bg-background pl-7 pr-2 text-xs outline-none placeholder:text-muted-foreground focus:border-ring"
						/>
					</div>
					<FilterButton
						activeCount={activeFilters}
						tiers={tiers}
						tierCounts={tierCounts}
						onTier={(t) => toggle(tiers, t, setTiers)}
						families={families}
						familyCounts={familyCounts}
						onFamily={(f) => toggle(families, f, setFamilies)}
						source={source}
						onSource={setSource}
						basis={basis}
						onBasis={setBasis}
						onClear={clearAll}
					/>
					{activeFilters > 0 || query ? (
						<button
							type="button"
							onClick={clearAll}
							className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
						>
							Clear
						</button>
					) : null}
					<div className="ml-auto flex items-center gap-2">
						<span className="hidden text-[11px] text-muted-foreground sm:inline">Group</span>
						<Segmented<GroupBy>
							value={groupBy}
							onChange={setGroupBy}
							options={[
								["tier", "Tier"],
								["family", "Type"],
								["code", "Code"],
							]}
						/>
					</div>
				</div>

				{/* Grid */}
				<div className="flex flex-col px-5 py-4 md:min-h-0 md:flex-1 md:overflow-y-auto">
					{groups.length === 0 ? (
						<div className="grid h-full place-items-center text-xs text-muted-foreground">
							No defects match.{" "}
							<button type="button" onClick={clearAll} className="underline cursor-pointer">
								Clear filters
							</button>
						</div>
					) : (
						<div className="space-y-4">
							{groups.map((g) => (
								<div key={g.key} className="flex gap-4">
									<div className="w-20 shrink-0 pt-2 sm:w-32 xl:pt-3">
										<GroupLabel groupBy={groupBy} value={g.key} count={g.items.length} />
									</div>
									<motion.div layout className="flex flex-1 flex-wrap gap-1.5">
										{g.items.map((f) => (
											<Square
												key={f.id}
												fault={f}
												selected={f.id === selectedId}
												hovered={f.id === hoverId}
												onHover={setHoverId}
												onSelect={setSelectedId}
											/>
										))}
									</motion.div>
								</div>
							))}
						</div>
					)}

					{/* What each type means: fills the space on wide screens */}
					<div className="hidden pt-10 xl:block">
						<div className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
							What the squares mean
						</div>
						<div className="grid grid-cols-3 gap-2">
							{FAMILY_ORDER.filter((f) => familyCounts[f]).map((fam) => {
								const on = families.has(fam);
								const dim = families.size > 0 && !on;
								return (
									<button
										key={fam}
										type="button"
										onClick={() => toggle(families, fam, setFamilies)}
										className={cn(
											"flex items-start gap-3 rounded-lg border p-3 text-left transition-[opacity,background-color] cursor-pointer",
											on ? "border-foreground/30 bg-muted" : "border-border hover:bg-muted/60",
											dim && "opacity-45 hover:opacity-100",
										)}
									>
										<span
											className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white"
											style={{ backgroundColor: FAMILY_META[fam]?.color }}
										>
											<FamilyIcon family={fam} className="h-4 w-4" />
										</span>
										<span className="min-w-0">
											<span className="flex items-baseline gap-2 text-xs font-medium text-foreground">
												{FAMILY_SHORT[fam]}
												<span className="tabular-nums font-normal text-muted-foreground">
													{familyCounts[fam]}
												</span>
											</span>
											<span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
												{FAMILY_PLAIN[fam]}
											</span>
										</span>
									</button>
								);
							})}
						</div>
					</div>
				</div>

				{/* Legend (small screens; wide screens get the explainer above) */}
				<div className="flex flex-wrap xl:hidden items-center gap-x-3.5 gap-y-1 border-t border-border px-5 py-2.5">
					{FAMILY_ORDER.filter((f) => familyCounts[f]).map((fam) => (
						<button
							key={fam}
							type="button"
							onClick={() => toggle(families, fam, setFamilies)}
							className={cn(
								"inline-flex items-center gap-1.5 text-[11px] transition-opacity cursor-pointer",
								families.size > 0 && !families.has(fam)
									? "text-muted-foreground opacity-50 hover:opacity-100"
									: "text-foreground/80",
							)}
						>
							<span
								className="grid h-4 w-4 place-items-center rounded-[4px] text-white"
								style={{ backgroundColor: FAMILY_META[fam]?.color }}
							>
								<FamilyIcon family={fam} className="h-2.5 w-2.5" />
							</span>
							{FAMILY_SHORT[fam]}
						</button>
					))}
				</div>
			</section>

			{/* Right: list ↔ detail */}
			<aside
				className={cn(
					"flex w-full shrink-0 flex-col border-t border-border bg-card md:min-h-0 md:w-[380px] md:shrink md:border-t-0 md:border-l",
					selected && "max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:top-12 max-md:z-30",
				)}
			>
				<AnimatePresence mode="wait" initial={false}>
					{selected ? (
						<motion.div
							key={`d-${selected.id}`}
							initial={{ opacity: 0, x: 12 }}
							animate={{ opacity: 1, x: 0 }}
							exit={{ opacity: 0, x: 12 }}
							transition={springs.moderate}
							className="flex min-h-0 flex-1 flex-col"
						>
							<DefectDetail fault={selected} onBack={() => setSelectedId(null)} />
						</motion.div>
					) : (
						<motion.div
							key="list"
							initial={{ opacity: 0, x: -12 }}
							animate={{ opacity: 1, x: 0 }}
							exit={{ opacity: 0, x: -12 }}
							transition={springs.moderate}
							className="flex min-h-0 flex-1 flex-col"
						>
							<div className="flex items-center justify-between px-4 pt-4 pb-2">
								<span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
									Defects
								</span>
								<span className="text-[11px] tabular-nums text-muted-foreground">{listOrder.length}</span>
							</div>
							<ul className="px-2 pb-2 md:min-h-0 md:flex-1 md:overflow-y-auto">
								{listOrder.map((f) => (
									<li key={f.id}>
										<button
											type="button"
											onClick={() => setSelectedId(f.id)}
											onMouseEnter={() => setHoverId(f.id)}
											onMouseLeave={() => setHoverId(null)}
											className={cn(
												"flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors cursor-pointer",
												hoverId === f.id ? "bg-muted" : "hover:bg-muted",
											)}
										>
											<span
												className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-white"
												style={{ backgroundColor: FAMILY_META[f.family]?.color }}
											>
												<FamilyIcon family={f.family} className="h-3.5 w-3.5" />
											</span>
											<span className="min-w-0 flex-1">
												<span className="block truncate text-xs font-medium text-foreground">
													{f.shortCode} · {f.artLabel}
												</span>
												<span className="block truncate text-[11px] text-muted-foreground">
													{f.kindLabel}
												</span>
											</span>
											<span
												className="h-1.5 w-1.5 shrink-0 rounded-full"
												style={{ backgroundColor: TIER_DOT[f.severity] }}
												title={`${TIER_LABEL[f.severity]} tier`}
											/>
										</button>
									</li>
								))}
							</ul>
						</motion.div>
					)}
				</AnimatePresence>
			</aside>
		</div>
	);
}

/* ------------------------------------------------------------------ */

function Square({
	fault,
	selected,
	hovered,
	onHover,
	onSelect,
}: {
	fault: VerifiedFault;
	selected: boolean;
	hovered: boolean;
	onHover: (id: string | null) => void;
	onSelect: (id: string) => void;
}) {
	const color = FAMILY_META[fault.family]?.color ?? "#959595";
	return (
		<motion.button
			layout
			layoutId={`sq-${fault.id}`}
			transition={springs.moderate}
			type="button"
			aria-label={`${fault.shortCode} ${fault.artLabel}, ${fault.kindLabel}, ${fault.severity} tier`}
			title={`${fault.shortCode} · ${fault.artLabel}`}
			onMouseEnter={() => onHover(fault.id)}
			onMouseLeave={() => onHover(null)}
			onFocus={() => onHover(fault.id)}
			onClick={() => onSelect(fault.id)}
			className={cn(
				"relative grid h-9 w-9 xl:h-11 xl:w-11 place-items-center rounded-lg text-white cursor-pointer outline-none transition-[filter,box-shadow] duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
				"shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12),0_1px_2px_rgb(10_10_10/0.08)]",
				hovered && !selected && "brightness-110",
				selected && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
			)}
			style={{ backgroundColor: color, opacity: fault.severity === "low" ? 0.55 : 1 }}
		>
			<FamilyIcon family={fault.family} className="h-4 w-4 xl:h-5 xl:w-5" />
			{fault.severity === "high" && (
				<span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border-2 border-background bg-[var(--status-red-dot)]" />
			)}
		</motion.button>
	);
}

function GroupLabel({ groupBy, value, count }: { groupBy: GroupBy; value: string; count: number }) {
	let label: ReactNode = value;
	let dot: ReactNode = null;
	if (groupBy === "tier") {
		label = TIER_LABEL[value as Tier];
		dot = <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: TIER_DOT[value as Tier] }} />;
	} else if (groupBy === "family") {
		label = FAMILY_SHORT[value] ?? value;
		dot = (
			<span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: FAMILY_META[value]?.color }} />
		);
	} else {
		label = <span className="font-mono text-[11px]">{value}</span>;
	}
	return (
		<div className="flex items-center gap-1.5 text-xs text-foreground/80">
			{dot}
			<span className="leading-tight">{label}</span>
			<span className="tabular-nums text-muted-foreground">{count}</span>
		</div>
	);
}

function Segmented<T extends string>({
	value,
	onChange,
	options,
	full,
}: {
	value: T;
	onChange: (v: T) => void;
	options: Array<[T, string]>;
	full?: boolean;
}) {
	return (
		<div className={cn("flex gap-0.5 rounded-md bg-muted/70 p-0.5", full && "w-full")}>
			{options.map(([id, label]) => (
				<button
					key={id}
					type="button"
					onClick={() => onChange(id)}
					className={cn(
						"flex-1 rounded px-2 py-0.5 text-[11px] outline-none transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-1 focus-visible:ring-ring",
						value === id
							? "bg-background text-foreground shadow-sm"
							: "text-muted-foreground hover:text-foreground",
					)}
				>
					{label}
				</button>
			))}
		</div>
	);
}

/* ---------------- Filter popover (Pacium review-filter pattern) ---------------- */

function FilterButton(props: {
	activeCount: number;
	tiers: Set<Tier>;
	tierCounts: Record<string, number>;
	onTier: (t: Tier) => void;
	families: Set<string>;
	familyCounts: Record<string, number>;
	onFamily: (f: string) => void;
	source: Source;
	onSource: (s: Source) => void;
	basis: Basis;
	onBasis: (b: Basis) => void;
	onClear: () => void;
}) {
	const [open, setOpen] = useState(false);
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!open) return;
		const onDown = (e: MouseEvent) => {
			if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
		};
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
		document.addEventListener("mousedown", onDown);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("mousedown", onDown);
			document.removeEventListener("keydown", onKey);
		};
	}, [open]);

	return (
		<div ref={ref} className="relative">
			<button
				type="button"
				aria-label="Filter"
				onClick={() => setOpen((o) => !o)}
				className={cn(
					"relative inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs transition-colors cursor-pointer",
					open ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
				)}
			>
				<IconAdjustments className="h-4 w-4" />
				<span>Filter</span>
				{props.activeCount > 0 && (
					<span className="grid h-3.5 min-w-3.5 place-items-center rounded-full bg-foreground px-1 text-[9px] font-medium tabular-nums leading-none text-background">
						{props.activeCount}
					</span>
				)}
			</button>
			<AnimatePresence>
				{open && (
					<motion.div
						initial={{ opacity: 0, y: -4, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: -4, scale: 0.98 }}
						transition={springs.fast}
						className="absolute left-0 top-9 z-40 w-60 origin-top-left rounded-lg border border-border bg-popover p-2 shadow-[0_8px_24px_rgb(10_10_10/0.10)]"
					>
						<MenuHeading>Source</MenuHeading>
						<Segmented<Source>
							full
							value={props.source}
							onChange={props.onSource}
							options={[
								["all", "All"],
								["lawdb", "Pacium LawDB"],
								["other", "Other"],
							]}
						/>
						<MenuHeading>Evidence</MenuHeading>
						<Segmented<Basis>
							full
							value={props.basis}
							onChange={props.onBasis}
							options={[
								["all", "All"],
								["kernelProved", "Lean proof"],
								["adversarialReading", "AI reading"],
							]}
						/>
						<MenuHeading>Tier</MenuHeading>
						{TIERS.map((t) => (
							<MenuRow
								key={t}
								checked={props.tiers.has(t)}
								onClick={() => props.onTier(t)}
								icon={<span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: TIER_DOT[t] }} />}
								label={TIER_LABEL[t]}
								count={props.tierCounts[t] ?? 0}
							/>
						))}
						<MenuHeading>Type</MenuHeading>
						{FAMILY_ORDER.filter((f) => props.familyCounts[f]).map((f) => (
							<MenuRow
								key={f}
								checked={props.families.has(f)}
								onClick={() => props.onFamily(f)}
								icon={
									<span
										className="grid h-4 w-4 place-items-center rounded-[4px] text-white"
										style={{ backgroundColor: FAMILY_META[f]?.color }}
									>
										<FamilyIcon family={f} className="h-2.5 w-2.5" />
									</span>
								}
								label={FAMILY_SHORT[f]}
								count={props.familyCounts[f] ?? 0}
							/>
						))}
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

function MenuHeading({ children }: { children: ReactNode }) {
	return (
		<div className="px-1.5 pt-2.5 pb-1 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground first:pt-0.5">
			{children}
		</div>
	);
}

function MenuRow({
	checked,
	onClick,
	icon,
	label,
	count,
}: {
	checked: boolean;
	onClick: () => void;
	icon: ReactNode;
	label: string;
	count: number;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-xs text-foreground hover:bg-muted cursor-pointer"
		>
			<span className="grid w-4 place-items-center">{icon}</span>
			<span className="flex-1 text-left">{label}</span>
			<span className="tabular-nums text-[11px] text-muted-foreground">{count}</span>
			<span className="grid w-3.5 place-items-center">
				{checked && <IconCheck className="h-3.5 w-3.5" />}
			</span>
		</button>
	);
}

/* ---------------- Detail (progressive disclosure) ---------------- */

function DefectDetail({ fault, onBack }: { fault: VerifiedFault; onBack: () => void }) {
	const color = FAMILY_META[fault.family]?.color;
	const kernel = fault.basis === "kernelProved";
	return (
		<>
			<div className="flex items-center gap-1 px-2 pt-2">
				<button
					type="button"
					onClick={onBack}
					className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
				>
					<IconArrowLeft className="h-3.5 w-3.5" /> All defects
				</button>
				<span className="ml-auto pr-2 text-[10px] text-muted-foreground">↑↓ to browse · esc</span>
			</div>
			<div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
				<div className="flex items-start gap-3 pt-2">
					<span
						className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-white"
						style={{ backgroundColor: color }}
					>
						<FamilyIcon family={fault.family} className="h-5 w-5" />
					</span>
					<div className="min-w-0">
						<h2 className="font-heading text-2xl leading-tight">
							{fault.shortCode} · {fault.artLabel}
						</h2>
						<p className="text-xs text-muted-foreground">{fault.kindLabel}</p>
					</div>
				</div>

				<div className="mt-3 flex flex-wrap gap-1.5">
					<Chip>
						<span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: TIER_DOT[fault.severity] }} />
						{TIER_LABEL[fault.severity]} tier
					</Chip>
					<Chip>{kernel ? "Lean proof" : "AI reading"}</Chip>
					<Chip>{JURISDICTION_LABELS[fault.jurisdiction] ?? fault.jurisdiction}</Chip>
					{fault.inLawDb && (
						<Chip>
							<RegulatoryGlyph className="h-2.5 w-2.5 text-[var(--source-regulatory-glyph)]" /> Pacium LawDB
						</Chip>
					)}
				</div>

				<p className="mt-4 text-[13px] leading-relaxed text-foreground">{fault.summary}</p>

				<div className="mt-4 divide-y divide-border rounded-lg border border-border">
					{(fault.excerptNl || fault.excerptFr) && (
						<Disclosure title="Statutory text" meta={[fault.excerptNl && "NL", fault.excerptFr && "FR"].filter(Boolean).join(" · ")}>
							{fault.excerptNl && <Quote lang="NL" bar="var(--source-regulatory-bar)">{fault.excerptNl}</Quote>}
							{fault.excerptFr && <Quote lang="FR" bar="var(--source-knowledge-bar)">{fault.excerptFr}</Quote>}
						</Disclosure>
					)}
					<Disclosure title={kernel ? "Lean proof" : "How it was checked"} meta={kernel ? "kernel" : "reading"}>
						{kernel ? (
							<pre className="overflow-x-auto rounded-md bg-muted/60 p-2.5 font-mono text-[10.5px] leading-relaxed">
								<code>
									{fault.leanSnippet ??
										`-- ${fault.leanTheorem}\n-- closed by decide +kernel (0 sorry, 0 axioms)\n#check ${fault.leanTheorem}`}
								</code>
							</pre>
						) : (
							<p className="text-xs leading-relaxed text-muted-foreground">
								Lean can only prove that a reference fails as written. Whether the Dutch and French texts
								mean different things was judged by an AI reading of both texts, then challenged by a
								second pass. No lawyer has checked it yet.
							</p>
						)}
					</Disclosure>
					{fault.refutationNote && (
						<Disclosure title="Review note" meta="AI, not lawyer-checked">
							<p className="text-xs leading-relaxed text-foreground/85">{fault.refutationNote}</p>
						</Disclosure>
					)}
					<Disclosure title="Details" meta={fault.normKey}>
						<dl className="grid grid-cols-[88px_1fr] gap-x-3 gap-y-1.5 text-xs">
							<dt className="text-muted-foreground">Instrument</dt>
							<dd>{fault.normTitle}</dd>
							<dt className="text-muted-foreground">Key</dt>
							<dd className="font-mono text-[11px]">{fault.normKey}</dd>
							<dt className="text-muted-foreground">Trigger</dt>
							<dd className="font-mono text-[11px] break-words">{fault.rawRef}</dd>
						</dl>
					</Disclosure>
				</div>

				{(fault.sourceUrl || fault.sourceUrlFr) && (
					<div className="mt-3 flex gap-1.5">
						{fault.sourceUrl && <SourceLink href={fault.sourceUrl}>Source NL</SourceLink>}
						{fault.sourceUrlFr && <SourceLink href={fault.sourceUrlFr}>Source FR</SourceLink>}
					</div>
				)}
			</div>
		</>
	);
}

function Chip({ children }: { children: ReactNode }) {
	return (
		<span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-foreground/80">
			{children}
		</span>
	);
}

function Disclosure({ title, meta, children }: { title: string; meta?: string; children: ReactNode }) {
	const [open, setOpen] = useState(false);
	return (
		<div>
			<button
				type="button"
				onClick={() => setOpen((o) => !o)}
				className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium hover:bg-muted/50 cursor-pointer"
			>
				<span className="flex-1">{title}</span>
				{meta && <span className="truncate text-[11px] font-normal text-muted-foreground">{meta}</span>}
				<IconChevronDown
					className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform", open && "rotate-180")}
				/>
			</button>
			<AnimatePresence initial={false}>
				{open && (
					<motion.div
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: "auto", opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						transition={springs.moderate}
						className="overflow-hidden"
					>
						<div className="space-y-2 px-3 pb-3">{children}</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

function Quote({ lang, bar, children }: { lang: string; bar: string; children: ReactNode }) {
	return (
		<div className="rounded-md bg-background py-1.5 pr-2 pl-2.5 text-xs leading-relaxed" style={{ borderLeft: `3px solid ${bar}` }}>
			<div className="mb-0.5 text-[10px] font-medium text-muted-foreground">{lang}</div>
			<p className="whitespace-pre-wrap text-foreground/85">{children}</p>
		</div>
	);
}

function SourceLink({ href, children }: { href: string; children: ReactNode }) {
	return (
		<a
			href={href}
			target="_blank"
			rel="noreferrer"
			className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-foreground hover:bg-muted"
		>
			{children} <IconArrowUpRight className="h-3 w-3" />
		</a>
	);
}

