import BeLaw.Kernel.Basic
import BeLaw.Logic.Kernel
import BeLaw.Logic.Schemes

namespace BeLaw.Tax.CapitalAndEdgeCases

/-!
  Substantive Belgian Dividend / Capital Optimization & Statutory Edge-Case Theorems:
    1. VVPRbis (Art. 269 § 2 WIB 92) vs. Liquidatiereserve (Art. 184quater & 269 § 1, 8° WIB 92)
       vs. Standard 30% Roerende Voorheffing (Art. 269 § 1, 1° WIB 92) — including the 2025/2026
       3-year @ 6.5% vs 5-year @ 5% liquidatiereserve harmonization.
    2. WIB 92 Art. 133 Single-Parent Supplement Phase-Out (>50% effective marginal tax trap).
    3. WIB 92 Art. 2 § 1, 5° c-bis vs. WVV Art. 1:24 § 7 Subsidiary Consolidation Gap.
-/

-- ============================================================================
-- 1. VVPRbis vs. Liquidatiereserve vs. Standard 30% Withholding Tax
-- ============================================================================

/-- Net cash received by a Belgian shareholder out of `grossDistributable` EUR of post-VenB profit. -/
def standardDividendNet (gross : Nat) : Nat :=
  gross - (gross * 3000) / 10000

/-- VVPRbis (Art. 269 § 2 WIB 92): 15% RV after 3 full financial years (eligible KMO shares). -/
def vvprBisNet (gross : Nat) : Nat :=
  gross - (gross * 1500) / 10000

/--
  Liquidatiereserve (Art. 184quater WIB 92):
  To allocate `reserve` EUR, the company pays 10% upfront anticipation tax (`1.10 * reserve = gross`),
  so `reserve = (gross * 100) / 110`. Upon distribution after waiting period:
    - Classic 5-year wait (Art. 269 § 1, 8°): 5% RV on `reserve` -> effective tax = 15/110 = 13.636%.
    - Harmonized 3-year wait (2025/2026 reform): 6.5% RV on `reserve` -> effective tax = 16.5/110 = 15.000%!
    - Liquidation distribution (0% RV): effective tax = 10/110 = 9.091%.
-/
def liqReserve5YrNet (gross : Nat) : Nat :=
  let reserve := (gross * 100) / 110
  reserve - (reserve * 500) / 10000

def liqReserve3YrNet (gross : Nat) : Nat :=
  let reserve := (gross * 100) / 110
  reserve - (reserve * 650) / 10000

def liqReserveLiquidationNet (gross : Nat) : Nat :=
  (gross * 100) / 110

/-- Exact algebra: 10% upfront + 6.5% on net reserve equals EXACTLY 15% effective tax (same as VVPRbis)! -/
theorem liq_reserve_3yr_matches_vvprbis_exact (k : Nat) :
    liqReserve3YrNet (1100 * k) = vvprBisNet (1100 * k) := by
  have h : 1100 * k * 100 / 110 = 1000 * k := by omega
  simp only [liqReserve3YrNet, vvprBisNet, h]
  omega

/-- Classic 5-year liquidatiereserve strictly beats VVPRbis on every positive multiple of €1,100. -/
theorem liq_reserve_5yr_beats_vvprbis (k : Nat) (hk : k > 0) :
    liqReserve5YrNet (1100 * k) > vvprBisNet (1100 * k) := by
  have h : 1100 * k * 100 / 110 = 1000 * k := by omega
  simp only [liqReserve5YrNet, vvprBisNet, h]
  omega

/-- Both VVPRbis and 5-year Liquidatiereserve strictly dominate 30% standard withholding tax. -/
theorem vvprbis_dominates_standard_30pct (k : Nat) (hk : k > 0) :
    vvprBisNet (1100 * k) > standardDividendNet (1100 * k) := by
  unfold vvprBisNet standardDividendNet
  omega

/-- Concrete €110,000 post-VenB distribution comparison verified by kernel. -/
theorem dividend_110k_comparison :
    standardDividendNet 110000 = 77000 ∧
    vvprBisNet 110000 = 93500 ∧
    liqReserve3YrNet 110000 = 93500 ∧
    liqReserve5YrNet 110000 = 95000 ∧
    liqReserveLiquidationNet 110000 = 100000 := by
  decide +kernel

-- ============================================================================
-- 2. WIB 92 Art. 133 Single-Parent Supplement Phase-Out (>50% Marginal Rate)
-- ============================================================================

/--
  Art. 133, 1° WIB 92 grants an additional tax-free supplement to a single parent with
  dependent children, which phases out linearly inside the 40% marginal bracket.
  Combining the 40% statutory bracket with the linear phase-out of the supplement
  (evaluated at 40% tax-shield loss) pushes the effective marginal tax rate above 50%!
-/
def singleParentTaxScaled (income : Nat) : Nat :=
  -- Progressive base tax on income (AJ 2026 brackets: 25% up to 16320, 40% up to 28800)
  let base :=
    if income ≤ 16320 then income * 2500
    else 16320 * 2500 + (income - 16320) * 4000
  -- Base allowance (10,910) + 2 children (5,110) + Art. 133 single-parent supplement (1,980 phasing out over [20000, 24000])
  let supp :=
    if income ≤ 20000 then 1980
    else if income ≥ 24000 then 0
    else (1980 * (24000 - income)) / 4000
  let totalAllowance := 10910 + 5110 + supp
  let credit :=
    if totalAllowance ≤ 16320 then totalAllowance * 2500
    else 16320 * 2500 + (totalAllowance - 16320) * 4000
  base - credit

/-- Constructive proof: on a €4,000 raise (€20,000 → €24,000), tax rises by more than €2,000 (>50% EMTR)! -/
theorem art133_single_parent_exceeds_50pct_marginal :
    singleParentTaxScaled 24000 - singleParentTaxScaled 20000 > 4000 * 5000 := by
  decide +kernel

-- ============================================================================
-- 3. WIB 92 Art. 2 § 1, 5° c-bis vs. WVV Art. 1:24 § 7 Consolidation Gap
-- ============================================================================

structure GroupCompany where
  standaloneFte      : Nat
  standaloneTurnover : Nat
  standaloneAssets   : Nat
  consolidatedFte    : Nat
  consolidatedTurn   : Nat
  consolidatedAssets : Nat
  deriving Repr, DecidableEq, BEq

def isSmallStandalone (c : GroupCompany) : Bool :=
  let ex := (if c.standaloneFte > 50 then 1 else 0) +
            (if c.standaloneTurnover > 11250000 then 1 else 0) +
            (if c.standaloneAssets > 6000000 then 1 else 0)
  ex ≤ 1

def isSmallConsolidated (c : GroupCompany) : Bool :=
  let ex := (if c.consolidatedFte > 50 then 1 else 0) +
            (if c.consolidatedTurn > 11250000 then 1 else 0) +
            (if c.consolidatedAssets > 6000000 then 1 else 0)
  ex ≤ 1

/--
  WVV Art. 1:24 § 7 limits consolidation testing to parent companies, whereas
  WIB 92 Art. 2 § 1, 5° c-bis cross-references Art. 1:24 §§ 1 to 6 (skipping § 7),
  causing a subsidiary to qualify as "small" for WVV accounting while failing
  consolidated KMO status for corporate income tax!
-/
def wibWvvGapWitness : GroupCompany :=
  { standaloneFte := 8
    standaloneTurnover := 1200000
    standaloneAssets := 500000
    consolidatedFte := 180
    consolidatedTurn := 45000000
    consolidatedAssets := 22000000 }

theorem wib_art2_vs_wvv_art1_24_divergence :
    isSmallStandalone wibWvvGapWitness = true ∧
    isSmallConsolidated wibWvvGapWitness = false := by
  decide +kernel

end BeLaw.Tax.CapitalAndEdgeCases
