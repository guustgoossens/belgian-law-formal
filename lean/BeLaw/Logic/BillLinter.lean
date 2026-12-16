import BeLaw.Kernel.Basic
import BeLaw.Kernel.Tree
import BeLaw.Kernel.Refs

namespace BeLaw.Logic.BillLinter

/--
  Belgian Legislative Amendment / Bill Linter (inspired by Lexifina's Congress Bill Linter,
  adapted to Belgian Wetsontwerpen / Ontwerpen van decreet and Pacium `lawdb` blast radius).
-/
inductive AmendmentOp where
  | repealArticle  (normCode artCode : Nat) (normKey artId : String)
  | repealNorm     (normCode : Nat) (normKey : String)
  | renumberArticle (normCode oldArtCode : Nat) (normKey oldArtId newArtId : String)
  deriving Repr, DecidableEq, BEq, Inhabited

/-- A single breakage caused by a proposed Belgian bill before enactment. -/
structure BrokenInboundRef where
  refId       : Nat
  fromNormKey : String
  fromArtId   : String
  rawRef      : String
  reason      : String
  deriving Repr, DecidableEq, BEq, Inhabited

/--
  Simulate applying a proposed Belgian legislative amendment to a corpus and compute
  every live cross-reference that WOULD break upon enactment if the bill omits consequential edits.
-/
def lintAmendment (allRefs : List Refs.CrossRef) (op : AmendmentOp) : List Nat :=
  match op with
  | .repealArticle normCode artCode _ _ =>
    allRefs.filterMap fun r =>
      if r.toNormCode == normCode && r.toArtCode == artCode && !r.isLegacyCode then
        some r.refId
      else
        none
  | .repealNorm normCode _ =>
    allRefs.filterMap fun r =>
      if r.toNormCode == normCode && !r.isLegacyCode then
        some r.refId
      else
        none
  | .renumberArticle normCode oldArtCode _ _ _ =>
    allRefs.filterMap fun r =>
      if r.toNormCode == normCode && r.toArtCode == oldArtCode && !r.isLegacyCode then
        some r.refId
      else
        none

/-- Count how many inbound citations across Belgian law break if `op` is enacted as drafted. -/
def blastRadiusCount (allRefs : List Refs.CrossRef) (op : AmendmentOp) : Nat :=
  (lintAmendment allRefs op).length

theorem repeal_art_hits_matching_ref (r : Refs.CrossRef) (nc ac : Nat) (nk aid : String)
    (h1 : r.toNormCode = nc) (h2 : r.toArtCode = ac) (h3 : r.isLegacyCode = false) :
    blastRadiusCount [r] (.repealArticle nc ac nk aid) = 1 := by
  simp [blastRadiusCount, lintAmendment, h1, h2, h3]

end BeLaw.Logic.BillLinter
