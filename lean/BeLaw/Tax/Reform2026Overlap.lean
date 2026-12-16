namespace BeLaw.Tax.Reform2026Overlap

/-!
  Constructive Lean 4 proof of the enacted bracket-overlap defect in the Belgian
  Act of 15 July 2026 reforming personal income tax (`2026005724`, Art. 91),
  amending Art. 108 § 1 of the Act of 30 March 1994 (Bijzondere Bijdrage voor
  de Sociale Zekerheid / Cotisation spéciale pour la sécurité sociale).

  Enacted statutory wording (identical in BOTH co-authentic NL and FR):
    - Penultimate bracket (Branch 2): `21.070,97 euro tot 41.630,00`
      → `98,37 euro + 1,3% × (income - 21.070,96)`
    - Top bracket (Branch 3): `hoger is dan 41.360,00 euro`
      → `365,64 euro` (transposed digits `63` -> `36`!)

  All values are encoded in exact integer euro-cents (`100 = €1.00`).
-/

def b2LoCents : Nat := 2107097
def b2HiCents : Nat := 4163000
def b3GtCents : Nat := 4136000

/-- Predicate for Branch 2 (`21.070,97 EUR` to `41.630,00 EUR` inclusive). -/
def inBranch2 (incomeCents : Nat) : Bool :=
  incomeCents >= b2LoCents && incomeCents <= b2HiCents

/-- Predicate for Branch 3 (`> 41.360,00 EUR`). -/
def inBranch3 (incomeCents : Nat) : Bool :=
  incomeCents > b3GtCents

/-- Enacted Branch 2 formula in rounded euro-cents: `98.37 + 1.3% * (income - 21070.96)`. -/
def branch2TaxCents (incomeCents : Nat) : Nat :=
  let excess := incomeCents - 2107096
  9837 + (excess * 13 + 500) / 1000

/-- Enacted Branch 3 flat contribution in euro-cents (`€365.64`). -/
def branch3TaxCents : Nat := 36564

/--
  Constructive counterexample proving `2026005724` Art. 91 is inconsistent on `(€41,360.00, €41,630.00]`:
  at `€41,400.00` (`4140000` cents), BOTH Branch 2 and Branch 3 apply simultaneously, yet Branch 2
  prescribes `€362.65` (`36265` cents) while Branch 3 prescribes `€365.64` (`36564` cents).
-/
theorem bssz_2026_overlap_witness :
    inBranch2 4140000 = true
    ∧ inBranch3 4140000 = true
    ∧ branch2TaxCents 4140000 = 36265
    ∧ branch3TaxCents = 36564
    ∧ branch2TaxCents 4140000 ≠ branch3TaxCents := by
  decide +kernel

/--
  Proves mathematically that `41.360,00` is a digit transposition of `41.630,00`:
  Branch 2 reaches the exact `€365.64` ceiling at `€41,630.00`, NOT at `€41,360.00` (`€362.13`).
-/
theorem bssz_2026_intended_continuity :
    branch2TaxCents 4163000 = 36564
    ∧ branch2TaxCents 4136000 = 36213
    ∧ b2HiCents - b3GtCents = 27000 := by
  decide +kernel

/-- Universal overlap theorem: every income strictly above €41,360.00 and at most €41,630.00 matches both branches. -/
theorem bssz_2026_overlap_interval (x : Nat) (h1 : x > b3GtCents) (h2 : x ≤ b2HiCents) :
    inBranch2 x = true ∧ inBranch3 x = true := by
  unfold inBranch2 inBranch3 b2LoCents b2HiCents b3GtCents at *
  constructor <;> simp <;> omega

end BeLaw.Tax.Reform2026Overlap
