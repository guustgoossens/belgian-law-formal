import BeLaw.Kernel.Basic

namespace BeLaw.Logic

/--
  Executable Statutory Rule Kernel (inspired by Lexifina's `Logic/Kernel/Law.lean`,
  extended with Belgian tax brackets, monotonicity, continuity, and cliff analysis).
-/
structure Rule (Case Out : Type) where
  cite   : String
  covers : Case → Bool
  yields : Case → Out

structure Law (Case Out : Type) where
  name  : String
  rules : List (Rule Case Out)
  clash : Out → Out → Bool

/-- All outputs yielded by rules covering a given `Case`. -/
def Law.outputs {Case Out : Type} (L : Law Case Out) (c : Case) : List Out :=
  L.rules.filterMap fun r => if r.covers c then some (r.yields c) else none

/-- A `Law` is Consistent on a case `c` if no two covering rules yield clashing outputs. -/
def Law.ConsistentAt {Case Out : Type} (L : Law Case Out) (c : Case) : Bool :=
  let outs := L.outputs c
  outs.all fun a => outs.all fun b => !L.clash a b

/-- A `Law` is Complete on a case `c` if at least one rule covers `c`. -/
def Law.CompleteAt {Case Out : Type} (L : Law Case Out) (c : Case) : Bool :=
  !(L.outputs c).isEmpty

/-- A `Law` is Determinate on `c` if it is both Complete and Consistent. -/
def Law.DeterminateAt {Case Out : Type} (L : Law Case Out) (c : Case) : Bool :=
  L.CompleteAt c && L.ConsistentAt c

/-- A `Law` is Consistent / Complete / Determinate over a finite domain of test cases. -/
def Law.ConsistentOn {Case Out : Type} (L : Law Case Out) (dom : List Case) : Bool :=
  dom.all L.ConsistentAt

def Law.CompleteOn {Case Out : Type} (L : Law Case Out) (dom : List Case) : Bool :=
  dom.all L.CompleteAt

def Law.DeterminateOn {Case Out : Type} (L : Law Case Out) (dom : List Case) : Bool :=
  dom.all L.DeterminateAt

/--
  Progressive Bracket Partition (used for Belgian PB, VenB, VCF Erfbelasting, Registratierechten).
  Each bracket covers `[lo, hi)` (with `hi = 0` denoting unbounded top bracket `[lo, ∞)`).
  Rates are stored in basis points (`bps`, e.g. `2500` = 25.00%, `2000` = 20.00%, `300` = 3.00%)
  for exact integer arithmetic in the Lean 4 kernel with zero floating-point error!
-/
structure TaxBracket where
  label   : String
  lo      : Nat     -- Inclusive lower bound in EUR
  hi      : Option Nat -- Exclusive upper bound in EUR (`none` = ∞)
  rateBps : Nat     -- Rate in basis points (100 bps = 1%, 10000 bps = 100%)
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Does a `TaxBracket` cover income/base `x`? -/
def TaxBracket.contains (b : TaxBracket) (x : Nat) : Bool :=
  match b.hi with
  | none   => b.lo <= x
  | some h => b.lo <= x && x < h

/-- Check that a bracket schedule starts at 0 and has zero gaps and zero overlaps between adjacent brackets. -/
def isCleanPartition : List TaxBracket → Bool
  | [] => false
  | b :: rest => b.lo == 0 && checkAdj b rest
where
  checkAdj (prev : TaxBracket) : List TaxBracket → Bool
    | [] => prev.hi.isNone
    | next :: rest =>
      match prev.hi with
      | none   => false  -- Unbounded bracket followed by another bracket = overlap!
      | some h => prev.lo < h && h == next.lo && checkAdj next rest

/-- Check that marginal rates are monotonically non-decreasing (progressive schedule). -/
def isProgressive : List TaxBracket → Bool
  | [] => true
  | [_] => true
  | a :: b :: rest => a.rateBps <= b.rateBps && isProgressive (b :: rest)

/--
  Compute exact progressive tax in EUR-cents (or scaled by 10,000 bps) over a bracket list.
  Returns `tax * 10000` (exact integer, zero rounding drift) so exact inequalities are kernel-provable.
-/
def computeBracketTaxScaled (brackets : List TaxBracket) (base : Nat) : Nat :=
  brackets.foldl (fun acc b =>
    if base <= b.lo then acc
    else
      let sliceWidth := match b.hi with
        | none   => base - b.lo
        | some h => (min base h) - b.lo
      acc + sliceWidth * b.rateBps
  ) 0

/-- Rounded-down whole-EUR tax computed from scaled basis-point tax. -/
def computeBracketTaxEur (brackets : List TaxBracket) (base : Nat) : Nat :=
  computeBracketTaxScaled brackets base / 10000

/--
  Cliff / Marginal-Rate-Inversion Detector:
  Given a tax function `f : Nat → Nat` (scaled in bps or EUR) and two adjacent points `x < y`,
  a tax cliff (`>100%` effective marginal tax rate) occurs when `f y - f x > (y - x) * scale`.
-/
def hasCliff (f : Nat → Nat) (x y scale : Nat) : Bool :=
  x < y && f y > f x && (f y - f x) > (y - x) * scale

end BeLaw.Logic
