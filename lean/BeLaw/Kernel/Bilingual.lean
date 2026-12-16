import BeLaw.Kernel.Basic

namespace BeLaw.Bilingual

/--
  Co-authentic NL/FR structural snapshot of a Belgian statutory article.
  Belgian federal legislation is enacted simultaneously in Dutch (NL) and French (FR),
  both versions having equal legal force (Art. 7 Wet 31 mei 1961).
-/
structure BilingualPair where
  pairId        : Nat
  normKey       : String
  shortCode     : String
  artId         : String
  inNl          : Bool
  inFr          : Bool
  nlNumbers     : List Nat    -- Key statutory integers/euro amounts/percentages extracted from NL
  frNumbers     : List Nat    -- Key statutory integers/euro amounts/percentages extracted from FR
  nlRefTargets  : List String -- Canonical cross-ref article IDs cited in NL
  frRefTargets  : List String -- Canonical cross-ref article IDs cited in FR
  deriving Repr, DecidableEq, BEq, Inhabited

inductive ParityOutcome where
  | parityOk
  | missingInFr
  | missingInNl
  | numericDivergence
  | referenceDivergence
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Kernel-decidable NL ↔ FR co-authenticity check. -/
def checkParity (p : BilingualPair) : ParityOutcome :=
  if p.inNl && !p.inFr then .missingInFr
  else if !p.inNl && p.inFr then .missingInNl
  else if p.nlNumbers != p.frNumbers then .numericDivergence
  else if p.nlRefTargets != p.frRefTargets then .referenceDivergence
  else .parityOk

def parityFaults (pairs : List BilingualPair) : List (Nat × ParityOutcome) :=
  pairs.filterMap fun p =>
    match checkParity p with
    | .parityOk => none
    | out       => some (p.pairId, out)

theorem identical_pair_ok (p : BilingualPair)
    (hNl : p.inNl = true) (hFr : p.inFr = true)
    (hNum : p.nlNumbers = p.frNumbers) (hRef : p.nlRefTargets = p.frRefTargets) :
    checkParity p = .parityOk := by
  simp [checkParity, hNl, hFr, hNum, hRef]

end BeLaw.Bilingual
