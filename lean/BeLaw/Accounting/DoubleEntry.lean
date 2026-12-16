import BeLaw.Kernel.Basic
import BeLaw.Kernel.Competence
import BeLaw.Logic.Kernel

namespace BeLaw.Accounting.DoubleEntry

/-!
  Belgian Accounting & Company Law Formal Kernel
  Primary statutory basis:
  - WER Boek III (Ondernemingsboekhouding) & MAR / PCMN (KB 21 okt. 2018)
  - KB/WVV 29 april 2019 (Art. 3:39–3:45 depreciation)
  - WVV Art. 1:24 & Art. 1:25 (2024 EU inflation-adjusted size criteria & consistency rule)
  - WVV Art. 5:142 (Netto-actieftest) & Art. 5:143 (Liquiditeitstest) for BV distributions
-/

/-! ### 1. MAR / PCMN Account Classes (Classes 1–7) -/

/-- Belgian Minimum General Chart of Accounts (MAR / PCMN) classes 1 through 7. -/
inductive AccountClass where
  | class1EquityLiab          -- Klasse 1: Eigen vermogen, voorzieningen en schulden > 1 jaar
  | class2FixedAssets         -- Klasse 2: Oprichtingskosten, vaste activa en vorderingen > 1 jaar
  | class3Inventory           -- Klasse 3: Voorraden en bestellingen in uitvoering
  | class4ReceivablesPayables -- Klasse 4: Vorderingen en schulden op ten hoogste 1 jaar
  | class5CashInvestments     -- Klasse 5: Geldbeleggingen en liquide middelen
  | class6Expenses            -- Klasse 6: Kosten
  | class7Revenue             -- Klasse 7: Opbrengsten
  deriving Repr, DecidableEq, BEq, Inhabited

def AccountClass.classNumber : AccountClass → Nat
  | .class1EquityLiab          => 1
  | .class2FixedAssets         => 2
  | .class3Inventory           => 3
  | .class4ReceivablesPayables => 4
  | .class5CashInvestments     => 5
  | .class6Expenses            => 6
  | .class7Revenue             => 7

def AccountClass.isBalanceSheet : AccountClass → Bool
  | .class6Expenses | .class7Revenue => false
  | _                                => true

def AccountClass.isIncomeStatement (c : AccountClass) : Bool :=
  !c.isBalanceSheet

/-! ### 2. Double-Entry Bookkeeping Invariant -/

/-- Single debit/credit posting line in EUR-cents against a MAR account. -/
structure Posting where
  accountCode  : Nat
  accountClass : AccountClass
  debitCents   : Int
  creditCents  : Int
  deriving Repr, DecidableEq, BEq, Inhabited

/-- A journal entry (*boekingsstuk*) comprising a list of MAR postings. -/
structure JournalEntry where
  entryId  : Nat
  label    : String
  postings : List Posting
  deriving Repr, DecidableEq, BEq, Inhabited

/-- General ledger (*grootboek*) accumulating all posted lines. -/
structure Ledger where
  postings : List Posting
  deriving Repr, DecidableEq, BEq, Inhabited

def sumDebits : List Posting → Int
  | []        => 0
  | p :: rest => p.debitCents + sumDebits rest

def sumCredits : List Posting → Int
  | []        => 0
  | p :: rest => p.creditCents + sumCredits rest

theorem sumDebits_append (a b : List Posting) :
    sumDebits (a ++ b) = sumDebits a + sumDebits b := by
  induction a with
  | nil => simp [sumDebits]
  | cons p rest ih =>
    simp [sumDebits, ih]
    omega

theorem sumCredits_append (a b : List Posting) :
    sumCredits (a ++ b) = sumCredits a + sumCredits b := by
  induction a with
  | nil => simp [sumCredits]
  | cons p rest ih =>
    simp [sumCredits, ih]
    omega

/-- A `JournalEntry` is balanced iff its total debits equal its total credits. -/
def JournalEntry.isBalanced (e : JournalEntry) : Prop :=
  sumDebits e.postings = sumCredits e.postings

def Ledger.empty : Ledger :=
  { postings := [] }

def Ledger.applyEntry (l : Ledger) (e : JournalEntry) : Ledger :=
  { postings := l.postings ++ e.postings }

def Ledger.applyEntries (l : Ledger) : List JournalEntry → Ledger
  | []        => l
  | e :: rest => (l.applyEntry e).applyEntries rest

/-- A `Ledger` is balanced iff total debits equal total credits (`Assets + Expenses = Equity + Liabilities + Revenue`). -/
def Ledger.isBalanced (l : Ledger) : Prop :=
  sumDebits l.postings = sumCredits l.postings

/-- Empty ledger is trivially balanced. -/
theorem ledger_empty_balanced : Ledger.empty.isBalanced := by
  rfl

/-- Applying a single balanced journal entry preserves ledger balance. -/
theorem ledger_applyEntry_preserves_balance (l : Ledger) (e : JournalEntry)
    (hl : l.isBalanced) (he : e.isBalanced) :
    (l.applyEntry e).isBalanced := by
  unfold Ledger.isBalanced Ledger.applyEntry JournalEntry.isBalanced at *
  rw [sumDebits_append, sumCredits_append, hl, he]

/-- Applying any sequence of balanced journal entries to a balanced ledger preserves balance. -/
theorem ledger_applyEntries_preserves_balance (l : Ledger) (entries : List JournalEntry)
    (hl : l.isBalanced) (hBal : ∀ e ∈ entries, e.isBalanced) :
    (l.applyEntries entries).isBalanced := by
  induction entries generalizing l with
  | nil => exact hl
  | cons e rest ih =>
    have he : e.isBalanced := hBal e (by simp)
    have hRest : ∀ e' ∈ rest, e'.isBalanced := fun e' hm => hBal e' (by simp [hm])
    exact ih (l.applyEntry e) (ledger_applyEntry_preserves_balance l e hl he) hRest

/--
  Fundamental Double-Entry Bookkeeping Theorem:
  Starting from an empty ledger and posting ANY list of balanced journal entries
  always produces a balanced general ledger.
-/
theorem ledger_invariant_preserved (entries : List JournalEntry)
    (hBal : ∀ e ∈ entries, e.isBalanced) :
    (Ledger.empty.applyEntries entries).isBalanced :=
  ledger_applyEntries_preserves_balance Ledger.empty entries ledger_empty_balanced hBal

/-! ### 3. KB/WVV Art. 3:39–3:45 Linear Depreciation Conservation -/

/-- Annual straight-line depreciation under KB/WVV Art. 3:39–3:45 (whole EUR/cents). -/
def linearAnnualDepreciation (acqCost residual usefulLifeYears : Nat) : Nat :=
  if usefulLifeYears = 0 then 0 else (acqCost - residual) / usefulLifeYears

/-- Cumulative linear depreciation after `elapsedYears` (capped at `usefulLifeYears`). -/
def cumulativeLinearDepreciation (acqCost residual usefulLifeYears elapsedYears : Nat) : Nat :=
  min elapsedYears usefulLifeYears * linearAnnualDepreciation acqCost residual usefulLifeYears

/--
  KB/WVV Art. 3:39–3:45 Depreciation Conservation Theorem:
  Cumulative linear depreciation over any number of years never exceeds `acqCost - residual`.
-/
theorem depreciation_conservation (acqCost residual usefulLifeYears elapsedYears : Nat) :
    cumulativeLinearDepreciation acqCost residual usefulLifeYears elapsedYears ≤ acqCost - residual := by
  unfold cumulativeLinearDepreciation linearAnnualDepreciation
  split
  · simp
  · have hMin : min elapsedYears usefulLifeYears ≤ usefulLifeYears := Nat.min_le_right _ _
    have hStep1 :
        min elapsedYears usefulLifeYears * ((acqCost - residual) / usefulLifeYears)
        ≤ usefulLifeYears * ((acqCost - residual) / usefulLifeYears) :=
      Nat.mul_le_mul_right _ hMin
    have hStep2 :
        usefulLifeYears * ((acqCost - residual) / usefulLifeYears) ≤ acqCost - residual :=
      Nat.mul_div_le (acqCost - residual) usefulLifeYears
    exact Nat.le_trans hStep1 hStep2

/-- Net book value after linear depreciation never drops below the residual value. -/
theorem net_book_value_ge_residual (acqCost residual usefulLifeYears elapsedYears : Nat)
    (hRes : residual ≤ acqCost) :
    acqCost - cumulativeLinearDepreciation acqCost residual usefulLifeYears elapsedYears ≥ residual := by
  have hCons := depreciation_conservation acqCost residual usefulLifeYears elapsedYears
  omega

/-! ### 4. WVV Size Criteria (Art. 1:24 & Art. 1:25 WVV, 2024 EU Thresholds) -/

/-- Statutory WVV company size categories (Art. 1:24–1:25 WVV). -/
inductive WvvCompanySize where
  | micro
  | small
  | large
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Annual financial size metrics for WVV Art. 1:24–1:25 classification. -/
structure CompanyMetrics where
  fte                  : Nat
  turnoverEur          : Nat
  balanceSheetEur      : Nat
  isSubsidiaryOrParent : Bool := false
  deriving Repr, DecidableEq, BEq, Inhabited

def boolToNat (b : Bool) : Nat := if b then 1 else 0

/-- Count of Art. 1:25 WVV micro thresholds exceeded (FTE > 10, turnover > €900k, balance > €450k). -/
def microExceededCount (m : CompanyMetrics) : Nat :=
  boolToNat (m.fte > 10)
  + boolToNat (m.turnoverEur > 900000)
  + boolToNat (m.balanceSheetEur > 450000)

/-- Count of Art. 1:24 WVV small thresholds exceeded (FTE > 50, turnover > €11.25M, balance > €6M). -/
def smallExceededCount (m : CompanyMetrics) : Nat :=
  boolToNat (m.fte > 50)
  + boolToNat (m.turnoverEur > 11250000)
  + boolToNat (m.balanceSheetEur > 6000000)

/-- Art. 1:25 WVV micro-company criteria (<= 1 threshold exceeded and not parent/subsidiary). -/
def meetsMicroCriteria (m : CompanyMetrics) : Bool :=
  !m.isSubsidiaryOrParent && microExceededCount m <= 1

/-- Art. 1:24 WVV small-company criteria (<= 1 threshold exceeded). -/
def meetsSmallCriteria (m : CompanyMetrics) : Bool :=
  smallExceededCount m <= 1

/-- Single-year WVV size classification (Micro / Small / Large). -/
def classifyWvvSize (m : CompanyMetrics) : WvvCompanySize :=
  if meetsMicroCriteria m then .micro
  else if meetsSmallCriteria m then .small
  else .large

def isMicroSize (m : CompanyMetrics) : Bool :=
  meetsMicroCriteria m

def isSmallOnlySize (m : CompanyMetrics) : Bool :=
  !meetsMicroCriteria m && meetsSmallCriteria m

def isLargeSize (m : CompanyMetrics) : Bool :=
  !meetsSmallCriteria m

/-- Every Art. 1:25 micro company automatically satisfies the Art. 1:24 small company thresholds. -/
theorem wvv_micro_implies_small_criteria (m : CompanyMetrics) :
    meetsMicroCriteria m = true → meetsSmallCriteria m = true := by
  unfold meetsMicroCriteria meetsSmallCriteria microExceededCount smallExceededCount boolToNat
  intro h
  simp only [Bool.and_eq_true, Bool.not_eq_true', decide_eq_true_eq] at h ⊢
  obtain ⟨_, hCount⟩ := h
  split at hCount <;> split at hCount <;> split at hCount <;>
    split <;> split <;> split <;> omega

/--
  WVV Size Partition Completeness & Disjointness:
  Every company falls into EXACTLY one of Micro, Small (non-micro), or Large,
  matching `classifyWvvSize`.
-/
theorem wvv_size_complete_and_disjoint (m : CompanyMetrics) :
    ((isMicroSize m = true ∧ isSmallOnlySize m = false ∧ isLargeSize m = false ∧ classifyWvvSize m = .micro)
    ∨ (isMicroSize m = false ∧ isSmallOnlySize m = true ∧ isLargeSize m = false ∧ classifyWvvSize m = .small)
    ∨ (isMicroSize m = false ∧ isSmallOnlySize m = false ∧ isLargeSize m = true ∧ classifyWvvSize m = .large)) := by
  have hImp := wvv_micro_implies_small_criteria m
  unfold isMicroSize isSmallOnlySize isLargeSize classifyWvvSize
  cases hM : meetsMicroCriteria m
  · cases hS : meetsSmallCriteria m
    · right; right; simp
    · right; left; simp
  · have hS : meetsSmallCriteria m = true := hImp hM
    left; simp [hS]

/--
  Art. 1:24 §2 WVV two-year consistency rule (*consistentiebeginsel*):
  A company's effective size category changes ONLY when the new classification holds for
  two consecutive financial years (`year1Raw == year2Raw`).
-/
def applyConsistencyRule (prevSize year1Raw year2Raw : WvvCompanySize) : WvvCompanySize :=
  if year1Raw == year2Raw then year1Raw else prevSize

/-- Under Art. 1:24 §2 WVV, a single-year threshold breach does not alter the company's size category. -/
theorem wvv_consistency_single_year_breach_preserves_size (prev breach : WvvCompanySize)
    (hDiff : breach ≠ prev) :
    applyConsistencyRule prev breach prev = prev
    ∧ applyConsistencyRule prev prev breach = prev := by
  cases prev <;> cases breach <;> first | exact absurd rfl hDiff | decide

/-! ### 5. WVV BV Profit Distribution Double Test (Art. 5:142 & Art. 5:143 WVV) -/

/-- Proposed profit distribution (*uitkering*) by a Belgian BV (all values in EUR-cents). -/
structure BvDistributionProposal where
  netAssetsCents                : Int -- Netto-actief before distribution
  unavailableEquityCents        : Int -- Onbeschikbaar eigen vermogen (Art. 5:142)
  proposedDividendCents         : Int -- Voorgestelde uitkering
  projectedLiquidAssets12mCents : Int -- Beschikbare liquide middelen / instroom (12 maanden)
  projectedDueDebts12mCents     : Int -- Opeisbare schulden (12 maanden, Art. 5:143)
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Art. 5:142 WVV Net Asset Test (*netto-actieftest*): post-distribution net assets >= unavailable equity. -/
def passesNetAssetTest (p : BvDistributionProposal) : Bool :=
  decide (p.proposedDividendCents ≥ 0
    ∧ p.netAssetsCents - p.proposedDividendCents ≥ p.unavailableEquityCents)

/-- Art. 5:143 WVV Liquidity Test (*liquiditeitstest*): company remains able to pay debts due over >= 12 months. -/
def passesLiquidityTest (p : BvDistributionProposal) : Bool :=
  decide (p.projectedLiquidAssets12mCents - p.proposedDividendCents ≥ p.projectedDueDebts12mCents)

/-- Combined WVV BV double distribution gate (both Art. 5:142 and Art. 5:143 must pass). -/
def canDistributeBV (p : BvDistributionProposal) : Bool :=
  passesNetAssetTest p && passesLiquidityTest p

def postDistributionNetAssets (p : BvDistributionProposal) : Int :=
  p.netAssetsCents - p.proposedDividendCents

def postDistributionLiquidityMargin (p : BvDistributionProposal) : Int :=
  p.projectedLiquidAssets12mCents - p.proposedDividendCents - p.projectedDueDebts12mCents

/--
  WVV Art. 5:142–5:143 Solvency & Liquidity Preservation Theorem:
  Any BV distribution authorized by `canDistributeBV` guarantees that:
  1. post-distribution net assets remain >= unavailable equity (Art. 5:142), and
  2. post-distribution 12-month liquidity margin remains >= 0 (Art. 5:143).
-/
theorem bv_distribution_preserves_unavailable_equity (p : BvDistributionProposal)
    (h : canDistributeBV p = true) :
    postDistributionNetAssets p ≥ p.unavailableEquityCents
    ∧ postDistributionLiquidityMargin p ≥ 0 := by
  unfold canDistributeBV passesNetAssetTest passesLiquidityTest
    postDistributionNetAssets postDistributionLiquidityMargin at *
  simp only [Bool.and_eq_true, decide_eq_true_eq] at h
  omega

/-- Company & accounting law (WVV, WER Boek III, KB/WVV) is federal/EU competence; CBN is advisory. -/
theorem accounting_competence_federal_eu_cbn :
    Competence.hasCompetence .beFed .companyLawAccounting = true
    ∧ Competence.hasCompetence .eu .companyLawAccounting = true
    ∧ Competence.hasCompetence .cbn .accountingAdvisory = true
    ∧ Competence.outranks .executive .accountingStd = true := by
  decide +kernel

end BeLaw.Accounting.DoubleEntry
