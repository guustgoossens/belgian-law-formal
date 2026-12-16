namespace BeLaw

/-- Belgian & EU legal jurisdictions represented in lawdb and Belgian official portals. -/
inductive Jurisdiction where
  | beFed    -- Federal (Federale overheid / État fédéral)
  | beVlg    -- Flemish Region & Community (Vlaams Gewest / Gemeenschap)
  | beWal    -- Walloon Region (Région wallonne)
  | beBru    -- Brussels-Capital Region (Brussels Hoofdstedelijk Gewest)
  | beCf     -- French Community (Communauté française)
  | beDg     -- German-speaking Community (Deutschsprachige Gemeinschaft)
  | eu       -- European Union (Directives & Regulations)
  | cbn      -- Commissie voor Boekhoudkundige Normen / CNC
  deriving Repr, DecidableEq, BEq, Ord, Inhabited

/-- Norm instrument types across Belgian federal, regional, EU and accounting law. -/
inductive NormType where
  | grondwet          -- Constitution / Grondwet
  | wetboek           -- Code (WIB 92, WVV, WER, WBTW, BW, VCF, ...)
  | wet               -- Federal Act / Wet / Loi
  | decreet           -- Regional/Community Decree / Decreet / Décret
  | ordonnantie       -- Brussels Ordinance / Ordonnantie / Ordonnance
  | kb                -- Royal Decree / Koninklijk Besluit / Arrêté royal
  | mb                -- Ministerial Decree / Ministerieel Besluit
  | besluitReg        -- Regional Government Decree (BVR / AGW / BBR)
  | circulaire        -- Administrative Circular / Circulaire (Fisconet+)
  | commentary        -- Official Commentary (ComIB 92)
  | cbnAdvies         -- CBN / CNC Accounting Advisory
  | euDirective       -- EU Directive (2006/112/EC, 2011/16/EU, ...)
  | euRegulation      -- EU Regulation
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Authority hierarchy level (for Belgian constitutional supremacy & LawDB fusion). -/
inductive AuthorityLevel where
  | constitutional    -- Grondwet / EU Primary Law
  | supranational     -- EU Directives & Regulations (direct effect / transposition)
  | legislative       -- Wet / Bijzondere Wet / Decreet / Ordonnantie / Wetboek
  | executive         -- KB / MB / Besluit Vlaamse Regering
  | administrative    -- Circulaire / ComIB 92 / Ruling / SPW Guidance
  | accountingStd     -- CBN / CNC Advies (soft law, strong judicial persuasion)
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Lifecycle status of a Belgian statutory provision or norm. -/
inductive Status where
  | inForce           -- Currently in force
  | repealed          -- Opgeheven / Abrogé
  | suspended         -- Geschorst / Suspendu (e.g. GwH)
  | annulledGwh       -- Vernietigd door het Grondwettelijk Hof
  | superseded        -- Vervangen / Remplacé (older bitemporal version)
  | future            -- Not yet entered into force
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Co-authentic Belgian official languages + EU English. -/
inductive Lang where
  | nl
  | fr
  | de
  | en
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Source provenance distinguishing live Pacium lawdb vs direct official portals. -/
inductive CorpusOrigin where
  | lawdb
  | justel
  | vlaamseCodex
  | wallex
  | reflexBru
  | fisconet
  | eurlex
  deriving Repr, DecidableEq, BEq, Inhabited

/--
  Canonical Belgian article key.
  Handles Belgian numbering: `art. 215`, `art. 194ter`, `art. 215/1`, `art. 2.7.4.1.1` (VCF), `art. 1:24` (WVV).
  `normId` is a compact numeric norm index; `artCode` is the canonical normalized eId string.
-/
structure Provision where
  artId        : String
  status       : Status
  validStart   : Nat     -- YYYYMMDD (0 = unknown/open start)
  validEnd     : Nat     -- YYYYMMDD (99991231 = open-ended in force)
  hasNl        : Bool
  hasFr        : Bool
  subdivisions : Nat     -- Number of § / leden / alinea's
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Lightweight norm header used inside generated Lean data modules. -/
structure NormMeta where
  normKey      : String  -- NUMAC / ELI / CELEX / codex-id
  shortCode    : String  -- e.g. "WIB92", "WVV", "VCF", "WBTW", "GW"
  title        : String
  jurisdiction : Jurisdiction
  normType     : NormType
  authority    : AuthorityLevel
  origin       : CorpusOrigin
  status       : Status
  validStart   : Nat     -- YYYYMMDD
  validEnd     : Nat     -- YYYYMMDD (99991231 = currently in force)
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Fault taxonomy unifying Lexifina, DVNS-Law (Italy), Dutch, Canadian, and Belgian-specific classes. -/
inductive FaultKind where
  | danglingInternalRef       -- Internal ref to non-existent article in same norm
  | danglingExternalRef       -- External ref to non-existent norm or article
  | refToRepealed             -- Live provision citing an already-repealed article/norm
  | refToSuperseded           -- Citation pointing to superseded LawDB version
  | refToFutureBreak          -- Live ref pointing to article with upcoming sunset date
  | staleLegacyCode           -- Post-2019 live provision citing abolished W.Venn. / Oud BW / legacy KB
  | circularRefChain          -- Direct or indirect circular statutory reference
  | bilingualMissingArticle   -- Article present in NL but absent in FR (or vice versa)
  | bilingualNumericDrift     -- Euro amount / percentage / day count differs between NL & FR
  | bilingualRefDivergence    -- NL and FR texts cite different target articles
  | duplicateDesignation      -- Duplicate article eId within the same norm
  | numberingGap              -- Unexplained article sequence anomaly
  | impossibleDate            -- Non-existent calendar date in statutory text (e.g. 31 april)
  | expiredAtPublication      -- Statutory deadline already expired when published
  | repeatedWord              -- Typographic doubled word in official text ("de de", "van van")
  | logicBoundaryGap          -- Uncovered value at numeric statutory boundary
  | logicBracketOverlap       -- Overlapping numeric brackets producing conflicting rates
  | logicCliffEffect          -- Discontinuous tax cliff / inverted marginal incentive (>100% EMTR)
  | logicContradiction        -- Mutually contradictory statutory rules for the same case
  | logicCompetenceConflict   -- Cross-jurisdiction or EU transposition mismatch
  deriving Repr, DecidableEq, BEq, Inhabited

/-- Certainty / evidence basis for each verified finding. -/
inductive EvidenceBasis where
  | kernelProved              -- Proved directly by Lean 4 kernel (`decide +kernel` or formal proof)
  | structuralWitness         -- Constructive witness checked in Lean 4 over extracted AST
  | bilingualComparison       -- Cross-language NL/FR comparison proved in Lean 4
  deriving Repr, DecidableEq, BEq, Inhabited

def AuthorityLevel.rank : AuthorityLevel → Nat
  | .constitutional => 6
  | .supranational  => 5
  | .legislative    => 4
  | .executive      => 3
  | .administrative => 2
  | .accountingStd  => 1

def Status.isLive : Status → Bool
  | .inForce => true
  | _        => false

end BeLaw
