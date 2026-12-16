import BeLaw.Kernel.Bilingual

namespace BeLaw.Gen.CheckBilingualNumbers
open BeLaw.Bilingual

def pairs : List BilingualPair := [
  { pairId := 1, normKey := "2022043279", shortCode := "2022043279", artId := "art_3", inNl := true, inFr := true, nlNumbers := [6614290000000], frNumbers := [614290000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 2, normKey := "2021021183", shortCode := "2021021183", artId := "art_15", inNl := true, inFr := true, nlNumbers := [809210000], frNumbers := [1809210000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 3, normKey := "2021021183", shortCode := "2021021183", artId := "art_16", inNl := true, inFr := true, nlNumbers := [232657200], frNumbers := [6232657200], nlRefTargets := [], frRefTargets := [] },
  { pairId := 4, normKey := "2016031901", shortCode := "2016031901", artId := "art_3", inNl := true, inFr := true, nlNumbers := [669], frNumbers := [6690000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 5, normKey := "2015003086", shortCode := "2015003086", artId := "art_30", inNl := true, inFr := true, nlNumbers := [255000000000], frNumbers := [285000000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 6, normKey := "2014003195", shortCode := "2014003195", artId := "art_94", inNl := true, inFr := true, nlNumbers := [50000000000], frNumbers := [50000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 7, normKey := "2013A27132", shortCode := "WAALS-WETBOEK-VAN-", artId := "art_10/5", inNl := true, inFr := true, nlNumbers := [162859090000], frNumbers := [168259090000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 8, normKey := "2005003629", shortCode := "2005003629", artId := "art_4", inNl := true, inFr := true, nlNumbers := [33000000], frNumbers := [33000000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 9, normKey := "2004003030", shortCode := "2004003030", artId := "art_2.25.6", inNl := true, inFr := true, nlNumbers := [1698549340000], frNumbers := [1698549240000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 10, normKey := "2003003535", shortCode := "2003003535", artId := "art_6", inNl := true, inFr := true, nlNumbers := [44867712190000], frNumbers := [44867112190000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 11, normKey := "2002031140", shortCode := "2002031140", artId := "art_2", inNl := true, inFr := true, nlNumbers := [18647013000], frNumbers := [18467013000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 12, normKey := "2002003575", shortCode := "2002003575", artId := "art_5", inNl := true, inFr := true, nlNumbers := [322252], frNumbers := [322262], nlRefTargets := [], frRefTargets := [] },
  { pairId := 13, normKey := "2002003497", shortCode := "2002003497", artId := "art_15", inNl := true, inFr := true, nlNumbers := [44867712190000], frNumbers := [44867112190000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 14, normKey := "1974080250", shortCode := "1974080250", artId := "art_27bis", inNl := true, inFr := true, nlNumbers := [186257000], frNumbers := [186527000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 15, normKey := "1963062605", shortCode := "1963062605", artId := "art_15", inNl := true, inFr := true, nlNumbers := [400000], frNumbers := [600000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 16, normKey := "2025006092", shortCode := "2025006092", artId := "art_10", inNl := true, inFr := true, nlNumbers := [377190000000], frNumbers := [327190000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 17, normKey := "2025001466", shortCode := "2025001466", artId := "art_42", inNl := true, inFr := true, nlNumbers := [377190000000], frNumbers := [327190000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 18, normKey := "2023030576", shortCode := "2023030576", artId := "art_123", inNl := true, inFr := true, nlNumbers := [2974720000], frNumbers := [2974720000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 19, normKey := "2022031332", shortCode := "2022031332", artId := "art_19", inNl := true, inFr := true, nlNumbers := [3750000], frNumbers := [3750000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 20, normKey := "2022020069", shortCode := "2022020069", artId := "art_28", inNl := true, inFr := true, nlNumbers := [36878960000000], frNumbers := [38399200000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 21, normKey := "2021041361", shortCode := "2021041361", artId := "art_15", inNl := true, inFr := true, nlNumbers := [108921246134300], frNumbers := [108921246134200], nlRefTargets := [], frRefTargets := [] },
  { pairId := 22, normKey := "2021032652", shortCode := "2021032652", artId := "art_47", inNl := true, inFr := true, nlNumbers := [4700000000], frNumbers := [470000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 23, normKey := "2021032652", shortCode := "2021032652", artId := "art_48", inNl := true, inFr := true, nlNumbers := [2056400000], frNumbers := [1957030000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 24, normKey := "2021030325", shortCode := "2021030325", artId := "art_118", inNl := true, inFr := true, nlNumbers := [2974720000], frNumbers := [2974720000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 25, normKey := "2020030906", shortCode := "2020030906", artId := "art_12", inNl := true, inFr := true, nlNumbers := [800281027428400], frNumbers := [80281027428400], nlRefTargets := [], frRefTargets := [] },
  { pairId := 26, normKey := "2020030909", shortCode := "2020030909", artId := "art_5", inNl := true, inFr := true, nlNumbers := [678412419341700], frNumbers := [672419341700], nlRefTargets := [], frRefTargets := [] },
  { pairId := 27, normKey := "2020030911", shortCode := "2020030911", artId := "art_12", inNl := true, inFr := true, nlNumbers := [85625127026700], frNumbers := [90126429559200], nlRefTargets := [], frRefTargets := [] },
  { pairId := 28, normKey := "2020030154", shortCode := "2020030154", artId := "art_106", inNl := true, inFr := true, nlNumbers := [2974720000], frNumbers := [2974720000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 29, normKey := "2019042944", shortCode := "2019042944", artId := "art_1", inNl := true, inFr := true, nlNumbers := [107511980000000], frNumbers := [105657230000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 30, normKey := "2019013214", shortCode := "2019013214", artId := "art_4", inNl := true, inFr := true, nlNumbers := [10000000000000], frNumbers := [10000000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 31, normKey := "2019012343", shortCode := "2019012343", artId := "art_5", inNl := true, inFr := true, nlNumbers := [800000000], frNumbers := [800000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 32, normKey := "2019011559", shortCode := "2019011559", artId := "art_38", inNl := true, inFr := true, nlNumbers := [200000000], frNumbers := [200000000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 33, normKey := "2017070163", shortCode := "2017070163", artId := "art_6", inNl := true, inFr := true, nlNumbers := [332990000], frNumbers := [332990000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 34, normKey := "2017040033", shortCode := "2017040033", artId := "art_49", inNl := true, inFr := true, nlNumbers := [50000000], frNumbers := [25000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 35, normKey := "2014027280", shortCode := "2014027280", artId := "art_7", inNl := true, inFr := true, nlNumbers := [324010000000], frNumbers := [323640000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 36, normKey := "2012027186", shortCode := "2012027186", artId := "art_10", inNl := true, inFr := true, nlNumbers := [9000000000], frNumbers := [18000000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 37, normKey := "2009035356", shortCode := "2009035356", artId := "art_229", inNl := true, inFr := true, nlNumbers := [1250000000], frNumbers := [125000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 38, normKey := "2008029325", shortCode := "2008029325", artId := "art_37", inNl := true, inFr := true, nlNumbers := [489100100], frNumbers := [489100400], nlRefTargets := [], frRefTargets := [] },
  { pairId := 39, normKey := "2008027024", shortCode := "2008027024", artId := "art_81", inNl := true, inFr := true, nlNumbers := [60000000000], frNumbers := [53000000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 40, normKey := "2008027024", shortCode := "2008027024", artId := "art_92", inNl := true, inFr := true, nlNumbers := [2974720000], frNumbers := [2974720000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 41, normKey := "2007029054", shortCode := "2007029054", artId := "art_6", inNl := true, inFr := true, nlNumbers := [535710000], frNumbers := [535713000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 42, normKey := "2005029176", shortCode := "2005029176", artId := "art_54", inNl := true, inFr := true, nlNumbers := [509771300], frNumbers := [509971300], nlRefTargets := [], frRefTargets := [] },
  { pairId := 43, normKey := "2003036268", shortCode := "2003036268", artId := "art_83", inNl := true, inFr := true, nlNumbers := [132454102400], frNumbers := [130631850000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 44, normKey := "2003036271", shortCode := "2003036271", artId := "art_50", inNl := true, inFr := true, nlNumbers := [49080000000], frNumbers := [49085000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 45, normKey := "2003035548", shortCode := "2003035548", artId := "art_144", inNl := true, inFr := true, nlNumbers := [2505000000], frNumbers := [2500000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 46, normKey := "2002028042", shortCode := "2002028042", artId := "art_20", inNl := true, inFr := true, nlNumbers := [284280000000], frNumbers := [284680000000], nlRefTargets := [], frRefTargets := [] },
  { pairId := 47, normKey := "1993029570", shortCode := "1993029570", artId := "art_20", inNl := true, inFr := true, nlNumbers := [177414200], frNumbers := [71414200], nlRefTargets := [], frRefTargets := [] },
  { pairId := 48, normKey := "2011A27223", shortCode := "WAALS-WETBOEK-VAN-", artId := "art_694/38", inNl := true, inFr := true, nlNumbers := [10], frNumbers := [15], nlRefTargets := [], frRefTargets := [] },
  { pairId := 49, normKey := "1996021236", shortCode := "1996021236", artId := "art_36", inNl := true, inFr := true, nlNumbers := [25], frNumbers := [26], nlRefTargets := [], frRefTargets := [] },
  { pairId := 50, normKey := "2018202063", shortCode := "2018202063", artId := "art_49", inNl := true, inFr := true, nlNumbers := [10], frNumbers := [15], nlRefTargets := [], frRefTargets := [] },
  { pairId := 51, normKey := "2009029098", shortCode := "2009029098", artId := "art_86", inNl := true, inFr := true, nlNumbers := [6000], frNumbers := [600], nlRefTargets := [], frRefTargets := [] },
  { pairId := 52, normKey := "1999029442", shortCode := "1999029442", artId := "art_57", inNl := true, inFr := true, nlNumbers := [450], frNumbers := [405], nlRefTargets := [], frRefTargets := [] }
]

theorem all_verified :
    pairs.all (fun p => checkParity p == .numericDivergence) = true ∧ pairs.length = 52 := by
  decide +kernel

end BeLaw.Gen.CheckBilingualNumbers
