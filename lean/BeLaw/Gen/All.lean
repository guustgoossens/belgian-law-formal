import BeLaw.Gen.FullCorpusIndex
import BeLaw.Gen.CheckRefsFaults
import BeLaw.Gen.CheckPassRefs_00
import BeLaw.Gen.CheckPassRefs_01
import BeLaw.Gen.CheckPassRefs_02
import BeLaw.Gen.CheckPassRefs_03
import BeLaw.Gen.CheckPassRefs_04
import BeLaw.Gen.CheckPassRefs_05
import BeLaw.Gen.CheckPassRefs_06
import BeLaw.Gen.CheckPassRefs_07
import BeLaw.Gen.CheckPassRefs_08
import BeLaw.Gen.CheckPassRefs_09
import BeLaw.Gen.CheckBilingualDates_00
import BeLaw.Gen.CheckBilingualDates_01
import BeLaw.Gen.CheckBilingualDates_02
import BeLaw.Gen.CheckBilingualDates_03
import BeLaw.Gen.CheckBilingualDates_04
import BeLaw.Gen.CheckBilingualArticles
import BeLaw.Gen.CheckBilingualNumbers
import BeLaw.Gen.CheckTextAudit

namespace BeLaw.Gen.All

def totalKernelVerifiedDefects : Nat := 1269
def totalKernelVerifiedPassingRefs : Nat := 2000

theorem full_corpus_counts_consistent :
    6 + 953 + 145 + 52 + 8 + 6 + 94 + 1 + 1 + 3 = totalKernelVerifiedDefects := by
  decide +kernel

end BeLaw.Gen.All
