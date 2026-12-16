import BeLaw.Kernel.Basic
import BeLaw.Kernel.Competence
import BeLaw.Logic.Kernel
import BeLaw.Logic.Schemes

namespace BeLaw.Tax.VenB

open BeLaw.Logic
open BeLaw.Logic.Schemes

/-!
  Belgian Corporate Income Tax (Vennootschapsbelasting / Impôt des sociétés)
  Primary statutory basis: WIB 92 Art. 215, Art. 198, Art. 202–207, Art. 66.
  All rates are encoded in basis points (100 bps = 1%, 10000 bps = 100%) for exact
  integer verification in the Lean 4 kernel without floating-point error.
-/

/-- Corporate taxpayer profile for WIB 92 Art. 215 rate determination. -/
structure VenBCompany where
  taxableProfitEur         : Nat
  isKmoArt124WVV           : Bool
  directorRemunEur         : Nat
  isStarter4Yr             : Bool
  isFinancialCompany       : Bool
  sharesHeldByCompaniesPct : Nat
  dividendsEur             : Nat
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Art. 215 lid 1 WIB 92: standard 25% corporate income tax schedule. -/
def venbStandardBrackets : List TaxBracket :=
  [ { label := "WIB 92 Art. 215 lid 1 (25%)", lo := 0, hi := none, rateBps := 2500 } ]

/-- Art. 215 lid 2 WIB 92: reduced KMO schedule (20% on first €100,000; 25% above). -/
def venbKmoBrackets : List TaxBracket :=
  [ { label := "WIB 92 Art. 215 lid 2 schijf 1 (20%)", lo := 0, hi := some 100000, rateBps := 2000 }
  , { label := "WIB 92 Art. 215 lid 2 schijf 2 (25%)", lo := 100000, hi := none, rateBps := 2500 }
  ]

/-- Art. 215 lid 3 4° WIB 92 (AJ 2026 / 2025 income, historical): €45,000 minimum director pay. -/
def satisfiesDirectorRemunRule2025 (c : VenBCompany) : Bool :=
  c.isStarter4Yr || c.directorRemunEur >= 45000 || c.directorRemunEur >= c.taxableProfitEur

/--
  Art. 215 lid 3 4° WIB 92 (AJ 2027 / 2026 income, enacted by Act of 15 July 2026 `2026005724`,
  Art. 80 & Art. 88): base €25,000 indexed per Art. 178 § 3, lid 1, 2° rounded to nearest €1,000
  = €51,000 minimum director remuneration (or >= taxable profit, or 4-year starter).
-/
def satisfiesDirectorRemunRule (c : VenBCompany) : Bool :=
  c.isStarter4Yr || c.directorRemunEur >= 51000 || c.directorRemunEur >= c.taxableProfitEur

/-- Art. 215 lid 2–3 WIB 92: full statutory eligibility for the 20% reduced KMO corporate rate. -/
def qualifiesForKmoRate (c : VenBCompany) : Bool :=
  c.isKmoArt124WVV
  && !c.isFinancialCompany
  && c.sharesHeldByCompaniesPct < 50
  && satisfiesDirectorRemunRule c

/-- Standard 25% corporate tax scaled by 10,000 bps. -/
def venbStandardTaxScaled (profitEur : Nat) : Nat :=
  computeBracketTaxScaled venbStandardBrackets profitEur

/-- Reduced KMO corporate tax (20% up to €100,000, 25% above) scaled by 10,000 bps. -/
def venbKmoTaxScaled (profitEur : Nat) : Nat :=
  computeBracketTaxScaled venbKmoBrackets profitEur

/-- Effective VenB tax scaled by 10,000 bps given all Art. 215 conditions. -/
def venbTaxScaled (c : VenBCompany) : Nat :=
  if qualifiesForKmoRate c then
    venbKmoTaxScaled c.taxableProfitEur
  else
    venbStandardTaxScaled c.taxableProfitEur

/-- Whole-EUR VenB tax due under Art. 215 WIB 92. -/
def venbTaxEur (c : VenBCompany) : Nat :=
  venbTaxScaled c / 10000

/-- KMO bracket schedule `[0, 100000)` @ 20% and `[100000, ∞)` @ 25% is a clean partition and progressive. -/
theorem venb_kmo_partition_clean :
    isCleanPartition venbKmoBrackets = true ∧ isProgressive venbKmoBrackets = true := by
  decide +kernel

/-- Standard Art. 215 lid 1 schedule is also a clean partition and progressive. -/
theorem venb_standard_partition_clean :
    isCleanPartition venbStandardBrackets = true ∧ isProgressive venbStandardBrackets = true := by
  decide +kernel

/-- Closed-form identity for standard 25% corporate tax. -/
theorem venbStandardTaxScaled_eq (p : Nat) :
    venbStandardTaxScaled p = p * 2500 := by
  simp only [venbStandardTaxScaled, venbStandardBrackets, computeBracketTaxScaled, List.foldl]
  split <;> omega

/-- Piecewise closed-form identity for KMO corporate tax (20% up to €100k, 25% above). -/
theorem venbKmoTaxScaled_piecewise (p : Nat) :
    venbKmoTaxScaled p =
      if p ≤ 100000 then p * 2000
      else 100000 * 2000 + (p - 100000) * 2500 := by
  simp only [venbKmoTaxScaled, venbKmoBrackets, computeBracketTaxScaled, List.foldl]
  by_cases h100 : p ≤ 100000
  · simp [h100]
    omega
  · have h0 : ¬(p ≤ 0) := by omega
    simp [h100, h0]
    omega

/-- For every taxable profit `p`, KMO reduced tax never exceeds standard 25% tax. -/
theorem venb_kmo_never_exceeds_standard (p : Nat) :
    venbKmoTaxScaled p ≤ venbStandardTaxScaled p := by
  rw [venbKmoTaxScaled_piecewise, venbStandardTaxScaled_eq]
  split <;> omega

/-- For every taxable profit `p`, the Art. 215 lid 2 KMO rate saving is bounded by €5,000 (`5000 * 10000` scaled). -/
theorem venb_kmo_max_saving_5000 (p : Nat) :
    venbStandardTaxScaled p - venbKmoTaxScaled p ≤ 5000 * 10000 := by
  rw [venbKmoTaxScaled_piecewise, venbStandardTaxScaled_eq]
  split <;> omega

/-- Exact continuity at the €100,000 KMO bracket boundary: €20,000 tax and 25% marginal increment on €100,001. -/
theorem venb_kmo_continuity_100k :
    venbKmoTaxScaled 100000 = 20000 * 10000
    ∧ computeBracketTaxEur venbKmoBrackets 100000 = 20000
    ∧ venbKmoTaxScaled 100001 - venbKmoTaxScaled 100000 = 2500 := by
  decide +kernel

/-- KMO tax is monotone in taxable profit. -/
theorem venb_kmo_tax_monotone (p q : Nat) (h : p ≤ q) :
    venbKmoTaxScaled p ≤ venbKmoTaxScaled q := by
  rw [venbKmoTaxScaled_piecewise, venbKmoTaxScaled_piecewise]
  split <;> split <;> omega

/-! ### Constructive Proof of the Art. 215 lid 3 4° Director Remuneration Cliff (2026 Income / AJ 2027: €51,000) -/

/-- Witness company: eligible KMO with €100,000 taxable profit and €51,000 director remuneration (AJ 2027 threshold per Act of 15 July 2026 `2026005724`). -/
def kmoAt51000 : VenBCompany :=
  { taxableProfitEur         := 100000
  , isKmoArt124WVV           := true
  , directorRemunEur         := 51000
  , isStarter4Yr             := false
  , isFinancialCompany       := false
  , sharesHeldByCompaniesPct := 0
  , dividendsEur             := 0
  }

/-- Identical KMO with director remuneration €1 lower (€50,999). -/
def kmoAt50999 : VenBCompany :=
  { kmoAt51000 with directorRemunEur := 50999 }

/-- Tax as a function of remuneration shortfall below €51,000 (`0` -> €51,000; `1` -> €50,999). -/
def venbTaxByRemunShortfall (shortfallEur : Nat) : Nat :=
  venbTaxEur { kmoAt51000 with directorRemunEur := 51000 - shortfallEur }

/-- Formal `TaxCliffWitness` capturing the 500,000% Art. 215 lid 3 4° cliff (+€5,000 tax for -€1 salary at €51,000, AJ 2027). -/
def directorRemunCliffWitness : TaxCliffWitness :=
  { statute      := "WIB 92 Art. 215 lid 3 4° (Act 15 Jul 2026 `2026005724`, AJ 2027 minimum €51.000)"
  , beforeInput  := 51000
  , afterInput   := 50999
  , taxBefore    := venbTaxEur kmoAt51000
  , taxAfter     := venbTaxEur kmoAt50999
  , marginalJump := venbTaxEur kmoAt50999 - venbTaxEur kmoAt51000
  , isCliff      := hasCliff venbTaxByRemunShortfall 0 1 1
  }

/--
  Constructive kernel proof of the Belgian Art. 215 lid 3 4° director remuneration cliff (AJ 2027 / 2026 income):
  dropping director salary by €1 (from €51,000 to €50,999) causes corporate tax on €100,000
  profit to jump instantaneously from €20,000 to €25,000 (+€5,000 tax, 500,000% marginal cliff).
-/
theorem venb_director_remun_cliff_witness :
    qualifiesForKmoRate kmoAt51000 = true
    ∧ qualifiesForKmoRate kmoAt50999 = false
    ∧ venbTaxEur kmoAt51000 = 20000
    ∧ venbTaxEur kmoAt50999 = 25000
    ∧ directorRemunCliffWitness.marginalJump = 5000
    ∧ directorRemunCliffWitness.isCliff = true := by
  decide +kernel

/-- Historical AJ 2026 (€45,000) vs AJ 2027 (€51,000): a €45,000 salary qualified in 2025 but triggers the cliff in 2026. -/
theorem venb_45000_outdated_in_2026 :
    satisfiesDirectorRemunRule2025 { kmoAt51000 with directorRemunEur := 45000 } = true
    ∧ satisfiesDirectorRemunRule { kmoAt51000 with directorRemunEur := 45000 } = false
    ∧ venbTaxEur { kmoAt51000 with directorRemunEur := 45000 } = 25000 := by
  decide +kernel

/-- Four-year starter exemption (Art. 215 lid 3 4° in fine) eliminates the €51,000 cliff for starters. -/
theorem venb_starter_exempt_from_director_cliff :
    venbTaxEur { kmoAt50999 with isStarter4Yr := true } = 20000 := by
  decide +kernel

/-! ### DBI-aftrek (Art. 202–203 WIB 92) & Korfbepaling / Basket Rule (Art. 207 WIB 92) -/

/-- Dividend participation profile for WIB 92 Art. 202–204 DBI deduction. -/
structure DbiParticipation where
  ownershipPct        : Nat
  acquisitionValueEur : Nat
  holdingMonths       : Nat
  subjectToTaxArt203  : Bool
  dividendGrossEur    : Nat
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Art. 202 §2 & Art. 203 WIB 92: >=10% stake OR >=€2.5M acquisition value, >=1 year holding, subject-to-tax. -/
def qualifiesDbiArt202 (d : DbiParticipation) : Bool :=
  (d.ownershipPct >= 10 || d.acquisitionValueEur >= 2500000)
  && d.holdingMonths >= 12
  && d.subjectToTaxArt203

/-- Art. 204 WIB 92: 100% DBI deduction when Art. 202–203 conditions are satisfied. -/
def dbiDeductionEur (d : DbiParticipation) : Nat :=
  if qualifiesDbiArt202 d then d.dividendGrossEur else 0

/-- Art. 207 lid 5 WIB 92 basket ceiling: €1,000,000 + 70% of profit exceeding €1,000,000. -/
def basketMaxDeductionEur (profitBeforeBasketEur : Nat) : Nat :=
  if profitBeforeBasketEur <= 1000000 then
    profitBeforeBasketEur
  else
    1000000 + ((profitBeforeBasketEur - 1000000) * 70) / 100

/-- Actual basket deduction applied given available carried-forward deductions (`basketPoolEur`). -/
def basketAppliedDeductionEur (profitBeforeBasketEur basketPoolEur : Nat) : Nat :=
  min basketPoolEur (basketMaxDeductionEur profitBeforeBasketEur)

/-- Residual taxable base after Art. 207 lid 5 basket deductions. -/
def taxableBaseAfterBasketEur (profitBeforeBasketEur basketPoolEur : Nat) : Nat :=
  profitBeforeBasketEur - basketAppliedDeductionEur profitBeforeBasketEur basketPoolEur

/--
  Art. 207 lid 5 WIB 92 minimum taxable base invariant:
  for any profit above €1,000,000 and any size of carried-forward basket deductions,
  at least 30% of the excess over €1,000,000 remains taxable.
-/
theorem dbi_basket_leaves_min_base (profit pool : Nat) (h : profit ≥ 1000000) :
    taxableBaseAfterBasketEur profit pool * 100 ≥ (profit - 1000000) * 30
    ∧ taxableBaseAfterBasketEur profit pool ≥ ((profit - 1000000) * 30) / 100 := by
  simp only [taxableBaseAfterBasketEur, basketAppliedDeductionEur, basketMaxDeductionEur]
  split
  · omega
  · omega

/-! ### Company Car Disallowed Expenses / DNA Formula (Art. 66 WIB 92 + 2023–2028 Phase-Out) -/

/-- Vehicle fuel type determining the Art. 66 §1 WIB 92 coefficient. -/
inductive FuelType where
  | diesel    -- coeff 1.00
  | petrol    -- coeff 0.95
  | cngLowHp  -- coeff 0.90 (< 12 fiscal HP)
  | electric  -- zero emission
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Statutory Art. 66 §1 coefficient scaled by 100 (`100` = 1.00, `95` = 0.95, `90` = 0.90). -/
def fuelCoeffScaled100 : FuelType → Nat
  | .diesel   => 100
  | .petrol   => 95
  | .cngLowHp => 90
  | .electric => 0

/--
  Art. 66 §1 WIB 92 base deductibility in basis points:
  `120% - (0.5% × coeff × CO2)` clamped to `[50%, 100%]`, or fixed `40%` when `CO2 >= 200` g/km.
-/
def carBaseDeductibilityBps (fuel : FuelType) (co2GPerKm : Nat) : Nat :=
  if co2GPerKm >= 200 then
    4000
  else
    let penaltyBps := (fuelCoeffScaled100 fuel * co2GPerKm) / 2
    let rawBps := 12000 - penaltyBps
    if rawBps >= 10000 then 10000
    else if rawBps <= 5000 then 5000
    else rawBps

/--
  2023–2028 fossil-fuel phase-out ceiling (Wet 25 nov. 2021, vergroening mobiliteit):
  75% in 2025, 50% in 2026, 25% in 2027, 0% from 2028 onwards for non-zero-emission cars.
-/
def fossilPhaseOutCeilingBps (fuel : FuelType) (taxYear : Nat) : Nat :=
  match fuel with
  | .electric => 10000
  | _ =>
    if taxYear <= 2024 then 10000
    else if taxYear == 2025 then 7500
    else if taxYear == 2026 then 5000
    else if taxYear == 2027 then 2500
    else 0

/-- Effective company car deductibility in bps under Art. 66 WIB 92 + 2023–2028 phase-out. -/
def carEffectiveDeductibilityBps (fuel : FuelType) (co2GPerKm taxYear : Nat) : Nat :=
  min (carBaseDeductibilityBps fuel co2GPerKm) (fossilPhaseOutCeilingBps fuel taxYear)

/-- Disallowed expense fraction (Verworpen Uitgave / DNA) in bps: `100% - deductibility`. -/
def carDnaBps (fuel : FuelType) (co2GPerKm taxYear : Nat) : Nat :=
  10000 - carEffectiveDeductibilityBps fuel co2GPerKm taxYear

/-- Base Art. 66 WIB 92 deductibility always lies within `[40%, 100%]`. -/
theorem car_base_deductibility_bounds (fuel : FuelType) (co2 : Nat) :
    4000 ≤ carBaseDeductibilityBps fuel co2 ∧ carBaseDeductibilityBps fuel co2 ≤ 10000 := by
  unfold carBaseDeductibilityBps
  split
  · omega
  · dsimp only
    split
    · omega
    · split <;> omega

/-- High-emission vehicles (`CO2 >= 200` g/km) are capped at 40% base deductibility. -/
theorem car_co2_200_fixed_40pct (fuel : FuelType) (co2 : Nat) (h : co2 ≥ 200) :
    carBaseDeductibilityBps fuel co2 = 4000 := by
  unfold carBaseDeductibilityBps
  simp [h]

/-- Effective company car deductibility never exceeds 100% (`10000` bps) and sums with DNA to 100%. -/
theorem car_effective_deductibility_and_dna_sum (fuel : FuelType) (co2 year : Nat) :
    carEffectiveDeductibilityBps fuel co2 year ≤ 10000
    ∧ carEffectiveDeductibilityBps fuel co2 year + carDnaBps fuel co2 year = 10000 := by
  have hBase := (car_base_deductibility_bounds fuel co2).2
  unfold carDnaBps
  unfold carEffectiveDeductibilityBps
  omega

/-- From 2028 onwards, fossil-fuel cars under the transitional regime have 0% deductibility (100% DNA). -/
theorem car_fossil_2028_zero_deductible (fuel : FuelType) (co2 year : Nat)
    (hFossil : fuel ≠ .electric) (hYear : year ≥ 2028) :
    carEffectiveDeductibilityBps fuel co2 year = 0
    ∧ carDnaBps fuel co2 year = 10000 := by
  cases fuel with
  | electric => exact absurd rfl hFossil
  | diesel | petrol | cngLowHp =>
    unfold carDnaBps
    unfold carEffectiveDeductibilityBps fossilPhaseOutCeilingBps
    have h1 : ¬(year ≤ 2024) := by omega
    have h2 : ¬(year == 2025) = true := by simp; omega
    have h3 : ¬(year == 2026) = true := by simp; omega
    have h4 : ¬(year == 2027) = true := by simp; omega
    simp [h1, h2, h3, h4]

/-- VenB is exclusively a federal competence under Belgian fiscal federalism. -/
theorem venb_federal_competence :
    Competence.hasCompetence .beFed .corporateIncomeTax = true
    ∧ Competence.hasCompetence .beVlg .corporateIncomeTax = false
    ∧ Competence.hasCompetence .beWal .corporateIncomeTax = false
    ∧ Competence.hasCompetence .beBru .corporateIncomeTax = false := by
  decide +kernel

end BeLaw.Tax.VenB
