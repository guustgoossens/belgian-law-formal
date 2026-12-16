import BeLaw.Kernel.Refs
import BeLaw.Gen.FullCorpusIndex

namespace BeLaw.Gen.CheckRefsFaults
open BeLaw BeLaw.Refs BeLaw.Gen.FullCorpusIndex

def structuralFaultRefs : List CrossRef := [
  { refId := 1, fromNormCode := 6, fromArtCode := 38, fromArtId := "art_122", toNormCode := 6, toArtCode := 22, targetNormKey := "2005011238", targetArtId := "art_111", rawRef := "artikel 111, § 3 / article 111, § 3", isLegacyCode := false, targetPara := 3 },
  { refId := 2, fromNormCode := 5, fromArtCode := 36, fromArtId := "art_23", toNormCode := 5, toArtCode := 13, targetNormKey := "1999011160", targetArtId := "art_18", rawRef := "artikel 18, § 14 / l'article 18, § 14", isLegacyCode := false, targetPara := 14 },
  { refId := 3, fromNormCode := 9, fromArtCode := 121, fromArtId := "art_96", toNormCode := 9, toArtCode := 57, targetNormKey := "2021201177", targetArtId := "art_24", rawRef := "artikel 24, § 3 / l'article 24, § 3", isLegacyCode := false, targetPara := 3 },
  { refId := 4, fromNormCode := 4, fromArtCode := 71, fromArtId := "art_37/43", toNormCode := 4, toArtCode := 69, targetNormKey := "1997035456", targetArtId := "art_37/39", rawRef := "artikel 37/39, § 3 / l'article 37/39, § 3", isLegacyCode := false, targetPara := 3 },
  { refId := 5, fromNormCode := 3, fromArtCode := 6, fromArtId := "art_15", toNormCode := 3, toArtCode := 4, targetNormKey := "1994029479", targetArtId := "art_12", rawRef := "artikel 12, § 4 / l'article 12, § 4", isLegacyCode := false, targetPara := 4 },
  { refId := 6, fromNormCode := 1, fromArtCode := 75, fromArtId := "art_23.4", toNormCode := 1, toArtCode := 0, targetNormKey := "1927030201", targetArtId := "art_232", rawRef := "artikel 232 / l'article 232", isLegacyCode := false, targetPara := 0 }
]

theorem structural_ref_faults_verified :
    batchFaults fullCorpusTree 20261216 20281231 structuralFaultRefs =
      [(1, .noSuchPara), (2, .noSuchPara), (3, .noSuchPara), (4, .noSuchPara), (5, .noSuchPara), (6, .danglingArticle)] := by
  decide +kernel

end BeLaw.Gen.CheckRefsFaults
