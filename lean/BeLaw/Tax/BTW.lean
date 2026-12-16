import BeLaw.Kernel.Basic
import BeLaw.Kernel.Competence
import BeLaw.Logic.Kernel
import BeLaw.Logic.Schemes

namespace BeLaw.Tax.BTW

open BeLaw.Logic
open BeLaw.Logic.Schemes

/-!
  Belgian Value Added Tax (BTW / TVA)
  Primary statutory basis: WBTW (Wetboek BTW), KB nr. 20 (tarieven),
  and EU VAT Directive 2006/112/EC (Art. 97–98).
-/

/-- Belgian VAT supply / taxpayer categories under WBTW & KB nr. 20. -/
inductive VatCategory where
  | standard21              -- Standard rate 21% (KB nr. 20 Art. 1)
  | reduced12               -- Intermediate reduced rate 12% (KB nr. 20 Tabel B)
  | reduced6                -- Reduced rate 6% (KB nr. 20 Tabel A)
  | zeroRate                -- 0% with right to deduct (Art. 39 exports, Art. 39bis intra-EU)
  | exemptArt44             -- Exempt without right to deduct (Art. 44 WBTW)
  | smallEnterpriseArt56bis -- Small enterprise franchise <= €25,000 (Art. 56bis WBTW)
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Statutory Belgian VAT rate in basis points (100 bps = 1%). -/
def vatRateBps : VatCategory → Nat
  | .standard21              => 2100
  | .reduced12               => 1200
  | .reduced6                => 600
  | .zeroRate                => 0
  | .exemptArt44             => 0
  | .smallEnterpriseArt56bis => 0

/-- EU VAT Directive 2006/112/EC Art. 97: standard VAT rate may not be less than 15% (`1500` bps). -/
def euDirectiveArt97MinStandardBps : Nat := 1500

/-- EU VAT Directive 2006/112/EC Art. 98: reduced VAT rates may not be less than 5% (`500` bps). -/
def euDirectiveArt98MinReducedBps : Nat := 500

def satisfiesEuArt97 (rateBps : Nat) : Bool :=
  rateBps >= euDirectiveArt97MinStandardBps

def satisfiesEuArt98 (rateBps : Nat) : Bool :=
  rateBps >= euDirectiveArt98MinReducedBps

/-- Art. 45 §1 WBTW right to deduct input VAT (`true` for taxed & Art. 39 zero-rated; `false` for Art. 44 & Art. 56bis). -/
def allowsInputVatDeduction : VatCategory → Bool
  | .standard21              => true
  | .reduced12               => true
  | .reduced6                => true
  | .zeroRate                => true
  | .exemptArt44             => false
  | .smallEnterpriseArt56bis => false

/-- Deductible input VAT amount in EUR under Art. 45 §1 WBTW. -/
def deductibleInputVatEur (cat : VatCategory) (inputVatEur : Nat) : Nat :=
  if allowsInputVatDeduction cat then inputVatEur else 0

/-- Output VAT charged on a net price in EUR, scaled by 10,000 bps. -/
def outputVatScaled (cat : VatCategory) (netPriceEur : Nat) : Nat :=
  netPriceEur * vatRateBps cat

/-- Belgian 21% standard VAT rate complies with EU VAT Directive 2006/112/EC Art. 97 (>= 15%). -/
theorem be_vat_satisfies_eu_directive_art97 :
    satisfiesEuArt97 (vatRateBps .standard21) = true := by
  decide +kernel

/-- Belgian 6% and 12% reduced VAT rates comply with EU VAT Directive 2006/112/EC Art. 98 (>= 5%). -/
theorem be_reduced_rates_satisfy_eu_art98 :
    satisfiesEuArt98 (vatRateBps .reduced6) = true
    ∧ satisfiesEuArt98 (vatRateBps .reduced12) = true := by
  decide +kernel

/--
  Art. 44 / Art. 45 §1 WBTW exclusivity invariant:
  Art. 44 exempt supplies block all input VAT deduction, whereas Art. 39 zero-rated exports
  retain full input VAT deductibility despite charging 0% output VAT.
-/
theorem art44_exemption_blocks_input_deduction :
    (∀ inputVat : Nat, deductibleInputVatEur .exemptArt44 inputVat = 0)
    ∧ (∀ inputVat : Nat, deductibleInputVatEur .zeroRate inputVat = inputVat)
    ∧ vatRateBps .exemptArt44 = 0
    ∧ vatRateBps .zeroRate = 0 := by
  refine ⟨?_, ?_, rfl, rfl⟩
  · intro inputVat
    rfl
  · intro inputVat
    rfl

/-! ### Art. 56bis WBTW Small Enterprise Franchise (€25,000 Threshold Cliff) -/

/-- Art. 56bis §1 WBTW annual turnover ceiling: €25,000. -/
def smallEnterpriseThresholdEur : Nat := 25000

/-- Eligibility for the Art. 56bis small enterprise VAT exemption regime. -/
def eligibleForArt56bis (annualTurnoverEur : Nat) : Bool :=
  annualTurnoverEur <= smallEnterpriseThresholdEur

/-- Standard 21% output VAT exposure (scaled by 10,000 bps) when crossing the Art. 56bis €25,000 threshold. -/
def art56bisVatLiabilityScaled (annualTurnoverEur : Nat) : Nat :=
  if eligibleForArt56bis annualTurnoverEur then
    0
  else
    outputVatScaled .standard21 annualTurnoverEur

/-- Whole-EUR standard 21% VAT exposure across the Art. 56bis €25,000 threshold. -/
def art56bisVatLiabilityEur (annualTurnoverEur : Nat) : Nat :=
  art56bisVatLiabilityScaled annualTurnoverEur / 10000

/-- Constructive cliff witness for Art. 56bis WBTW (€25,000 -> €25,001 jumps from €0 to €5,250 VAT). -/
def art56bisCliffWitness : TaxCliffWitness :=
  { statute      := "WBTW Art. 56bis (vrijstellingsregeling kleine ondernemingen €25.000)"
  , beforeInput  := 25000
  , afterInput   := 25001
  , taxBefore    := art56bisVatLiabilityEur 25000
  , taxAfter     := art56bisVatLiabilityEur 25001
  , marginalJump := art56bisVatLiabilityEur 25001 - art56bisVatLiabilityEur 25000
  , isCliff      := hasCliff art56bisVatLiabilityEur 25000 25001 1
  }

/--
  Art. 56bis WBTW €25,000 threshold boundary & cliff proof:
  - exact threshold biconditional (`≤ 25000` eligible vs `> 25000` full VAT liability),
  - constructive cliff at €25,000 vs €25,001 (+€5,250 VAT for +€1 turnover).
-/
theorem small_enterprise_threshold_cliff :
    (∀ t : Nat, eligibleForArt56bis t = true ↔ t ≤ 25000)
    ∧ (∀ t : Nat, eligibleForArt56bis t = false ↔ t > 25000)
    ∧ art56bisVatLiabilityEur 25000 = 0
    ∧ art56bisVatLiabilityEur 25001 = 5250
    ∧ art56bisCliffWitness.marginalJump = 5250
    ∧ art56bisCliffWitness.isCliff = true := by
  refine ⟨?_, ?_, by decide +kernel, by decide +kernel, by decide +kernel, by decide +kernel⟩
  · intro t
    unfold eligibleForArt56bis smallEnterpriseThresholdEur
    simp only [decide_eq_true_eq]
  · intro t
    unfold eligibleForArt56bis smallEnterpriseThresholdEur
    simp only [decide_eq_false_iff_not]
    omega

/-- VAT competence is shared between EU Directive framework and Belgian federal legislation (not regions). -/
theorem btw_competence_federal_and_eu :
    Competence.hasCompetence .beFed .vat = true
    ∧ Competence.hasCompetence .eu .vat = true
    ∧ Competence.hasCompetence .beVlg .vat = false
    ∧ Competence.hasCompetence .beWal .vat = false
    ∧ Competence.hasCompetence .beBru .vat = false := by
  decide +kernel

end BeLaw.Tax.BTW
