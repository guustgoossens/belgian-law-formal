import {
	IconBook2,
	IconCalculator,
	IconFileDiff,
	IconLayoutGrid,
	IconMoon,
	IconShieldCheck,
	IconSun,
} from "@tabler/icons-react";
import { motion } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import { BillLinter } from "./components/bill-linter";
import { DefectBoard } from "./components/defect-board";
import { JurisdictionCoverage } from "./components/jurisdiction-coverage";
import { MethodologyAudit } from "./components/methodology-audit";
import { TaxAccountingLab } from "./components/tax-accounting-lab";
import { Wordmark } from "./components/wordmark";
import rawData from "./data/dashboard-data.json";
import { cn, formatNumber, springs } from "./lib/utils";
import type { DashboardData } from "./types";

const data = rawData as unknown as DashboardData;

type View = "defects" | "lab" | "linter" | "corpus" | "audit";

const VIEWS: Array<{ id: View; label: string; icon: ReactNode }> = [
	{ id: "defects", label: "Defects", icon: <IconLayoutGrid className="h-3.5 w-3.5" /> },
	{ id: "lab", label: "Tax proofs", icon: <IconCalculator className="h-3.5 w-3.5" /> },
	{ id: "linter", label: "Bill linter", icon: <IconFileDiff className="h-3.5 w-3.5" /> },
	{ id: "corpus", label: "Corpus", icon: <IconBook2 className="h-3.5 w-3.5" /> },
	{ id: "audit", label: "Precision & Audit", icon: <IconShieldCheck className="h-3.5 w-3.5" /> },
];

function initialView(): View {
	const h = window.location.hash.replace("#", "") as View;
	return VIEWS.some((v) => v.id === h) ? h : "defects";
}

export function App() {
	const [view, setView] = useState<View>(initialView);
	const [dark, setDark] = useState(
		() => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false,
	);

	useEffect(() => {
		document.documentElement.classList.toggle("dark", dark);
	}, [dark]);

	useEffect(() => {
		history.replaceState(null, "", view === "defects" ? " " : `#${view}`);
	}, [view]);

	const asOfLabel = new Date(data.asOfDate).toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});

	return (
		<div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
			<header className="flex h-12 shrink-0 items-center gap-4 border-b border-border bg-card px-4">
				<div className="flex items-center gap-2.5">
					<Wordmark className="h-[15px] text-foreground" />
					<span className="text-border">/</span>
					<span className="hidden text-xs text-muted-foreground sm:inline">Belgian law in Lean 4</span>
				</div>

				<nav className="mx-auto flex items-center gap-0.5 overflow-x-auto">
					{VIEWS.map((v) => (
						<button
							key={v.id}
							type="button"
							onClick={() => setView(v.id)}
							className={cn(
								"relative flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs whitespace-nowrap transition-colors cursor-pointer",
								view === v.id ? "text-foreground font-medium" : "text-muted-foreground hover:text-foreground",
							)}
						>
							{view === v.id && (
								<motion.span
									layoutId="nav-pill"
									transition={springs.moderate}
									className="absolute inset-0 rounded-md bg-muted"
								/>
							)}
							<span className="relative flex items-center gap-1.5">
								{v.icon}
								<span className="hidden md:inline">{v.label}</span>
							</span>
						</button>
					))}
				</nav>

				<div className="flex items-center gap-2">
					<span className="hidden font-mono text-[10px] text-muted-foreground lg:inline">
						{formatNumber(data.kpis.normsVerified)} acts · Lean {data.leanToolchain?.replace(/^.*v/, "") || "4.36.0"}
					</span>
					<button
						type="button"
						onClick={() => setDark((d) => !d)}
						aria-label="Toggle theme"
						className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
					>
						{dark ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
					</button>
				</div>
			</header>

			<main className="min-h-0 flex-1">
				{view === "defects" ? (
					<DefectBoard faults={data.faults} kpis={data.kpis} asOf={asOfLabel} />
				) : (
					<div className="h-full overflow-y-auto">
						<div className="mx-auto max-w-6xl px-5 py-6">
							{view === "lab" && <TaxAccountingLab modules={data.formalModules} />}
							{view === "linter" && <BillLinter targets={data.billLinterTargets} />}
							{view === "corpus" && (
								<JurisdictionCoverage
									jurisdictions={data.jurisdictions}
									actTypes={data.actTypes}
									areas={data.areas}
									coverageGaps={data.coverageGaps}
									instruments={data.instruments}
									totalActs={data.kpis.normsVerified}
									totalArticles={data.kpis.articlesVerified}
								/>
							)}
							{view === "audit" && <MethodologyAudit data={data} />}
						</div>
					</div>
				)}
			</main>
		</div>
	);
}

export default App;
