import { motion } from "motion/react";
import type * as React from "react";
import { cn, springs } from "../../lib/utils";

/** Exact Pacium LawDB Regulatory Seal (from src/components/icons/source-kind-icons.tsx). */
export function RegulatoryGlyph({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 10 10"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className}
			aria-hidden="true"
		>
			<path
				d="M10 5C10 5.46607 9.66473 5.81562 9.36875 6.12411C9.20045 6.3 9.02634 6.48125 8.96071 6.64063C8.9 6.78661 8.89643 7.02857 8.89286 7.26295C8.88616 7.69866 8.87902 8.19241 8.53571 8.53571C8.19241 8.87902 7.69866 8.88616 7.26295 8.89286C7.02857 8.89643 6.78661 8.9 6.64063 8.96071C6.48125 9.02634 6.3 9.20045 6.12411 9.36875C5.81562 9.66473 5.46607 10 5 10C4.53393 10 4.18438 9.66473 3.87589 9.36875C3.7 9.20045 3.51875 9.02634 3.35938 8.96071C3.21339 8.9 2.97143 8.89643 2.73705 8.89286C2.30134 8.88616 1.80759 8.87902 1.46429 8.53571C1.12098 8.19241 1.11384 7.69866 1.10714 7.26295C1.10357 7.02857 1.1 6.78661 1.03929 6.64063C0.973661 6.48125 0.799554 6.3 0.63125 6.12411C0.335268 5.81562 0 5.46607 0 5C0 4.53393 0.335268 4.18438 0.63125 3.87589C0.799554 3.7 0.973661 3.51875 1.03929 3.35938C1.1 3.21339 1.10357 2.97143 1.10714 2.73705C1.11384 2.30134 1.12098 1.80759 1.46429 1.46429C1.80759 1.12098 2.30134 1.11384 2.73705 1.10714C2.97143 1.10357 3.21339 1.1 3.35938 1.03929C3.51875 0.973661 3.7 0.799554 3.87589 0.63125C4.18438 0.335268 4.53393 0 5 0C5.46607 0 5.81562 0.335268 6.12411 0.63125C6.3 0.799554 6.48125 0.973661 6.64063 1.03929C6.78661 1.1 7.02857 1.10357 7.26295 1.10714C7.69866 1.11384 8.19241 1.12098 8.53571 1.46429C8.87902 1.80759 8.88616 2.30134 8.89286 2.73705C8.89643 2.97143 8.9 3.21339 8.96071 3.35938C9.02634 3.51875 9.20045 3.7 9.36875 3.87589C9.66473 4.18438 10 4.53393 10 5Z"
				fill="currentColor"
			/>
		</svg>
	);
}

export function Card({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			className={cn(
				"rounded-lg border border-border bg-card text-card-foreground",
				className,
			)}
			{...props}
		/>
	);
}

export function CardHeader({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			className={cn("flex flex-col gap-1 px-5 pt-4 pb-3", className)}
			{...props}
		/>
	);
}

export function CardTitle({
	className,
	...props
}: React.ComponentProps<"h3">) {
	return (
		<h3
			className={cn(
				"font-heading text-xl font-normal tracking-tight text-foreground",
				className,
			)}
			{...props}
		/>
	);
}

export function CardDescription({
	className,
	...props
}: React.ComponentProps<"p">) {
	return (
		<p
			className={cn("text-xs leading-relaxed text-muted-foreground", className)}
			{...props}
		/>
	);
}

export function CardContent({
	className,
	...props
}: React.ComponentProps<"div">) {
	return <div className={cn("px-5 pb-5", className)} {...props} />;
}

export function LawDbPill({ label = "Pacium lawdb" }: { label?: string }) {
	return (
		<span
			className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium"
			style={{
				backgroundColor: "var(--source-regulatory-tint)",
				borderColor: "var(--source-regulatory-tint-border)",
				color: "var(--status-info-fg)",
			}}
		>
			<span style={{ color: "var(--source-regulatory-glyph)" }}>
				<RegulatoryGlyph className="h-2.5 w-2.5" />
			</span>
			{label}
		</span>
	);
}

export function StatusChip({
	tone,
	children,
	dot = true,
	className,
}: {
	tone: "red" | "amber" | "info" | "green" | "teal" | "muted";
	children: React.ReactNode;
	dot?: boolean;
	className?: string;
}) {
	const styles: Record<string, React.CSSProperties> = {
		red: { backgroundColor: "var(--status-red-bg)", color: "var(--status-red-fg)" },
		amber: { backgroundColor: "var(--status-amber-bg)", color: "var(--status-amber-fg)" },
		info: { backgroundColor: "var(--status-info-bg)", color: "var(--status-info-fg)" },
		green: { backgroundColor: "var(--status-green-bg)", color: "var(--status-green-fg)" },
		teal: { backgroundColor: "var(--status-teal-bg)", color: "var(--status-teal-fg)" },
		muted: { backgroundColor: "var(--muted)", color: "var(--muted-foreground)" },
	};
	const dotColors: Record<string, string> = {
		red: "var(--status-red-dot)",
		amber: "var(--status-amber-dot)",
		info: "var(--status-info-dot)",
		green: "var(--status-green-dot)",
		teal: "var(--status-teal-fg)",
		muted: "var(--muted-foreground)",
	};
	return (
		<span
			style={styles[tone]}
			className={cn(
				"inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap",
				className,
			)}
		>
			{dot && (
				<span
					className="h-1.5 w-1.5 shrink-0 rounded-full"
					style={{ backgroundColor: dotColors[tone] }}
				/>
			)}
			{children}
		</span>
	);
}

export function AnimatedTabs<T extends string>({
	tabs,
	active,
	onChange,
	layoutId = "pacium-nav-indicator",
}: {
	tabs: Array<{ id: T; label: string; icon?: React.ReactNode; badge?: string | number }>;
	active: T;
	onChange: (id: T) => void;
	layoutId?: string;
}) {
	return (
		<div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-muted/70 p-1">
			{tabs.map((tab) => {
				const isActive = tab.id === active;
				return (
					<button
						key={tab.id}
						type="button"
						onClick={() => onChange(tab.id)}
						className={cn(
							"relative flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs transition-colors cursor-pointer",
							isActive
								? "text-foreground font-medium"
								: "text-muted-foreground hover:text-foreground",
						)}
					>
						{isActive && (
							<motion.span
								layoutId={layoutId}
								transition={springs.moderate}
								className="absolute inset-0 rounded-md border border-border bg-card shadow-[0_1px_2px_rgb(10_10_10/0.04)]"
							/>
						)}
						<span className="relative z-10 flex items-center gap-1.5">
							{tab.icon}
							<span>{tab.label}</span>
							{tab.badge !== undefined && (
								<span className="rounded-full bg-muted px-1.5 py-0.2 text-[10px] text-muted-foreground tabular-nums">
									{tab.badge}
								</span>
							)}
						</span>
					</button>
				);
			})}
		</div>
	);
}

export function LeanCodeBlock({ code, title }: { code: string; title?: string }) {
	return (
		<div className="overflow-hidden rounded-lg border border-border bg-muted/40">
			{title && (
				<div className="flex items-center justify-between border-b border-border/60 bg-muted/60 px-3 py-1.5 text-[10px] font-medium text-muted-foreground">
					<span className="font-mono">{title}</span>
					<StatusChip tone="green">Lean 4.36.0 · kernel-checked</StatusChip>
				</div>
			)}
			<pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-foreground">
				<code>{code}</code>
			</pre>
		</div>
	);
}
