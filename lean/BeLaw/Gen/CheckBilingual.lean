import BeLaw.Kernel.Bilingual

open BeLaw BeLaw.Bilingual

namespace BeLaw.Gen.CheckBilingual

def pairs : List BilingualPair := [
  ⟨1, "1992003823", "BTW-KB1", "art_13ter", true, false, [], [], [], []⟩,
  ⟨2, "1980080802", "BWHI", "art_235", false, true, [], [], [], []⟩,
  ⟨3, "2019011967", "KB-WVV", "art_3:188", true, true, [10, 25, 31], [25, 31], [], []⟩,
  ⟨4, "2019011967", "KB-WVV", "art_6:9", true, true, [10, 81], [81], [], []⟩,
  ⟨5, "2013A11134", "WER", "art_vii.209", true, true, [30, 40, 20000], [20000], [], []⟩,
  ⟨6, "2013A11134", "WER", "art_ii.1", false, true, [], [], [], []⟩,
  ⟨7, "2013A11134", "WER", "art_vii.4/5droitfutur", false, true, [], [], [], []⟩,
  ⟨8, "2013A11134", "WER", "art_vii.216/77", false, true, [], [], [], []⟩,
  ⟨9, "2013A11134", "WER", "art_xv.30/3", false, true, [], [], [], []⟩,
  ⟨10, "2019A40586", "WVV", "art_3:6/1", true, true, [450000, 900000, 25000000, 50000000], [450000, 900000], [], []⟩,
  ⟨11, "2019A40586", "WVV", "art_9:14/1", false, true, [], [], [], []⟩,
  ⟨12, "1969070305", "WBTW", "art_7", true, false, [], [], [], []⟩,
  ⟨13, "1969070305", "WBTW", "art_73decies", true, true, [40000, 4000000], [5000, 40000, 500000, 4000000], [], []⟩
]

theorem verify_bilingual_parity : parityFaults pairs = [(1, .missingInFr), (2, .missingInNl), (3, .numericDivergence), (4, .numericDivergence), (5, .numericDivergence), (6, .missingInNl), (7, .missingInNl), (8, .missingInNl), (9, .missingInNl), (10, .numericDivergence), (11, .missingInNl), (12, .missingInFr), (13, .numericDivergence)] := by
  decide +kernel

end BeLaw.Gen.CheckBilingual
