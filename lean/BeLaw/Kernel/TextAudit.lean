import BeLaw.Kernel.Basic
import BeLaw.Kernel.Temporal

namespace BeLaw.TextAudit

/-- A calendar date occurrence extracted from Belgian statutory prose. -/
structure DateClaim where
  claimId    : Nat
  normKey    : String
  artId      : String
  year       : Nat
  month      : Nat
  day        : Nat
  deriving Repr, DecidableEq, BEq, Inhabited

/-- A publication-vs-deadline pair to test for deadlines already expired at publication. -/
structure DeadlineClaim where
  claimId      : Nat
  normKey      : String
  artId        : String
  pubDate      : Nat    -- YYYYMMDD
  deadlineDate : Nat    -- YYYYMMDD
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Duplicate article designation claim inside a single norm. -/
structure DupDesignation where
  claimId   : Nat
  normKey   : String
  artId     : String
  count     : Nat
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Repeated consecutive word claim (e.g. "de de", "van van", "le le"). -/
structure RepeatedWordClaim where
  claimId   : Nat
  normKey   : String
  artId     : String
  word1     : String
  word2     : String
  deriving Repr, DecidableEq, BEq, Inhabited

def isImpossibleDate (c : DateClaim) : Bool :=
  !Temporal.isValidDate { year := c.year, month := c.month, day := c.day }

def isExpiredDeadline (c : DeadlineClaim) : Bool :=
  Temporal.isExpiredAtPublication c.pubDate c.deadlineDate

def isTrueDuplicate (c : DupDesignation) : Bool :=
  c.count > 1

def isRepeatedWord (c : RepeatedWordClaim) : Bool :=
  c.word1 != "" && c.word1 == c.word2

def verifyImpossibleDates (xs : List DateClaim) : Bool :=
  xs.all isImpossibleDate

def verifyExpiredDeadlines (xs : List DeadlineClaim) : Bool :=
  xs.all isExpiredDeadline

def verifyDuplicates (xs : List DupDesignation) : Bool :=
  xs.all isTrueDuplicate

/-- Bilingual calendar date divergence claim (co-authentic or official Moniteur NL vs FR). -/
structure BilingualDateClaim where
  claimId : Nat
  normKey : String
  artId   : String
  nlDate  : Nat   -- YYYYMMDD
  frDate  : Nat   -- YYYYMMDD
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Unfilled legislative drafting placeholder published verbatim in official statutory text. -/
structure PlaceholderClaim where
  claimId     : Nat
  normKey     : String
  artId       : String
  placeholder : String
  deriving Repr, DecidableEq, BEq, Inhabited

def isBilingualDateMismatch (c : BilingualDateClaim) : Bool :=
  c.nlDate != 0 && c.frDate != 0 && c.nlDate != c.frDate

def isUnfilledPlaceholder (c : PlaceholderClaim) : Bool :=
  c.placeholder != ""

def verifyBilingualDateMismatches (xs : List BilingualDateClaim) : Bool :=
  xs.all isBilingualDateMismatch

def verifyPlaceholders (xs : List PlaceholderClaim) : Bool :=
  xs.all isUnfilledPlaceholder

def verifyRepeatedWords (xs : List RepeatedWordClaim) : Bool :=
  xs.all isRepeatedWord

end BeLaw.TextAudit
