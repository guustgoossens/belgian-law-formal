import BeLaw.Kernel.Basic
import BeLaw.Logic.Kernel

namespace BeLaw.Logic.Schemes

/-
  Formal Logic Defect Witnesses (inspired by Lexifina's `Logic/Schemes/`).
  Each structure holds a constructive counterexample witness verifiable by the Lean 4 kernel.
-/

/-- Witness of a statutory boundary gap: a concrete input `witness` uncovered by any rule. -/
structure BoundaryGapWitness (Case Out : Type) where
  law     : Law Case Out
  witness : Case
  proof   : law.CompleteAt witness = false

/-- Witness of a statutory contradiction: two active rules cover `witness` with clashing outputs. -/
structure ContradictionWitness (Case Out : Type) where
  law     : Law Case Out
  witness : Case
  proof   : law.ConsistentAt witness = false

/-- Witness of a Belgian tax cliff (>100% effective marginal tax rate across a 1-EUR step). -/
structure TaxCliffWitness where
  statute       : String
  beforeInput   : Nat
  afterInput    : Nat
  taxBefore     : Nat   -- In EUR
  taxAfter      : Nat   -- In EUR
  marginalJump  : Nat   -- Tax increase for `afterInput - beforeInput` EUR delta
  isCliff       : Bool
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Witness of a circular statutory definition or cross-reference cycle `a -> b -> ... -> a`. -/
structure CircularCycleWitness where
  cycleId : String
  nodes   : List String
  deriving Repr, DecidableEq, BEq, Inhabited

def CircularCycleWitness.isCycle (w : CircularCycleWitness) : Bool :=
  match w.nodes with
  | []       => false
  | [_]      => false
  | h :: _   => w.nodes.getLast? == some h

end BeLaw.Logic.Schemes
