namespace BeLaw

/--
  Heap-coded balanced binary tree (inspired by `lean-dutch-law`) for O(log n)
  kernel-checked lookups without linear list scans or OOM during `decide +kernel`.
  Heap code convention: root = 1; left child = 2*c; right child = 2*c + 1.
-/
inductive HeapTree (α : Type) where
  | empty : HeapTree α
  | node  : α → HeapTree α → HeapTree α → HeapTree α
  deriving Repr, DecidableEq, BEq, Inhabited

namespace HeapTree

/-- Extract the bit path from root (MSB after leading 1) down to target heap code via pure structural recursion. -/
def pathBitsFuel : Nat → Nat → List Bool → List Bool
  | 0, _, acc        => acc
  | fuel + 1, n, acc =>
    if n ≤ 1 then acc
    else pathBitsFuel fuel (n / 2) ((n % 2 == 1) :: acc)

def pathBits (code : Nat) : List Bool :=
  pathBitsFuel 20 code []

/-- Follow a bit path from the root of a `HeapTree`. -/
def follow {α : Type} : HeapTree α → List Bool → Option α
  | .empty, _            => none
  | .node v _ _, []      => some v
  | .node _ l _, false :: bs => follow l bs
  | .node _ _ r, true :: bs  => follow r bs

/-- O(log n) lookup by 1-based heap code. -/
def get? {α : Type} (t : HeapTree α) (code : Nat) : Option α :=
  if code == 0 then none else follow t (pathBits code)

/-- Count of nodes stored in the tree. -/
def size {α : Type} : HeapTree α → Nat
  | .empty      => 0
  | .node _ l r => 1 + size l + size r

/-- Flatten tree in-order to a list (for audit / enumeration). -/
def toList {α : Type} : HeapTree α → List α
  | .empty      => []
  | .node v l r => v :: (toList l ++ toList r)

theorem get?_zero {α : Type} (t : HeapTree α) : t.get? 0 = none := by
  simp [get?]

theorem get?_one_node {α : Type} (v : α) (l r : HeapTree α) :
    (HeapTree.node v l r).get? 1 = some v := by
  simp [get?, pathBits, pathBitsFuel, follow]

theorem get?_empty {α : Type} (code : Nat) : (HeapTree.empty : HeapTree α).get? code = none := by
  unfold get?
  split
  · rfl
  · cases pathBits code <;> rfl

/--
  Sorted Binary Search Tree keyed by `String` (like `dvns-law`'s `ATree`),
  for O(log n) lookup when heap codes are not pre-indexed.
-/
inductive StrBST (α : Type) where
  | leaf : StrBST α
  | branch : String → α → StrBST α → StrBST α → StrBST α
  deriving Repr, DecidableEq, BEq, Inhabited

def StrBST.find? {α : Type} : StrBST α → String → Option α
  | .leaf, _ => none
  | .branch k v l r, target =>
    if target == k then some v
    else if target < k then StrBST.find? l target
    else StrBST.find? r target

def StrBST.contains {α : Type} (t : StrBST α) (target : String) : Bool :=
  (t.find? target).isSome

end HeapTree

end BeLaw
