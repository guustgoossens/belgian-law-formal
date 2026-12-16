import BeLaw.Kernel.Basic
import BeLaw.Kernel.Competence
import BeLaw.Logic.Kernel

namespace BeLaw.Tax.PB

open BeLaw.Logic

/-!
  Belgian Personal Income Tax (Personenbelasting / Impôt des personnes physiques)
  Primary statutory basis: WIB 92 Art. 130–134, Art. 465–468.
  Indexed amounts for Assessment Year 2026 (income year 2025).
-/

/-- WIB 92 Art. 130 progressive brackets for AJ 2026 (income 2025), rates in basis points. -/
def pbBracketsAJ2026 : List TaxBracket :=
  [ { label := "Schijf 1 (25%)", lo := 0,     hi := some 16320, rateBps := 2500 }
  , { label := "Schijf 2 (40%)", lo := 16320, hi := some 28800, rateBps := 4000 }
  , { label := "Schijf 3 (45%)", lo := 28800, hi := some 49840, rateBps := 4500 }
  , { label := "Schijf 4 (50%)", lo := 49840, hi := none,       rateBps := 5000 }
  ]

/-- Art. 131 WIB 92 base tax-free allowance (*belastingvrije som*) for AJ 2026: €10,910. -/
def baseTaxFreeAllowanceEur : Nat := 10910

/-- Art. 132 WIB 92 dependent children increments for AJ 2026 (income 2025) in EUR. -/
def dependentChildrenIncrement (numChildren : Nat) : Nat :=
  match numChildren with
  | 0 => 0
  | 1 => 1980
  | 2 => 5110
  | 3 => 11440
  | 4 => 18500
  | n + 5 => 18500 + (n + 1) * 7060

/-- Total Art. 131–132 tax-free allowance (*belastingvrije som*) in EUR. -/
def taxFreeAllowanceEur (numChildren : Nat) : Nat :=
  baseTaxFreeAllowanceEur + dependentChildrenIncrement numChildren

/-- Progressive base tax scaled by 10,000 bps before tax-free allowance. -/
def pbBaseTaxScaled (taxableIncomeEur : Nat) : Nat :=
  computeBracketTaxScaled pbBracketsAJ2026 taxableIncomeEur

/-- Art. 134 §1 WIB 92: tax after applying the tax-free allowance from the bottom brackets upward. -/
def pbTaxAfterAllowanceScaled (taxableIncomeEur numChildren : Nat) : Nat :=
  pbBaseTaxScaled taxableIncomeEur - pbBaseTaxScaled (taxFreeAllowanceEur numChildren)

/-- Whole-EUR personal income tax after Art. 131–132 tax-free allowance. -/
def pbTaxAfterAllowanceEur (taxableIncomeEur numChildren : Nat) : Nat :=
  pbTaxAfterAllowanceScaled taxableIncomeEur numChildren / 10000

/--
  Art. 465–468 WIB 92 municipal surcharge (*aanvullende gemeentebelasting*), e.g. `700` bps = 7%.
  Returns total PB + municipal surcharge scaled by `10,000` bps (truncated per whole bps).
-/
def pbTotalWithMunicipalScaled (taxableIncomeEur numChildren municipalBps : Nat) : Nat :=
  let baseScaled := pbTaxAfterAllowanceScaled taxableIncomeEur numChildren
  baseScaled + (baseScaled * municipalBps) / 10000

/-- Whole-EUR total personal income tax including municipal surcharge (e.g. 700 bps = 7%). -/
def pbTotalWithMunicipalEur (taxableIncomeEur numChildren municipalBps : Nat) : Nat :=
  pbTotalWithMunicipalScaled taxableIncomeEur numChildren municipalBps / 10000

/-- AJ 2026 PB bracket schedule has zero gaps and zero overlaps. -/
theorem pb_partition_clean :
    isCleanPartition pbBracketsAJ2026 = true := by
  decide +kernel

/-- AJ 2026 PB marginal rates are strictly non-decreasing (25% ≤ 40% ≤ 45% ≤ 50%). -/
theorem pb_progressive :
    isProgressive pbBracketsAJ2026 = true := by
  decide +kernel

/-- Piecewise closed-form identity for AJ 2026 PB progressive base tax. -/
theorem pbBaseTaxScaled_piecewise (x : Nat) :
    pbBaseTaxScaled x =
      if x ≤ 16320 then x * 2500
      else if x ≤ 28800 then 16320 * 2500 + (x - 16320) * 4000
      else if x ≤ 49840 then 16320 * 2500 + 12480 * 4000 + (x - 28800) * 4500
      else 16320 * 2500 + 12480 * 4000 + 21040 * 4500 + (x - 49840) * 5000 := by
  simp only [pbBaseTaxScaled, pbBracketsAJ2026, computeBracketTaxScaled, List.foldl]
  by_cases h1 : x ≤ 16320
  · have h2 : x ≤ 28800 := by omega
    have h3 : x ≤ 49840 := by omega
    simp [h1, h2, h3]
    omega
  · by_cases h2 : x ≤ 28800
    · have h3 : x ≤ 49840 := by omega
      have h0 : ¬(x ≤ 0) := by omega
      simp [h0, h1, h2, h3]
      omega
    · by_cases h3 : x ≤ 49840
      · have h0 : ¬(x ≤ 0) := by omega
        simp [h0, h1, h2, h3]
        omega
      · have h0 : ¬(x ≤ 0) := by omega
        simp [h0, h1, h2, h3]
        omega

/-- Universal monotonicity: higher taxable income never yields lower progressive PB base tax. -/
theorem pb_tax_monotone (x y : Nat) (h : x ≤ y) :
    pbBaseTaxScaled x ≤ pbBaseTaxScaled y := by
  rw [pbBaseTaxScaled_piecewise x, pbBaseTaxScaled_piecewise y]
  split <;> split <;> try omega
  all_goals (repeat split <;> try omega)

/-- Universal upper bound: effective PB base rate never exceeds the top 50% marginal rate (`5000` bps). -/
theorem pb_effective_rate_below_50pct (x : Nat) :
    pbBaseTaxScaled x ≤ x * 5000 := by
  rw [pbBaseTaxScaled_piecewise x]
  split
  · omega
  · split
    · omega
    · split <;> omega

/-- Strict effective-rate bound: for every positive income `x > 0`, effective rate is strictly below 50%. -/
theorem pb_effective_rate_strictly_below_50pct (x : Nat) (hx : x > 0) :
    pbBaseTaxScaled x < x * 5000 := by
  rw [pbBaseTaxScaled_piecewise x]
  split
  · omega
  · split
    · omega
    · split <;> omega

/-- Applying the Art. 131–132 tax-free allowance never increases tax and yields €0 tax when income ≤ €10,910. -/
theorem pb_belastingvrije_som_reduces_tax (income children : Nat) :
    pbTaxAfterAllowanceScaled income children ≤ pbBaseTaxScaled income
    ∧ (income ≤ baseTaxFreeAllowanceEur → pbTaxAfterAllowanceScaled income children = 0) := by
  constructor
  · unfold pbTaxAfterAllowanceScaled
    omega
  · intro hLe
    have hAllow : income ≤ taxFreeAllowanceEur children := by
      unfold taxFreeAllowanceEur
      omega
    have hMono := pb_tax_monotone income (taxFreeAllowanceEur children) hAllow
    unfold pbTaxAfterAllowanceScaled
    omega

/-- Municipal surcharge is non-negative and never reduces total tax below base PB after allowance. -/
theorem pb_municipal_surcharge_nonnegative (income children municipalBps : Nat) :
    pbTaxAfterAllowanceScaled income children ≤ pbTotalWithMunicipalScaled income children municipalBps := by
  unfold pbTotalWithMunicipalScaled
  dsimp only
  omega

/-- Concrete AJ 2026 verification: 7% municipal surcharge on €40,000 income (0 children). -/
theorem pb_example_40k_7pct_municipal :
    pbTaxAfterAllowanceEur 40000 0 = 11384
    ∧ pbTotalWithMunicipalEur 40000 0 700 = 12181 := by
  decide +kernel

end BeLaw.Tax.PB
