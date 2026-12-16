import BeLaw.Kernel.TextAudit

open BeLaw BeLaw.TextAudit

namespace BeLaw.Gen.CheckText

def impossibleDateClaims : List DateClaim := [
]

def duplicateClaims : List DupDesignation := [
  ⟨1, "2013A11134", "art_i.8", 2⟩,
  ⟨2, "2013A11134", "art_i.9", 2⟩,
  ⟨3, "2013A11134", "art_i.20", 2⟩,
  ⟨4, "2013A11134", "art_n", 2⟩,
  ⟨5, "2013A11134", "art_xv.10/1", 2⟩,
  ⟨6, "codex-1000016", "art_8bis", 2⟩,
  ⟨7, "codex-1000016", "art_2", 2⟩,
  ⟨8, "codex-1000016", "art_3", 2⟩,
  ⟨9, "codex-1000016", "art_4", 2⟩,
  ⟨10, "codex-1000016", "art_5", 2⟩,
  ⟨11, "codex-1000016", "art_6", 2⟩,
  ⟨12, "codex-1000016", "art_7", 2⟩,
  ⟨13, "codex-1000016", "art_8", 2⟩,
  ⟨14, "codex-1000016", "art_10", 2⟩,
  ⟨15, "codex-1000016", "art_11", 2⟩,
  ⟨16, "codex-1000016", "art_12", 2⟩,
  ⟨17, "codex-1000016", "art_13", 2⟩,
  ⟨18, "codex-1000016", "art_14", 2⟩,
  ⟨19, "codex-1000016", "art_15", 2⟩,
  ⟨20, "codex-1000016", "art_16", 2⟩,
  ⟨21, "codex-1000016", "art_17", 2⟩,
  ⟨22, "codex-1000016", "art_18", 2⟩,
  ⟨23, "codex-1000252", "art_1", 2⟩,
  ⟨24, "codex-1000388", "art_44terdecies", 2⟩,
  ⟨26, "codex-1018245", "art_2", 4⟩,
  ⟨27, "codex-1029017", "art_194/1", 2⟩,
  ⟨28, "codex-1029017", "art_194/2", 2⟩
]

def repeatedWordClaims : List RepeatedWordClaim := [
  ⟨25, "codex-1000388", "art_47decies", "de", "de"⟩,
  ⟨29, "fisconet-wib92", "art_v171", "van", "van"⟩,
  ⟨30, "fisconet-wib92", "art_v440", "de", "de"⟩,
  ⟨31, "1992041032", "art_v396", "de", "de"⟩
]

theorem verify_all_impossible_dates : verifyImpossibleDates impossibleDateClaims = true := by decide +kernel
theorem verify_all_duplicates : verifyDuplicates duplicateClaims = true := by decide +kernel
theorem verify_all_repeated_words : verifyRepeatedWords repeatedWordClaims = true := by decide +kernel

end BeLaw.Gen.CheckText
