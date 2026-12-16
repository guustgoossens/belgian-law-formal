import BeLaw.Kernel.Refs
import BeLaw.Gen.Corpus
import BeLaw.Tax.VenB
import BeLaw.Tax.Regional
import BeLaw.Tax.BTW
import BeLaw.Tax.CapitalAndEdgeCases

open BeLaw BeLaw.Refs BeLaw.Gen

namespace BeLaw.Faults.Exhibits

/-- Verified defect BE-0011: VLC-1000387 Art. 36. -> .danglingArticle -/
theorem exhibit_BE_0011 : checkRef belgianCorpus 20261210 20281231 ⟨3108, 39, 178, "art_36", 39, 0, "codex-1000387", "art_23bis", "artikel 23bis, § 3", false, 3⟩ = .danglingArticle := by
  decide +kernel

/-- Verified defect BE-0013: WVV Art. 3:82/6 -> .danglingArticle -/
theorem exhibit_BE_0013 : checkRef belgianCorpus 20261210 20281231 ⟨1653, 15, 315, "art_3:82/6", 15, 0, "2019A40586", "art_3:85/5", "artikel 3:85/5", false, 0⟩ = .danglingArticle := by
  decide +kernel

/-- Verified defect BE-0022: WBTW Art. 68 -> .staleLegacyCode -/
theorem exhibit_BE_0022 : checkRef belgianCorpus 20261210 20281231 ⟨7627, 53, 81, "art_68", 0, 0, "Wetboek van Koophandel", "", "Wetboek van Koophandel", true, 0⟩ = .staleLegacyCode := by
  decide +kernel

/-- Verified defect BE-0023: WER Art. III.14 -> .staleLegacyCode -/
theorem exhibit_BE_0023 : checkRef belgianCorpus 20261210 20281231 ⟨1283, 14, 49, "art_iii.14", 0, 0, "W.Venn. (1999)", "", "Wetboek van Vennootschappen", true, 0⟩ = .staleLegacyCode := by
  decide +kernel

/-- Verified defect BE-0024: WER Art. III.29 -> .staleLegacyCode -/
theorem exhibit_BE_0024 : checkRef belgianCorpus 20261210 20281231 ⟨1284, 14, 64, "art_iii.29", 0, 0, "W.Venn. (1999)", "", "Wetboek van Vennootschappen", true, 0⟩ = .staleLegacyCode := by
  decide +kernel

end BeLaw.Faults.Exhibits
