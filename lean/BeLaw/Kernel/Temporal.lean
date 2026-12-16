import BeLaw.Kernel.Basic

namespace BeLaw.Temporal

/-- Structured Gregorian date for calendar validation and bitemporal predicates. -/
structure CalDate where
  year  : Nat
  month : Nat
  day   : Nat
  deriving Repr, DecidableEq, BEq, Ord, Inhabited

/-- Encode `CalDate` as `YYYYMMDD` integer for fast kernel comparisons. -/
def CalDate.toNat (d : CalDate) : Nat :=
  d.year * 10000 + d.month * 100 + d.day

/-- Decode `YYYYMMDD` integer back into `CalDate`. -/
def CalDate.ofNat (n : Nat) : CalDate :=
  { year := n / 10000, month := (n / 100) % 100, day := n % 100 }

/-- Exact Gregorian leap-year predicate. -/
def isLeapYear (y : Nat) : Bool :=
  (y % 4 == 0 && y % 100 != 0) || (y % 400 == 0)

/-- Maximum valid day in a given `(year, month)` in the Gregorian calendar. -/
def daysInMonth (y m : Nat) : Nat :=
  match m with
  | 1 | 3 | 5 | 7 | 8 | 10 | 12 => 31
  | 4 | 6 | 9 | 11              => 30
  | 2                           => if isLeapYear y then 29 else 28
  | _                           => 0

/-- Decidable check that a date actually exists on the Gregorian calendar (catches e.g. "31 april"). -/
def isValidDate (d : CalDate) : Bool :=
  d.year >= 1830 && d.year <= 2100 &&
  d.month >= 1 && d.month <= 12 &&
  d.day >= 1 && d.day <= daysInMonth d.year d.month

/--
  Bitemporal validity predicate matching Pacium `lawdb`'s SnapshotLast semantics:
  `validStart <= asOf < validEnd`.
-/
def isInForceAt (validStart validEnd asOf : Nat) : Bool :=
  validStart <= asOf && asOf < validEnd

/-- Check whether a provision was already repealed/ended on or before `asOf`. -/
def isAlreadyEndedAt (validEnd asOf : Nat) : Bool :=
  validEnd != 99991231 && validEnd <= asOf

/-- Check whether a provision has a scheduled sunset between `asOf` and `horizonEnd`. -/
def hasUpcomingSunset (validEnd asOf horizonEnd : Nat) : Bool :=
  validEnd != 99991231 && asOf < validEnd && validEnd <= horizonEnd

/-- Check whether a statutory deadline was already expired on the date the norm was published. -/
def isExpiredAtPublication (pubDate deadlineDate : Nat) : Bool :=
  pubDate > 0 && deadlineDate > 0 && deadlineDate < pubDate

/-- Approximate whole years elapsed between two `YYYYMMDD` dates (for broken-ref age analysis). -/
def yearsBetween (earlier later : Nat) : Nat :=
  if later <= earlier then 0
  else (later / 10000) - (earlier / 10000)

-- Core temporal soundness theorems proved in Lean 4 kernel

theorem april31_invalid (y : Nat) :
    isValidDate { year := y, month := 4, day := 31 } = false := by
  simp [isValidDate, daysInMonth]

theorem feb29_2025_invalid :
    isValidDate { year := 2025, month := 2, day := 29 } = false := by
  decide +kernel

theorem feb29_2024_valid :
    isValidDate { year := 2024, month := 2, day := 29 } = true := by
  decide +kernel

theorem snapshotLast_exclusive_end (s e : Nat) :
    isInForceAt s e e = false := by
  simp [isInForceAt]

theorem openEnded_never_alreadyEnded (asOf : Nat) :
    isAlreadyEndedAt 99991231 asOf = false := by
  simp [isAlreadyEndedAt]

end BeLaw.Temporal
