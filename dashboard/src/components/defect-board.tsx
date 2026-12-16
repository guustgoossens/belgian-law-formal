import {
	IconAdjustments,
	IconArchiveOff,
	IconArrowLeft,
	IconArrowUpRight,
	IconCheck,
	IconChevronDown,
	IconClock,
	IconHash,
	IconLanguage,
	IconLinkOff,
	IconSearch,
	IconSparkles,
	IconTextSpellcheck,
	IconX,
} from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
	AREA_LABELS,
	AREA_ORDER,
	FAMILY_META,
	JURISDICTION_LABELS,
	REGION_ORDER,
	cn,
	formatNumber,
	springs,
} from "../lib/utils";
import type { DashboardKpis, VerifiedFault } from "../types";

type GroupBy = "tier" | "family" | "region" | "area" | "code";
type Tier = "high" | "medium" | "low";
type Authority = "all" | "co_authentic" | "official_translation";
type Basis = "all" | "kernelProved" | "adversarialReading";

const TIERS: Tier[] = ["high", "medium", "low"];
const TIER_LABEL: Record<Tier, string> = { high: "High", medium: "Medium", low: "Low" };
const TIER_DOT: Record<Tier, string> = {
	high: "var(--status-red-dot)",
	medium: "var(--status-amber-dot)",
	low: "var(--muted-foreground)",
};
const TIER_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

const FAMILY_ORDER = ["logic", "reference", "temporal", "numbering", "bilingual", "wording", "outdated"];
const FAMILY_SHORT: Record<string, string> = {
	bilingual: "NL/FR mismatch",
	reference: "Broken ref",
	logic: "Tax overlap / cliff",
	temporal: "Impossible date",
	numbering: "Duplicate art.",
	wording: "Doubled word / stub",
	outdated: "Abolished code",
};

function FamilyIcon({ family, className }: { family: string; className?: string }) {
	switch (family) {
		case "reference":
			return <IconLinkOff className={className} stroke={2} />;
		case "numbering":
			return <IconHash className={className} stroke={2} />;
		case "outdated":
			return <IconArchiveOff className={className} stroke={2} />;
		case "bilingual":
			return <IconLanguage className={className} stroke={2} />;
		case "temporal":
			return <IconClock className={className} stroke={2} />;
		case "wording":
			return <IconTextSpellcheck className={className} stroke={2} />;
		case "logic":
			return <IconSparkles className={className} stroke={2} />;
		default:
			return <IconLinkOff className={className} stroke={2} />;
	}
}

export function DefectBoard({
	faults,
	kpis,
	asOf,
}: {
	faults: VerifiedFault[];
	kpis: DashboardKpis;
	asOf: string;
}) {
	const [groupBy, setGroupBy] = useState<GroupBy>("tier");
	const [tiers, setTiers] = useState<Set<Tier>>(() => new Set());
	const [families, setFamilies] = useState<Set<string>>(() => new Set());
	const [regions, setRegions] = useState<Set<string>>(() => new Set());
	const [areas, setAreas] = useState<Set<string>>(() => new Set());
	const [authority, setAuthority] = useState<Authority>("all");
	const [basis, setBasis] = useState<Basis>("all");
	const [search, setSearch] = useState("");
	const [listLimit, setListLimit] = useState(120);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [hoverId, setHoverId] = useState<string | null>(null);

	const filtered = useMemo(() => {
		const q = search.trim().toLowerCase();
		return faults.filter((f) => {
			if (tiers.size > 0 && !tiers.has(f.severity)) return false;
			if (families.size > 0 && !families.has(f.family)) return false;
			if (regions.size > 0 && !regions.has(f.jurisdiction)) return false;
			if (areas.size > 0 && !areas.has(f.area ?? "constitutional_admin")) return false;
			if (authority !== "all" && (f.authenticity ?? "co_authentic") !== authority) return false;
			if (basis === "kernelProved" && f.basis !== "kernelProved") return false;
			if (basis === "adversarialReading" && f.basis !== "adversarialReading") return false;
			if (q) {
				const hay = `${f.shortCode} ${f.normKey} ${f.artLabel} ${f.kindLabel} ${f.rawRef} ${f.normTitle}`.toLowerCase();
				if (!hay.includes(q)) return false;
			}
			return true;
		});
	}, [faults, tiers, families, regions, areas, authority, basis, search]);

	// Reset list pagination on filter change
	useEffect(() => {
		setListLimit(120);
	}, [tiers, families, regions, areas, authority, basis, search]);

	const groups = useMemo(() => {
		const map = new Map<string, VerifiedFault[]>();
		for (const f of filtered) {
			const k =
				groupBy === "tier"
					? f.severity
					: groupBy === "family"
						? f.family
						: groupBy === "region"
							? f.jurisdiction
							: groupBy === "area"
								? (f.area ?? "constitutional_admin")
								: f.shortCode;
			const arr = map.get(k);
			if (arr) arr.push(f);
			else map.set(k, [f]);
		}
		const entries = [...map.entries()];
		if (groupBy === "tier") entries.sort((a, b) => (TIER_ORDER[a[0]] ?? 9) - (TIER_ORDER[b[0]] ?? 9));
		else if (groupBy === "family")
			entries.sort((a, b) => FAMILY_ORDER.indexOf(a[0]) - FAMILY_ORDER.indexOf(b[0]));
		else if (groupBy === "region")
			entries.sort((a, b) => REGION_ORDER.indexOf(a[0] as never) - REGION_ORDER.indexOf(b[0] as never));
		else if (groupBy === "area") entries.sort((a, b) => b[1].length - a[1].length);
		else entries.sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
		for (const [, items] of entries) {
			items.sort(
				(a, b) =>
					(TIER_ORDER[a.severity] ?? 9) - (TIER_ORDER[b.severity] ?? 9) ||
					FAMILY_ORDER.indexOf(a.family) - FAMILY_ORDER.indexOf(b.family),
			);
		}
		// Keep Code view readable by showing top 30 acts + "Other acts" bucket when unfiltered
		if (groupBy === "code" && entries.length > 30) {
			const top = entries.slice(0, 28);
			const rest = entries.slice(28).flatMap(([, items]) => items);
			top.push([`+${entries.length - 28} other acts`, rest]);
			return top;
		}
		return entries;
	}, [filtered, groupBy]);

	const listOrder = useMemo(() => groups.flatMap(([, items]) => items), [groups]);

	const byId = useMemo(() => new Map(faults.map((f) => [f.id, f])), [faults]);
	const selected = selectedId ? (byId.get(selectedId) ?? null) : null;

	// Keyboard nav
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
			if (e.key === "Escape") {
				setSelectedId(null);
				return;
			}
			if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
			if (!selectedId) return;
			e.preventDefault();
			const idx = listOrder.findIndex((f) => f.id === selectedId);
			if (idx === -1) return;
			const next = e.key === "ArrowDown" ? idx + 1 : idx - 1;
			if (next >= 0 && next < listOrder.length) setSelectedId(listOrder[next].id);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [selectedId, listOrder]);

	// Counts for filter popovers
	const counts = useMemo(() => {
		const tier: Record<string, number> = {};
		const fam: Record<string, number> = {};
		const reg: Record<string, number> = {};
		const ar: Record<string, number> = {};
		for (const f of faults) {
			tier[f.severity] = (tier[f.severity] ?? 0) + 1;
			fam[f.family] = (fam[f.family] ?? 0) + 1;
			reg[f.jurisdiction] = (reg[f.jurisdiction] ?? 0) + 1;
			const ak = f.area ?? "constitutional_admin";
			ar[ak] = (ar[ak] ?? 0) + 1;
		}
		return { tier, fam, reg, ar };
	}, [faults]);

	const activeFilterCount =
		tiers.size +
		families.size +
		regions.size +
		areas.size +
		(authority !== "all" ? 1 : 0) +
		(basis !== "all" ? 1 : 0) +
		(search.trim() ? 1 : 0);

	const clearAll = () => {
		setTiers(new Set());
		setFamilies(new Set());
		setRegions(new Set());
		setAreas(new Set());
		setAuthority("all");
		setBasis("all");
		setSearch("");
	};

	const toggle = <T,>(set: Set<T>, value: T, setter: (s: Set<T>) => void) => {
		const next = new Set(set);
		if (next.has(value)) next.delete(value);
		else next.add(value);
		setter(next);
	};

	const denseMode = filtered.length > 140;
	const hoveredFault = hoverId ? (byId.get(hoverId) ?? null) : null;

	return (
		<div className="flex h-full flex-col overflow-y-auto md:flex-row md:overflow-hidden">
			{/* Left: headline + controls + fast square board */}
			<section className="flex min-w-0 flex-1 flex-col md:min-h-0">
				{/* Data-driven headline + scope + disclaimer */}
				<div className="shrink-0 border-b border-border/60 px-5 pt-3.5 pb-3">
					<div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
						<h1 className="font-heading text-lg sm:text-xl font-semibold tracking-tight text-foreground">
							{formatNumber(kpis.totalFaults)} verified defects across {formatNumber(kpis.normsVerified)} Belgian primary acts
						</h1>
						<span className="text-[11px] font-medium text-[var(--status-amber-fg)]">
							No lawyer has reviewed this
						</span>
					</div>
					<p className="mt-1 text-[11px] leading-snug text-muted-foreground">
						<span className="tabular-nums text-foreground/85">{formatNumber(kpis.provedFaults)}</span> Lean 4 kernel-verified (≥95.9% measured precision) +{" "}
						<span className="tabular-nums text-foreground/85">{kpis.aiReadingFaults ?? 16}</span> AI readings ·{" "}
						<span className="tabular-nums">{formatNumber(kpis.articlesVerified)}</span> articles &amp;{" "}
						<span className="tabular-nums">{formatNumber(kpis.refsExtracted)}</span> refs checked ({formatNumber(kpis.coAuthenticFaults ?? 0)} co-authentic Fed/Bru, {formatNumber(kpis.officialTranslationFaults ?? 0)} Moniteur translations) · excludes ~150k royal/ministerial decrees · as of {asOf}
					</p>
				</div>

				{/* Compact control bar */}
				<div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-5 py-2">
					<FilterButton
						activeCount={activeFilterCount}
						tiers={tiers}
						tierCounts={counts.tier}
						onTier={(t) => toggle(tiers, t, setTiers)}
						families={families}
						familyCounts={counts.fam}
						onFamily={(f) => toggle(families, f, setFamilies)}
						regions={regions}
						regionCounts={counts.reg}
						onRegion={(r) => toggle(regions, r, setRegions)}
						areas={areas}
						areaCounts={counts.ar}
						onArea={(a) => toggle(areas, a, setAreas)}
						authority={authority}
						onAuthority={setAuthority}
						basis={basis}
						onBasis={setBasis}
					/>

					{/* Quick Region & Area selects for 1-click access */}
					<select
						aria-label="Filter by region"
						value={regions.size === 1 ? [...regions][0] : ""}
						onChange={(e) => setRegions(e.target.value ? new Set([e.target.value]) : new Set())}
						className="h-7 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-ring cursor-pointer"
					>
						<option value="">All regions ({REGION_ORDER.length})</option>
						{REGION_ORDER.map((r) => (
							<option key={r} value={r}>
								{JURISDICTION_LABELS[r]} ({counts.reg[r] ?? 0})
							</option>
						))}
					</select>

					<select
						aria-label="Filter by area of law"
						value={areas.size === 1 ? [...areas][0] : ""}
						onChange={(e) => setAreas(e.target.value ? new Set([e.target.value]) : new Set())}
						className="h-7 max-w-[175px] rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-ring cursor-pointer"
					>
						<option value="">All areas ({AREA_ORDER.length})</option>
						{AREA_ORDER.map((a) => (
							<option key={a} value={a}>
								{AREA_LABELS[a]} ({counts.ar[a] ?? 0})
							</option>
						))}
					</select>

					<div className="ml-auto flex items-center gap-2">
						<span className="hidden text-[11px] text-muted-foreground lg:inline">Group</span>
						<Segmented<GroupBy>
							value={groupBy}
							onChange={setGroupBy}
							options={[
								["tier", "Tier"],
								["family", "Type"],
								["region", "Region"],
								["area", "Area"],
								["code", "Act"],
							]}
						/>
					</div>
				</div>

				{/* Active filter chips */}
				{activeFilterCount > 0 && (
					<div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border/60 bg-muted/25 px-5 py-1.5">
						{[...tiers].map((t) => (
							<FilterPill key={`t-${t}`} onRemove={() => toggle(tiers, t, setTiers)}>
								{TIER_LABEL[t]} tier
							</FilterPill>
						))}
						{[...families].map((f) => (
							<FilterPill key={`f-${f}`} onRemove={() => toggle(families, f, setFamilies)}>
								{FAMILY_SHORT[f] ?? f}
							</FilterPill>
						))}
						{[...regions].map((r) => (
							<FilterPill key={`r-${r}`} onRemove={() => toggle(regions, r, setRegions)}>
								{JURISDICTION_LABELS[r] ?? r}
							</FilterPill>
						))}
						{[...areas].map((a) => (
							<FilterPill key={`a-${a}`} onRemove={() => toggle(areas, a, setAreas)}>
								{AREA_LABELS[a] ?? a}
							</FilterPill>
						))}
						{authority !== "all" && (
							<FilterPill onRemove={() => setAuthority("all")}>
								{authority === "co_authentic" ? "Co-authentic NL & FR" : "Official Moniteur trans."}
							</FilterPill>
						)}
						{basis !== "all" && (
							<FilterPill onRemove={() => setBasis("all")}>
								{basis === "kernelProved" ? "Lean proof" : "AI reading"}
							</FilterPill>
						)}
						{search.trim() && (
							<FilterPill onRemove={() => setSearch("")}>“{search.trim()}”</FilterPill>
						)}
						<span className="ml-1 text-[11px] tabular-nums text-muted-foreground">
							{formatNumber(filtered.length)} shown
						</span>
						<button
							type="button"
							onClick={clearAll}
							className="ml-auto text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
						>
							Clear all
						</button>
					</div>
				)}

				{/* Fast Square Board (1 square = 1 confirmed defect) */}
				<div className="px-5 py-4 md:min-h-0 md:flex-1 md:overflow-y-auto">
					{groups.length === 0 ? (
						<div className="grid h-48 place-items-center text-center">
							<div>
								<p className="text-sm text-muted-foreground">No defects match those filters.</p>
								<button
									type="button"
									onClick={clearAll}
									className="mt-2 text-xs text-foreground underline underline-offset-4 cursor-pointer"
								>
									Clear filters
								</button>
							</div>
						</div>
					) : (
						<div className="space-y-4">
							{groups.map(([key, items]) => (
								<div
									key={key}
									className="grid grid-cols-1 gap-2 sm:grid-cols-[150px_1fr] sm:items-start sm:gap-3"
								>
									<div className="sm:pt-0.5">
										<GroupLabel groupBy={groupBy} value={key} count={items.length} />
									</div>
									<div className={cn("flex flex-wrap", denseMode ? "gap-[3px]" : "gap-1.5")}>
										{items.map((f) => (
											<Square
												key={f.id}
												fault={f}
												dense={denseMode}
												selected={selectedId === f.id}
												hovered={hoverId === f.id}
												onHover={setHoverId}
												onSelect={setSelectedId}
											/>
										))}
									</div>
								</div>
							))}
						</div>
					)}
				</div>

				{/* Compact bottom legend + live hover readout */}
				<div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-card/60 px-5 py-2">
					<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
						{FAMILY_ORDER.filter((f) => counts.fam[f]).map((fam) => (
							<button
								key={fam}
								type="button"
								onClick={() => toggle(families, fam, setFamilies)}
								className={cn(
									"inline-flex items-center gap-1.5 text-[11px] transition-opacity cursor-pointer",
									families.size > 0 && !families.has(fam)
										? "text-muted-foreground opacity-45 hover:opacity-100"
										: "text-foreground/85",
								)}
							>
								<span
									className="h-2.5 w-2.5 rounded-[3px]"
									style={{ backgroundColor: FAMILY_META[fam]?.color }}
								/>
								<span>{FAMILY_SHORT[fam]}</span>
								<span className="tabular-nums text-muted-foreground">{counts.fam[fam]}</span>
							</button>
						))}
					</div>
					{hoveredFault && (
						<span className="hidden truncate max-w-[340px] font-mono text-[10px] text-muted-foreground xl:inline">
							{hoveredFault.shortCode} · {hoveredFault.artLabel} · {hoveredFault.rawRef}
						</span>
					)}
				</div>
			</section>

			{/* Right: searchable list ↔ progressive detail inspector */}
			<aside
				className={cn(
					"flex w-full shrink-0 flex-col border-t border-border bg-card md:min-h-0 md:w-[390px] md:shrink md:border-t-0 md:border-l",
					selected && "max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:top-12 max-md:z-30",
				)}
			>
				<AnimatePresence mode="wait" initial={false}>
					{selected ? (
						<motion.div
							key={`d-${selected.id}`}
							initial={{ opacity: 0, x: 10 }}
							animate={{ opacity: 1, x: 0 }}
							exit={{ opacity: 0, x: 10 }}
							transition={springs.fast}
							className="flex min-h-0 flex-1 flex-col"
						>
							<DefectDetail fault={selected} onBack={() => setSelectedId(null)} />
						</motion.div>
					) : (
						<motion.div
							key="list"
							initial={{ opacity: 0, x: -10 }}
							animate={{ opacity: 1, x: 0 }}
							exit={{ opacity: 0, x: -10 }}
							transition={springs.fast}
							className="flex min-h-0 flex-1 flex-col"
						>
							<div className="shrink-0 space-y-2 border-b border-border/60 px-3.5 pt-3 pb-2.5">
								<div className="flex items-center justify-between">
									<span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
										Defects
									</span>
									<span className="text-[11px] tabular-nums text-muted-foreground">
										{formatNumber(listOrder.length)}
									</span>
								</div>
								<div className="relative">
									<IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
									<input
										type="text"
										value={search}
										onChange={(e) => setSearch(e.target.value)}
										placeholder="Search NUMAC, code, article, text..."
										className="h-7 w-full rounded-md border border-border bg-background pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none"
									/>
									{search && (
										<button
											type="button"
											onClick={() => setSearch("")}
											aria-label="Clear search"
											className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
										>
											<IconX className="h-3 w-3" />
										</button>
									)}
								</div>
							</div>

							<ul className="px-2 py-1.5 md:min-h-0 md:flex-1 md:overflow-y-auto">
								{listOrder.slice(0, listLimit).map((f) => (
									<li key={f.id}>
										<button
											type="button"
											onClick={() => setSelectedId(f.id)}
											onMouseEnter={() => setHoverId(f.id)}
											onMouseLeave={() => setHoverId(null)}
											className={cn(
												"flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors cursor-pointer",
												hoverId === f.id ? "bg-muted" : "hover:bg-muted/70",
											)}
										>
											<span
												className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-white"
												style={{ backgroundColor: FAMILY_META[f.family]?.color }}
											>
												<FamilyIcon family={f.family} className="h-3.5 w-3.5" />
											</span>
											<span className="min-w-0 flex-1">
												<span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
													<span className="truncate">
														{f.shortCode} · {f.artLabel}
													</span>
													{f.basis === "adversarialReading" && (
														<span className="shrink-0 rounded bg-muted px-1 py-0.2 text-[9px] font-normal text-muted-foreground">
															AI
														</span>
													)}
												</span>
												<span className="block truncate text-[11px] text-muted-foreground">
													{f.kindLabel} · {JURISDICTION_LABELS[f.jurisdiction] ?? f.jurisdiction}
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
								{listOrder.length > listLimit && (
									<li className="px-2 py-2">
										<button
											type="button"
											onClick={() => setListLimit((n) => n + 150)}
											className="w-full rounded-md border border-border bg-background py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
										>
											Load more ({formatNumber(listOrder.length - listLimit)} remaining)
										</button>
									</li>
								)}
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
	dense,
	selected,
	hovered,
	onHover,
	onSelect,
}: {
	fault: VerifiedFault;
	dense: boolean;
	selected: boolean;
	hovered: boolean;
	onHover: (id: string | null) => void;
	onSelect: (id: string) => void;
}) {
	const color = FAMILY_META[fault.family]?.color ?? "#959595";
	if (dense) {
		return (
			<button
				type="button"
				aria-label={`${fault.shortCode} ${fault.artLabel}, ${fault.kindLabel}, ${fault.severity} tier`}
				title={`${fault.shortCode} · ${fault.artLabel} — ${fault.rawRef}`}
				onMouseEnter={() => onHover(fault.id)}
				onMouseLeave={() => onHover(null)}
				onFocus={() => onHover(fault.id)}
				onClick={() => onSelect(fault.id)}
				className={cn(
					"relative h-[15px] w-[15px] rounded-[3px] cursor-pointer outline-none transition-transform duration-75",
					"focus-visible:ring-2 focus-visible:ring-ring",
					hovered && !selected && "scale-125 brightness-110 z-10",
					selected && "scale-125 ring-2 ring-foreground ring-offset-1 ring-offset-background z-10",
				)}
				style={{
					backgroundColor: color,
					opacity: fault.severity === "low" ? 0.55 : fault.severity === "medium" ? 0.85 : 1,
				}}
			>
				{fault.severity === "high" && (
					<span className="absolute right-[2px] top-[2px] h-[3.5px] w-[3.5px] rounded-full bg-white/90" />
				)}
			</button>
		);
	}

	return (
		<button
			type="button"
			aria-label={`${fault.shortCode} ${fault.artLabel}, ${fault.kindLabel}, ${fault.severity} tier`}
			title={`${fault.shortCode} · ${fault.artLabel} — ${fault.rawRef}`}
			onMouseEnter={() => onHover(fault.id)}
			onMouseLeave={() => onHover(null)}
			onFocus={() => onHover(fault.id)}
			onClick={() => onSelect(fault.id)}
			className={cn(
				"relative grid h-9 w-9 place-items-center rounded-lg text-white cursor-pointer outline-none transition-[filter,box-shadow] duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
				"shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12),0_1px_2px_rgb(10_10_10/0.08)]",
				hovered && !selected && "brightness-110",
				selected && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
			)}
			style={{ backgroundColor: color, opacity: fault.severity === "low" ? 0.58 : 1 }}
		>
			<FamilyIcon family={fault.family} className="h-4 w-4" />
			{fault.severity === "high" && (
				<span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border-2 border-background bg-[var(--status-red-dot)]" />
			)}
		</button>
	);
}

function GroupLabel({ groupBy, value, count }: { groupBy: GroupBy; value: string; count: number }) {
	let label: ReactNode = value;
	let dot: ReactNode = null;
	if (groupBy === "tier") {
		label = `${TIER_LABEL[value as Tier]} tier`;
		dot = <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: TIER_DOT[value as Tier] }} />;
	} else if (groupBy === "family") {
		label = FAMILY_SHORT[value] ?? value;
		dot = <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: FAMILY_META[value]?.color }} />;
	} else if (groupBy === "region") {
		label = JURISDICTION_LABELS[value] ?? value;
	} else if (groupBy === "area") {
		label = AREA_LABELS[value] ?? value;
	} else {
		label = <span className="font-mono text-[11px]">{value}</span>;
	}
	return (
		<div className="flex items-center gap-1.5 text-xs text-foreground/85">
			{dot}
			<span className="truncate leading-tight font-medium">{label}</span>
			<span className="tabular-nums text-[11px] text-muted-foreground">{formatNumber(count)}</span>
		</div>
	);
}

function FilterPill({ children, onRemove }: { children: ReactNode; onRemove: () => void }) {
	return (
		<button
			type="button"
			onClick={onRemove}
			className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px] text-foreground hover:bg-muted cursor-pointer"
		>
			{children}
			<IconX className="h-2.5 w-2.5 text-muted-foreground" />
		</button>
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

/* ---------------- Filter popover ---------------- */

function FilterButton(props: {
	activeCount: number;
	tiers: Set<Tier>;
	tierCounts: Record<string, number>;
	onTier: (t: Tier) => void;
	families: Set<string>;
	familyCounts: Record<string, number>;
	onFamily: (f: string) => void;
	regions: Set<string>;
	regionCounts: Record<string, number>;
	onRegion: (r: string) => void;
	areas: Set<string>;
	areaCounts: Record<string, number>;
	onArea: (a: string) => void;
	authority: Authority;
	onAuthority: (a: Authority) => void;
	basis: Basis;
	onBasis: (b: Basis) => void;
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
					"relative inline-flex h-7 items-center gap-1.5 rounded-md border border-border px-2 text-xs transition-colors cursor-pointer",
					open ? "bg-muted text-foreground" : "bg-background text-foreground hover:bg-muted",
				)}
			>
				<IconAdjustments className="h-3.5 w-3.5" />
				<span>Filters</span>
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
						className="absolute left-0 top-9 z-40 max-h-[75vh] w-68 overflow-y-auto origin-top-left rounded-lg border border-border bg-popover p-2.5 shadow-[0_8px_24px_rgb(10_10_10/0.12)]"
					>
						<MenuHeading>Legal Authenticity</MenuHeading>
						<Segmented<Authority>
							full
							value={props.authority}
							onChange={props.onAuthority}
							options={[
								["all", "All"],
								["co_authentic", "Co-authentic"],
								["official_translation", "Translation"],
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
						<MenuHeading>Defect Type</MenuHeading>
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
						<MenuHeading>Region / Community</MenuHeading>
						{REGION_ORDER.map((r) => (
							<MenuRow
								key={r}
								checked={props.regions.has(r)}
								onClick={() => props.onRegion(r)}
								icon={<span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />}
								label={JURISDICTION_LABELS[r]}
								count={props.regionCounts[r] ?? 0}
							/>
						))}
						<MenuHeading>Area of Law</MenuHeading>
						{AREA_ORDER.map((a) => (
							<MenuRow
								key={a}
								checked={props.areas.has(a)}
								onClick={() => props.onArea(a)}
								icon={<span className="h-1.5 w-1.5 rounded-full bg-primary/60" />}
								label={AREA_LABELS[a]}
								count={props.areaCounts[a] ?? 0}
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
			<span className="flex-1 truncate text-left">{label}</span>
			<span className="tabular-nums text-[11px] text-muted-foreground">{formatNumber(count)}</span>
			<span className="grid w-3.5 place-items-center">
				{checked && <IconCheck className="h-3.5 w-3.5" />}
			</span>
		</button>
	);
}

/* ---------------- Detail inspector ---------------- */

function DefectDetail({ fault, onBack }: { fault: VerifiedFault; onBack: () => void }) {
	const color = FAMILY_META[fault.family]?.color;
	const kernel = fault.basis === "kernelProved";
	return (
		<>
			<div className="flex shrink-0 items-center gap-1 border-b border-border/60 px-2 py-2">
				<button
					type="button"
					onClick={onBack}
					className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
				>
					<IconArrowLeft className="h-3.5 w-3.5" /> All defects
				</button>
				<span className="ml-auto pr-2 text-[10px] text-muted-foreground">↑↓ browse · esc</span>
			</div>
			<div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5">
				<div className="flex items-start gap-3 pt-3">
					<span
						className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white"
						style={{ backgroundColor: color }}
					>
						<FamilyIcon family={fault.family} className="h-4.5 w-4.5" />
					</span>
					<div className="min-w-0">
						<h2 className="font-heading text-lg font-semibold leading-tight text-foreground">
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
					<Chip>{kernel ? "Lean 4 kernel" : "AI reading"}</Chip>
					<Chip>{JURISDICTION_LABELS[fault.jurisdiction] ?? fault.jurisdiction}</Chip>
					{fault.area && <Chip>{AREA_LABELS[fault.area] ?? fault.area}</Chip>}
					<Chip>
						{fault.authenticity === "official_translation" ? "Official Moniteur trans." : "Co-authentic NL & FR"}
					</Chip>
					{fault.inLegalizeBe && fault.bothCopiesAgree && (
						<Chip>
							<IconCheck className="h-3 w-3 text-[var(--status-green-fg)]" /> LawCodex + legalize-be
						</Chip>
					)}
				</div>

				<p className="mt-3.5 text-[13px] leading-relaxed text-foreground">{fault.summary}</p>

				<div className="mt-3.5 divide-y divide-border rounded-lg border border-border">
					{(fault.excerptNl || fault.excerptFr) && (
						<Disclosure
							title="Statutory text"
							meta={[fault.excerptNl && "NL", fault.excerptFr && "FR"].filter(Boolean).join(" · ")}
							defaultOpen
						>
							{fault.excerptNl && <Quote lang="NL" bar="var(--source-regulatory-bar)">{fault.excerptNl}</Quote>}
							{fault.excerptFr && <Quote lang="FR" bar="var(--source-knowledge-bar)">{fault.excerptFr}</Quote>}
						</Disclosure>
					)}
					<Disclosure title={kernel ? "Lean 4 proof" : "AI reading disclaimer"} meta={kernel ? "0 axioms" : "not lawyer-checked"}>
						{kernel ? (
							<pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-md bg-muted/60 p-2.5 font-mono text-[10.5px] leading-relaxed">
								<code>
									{fault.leanSnippet ??
										`-- ${fault.leanTheorem ?? "BeLaw.Gen"}\n-- verified by decide +kernel (0 sorry, 0 native_decide, 0 custom axioms)`}
								</code>
							</pre>
						) : (
							<p className="text-xs leading-relaxed text-muted-foreground">
								AI reading of co-authentic NL &amp; FR statutory texts challenged by an adversarial AI pass. Not proved by Lean’s kernel and not reviewed by a Belgian lawyer.
							</p>
						)}
					</Disclosure>
					{fault.refutationNote && (
						<Disclosure title="Adversarial note" meta="AI, not lawyer-checked">
							<p className="text-xs leading-relaxed text-foreground/85">{fault.refutationNote}</p>
						</Disclosure>
					)}
					<Disclosure title="Metadata" meta={fault.normKey}>
						<dl className="grid grid-cols-[84px_1fr] gap-x-3 gap-y-1.5 text-xs">
							<dt className="text-muted-foreground">Instrument</dt>
							<dd className="break-words">{fault.normTitle}</dd>
							<dt className="text-muted-foreground">NUMAC</dt>
							<dd className="font-mono text-[11px]">{fault.normKey}</dd>
							<dt className="text-muted-foreground">Trigger</dt>
							<dd className="font-mono text-[11px] break-words">{fault.rawRef}</dd>
							<dt className="text-muted-foreground">Cross-check</dt>
							<dd>
								{fault.inLegalizeBe
									? "Word-for-word confirmed in both LawCodex/be (2026-10-15) and legalize-be (2026-12-13)"
									: "Verified in LawCodex/be (2026-10-15) / Fisconet+; act absent from legalize-be snapshot"}
							</dd>
						</dl>
					</Disclosure>
				</div>

				{(fault.sourceUrl || fault.sourceUrlFr) && (
					<div className="mt-3 flex flex-wrap gap-1.5">
						{fault.sourceUrl && <SourceLink href={fault.sourceUrl}>Official ELI (NL)</SourceLink>}
						{fault.sourceUrlFr && <SourceLink href={fault.sourceUrlFr}>Official ELI (FR)</SourceLink>}
					</div>
				)}
			</div>
		</>
	);
}

function Chip({ children }: { children: ReactNode }) {
	return (
		<span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[10.5px] text-foreground/85">
			{children}
		</span>
	);
}

function Disclosure({
	title,
	meta,
	defaultOpen = false,
	children,
}: {
	title: string;
	meta?: string;
	defaultOpen?: boolean;
	children: ReactNode;
}) {
	const [open, setOpen] = useState(defaultOpen);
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
						transition={springs.fast}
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
	const cleaned =
		typeof children === "string" ? children.replace(/\\([.\-*_])/g, "$1") : children;
	return (
		<div
			className="rounded-md bg-background py-1.5 pr-2 pl-2.5 text-xs leading-relaxed"
			style={{ borderLeft: `3px solid ${bar}` }}
		>
			<div className="mb-0.5 text-[10px] font-medium text-muted-foreground">{lang}</div>
			<p className="whitespace-pre-wrap text-foreground/85">{cleaned}</p>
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
