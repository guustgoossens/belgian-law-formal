import BeLaw.Kernel.Basic
import BeLaw.Kernel.Competence
import BeLaw.Logic.Kernel
import BeLaw.Logic.Schemes

namespace BeLaw.Tax.Regional

open BeLaw.Logic
open BeLaw.Logic.Schemes

/-!
  Belgian Fiscal Federalism Comparator: Flanders (VCF) vs. Wallonia vs. Brussels
  Covers:
  1. Inheritance Tax (Erfbelasting / Droits de succession — straight line / partner)
     including the Flemish movable/immovable split (opsplitsing roerend / onroerend).
  2. Registration Duties on Primary Home (Verkooprecht / Droits d'enregistrement — 2025 reforms)
     including constructive proof of the Brussels €600,000 abattement cliff.
-/

/-- The three Belgian fiscal regions competent for inheritance and registration duties. -/
inductive FiscalRegion where
  | flanders
  | wallonia
  | brussels
  deriving Repr, DecidableEq, BEq, Inhabited

def FiscalRegion.toJurisdiction : FiscalRegion → Jurisdiction
  | .flanders => .beVlg
  | .wallonia => .beWal
  | .brussels => .beBru

/-! ### 1. Inheritance Tax (Straight Line / Partner) -/

/-- Flanders (VCF Art. 2.7.4.1.1): `[0, 50k)` @ 3%, `[50k, 250k)` @ 9%, `[250k, ∞)` @ 27%. -/
def flandersInheritanceBrackets : List TaxBracket :=
  [ { label := "VCF schijf 1 (3%)",  lo := 0,      hi := some 50000,  rateBps := 300 }
  , { label := "VCF schijf 2 (9%)",  lo := 50000,  hi := some 250000, rateBps := 900 }
  , { label := "VCF schijf 3 (27%)", lo := 250000, hi := none,        rateBps := 2700 }
  ]

/-- Wallonia (CDSE Art. 48, straight line / spouse): 3% / 4% / 5% / 7% / 10% / 14% / 18% / 24% / 30%. -/
def walloniaInheritanceBrackets : List TaxBracket :=
  [ { label := "WAL schijf 1 (3%)",  lo := 0,      hi := some 12500,  rateBps := 300 }
  , { label := "WAL schijf 2 (4%)",  lo := 12500,  hi := some 25000,  rateBps := 400 }
  , { label := "WAL schijf 3 (5%)",  lo := 25000,  hi := some 50000,  rateBps := 500 }
  , { label := "WAL schijf 4 (7%)",  lo := 50000,  hi := some 100000, rateBps := 700 }
  , { label := "WAL schijf 5 (10%)", lo := 100000, hi := some 150000, rateBps := 1000 }
  , { label := "WAL schijf 6 (14%)", lo := 150000, hi := some 200000, rateBps := 1400 }
  , { label := "WAL schijf 7 (18%)", lo := 200000, hi := some 250000, rateBps := 1800 }
  , { label := "WAL schijf 8 (24%)", lo := 250000, hi := some 500000, rateBps := 2400 }
  , { label := "WAL schijf 9 (30%)", lo := 500000, hi := none,        rateBps := 3000 }
  ]

/-- Brussels (W.Succ. Brussels Art. 48, straight line / spouse): 3% / 8% / 9% / 18% / 24% / 30%. -/
def brusselsInheritanceBrackets : List TaxBracket :=
  [ { label := "BRU schijf 1 (3%)",  lo := 0,      hi := some 50000,  rateBps := 300 }
  , { label := "BRU schijf 2 (8%)",  lo := 50000,  hi := some 100000, rateBps := 800 }
  , { label := "BRU schijf 3 (9%)",  lo := 100000, hi := some 175000, rateBps := 900 }
  , { label := "BRU schijf 4 (18%)", lo := 175000, hi := some 250000, rateBps := 1800 }
  , { label := "BRU schijf 5 (24%)", lo := 250000, hi := some 500000, rateBps := 2400 }
  , { label := "BRU schijf 6 (30%)", lo := 500000, hi := none,        rateBps := 3000 }
  ]

/-- All three regional inheritance tax schedules are clean partitions and progressive. -/
theorem all_regional_inheritance_schedules_valid :
    isCleanPartition flandersInheritanceBrackets = true
    ∧ isProgressive flandersInheritanceBrackets = true
    ∧ isCleanPartition walloniaInheritanceBrackets = true
    ∧ isProgressive walloniaInheritanceBrackets = true
    ∧ isCleanPartition brusselsInheritanceBrackets = true
    ∧ isProgressive brusselsInheritanceBrackets = true := by
  decide +kernel

/-- Flanders unified calculation (without movable/immovable split), scaled by 10,000 bps. -/
def flandersInheritanceUnifiedScaled (totalEstateEur : Nat) : Nat :=
  computeBracketTaxScaled flandersInheritanceBrackets totalEstateEur

/-- Flanders VCF Art. 2.7.4.1.1 §2 split calculation: movable and immovable taxed separately. -/
def flandersInheritanceSplitScaled (movableEur immovableEur : Nat) : Nat :=
  computeBracketTaxScaled flandersInheritanceBrackets movableEur
  + computeBracketTaxScaled flandersInheritanceBrackets immovableEur

def flandersInheritanceUnifiedEur (totalEstateEur : Nat) : Nat :=
  flandersInheritanceUnifiedScaled totalEstateEur / 10000

def flandersInheritanceSplitEur (movableEur immovableEur : Nat) : Nat :=
  flandersInheritanceSplitScaled movableEur immovableEur / 10000

/--
  Constructive proof of the Flemish movable/immovable split advantage on a €300,000 estate:
  - Unified €300,000 base: €33,000 erfbelasting.
  - 50/50 split (€150,000 movable + €150,000 immovable): €21,000 erfbelasting.
  - Net saving from statutory VCF split: €12,000.
-/
theorem flanders_split_300k_saves_12000 :
    flandersInheritanceUnifiedEur 300000 = 33000
    ∧ flandersInheritanceSplitEur 150000 150000 = 21000
    ∧ flandersInheritanceUnifiedEur 300000 - flandersInheritanceSplitEur 150000 150000 = 12000 := by
  decide +kernel

/-- Piecewise closed-form identity for Flemish straight-line inheritance tax. -/
theorem flandersInheritanceUnifiedScaled_piecewise (x : Nat) :
    flandersInheritanceUnifiedScaled x =
      if x ≤ 50000 then x * 300
      else if x ≤ 250000 then 50000 * 300 + (x - 50000) * 900
      else 50000 * 300 + 200000 * 900 + (x - 250000) * 2700 := by
  simp only [flandersInheritanceUnifiedScaled, flandersInheritanceBrackets,
    computeBracketTaxScaled, List.foldl]
  by_cases h1 : x ≤ 50000
  · have h2 : x ≤ 250000 := by omega
    simp [h1, h2]
    omega
  · by_cases h2 : x ≤ 250000
    · have h0 : ¬(x ≤ 0) := by omega
      simp [h0, h1, h2]
      omega
    · have h0 : ¬(x ≤ 0) := by omega
      simp [h0, h1, h2]
      omega

/-- Universal subadditivity: splitting into movable + immovable NEVER increases Flemish inheritance tax. -/
theorem flanders_split_never_worse (movable immovable : Nat) :
    flandersInheritanceSplitScaled movable immovable
    ≤ flandersInheritanceUnifiedScaled (movable + immovable) := by
  unfold flandersInheritanceSplitScaled
  change flandersInheritanceUnifiedScaled movable + flandersInheritanceUnifiedScaled immovable
    ≤ flandersInheritanceUnifiedScaled (movable + immovable)
  rw [flandersInheritanceUnifiedScaled_piecewise movable,
    flandersInheritanceUnifiedScaled_piecewise immovable,
    flandersInheritanceUnifiedScaled_piecewise (movable + immovable)]
  repeat split <;> try omega

/-- Unified regional inheritance tax comparator (scaled by 10,000 bps). -/
def regionalInheritanceTaxScaled (region : FiscalRegion) (movableEur immovableEur : Nat) : Nat :=
  match region with
  | .flanders => flandersInheritanceSplitScaled movableEur immovableEur
  | .wallonia => computeBracketTaxScaled walloniaInheritanceBrackets (movableEur + immovableEur)
  | .brussels => computeBracketTaxScaled brusselsInheritanceBrackets (movableEur + immovableEur)

/-! ### 2. Registration Duties on Primary Home (2025 Reforms) -/

/--
  Registration duty on residential purchase (2025 reforms), scaled by 10,000 bps:
  - Flanders (VCF Art. 2.9.4.2.11): 2% (`200` bps) primary home, 12% (`1200` bps) standard.
  - Wallonia (2025 reform): 3% (`300` bps) primary home, 12.5% (`1250` bps) standard.
  - Brussels (W.Reg. Art. 46bis): 12.5% (`1250` bps) with €200,000 abattement if primary home & price ≤ €600,000.
-/
def registrationDutyScaled (region : FiscalRegion) (isPrimaryHome : Bool) (priceEur : Nat) : Nat :=
  match region with
  | .flanders =>
    let rateBps := if isPrimaryHome then 200 else 1200
    priceEur * rateBps
  | .wallonia =>
    let rateBps := if isPrimaryHome then 300 else 1250
    priceEur * rateBps
  | .brussels =>
    if isPrimaryHome && priceEur <= 600000 then
      (priceEur - 200000) * 1250
    else
      priceEur * 1250

/-- Whole-EUR registration duty for a region and purchase price. -/
def registrationDutyEur (region : FiscalRegion) (isPrimaryHome : Bool) (priceEur : Nat) : Nat :=
  registrationDutyScaled region isPrimaryHome priceEur / 10000

/-- Brussels primary home registration duty in whole EUR as a function of purchase price. -/
def brusselsPrimaryDutyEur (priceEur : Nat) : Nat :=
  registrationDutyEur .brussels true priceEur

/-- Constructive `TaxCliffWitness` for the Brussels €600,000 abattement cliff (+€25,000 duty for +€1 price). -/
def brusselsAbattementCliffWitness : TaxCliffWitness :=
  { statute      := "W.Reg. Brussels Art. 46bis (€200.000 abattement plafond €600.000)"
  , beforeInput  := 600000
  , afterInput   := 600001
  , taxBefore    := brusselsPrimaryDutyEur 600000
  , taxAfter     := brusselsPrimaryDutyEur 600001
  , marginalJump := brusselsPrimaryDutyEur 600001 - brusselsPrimaryDutyEur 600000
  , isCliff      := hasCliff brusselsPrimaryDutyEur 600000 600001 1
  }

/--
  Constructive proof of the Brussels €600,000 abattement cliff:
  - At €600,000: €200,000 abattement applies -> €50,000 duty (€25,000 saving).
  - At €600,001: entire €200,000 abattement is lost -> €75,000 duty (+€25,000 for €1 price = 2,500,000% cliff!).
-/
theorem brussels_600k_abattement_cliff :
    brusselsPrimaryDutyEur 600000 = 50000
    ∧ brusselsPrimaryDutyEur 600001 = 75000
    ∧ brusselsAbattementCliffWitness.marginalJump = 25000
    ∧ brusselsAbattementCliffWitness.isCliff = true := by
  decide +kernel

/-- Flanders 2% and Wallonia 3% 2025 primary home rates are strictly continuous (no price cliff). -/
theorem flanders_wallonia_primary_no_cliff (p : Nat) :
    registrationDutyScaled .flanders true (p + 1) - registrationDutyScaled .flanders true p = 200
    ∧ registrationDutyScaled .wallonia true (p + 1) - registrationDutyScaled .wallonia true p = 300 := by
  simp [registrationDutyScaled]
  omega

/-- Cross-regional 2025 primary home registration duty comparison on a €400,000 home. -/
theorem regional_primary_home_400k_comparison :
    registrationDutyEur .flanders true 400000 = 8000
    ∧ registrationDutyEur .wallonia true 400000 = 12000
    ∧ registrationDutyEur .brussels true 400000 = 25000 := by
  decide +kernel

/-- Inheritance and registration duties are exclusively regional competences (never federal). -/
theorem regional_tax_competence_valid (r : FiscalRegion) :
    Competence.hasCompetence r.toJurisdiction .inheritanceTax = true
    ∧ Competence.hasCompetence r.toJurisdiction .registrationTransfer = true
    ∧ Competence.hasCompetence .beFed .inheritanceTax = false
    ∧ Competence.hasCompetence .beFed .registrationTransfer = false := by
  cases r <;> decide

end BeLaw.Tax.Regional
