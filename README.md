# Belgian Law & Accounting in Lean 4 (`belgian-law-formal`)

Formal verification of Belgian federal, regional, EU, and accounting law in **core Lean 4.36.0** (zero Mathlib, zero `sorry`, zero `native_decide`, zero custom axioms), combining Pacium's live bitemporal `lawdb` corpus with co-authentic Dutch & French federal codes (Justel + Fisconet+ WBTW) and Vlaamse Codex decrees, backed by an adversarial refutation pass and a standalone Pacium-styled interactive dashboard.

> **Epistemic disclaimer:** Every statutory finding passed an automated/AI adversarial refutation pass against verbatim NL & FR statutory texts, and database-copy defects are strictly separated from enacted statutory defects. **No human Belgian lawyer has reviewed these findings yet** — have a Belgian tax/corporate lawyer check the high & medium items before citing externally.

## Verified Snapshot (16 December 2026)

| Metric | Count | Notes |
|---|---|---|
| Legal instruments verified | **202** | 158 wired to Pacium `lawdb` + 15 bilingual Justel codes + 44 Vlaamse Codex decrees + Fisconet+ WBTW |
| Unique statutory articles | **11,916** | **6,383** live co-authentic NL + FR pairs |
| Cross-references kernel-checked | **8,078** | Heap-coded `O(log n)` `HeapTree` lookups with paragraph-level (`§`) validation |
| **Confirmed statutory defects** | **53** | **13 high · 32 medium · 8 low** (after adversarial refutation) |
| **LawDB / copy hygiene findings** | **35** | 5 systemic `lawdb` findings + 30 per-article copy faults (strictly separated) |
| Refuted parser/reading candidates | **208 + ~52** | Filtered & logged transparently (`4,400` noise hits blocked upstream) |
| Belgian tax & accounting theorems | **57** | VenB, VVPRbis/Liquidatiereserve, PB + Art. 133, BTW + EU Dir, Regional VCF/WAL/BRU, WVV/MAR Double-Entry |
| Lean 4.36.0 build | **162 / 162 jobs** | `0 sorry` · `0 native_decide` · `0 custom axioms` |

## Highlighted Confirmed Defects (Sample)

- **WBTW Art. 73ter, § 1, 5° (`HIGH`, bilingual):** Accountant/tax-advisor professional ban cites criminal VAT fraud (`art. 73 en 73bis`) in NL, but `articles 71 et 73bis` in FR (omitting Art. 73).
- **WBTW Art. 40, § 2, 1°–2° (`HIGH`, bilingual):** NL and FR transpose the two qualifying conditions between goods (`1°`) and services (`2°`).
- **WVV Art. 3:82/6, § 1, 3° & § 4 (`HIGH`):** CSRD Act (2 Dec 2024) cites non-existent `art. 3:85/5` in both NL & FR (meant `3:82/5`), and § 4 cites `art. 3:35` (NL) vs `art. 3:55` (FR).
- **WVV Art. 1:11, al. 2 (`HIGH`, bilingual):** MTF delegation cites `art. 3, 10°` (MTF) in NL vs `art. 3, 7°` (regulated market) in FR.
- **KB-WVV Art. 3:192, § 4 (`HIGH`, noSuchPara):** Both NL and FR cite non-existent `art. 3:186, § 3` (`3:186` has no numbered paragraphs; meant `3:187, § 3`).
- **KB-WVV Art. 3:77, § 1, 1° (`HIGH`, reference):** NL cites non-existent WVV `13:57, 2°` (Book 13 ends at `13:10`; FR cites `12:57, 2°`).
- **Tax cliffs proved in Lean 4 (`HIGH`):** WIB 92 Art. 215 `€45,000 → €44,999` director-pay cliff (`+€5,000` instant VenB jump) and Brussels Art. 46bis `€600,000 → €600,001` abattement cliff (`+€25,000` instant registration duty jump).

## Repository Layout

```
lean/
  BeLaw/Kernel/       # Basic, HeapTree, Temporal (SnapshotLast), Refs (§-level), Bilingual, TextAudit, Competence
  BeLaw/Logic/        # Executable Rule/Law kernel, defect Schemes, Belgian BillLinter
  BeLaw/Tax/          # VenB, PB, BTW, Regional (VCF/WAL/BRU), CapitalAndEdgeCases (VVPRbis, Art. 133, WVV 1:24)
  BeLaw/Accounting/   # DoubleEntry (MAR/PCMN classes 1-7 induction proof, WVV 1:24-1:25, BV 5:142-5:143, depreciation)
  BeLaw/Gen/          # Sharded heap-tree corpus & decide +kernel verification modules
  BeLaw/Faults/       # Named individual exhibit theorems
tools/
  fetch_lawdb.py          # Read-only Convex lawdb exporter
  fetch_belgian_law.py    # Justel ELI (NL+FR) + Vlaamse Codex Open API fetcher
  fetch_wbtw_fisconet.py  # Fisconet+ Public REST bilingual WBTW (VAT Code) fetcher
  analyze_and_generate.py # Precision extractor, refutation integrator, Lean generator & JSON exporter
results/
  candidates.json           # Clean mechanical candidates sent to adversarial refutation
  refutation.json           # 1:1 adversarial verdict & rationale for all 270 candidates
  substantive_readings.json # 16 verbatim NL+FR verified WBTW / WVV / KB-WVV substantive findings
  dashboard-data.json       # Complete dashboard dataset
dashboard/
  # Standalone Vite + React 19 + Tailwind v4 Pacium-styled dashboard (Waffle Matrix, Explorer, Tax & Accounting Lab, Bill Linter, LawDB Hygiene)
```

## Reproduce & Run

```bash
# 1. Verify all 162 Lean 4.36.0 jobs (zero sorry / zero custom axioms)
cd lean && lake build

# 2. Static zero-sorry / zero-axiom audit
grep -rnE '\b(sorry|native_decide|axiom)\b' BeLaw/ BeLaw.lean

# 3. Launch the standalone Pacium-styled dashboard
cd ../dashboard && pnpm install && pnpm build && pnpm preview --port 4177
```
