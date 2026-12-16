import BeLaw.Kernel.Basic
import BeLaw.Kernel.Tree
import BeLaw.Kernel.Temporal

namespace BeLaw.Refs

/-- Compact indexed provision entry stored inside a norm's `HeapTree`. -/
structure IndexedProvision where
  artId      : String
  status     : Status
  validStart : Nat
  validEnd   : Nat
  hasNl      : Bool
  hasFr      : Bool
  maxPara    : Nat := 0     -- Highest numbered `§ N` present in this article (0 = unparagraphed)
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Compact indexed norm stored inside the corpus `HeapTree`. -/
structure IndexedNorm where
  normKey      : String
  shortCode    : String
  jurisdiction : Jurisdiction
  status       : Status
  validStart   : Nat
  validEnd     : Nat
  provisions   : HeapTree IndexedProvision
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Cross-reference record with pre-indexed heap codes for O(log n) kernel verification. -/
structure CrossRef where
  refId          : Nat
  fromNormCode   : Nat       -- Heap code of source norm
  fromArtCode    : Nat       -- Heap code of source provision
  fromArtId      : String
  toNormCode     : Nat       -- 0 if target norm does not exist in corpus
  toArtCode      : Nat       -- 0 if target article does not exist in target norm
  targetNormKey  : String
  targetArtId    : String
  rawRef         : String
  isLegacyCode   : Bool      -- True when citing abolished W.Venn., Oud BW, etc.
  targetPara     : Nat := 0  -- Specific `§ N` cited (0 = whole article, >0 = check `targetPara <= prov.maxPara`)
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Kernel-decided outcome of verifying a single cross-reference at date `asOf`. -/
inductive RefOutcome where
  | ok
  | sourceInactive
  | danglingNorm
  | danglingArticle
  | noSuchPara
  | targetNormRepealed
  | targetArtRepealed
  | targetArtSuperseded
  | targetUpcomingSunset
  | staleLegacyCode
  | selfCircular
  deriving Repr, DecidableEq, BEq, Inhabited

/--
  Evaluate a single cross-reference against a heap-indexed corpus at bitemporal date `asOf`
  with sunset horizon `horizonEnd` (e.g. `20281231` to catch upcoming 2027-2028 breaks).
-/
def checkRef (corpus : HeapTree IndexedNorm) (asOf horizonEnd : Nat) (r : CrossRef) : RefOutcome :=
  if r.isLegacyCode then
    .staleLegacyCode
  else if r.fromNormCode == r.toNormCode && r.fromArtCode == r.toArtCode && r.toArtCode != 0 then
    .selfCircular
  else
    match corpus.get? r.toNormCode with
    | none => .danglingNorm
    | some targetNorm =>
      if targetNorm.status == .repealed || Temporal.isAlreadyEndedAt targetNorm.validEnd asOf then
        .targetNormRepealed
      else if r.toArtCode == 0 then
        -- Whole-norm reference (no specific article)
        if r.targetArtId == "" then
          if Temporal.hasUpcomingSunset targetNorm.validEnd asOf horizonEnd then
            .targetUpcomingSunset
          else
            .ok
        else
          .danglingArticle
      else
        match targetNorm.provisions.get? r.toArtCode with
        | none => .danglingArticle
        | some prov =>
          if prov.artId != r.targetArtId then
            .danglingArticle
          else if prov.status == .repealed || Temporal.isAlreadyEndedAt prov.validEnd asOf then
            .targetArtRepealed
          else if prov.status == .superseded then
            .targetArtSuperseded
          else if r.targetPara > 0 && prov.maxPara > 0 && r.targetPara > prov.maxPara then
            .noSuchPara
          else if Temporal.hasUpcomingSunset prov.validEnd asOf horizonEnd then
            .targetUpcomingSunset
          else
            .ok

/-- Verify a batch of cross-references, returning `(refId, outcome)` for all non-`ok` findings. -/
def batchFaults (corpus : HeapTree IndexedNorm) (asOf horizonEnd : Nat) (refs : List CrossRef) :
    List (Nat × RefOutcome) :=
  refs.filterMap fun r =>
    match checkRef corpus asOf horizonEnd r with
    | .ok => none
    | .sourceInactive => none
    | out => some (r.refId, out)

/-- Count how many cross-references in a batch pass cleanly. -/
def batchPassCount (corpus : HeapTree IndexedNorm) (asOf horizonEnd : Nat) (refs : List CrossRef) : Nat :=
  refs.foldl (fun acc r => if checkRef corpus asOf horizonEnd r == .ok then acc + 1 else acc) 0

/-- Theorem: a legacy code reference always yields `.staleLegacyCode`. -/
theorem legacy_always_flagged (corpus : HeapTree IndexedNorm) (asOf horizonEnd : Nat) (r : CrossRef)
    (h : r.isLegacyCode = true) :
    checkRef corpus asOf horizonEnd r = .staleLegacyCode := by
  simp [checkRef, h]

/-- Theorem: a reference with `toNormCode = 0` and non-legacy always yields `.danglingNorm`. -/
theorem zero_norm_dangles (corpus : HeapTree IndexedNorm) (asOf horizonEnd : Nat) (r : CrossRef)
    (hLeg : r.isLegacyCode = false) (hZero : r.toNormCode = 0) (hArt : r.toArtCode = 0) :
    checkRef corpus asOf horizonEnd r = .danglingNorm := by
  simp [checkRef, hLeg, hZero, hArt, HeapTree.get?_zero]

end BeLaw.Refs
