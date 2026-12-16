import BeLaw.Kernel.Basic

namespace BeLaw.Competence

/--
  Belgian Constitutional & Fiscal Competence Matrix (Grondwet Art. 134, 143, 170;
  Bijzondere Financieringswet 16 jan. 1989; EU Treaty primacy).
-/
inductive TaxDomain where
  | corporateIncomeTax      -- Vennootschapsbelasting (WIB 92) — exclusively Federal
  | personalIncomeBase      -- Personenbelasting base — Federal (regional opcentiemen/reductions)
  | vat                     -- BTW / TVA — Federal implementing EU Directive 2006/112/EC
  | inheritanceTax          -- Erfbelasting / Droits de succession — Regional (VLG/WAL/BRU)
  | registrationTransfer    -- Verkooprecht / Droits d'enregistrement — Regional (VLG/WAL/BRU)
  | realEstateWithholding   -- Onroerende voorheffing — Regional
  | companyLawAccounting    -- WVV & WER Boek III & KB/WVV — Federal (+ EU Accounting Dir)
  | accountingAdvisory      -- CBN/CNC soft-law interpretation — National advisory body
  | euMutualAssistance      -- DAC / DAC6 — EU Directive transposed by Federal + Regions
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Whether a jurisdiction holds primary legislative competence for a given fiscal/accounting domain. -/
def hasCompetence (j : Jurisdiction) (d : TaxDomain) : Bool :=
  match d with
  | .corporateIncomeTax    => j == .beFed
  | .personalIncomeBase    => j == .beFed || j == .beVlg || j == .beWal || j == .beBru
  | .vat                   => j == .beFed || j == .eu
  | .inheritanceTax        => j == .beVlg || j == .beWal || j == .beBru
  | .registrationTransfer  => j == .beVlg || j == .beWal || j == .beBru
  | .realEstateWithholding => j == .beVlg || j == .beWal || j == .beBru
  | .companyLawAccounting  => j == .beFed || j == .eu
  | .accountingAdvisory    => j == .cbn
  | .euMutualAssistance    => j == .eu || j == .beFed || j == .beVlg || j == .beWal || j == .beBru

/--
  Norm supremacy comparison: does `a` outrank `b` in the Belgian legal order?
  - EU primary/secondary law prevails over conflicting national statutes (Costa v. ENEL / Franco-Suisse Le Ski, Cass. 27 May 1971).
  - Federal and regional legislative norms (Wet, Decreet, Ordonnantie) are EQUAL in rank (equipollentie der normen, GwH)!
  - Legislative norms outrank Royal/Regional Decrees (KB/BVR), which outrank administrative circulars & CBN advisories.
-/
def outranks (a b : AuthorityLevel) : Bool :=
  a.rank > b.rank

/-- Equivalence of Federal Law and Regional Decree (Belgian "equipollentie der normen"). -/
theorem federal_regional_equipollence :
    outranks .legislative .legislative = false := by
  decide +kernel

/-- Cass. 27 May 1971 (Smeerkaasarrest / Franco-Suisse Le Ski): EU law outranks national statutes. -/
theorem le_ski_eu_supremacy :
    outranks .supranational .legislative = true := by
  decide +kernel

/-- Administrative circulars (ComIB 92 / Fisconet+) cannot override statutory law (WIB 92 / VCF). -/
theorem statute_outranks_circular :
    outranks .legislative .administrative = true := by
  decide +kernel

/-- A circular or CBN advisory never overrides an executive Royal Decree (KB/WVV, KB/WIB 92). -/
theorem royal_decree_outranks_cbn :
    outranks .executive .accountingStd = true := by
  decide +kernel

/-- Corporate income tax (VenB) is exclusively a federal competence under Belgian fiscal federalism. -/
theorem venb_exclusively_federal (j : Jurisdiction) :
    hasCompetence j .corporateIncomeTax = true ↔ j = .beFed := by
  cases j <;> decide

end BeLaw.Competence
