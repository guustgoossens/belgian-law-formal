import BeLaw.Kernel.TextAudit

namespace BeLaw.Gen.CheckTextAudit
open BeLaw.TextAudit

def impossibleDates : List DateClaim := [
  { claimId := 1, normKey := "2016011493", artId := "art_123", year := 2016, month := 12, day := 0 },
  { claimId := 2, normKey := "2016011493", artId := "art_144", year := 2016, month := 12, day := 0 },
  { claimId := 3, normKey := "2021031757", artId := "art_62", year := 2021, month := 9, day := 31 },
  { claimId := 4, normKey := "2021031757", artId := "art_65", year := 2021, month := 9, day := 31 },
  { claimId := 5, normKey := "2016A36660", artId := "art_xii.1", year := 1990, month := 6, day := 31 },
  { claimId := 6, normKey := "2016203973", artId := "art_6", year := 2021, month := 9, day := 31 },
  { claimId := 7, normKey := "2006204246", artId := "art_13", year := 2021, month := 9, day := 31 },
  { claimId := 8, normKey := "1994036156", artId := "art_15", year := 1990, month := 6, day := 31 }
]

def duplicates : List DupDesignation := [
  { claimId := 1, normKey := "2013A11134", artId := "art_i.9", count := 2 },
  { claimId := 2, normKey := "2006009456", artId := "art_26/1", count := 2 },
  { claimId := 3, normKey := "1977012405", artId := "art_15/2", count := 2 },
  { claimId := 4, normKey := "2018014153", artId := "art_69", count := 2 },
  { claimId := 5, normKey := "2006029099", artId := "art_105quinquies", count := 2 },
  { claimId := 6, normKey := "2004029137", artId := "art_44ter", count := 2 }
]

def repeatedWords : List RepeatedWordClaim := [
  { claimId := 1, normKey := "2026002494", artId := "art_22", word1 := "de", word2 := "de" },
  { claimId := 2, normKey := "2026002494", artId := "art_29", word1 := "de", word2 := "de" },
  { claimId := 3, normKey := "2025005504", artId := "art_17", word1 := "de", word2 := "de" },
  { claimId := 4, normKey := "2025005578", artId := "art_216", word1 := "de", word2 := "de" },
  { claimId := 5, normKey := "2024011000", artId := "art_151", word1 := "de", word2 := "de" },
  { claimId := 6, normKey := "2024011000", artId := "art_183", word1 := "de", word2 := "de" },
  { claimId := 7, normKey := "2024006724", artId := "art_2", word1 := "de", word2 := "de" },
  { claimId := 8, normKey := "2024005082", artId := "art_2", word1 := "de", word2 := "de" },
  { claimId := 9, normKey := "2023046943", artId := "art_13", word1 := "de", word2 := "de" },
  { claimId := 10, normKey := "2023043350", artId := "art_2.25.1", word1 := "de", word2 := "de" },
  { claimId := 11, normKey := "2022043277", artId := "art_104", word1 := "de", word2 := "de" },
  { claimId := 12, normKey := "2022043066", artId := "art_4", word1 := "de", word2 := "de" },
  { claimId := 13, normKey := "2022040073", artId := "art_19", word1 := "les", word2 := "les" },
  { claimId := 14, normKey := "2022032179", artId := "art_3", word1 := "de", word2 := "de" },
  { claimId := 15, normKey := "2022015583", artId := "art_63", word1 := "de", word2 := "de" },
  { claimId := 16, normKey := "2021043642", artId := "art_122", word1 := "de", word2 := "de" },
  { claimId := 17, normKey := "2021043642", artId := "art_126", word1 := "de", word2 := "de" },
  { claimId := 18, normKey := "2021034391", artId := "art_25", word1 := "de", word2 := "de" },
  { claimId := 19, normKey := "2020044599", artId := "art_105", word1 := "de", word2 := "de" },
  { claimId := 20, normKey := "2020015282", artId := "art_28", word1 := "de", word2 := "de" },
  { claimId := 21, normKey := "2019042934", artId := "art_99", word1 := "de", word2 := "de" },
  { claimId := 22, normKey := "2019040084", artId := "art_94", word1 := "de", word2 := "de" },
  { claimId := 23, normKey := "2018011795", artId := "art_208", word1 := "du", word2 := "du" },
  { claimId := 24, normKey := "2016011092", artId := "art_307", word1 := "de", word2 := "de" },
  { claimId := 25, normKey := "2016011092", artId := "art_338", word1 := "de", word2 := "de" },
  { claimId := 26, normKey := "2016011092", artId := "art_383", word1 := "de", word2 := "de" },
  { claimId := 27, normKey := "2016009064", artId := "art_221", word1 := "de", word2 := "de" },
  { claimId := 28, normKey := "2016003373", artId := "art_59/5", word1 := "de", word2 := "de" },
  { claimId := 29, normKey := "2016003373", artId := "art_59/8", word1 := "de", word2 := "de" },
  { claimId := 30, normKey := "2016003166", artId := "art_22", word1 := "par", word2 := "par" },
  { claimId := 31, normKey := "2015022159", artId := "art_12", word1 := "de", word2 := "de" },
  { claimId := 32, normKey := "2015000789", artId := "art_2", word1 := "de", word2 := "de" },
  { claimId := 33, normKey := "2014022247", artId := "art_8", word1 := "du", word2 := "du" },
  { claimId := 34, normKey := "2014003229", artId := "art_3", word1 := "du", word2 := "du" },
  { claimId := 35, normKey := "2012003296", artId := "art_3", word1 := "du", word2 := "du" },
  { claimId := 36, normKey := "2012003296", artId := "art_252", word1 := "des", word2 := "des" },
  { claimId := 37, normKey := "2012003296", artId := "art_271/3", word1 := "dans", word2 := "dans" },
  { claimId := 38, normKey := "2010024175", artId := "art_35", word1 := "du", word2 := "du" },
  { claimId := 39, normKey := "2006009456", artId := "art_12", word1 := "de", word2 := "de" },
  { claimId := 40, normKey := "2006009456", artId := "art_60", word1 := "de", word2 := "de" },
  { claimId := 41, normKey := "2002003392", artId := "art_37sexies", word1 := "sur", word2 := "sur" },
  { claimId := 42, normKey := "1999011160", artId := "art_12bis", word1 := "du", word2 := "du" },
  { claimId := 43, normKey := "1994071451", artId := "art_32", word1 := "les", word2 := "les" },
  { claimId := 44, normKey := "1994003019", artId := "art_2.11.8", word1 := "de", word2 := "de" },
  { claimId := 45, normKey := "1990099963", artId := "art_36", word1 := "une", word2 := "une" },
  { claimId := 46, normKey := "1971081607", artId := "art_6", word1 := "les", word2 := "les" },
  { claimId := 47, normKey := "1971062850", artId := "art_3", word1 := "de", word2 := "de" },
  { claimId := 48, normKey := "1967101053", artId := "art_552", word1 := "avec", word2 := "avec" },
  { claimId := 49, normKey := "1967101053", artId := "art_555/1", word1 := "avec", word2 := "avec" },
  { claimId := 50, normKey := "1947061950", artId := "art_m", word1 := "avec", word2 := "avec" },
  { claimId := 51, normKey := "2025009890", artId := "art_2", word1 := "de", word2 := "de" },
  { claimId := 52, normKey := "2024203602", artId := "art_11", word1 := "de", word2 := "de" },
  { claimId := 53, normKey := "2024000604", artId := "art_25", word1 := "de", word2 := "de" },
  { claimId := 54, normKey := "2023048688", artId := "art_13", word1 := "de", word2 := "de" },
  { claimId := 55, normKey := "2023044053", artId := "art_38", word1 := "de", word2 := "de" },
  { claimId := 56, normKey := "2023042704", artId := "art_26", word1 := "de", word2 := "de" },
  { claimId := 57, normKey := "2023042704", artId := "art_28", word1 := "de", word2 := "de" },
  { claimId := 58, normKey := "2023042704", artId := "art_30", word1 := "de", word2 := "de" },
  { claimId := 59, normKey := "2023030243", artId := "art_9", word1 := "de", word2 := "de" },
  { claimId := 60, normKey := "2023030243", artId := "art_73", word1 := "de", word2 := "de" },
  { claimId := 61, normKey := "2022043420", artId := "art_9", word1 := "de", word2 := "de" },
  { claimId := 62, normKey := "2022020069", artId := "art_9", word1 := "de", word2 := "de" },
  { claimId := 63, normKey := "2021030816", artId := "art_8", word1 := "de", word2 := "de" },
  { claimId := 64, normKey := "2020016433", artId := "art_33", word1 := "de", word2 := "de" },
  { claimId := 65, normKey := "2019042103", artId := "art_9", word1 := "de", word2 := "de" },
  { claimId := 66, normKey := "2019042103", artId := "art_10", word1 := "de", word2 := "de" },
  { claimId := 67, normKey := "2019040573", artId := "art_24", word1 := "de", word2 := "de" },
  { claimId := 68, normKey := "2019040370", artId := "art_63", word1 := "de", word2 := "de" },
  { claimId := 69, normKey := "2019011711", artId := "art_3", word1 := "de", word2 := "de" },
  { claimId := 70, normKey := "2018032457", artId := "art_iii.76", word1 := "de", word2 := "de" },
  { claimId := 71, normKey := "2018032186", artId := "art_20", word1 := "de", word2 := "de" },
  { claimId := 72, normKey := "2017010446", artId := "art_19", word1 := "de", word2 := "de" },
  { claimId := 73, normKey := "2014203686", artId := "art_48", word1 := "les", word2 := "les" },
  { claimId := 74, normKey := "2014035709", artId := "art_2.1.34", word1 := "de", word2 := "de" },
  { claimId := 75, normKey := "2013206603", artId := "art_12", word1 := "de", word2 := "de" },
  { claimId := 76, normKey := "2012203962", artId := "art_17", word1 := "les", word2 := "les" },
  { claimId := 77, normKey := "2012202237", artId := "art_36", word1 := "de", word2 := "de" },
  { claimId := 78, normKey := "2012035749", artId := "art_48", word1 := "de", word2 := "de" },
  { claimId := 79, normKey := "2012035076", artId := "art_54", word1 := "du", word2 := "du" },
  { claimId := 80, normKey := "2011035708", artId := "art_x.4", word1 := "de", word2 := "de" },
  { claimId := 81, normKey := "2009035580", artId := "art_4.1.31", word1 := "de", word2 := "de" },
  { claimId := 82, normKey := "2009035356", artId := "art_14", word1 := "par", word2 := "par" },
  { claimId := 83, normKey := "2009035356", artId := "art_192/15", word1 := "de", word2 := "de" },
  { claimId := 84, normKey := "2008204571", artId := "art_2/13", word1 := "des", word2 := "des" },
  { claimId := 85, normKey := "2008203342", artId := "art_58/1", word1 := "de", word2 := "de" },
  { claimId := 86, normKey := "2007201245", artId := "art_25", word1 := "de", word2 := "de" },
  { claimId := 87, normKey := "2005033068", artId := "art_2.8.3", word1 := "du", word2 := "du" },
  { claimId := 88, normKey := "2003200080", artId := "art_76", word1 := "de", word2 := "de" },
  { claimId := 89, normKey := "1999029087", artId := "art_8", word1 := "de", word2 := "de" },
  { claimId := 90, normKey := "1997035456", artId := "art_37viciesquinquies", word1 := "les", word2 := "les" },
  { claimId := 91, normKey := "1997035456", artId := "art_37/57", word1 := "de", word2 := "de" },
  { claimId := 92, normKey := "1997035456", artId := "art_173quinquies/1", word1 := "de", word2 := "de" },
  { claimId := 93, normKey := "1996036088", artId := "art_13", word1 := "la", word2 := "la" },
  { claimId := 94, normKey := "1995035716", artId := "art_16.6.1", word1 := "de", word2 := "de" }
]

def placeholders : List PlaceholderClaim := [
  { claimId := 1, normKey := "2026005724", artId := "art_99", placeholder := "(datum van deze wet)" }
]

theorem impossible_dates_verified : verifyImpossibleDates impossibleDates = true ∧ impossibleDates.length = 8 := by decide +kernel
theorem duplicates_verified : verifyDuplicates duplicates = true ∧ duplicates.length = 6 := by decide +kernel
theorem repeated_words_verified : verifyRepeatedWords repeatedWords = true ∧ repeatedWords.length = 94 := by decide +kernel
theorem placeholders_verified : verifyPlaceholders placeholders = true ∧ placeholders.length = 1 := by decide +kernel

end BeLaw.Gen.CheckTextAudit
