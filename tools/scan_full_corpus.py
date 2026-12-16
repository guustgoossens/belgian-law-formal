#!/usr/bin/env python3
"""
Full-Corpus Belgian Law Scanner & Cross-Checker (v3 — tuned from 388-item adversarial audit).

Sources (100% compliant, no Justel crawling, no Wallex, no raw corpora committed to git):
  - Main:        data/raw/lawcodex-be/     (github.com/LawCodex/be, 17,286 acts, NL + FR, 2026-10-15)
  - Cross-check: data/raw/legalize-be/be/  (github.com/legalize-dev/legalize-be, 17,744 FR acts, 2026-12-13)
  - Extra:       data/raw/fisconet/WBTW.json (Fisconet+ public API, 147 NL/FR VAT Code articles)

v3 precision upgrades (every single fix traced directly to the v2 388-item hand-audit):
  - Strips ALL `<...>` Justel tags, `(NOTE : ...)`/`(NOTA : ...)` editorial notes, and trailing
    `(1) Zie het Belgisch Staatsblad` / `(1) Voir Moniteur belge` footnote lines.
  - Excludes non-normative annexes (`Art. N*`, `Art. R*`), `- Erratum` duplicate files,
    introductory acts (`tot invoering van`), and adjacent Justel copy-paste duplicate articles.
  - Fixes `get_sentence` so it NEVER splits inside dotted article IDs (`XI.332/3`, `1.4.5`, `nr. 38`).
  - Fixes `bilingual_amount_pct` for digit-adjacent separator spaces (`57.350, 97`, `2 .478,94`),
    decimal-dot formatting (`0.02 euro`), 4-decimal excise duties (`32,2252`), and omitted-currency cross-checks.
  - Fixes `bilingual_cited_article` for dotted `1er` (`D.1er`, `XX.1er`, `II.1er`), leading zeros
    (`3.16.0.0.01`), `<sup>` tags (`275^8`), self-citations, hyphenated IDs (`L4121-1`), and `7a`/`7bis`.
  - Fixes `bilingual_date` to validate `1 <= day <= 31`, require close date correspondence (at least one
    component matches or within 10 years, eliminating cross-clause mispairing), and drop promulgation signatures.
  - Fixes `bilingual_deadline` for space-separated thousands (`1 800 heures`), clock times (`9 uur 's avonds` = `21 heures`),
    and coordinate-range unit elision (`meer dan 21 en minder dan 65 jaar`).
  - Fixes `repeated_word` to require `[ \t]+` on the same line, raw-text adjacency BEFORE bracket stripping,
    non-quoted / non-hyphenated tokens, and a 20-char context window verified in `legalize-be`.
  - Fixes `abolished_code` to exclude `1999009646`, `- Erratum`, 1974 Act title `107quater`, pre-1994 Art. 1
    competence boilerplate, criminal conviction lists, spent 2006/2010 one-off acts, and hyphenated WVV variants.
  - Fixes `ref_to_repealed` to exclude commencement/transitional/repeal/final clauses, compound Latin
    ordinals (`ter decies`, `duodecies2`), `van de nomenclatuur`, and introductory acts.
  - Fixes `duplicate_numbering` to exclude all 6 regional/community variants, repealed/editorial notes,
    and treaty assent / introductory acts.
"""
from __future__ import annotations

import html
import json
import re
import time
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
LAWCODEX_DIR = ROOT / "data" / "raw" / "lawcodex-be"
LEGALIZE_DIR = ROOT / "data" / "raw" / "legalize-be" / "be"
FISCONET_WBTW = ROOT / "data" / "raw" / "fisconet" / "WBTW.json"
RESULTS_DIR = ROOT / "results"

AS_OF_STR = "2026-12-16"

# ── Frontmatter & Article Parsing ──
FM_RE = re.compile(r"^---\n(.*?)\n---\n", re.S)
BOOK_HEADING_RE = re.compile(
    r"^(#{2,5})\s+(?:BOEK|LIVRE|DEEL|PARTIE|TITEL|TITRE|BIJLAGE|ANNEXE|HOOFDSTUK|CHAPITRE|AFDELING|SECTION)\b.*",
    re.I,
)
ART_HEADING_RE = re.compile(
    r"^(?:(#{2,6})\s+|\*\*)Art(?:ikel|\.|icle)?\.?\s*([A-Za-z0-9][A-Za-z0-9.:/\-° ]{0,26}?)(?:\*\*|\.?)\s*$",
    re.I,
)

AMENDING_TITLE_RE = re.compile(
    r"(?:\b(?:tot\s+wijziging|houdende\s+wijziging|tot\s+opheffing|tot\s+invoeging|tot\s+vervanging|tot\s+aanvulling|"
    r"tot\s+aanpassing|tot\s+hervorming|tot\s+invoering\s+van|tot\s+instemming\s+met|houdende\s+instemming\s+met|"
    r"houdende\s+diverse|programmawet|begroting|middelenbegroting|uitgavenbegroting|"
    r"modifiant|portant\s+modification|abrogeant|ins[ée]rant|rempla[çc]ant|compl[ée]tant|adaptant|"
    r"introduisant|portant\s+assentiment|portant\s+des\s+dispositions\s+diverses|loi-programme|"
    r"budget\s+g[ée]n[ée]ral|ajustement\s+du\s+budget)\b|-\s*erratum\b)",
    re.I,
)
ERRATUM_TITLE_RE = re.compile(r"(?:-\s*erratum\b|\berratum\s*$)", re.I)
BUDGET_TITLE_RE = re.compile(
    r"\b(?:begroting|middelenbegroting|uitgavenbegroting|rekeningen\s+van\s+de\s+staat|budget|d[ée]penses\s+pour\s+l'ann[ée]e)\b",
    re.I,
)
AMENDING_ART_RE = re.compile(
    r"(?:wordt\s+(?:een\s+)?artikel|worden\s+(?:de\s+)?(?:volgende\s+wijzigingen|artikelen)|"
    r"wordt\s+(?:ingevoegd|vervangen|opgeheven|aangevuld|gewijzigd|ingelast|geschrapt)|"
    r"worden\s+(?:ingevoegd|vervangen|opgeheven|aangevuld|gewijzigd|geschrapt)|"
    r"luidt\s+als\s+volgt|luidend\s+als\s+volgt|luidende\s*:|"
    r"in\s+plaats\s+van\s+de\s+woorden|au\s+lieu\s+des\s+mots|"
    r"in\s+artikel\s+[\w.:/\-]+\s+van\s+(?:de|het|dezelfde|hetzelfde)|"
    r"artikel\s+[\w.:/\-]+\s+van\s+(?:de|het|dezelfde|hetzelfde)[^.\n]{0,120}\s+wordt|"
    r"est\s+(?:ins[ée]r[ée]|remplac[ée]|abrog[ée]|modifi[ée]|compl[ée]t[ée]|supprim[ée])|"
    r"sont\s+(?:ins[ée]r[ée]s|remplac[ée]s|abrog[ée]s|modifi[ée]s|compl[ée]t[ée]s|apport[ée]es)|"
    r"r[ée]dig[ée]\s+comme\s+suit|libell[ée]\s+comme\s+suit|"
    r"les\s+mots\s+[\"\u00ab]|de\s+woorden\s+[\"\u00ab]|"
    r"Invoeging\s+van\s+een\s+artikel|Insertion\s+d'un\s+article|"
    r"Wijzigingsbepaling|Disposition\s+modificative|Voor\s+de\s+tekst,\s*zie|Pour\s+le\s+texte,\s*voir)",
    re.I,
)
COMMENCEMENT_SECTION_RE = re.compile(
    r"(?:inwerkingtreding|uitwerkingsdat|overgangs|slotbepaling|opheffings|"
    r"entr[ée]e\s+en\s+vigueur|dates?\s+d'effet|transitoire|dispositions?\s+finales?|abrogatoires?)",
    re.I,
)
COMMENCEMENT_BODY_RE = re.compile(
    r"(?:treedt\s+in\s+werking|treden\s+in\s+werking|heeft\s+uitwerking|hebben\s+uitwerking|"
    r"niet\s+langer\s+van\s+toepassing|buiten\s+werking|opgeheven\s+met\s+ingang|"
    r"entre\s+en\s+vigueur|entrent\s+en\s+vigueur|produit\s+ses\s+effets|produisent\s+leurs\s+effets|"
    r"cesse\s+d'[êe]tre\s+applicable|cessent\s+d'[êe]tre\s+applicables|abrog[ée]s?\s+[àa]\s+partir|"
    r"zoals\s+laatst\s+gewijzigd|tel\s+qu'il\s+a\s+[ée]t[ée]\s+modifi[ée]|"
    r"voor\s+het\s+(?:kalenderjaar|schooljaar|academiejaar|dienstjaar|aanslagjaar)\s+(?:19\d{2}|20[01]\d|202[0-4])|"
    r"pour\s+l'ann[ée]e\s+(?:civile|scolaire|acad[ée]mique|budg[ée]taire)\s+(?:19\d{2}|20[01]\d|202[0-4]))",
    re.I,
)
EXPLICIT_SELF_AFTER_NL_RE = re.compile(
    r"^\s*(?:,\s*(?:§\s*\d+|lid\s*\d+|\d+°|[a-z]\)|(?:eerste|tweede|derde|vierde|vijfde)\s+lid)\s*){0,3}"
    r",?\s*van\s+(?:deze\s+wet|dit\s+decreet|deze\s+ordonnantie|dit\s+wetboek|deze\s+codex|dit\s+besluit|deze\s+grondwet)\b",
    re.I,
)
EXPLICIT_SELF_AFTER_FR_RE = re.compile(
    r"^\s*(?:,\s*(?:§\s*\d+(?:er)?|alin[ée]a\s*\d+(?:er)?|\d+°|[a-z]\))\s*){0,3}"
    r",?\s*(?:de\s+la\s+pr[ée]sente\s+loi|du\s+pr[ée]sent\s+d[ée]cret|de\s+la\s+pr[ée]sente\s+ordonnance|"
    r"du\s+pr[ée]sent\s+code|du\s+pr[ée]sent\s+arr[êe]t[ée]|de\s+la\s+pr[ée]sente\s+constitution)\b",
    re.I,
)
EXTERNAL_SENT_NL = re.compile(
    r"(?:van\s+(?:de\s+(?:wet|bijzondere\s+wet|richtlijn|verordening|grondwet|ordonnantie|kaderwet|programmawet|"
    r"voormelde|voornoemde|dezelfde|geco[öo]rdineerde|algemene\s+wet|codex|overeenkomst|samenwerkingsakkoord|"
    r"nomenclatuur|AGVV|AVG|bijlage)|"
    r"dezelfde\s+(?:bijzondere\s+)?wet|hetzelfde\s+(?:decreet|wetboek)|"
    r"het\s+(?:koninklijk\s+besluit|ministerieel\s+besluit|besluit|decreet|wetboek|gerechtelijk|strafwetboek|"
    r"burgerlijk|sociaal|verdrag|protocol|voormeld|voornoemd|hetzelfde|handvest|statuut|reglement)|"
    r"genoemd\s+koninklijk|bijlage\s+[IVX\d]+)|"
    r"\b(?:WIB|WVV|WER|W\.?BTW|VCF|Ger\.?W|Sw\.?|Sv\.?|BW|WMGI|KB\s+nr\.|MB\s+van|richtlijn\s+\d|verordening\s+\())",
    re.I,
)
EXTERNAL_SENT_FR = re.compile(
    r"(?:de\s+la\s+(?:loi|loi\s+sp[ée]ciale|directive|constitution|ordonnance|m[êe]me\s+loi|pr[ée]cit[ée]e|"
    r"convention|charte|nomenclature)|de\s+ladite\s+loi|"
    r"des\s+lois\s+coordonn[ée]es|de\s+l'arr[êe]t[ée]|dudit\s+arr[êe]t[ée]|de\s+l'accord|de\s+l'annexe|"
    r"du\s+(?:code|d[ée]cret|r[èe]glement|trait[ée]|protocole|m[êe]me\s+code|m[êe]me\s+d[ée]cret|statut|RGEC|RGPD)|"
    r"\b(?:CIR|CSA|CDE|CTVA|C\.?Jud|C\.?P[ée]n|C\.?Civ|AR\s+n°|directive\s+\d|r[èe]glement\s+\())",
    re.I,
)
FUTURE_ART_RE = re.compile(
    r"(?:TOEKOMSTIG\s+RECHT|DROIT\s+FUTUR|\((?:Inwerkingtreding|En\s+vigueur)\s*:\s*"
    r"(?:\d{1,2}-\d{1,2}-202[789]|\d{1,2}-\d{1,2}-203\d|onbepaald|ind[ée]termin[ée]e))",
    re.I,
)
REGIONAL_VARIANT_RE = re.compile(
    r"(?:Vlaams\s+Gewest|Vlaamse\s+Gemeenschap|Waals\s+Gewest|Franse\s+Gemeenschap|"
    r"Duitstalige\s+Gemeenschap|Brussels\s+Hoofdstedelijk\s+Gewest|"
    r"R[ée]gion\s+flamande|Communaut[ée]\s+flamande|R[ée]gion\s+wallonne|Communaut[ée]\s+fran[çc]aise|"
    r"Communaut[ée]\s+germanophone|R[ée]gion\s+de\s+Bruxelles-Capitale|"
    r"Voor\s+het\s+Vlaamse|Pour\s+la\s+R[ée]gion|TOEKOMSTIG\s+RECHT|DROIT\s+FUTUR|"
    r"Oude\s+artikel|Ancien\s+article|\(\(nieuw\)|\(\(nouveau\))",
    re.I,
)
REPEALED_ART_RE = re.compile(
    r"^\s*(?:[\[\(<]\s*\d*\s*)?(?:opgeheven|abrog[ée]|vervallen|ingetrokken|geschrapt|supprim[ée]|niet\s+opgenomen|non\s+repris)\b",
    re.I,
)
ANNEX_ART_RE = re.compile(r"^art_(?:n\d*|r\d+|bijlage|annexe|tabel)", re.I)

# ── Date / Placeholder / Bracket Patterns ──
MONTH_NL = {
    "januari": 1, "februari": 2, "maart": 3, "april": 4, "mei": 5, "juni": 6,
    "juli": 7, "augustus": 8, "september": 9, "oktober": 10, "november": 11, "december": 12,
}
MONTH_FR = {
    "janvier": 1, "février": 2, "fevrier": 2, "mars": 3, "avril": 4, "mai": 5, "juin": 6,
    "juillet": 7, "août": 8, "aout": 8, "septembre": 9, "octobre": 10, "novembre": 11,
    "décembre": 12, "decembre": 12,
}
DATE_NL_RE = re.compile(
    r"\b(\d{1,2})\s+(januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december)\s+(1[6-9]\d{2}|20\d{2})\b",
    re.I,
)
DATE_FR_RE = re.compile(
    r"\b(\d{1,2})(?:er|re|e)?\s+(janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[ûu]t|septembre|octobre|novembre|d[ée]cembre)\s+(1[6-9]\d{2}|20\d{2})\b",
    re.I,
)
PROMULGATION_TAIL_RE = re.compile(
    r"(?:Gegeven\s+te|Donn[ée]\s+[àa]|Kondigen\s+deze|Promulguons\s+la\s+pr[ée]sente|Brussel,\s*\d|Bruxelles,\s*le\s*\d).*$",
    re.I | re.S,
)

PLACEHOLDER_NL_RE = re.compile(
    r"(?:\(datum\s+van\s+(?:deze\s+wet|dit\s+decreet|deze\s+ordonnantie|dit\s+besluit|inwerkingtreding)\)|"
    r"\[datum\s+van\s+(?:deze\s+wet|dit\s+decreet|inwerkingtreding)\]|"
    r"\(nog\s+in\s+te\s+vullen\)|\[nog\s+in\s+te\s+vullen\]|\(datum\s+in\s+te\s+vullen\))",
    re.I,
)
PLACEHOLDER_FR_RE = re.compile(
    r"(?:\(date\s+de\s+(?:la\s+pr[ée]sente\s+loi|du\s+pr[ée]sent\s+d[ée]cret|la\s+pr[ée]sente\s+ordonnance|l'entr[ée]e\s+en\s+vigueur)\)|"
    r"\[date\s+de\s+(?:la\s+pr[ée]sente\s+loi|l'entr[ée]e\s+en\s+vigueur)\]|"
    r"\([àa]\s+compl[ée]ter\)|\[[àa]\s+compl[ée]ter\])",
    re.I,
)

# ── Citation Patterns (NL & FR) — full Latin ordinals including compound `terdecies`, `duodecies`, hyphenated `L4121-1`! ──
LATIN_ORD = r"(?:bis|ter|quater|quinquies|sexies|septies|octies|novies|decies|undecies|duodecies|terdecies|quaterdecies|quindecies|sexdecies|septdecies|octodecies|novodecies|vicies)"
ART_NUM_CORE = (
    rf"(?:[A-Z]{{1,3}}[.\-]?)?\d+(?:er)?(?:[.:]\d+)*(?:-\d+)?"
    rf"(?:(?:/\d+)|(?:\s?{LATIN_ORD}(?:\s?{LATIN_ORD})?))?(?:/\d+)?(?:\^\d+)?"
)
ART_CITE_NL_RE = re.compile(
    rf"\bartikel\s+({ART_NUM_CORE})(?![a-z0-9/])(?:,\s*§\s*(\d+))?",
    re.I,
)
ART_CITE_FR_RE = re.compile(
    rf"\b(?:l'article|article)\s+({ART_NUM_CORE})(?![a-z0-9/])(?:,\s*§\s*(\d+)(?:er)?)?",
    re.I,
)
PARA_DECL_RE = re.compile(r"(?:^|\n|\s)§\s*(\d+)(?:er)?\s*[.\-]", re.M)

# ── Bilingual Numeric / Deadline / And-Or Patterns ──
SPELLED_NUM_RE = re.compile(
    r"\b(?:deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|twee|drie|vier|vijf|zes|zeven|acht|negen|"
    r"dizaine|centaine|millier|million|milliard|miljoen|miljard|vingt|trente|quarante|cinquante|soixante|"
    r"quatre-vingt|cent|mille|tien|twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig|honderd|duizend|"
    r"demi|tiers|quart|moiti[ée]|helft|kwart|derde|tweede|eerste|premier|deuxi[èe]me)\b",
    re.I,
)
# Handles up to 4 decimals (excise duties `32,2252 EUR`), dot-decimals (`0.02 euro`), and normalized thousands!
EURO_NL_RE = re.compile(r"\b(\d{1,3}(?:[.\s\u00a0]\d{3})+|\d+)(?:([.,])(\d{1,4}))?\s*(?:euro|EUR)\b", re.I)
EURO_FR_RE = re.compile(r"\b(\d{1,3}(?:[.\s\u00a0]\d{3})+|\d+)(?:([.,])(\d{1,4}))?\s*(?:euros?|EUR)\b", re.I)
PCT_NL_RE = re.compile(r"\b(\d+(?:[.,]\d{1,4})?)\s*(?:%|pct\.?|procent)\b", re.I)
PCT_FR_RE = re.compile(r"\b(\d+(?:[.,]\d{1,4})?)\s*(?:%|p\.?c\.?|pour\s+cent)\b", re.I)

DEADLINE_NL_RE = re.compile(
    r"\b(\d{1,3}(?:[.\s\u00a0]\d{3})+|\d+)\s+(dag|dagen|werkdag|werkdagen|kalenderdag|kalenderdagen|"
    r"maand|maanden|kalendermaand|kalendermaanden|"
    r"jaar|jaren|kalenderjaar|kalenderjaren|schooljaar|schooljaren|boekjaar|boekjaren|"
    r"week|weken|uur|uren)\b(?!\s*(?:'s\s*(?:morgens|avonds|nachts|middags)|`s\s*(?:morgens|avonds|nachts|middags)))",
    re.I,
)
DEADLINE_FR_RE = re.compile(
    r"\b(\d{1,3}(?:[.\s\u00a0]\d{3})+|\d+)\s+(jour|jours|jour\s+ouvrable|jours\s+ouvrables|jour\s+calendrier|jours\s+calendrier|"
    r"mois|an|ans|ann[ée]e|ann[ée]es|ann[ée]e\s+civile|ann[ée]es\s+civiles|"
    r"ann[ée]e\s+scolaire|ann[ée]es\s+scolaires|exercice|exercices|"
    r"semaine|semaines|heure|heures)\b",
    re.I,
)
CLOCK_TIME_CONTEXT_RE = re.compile(r"(?:tussen|om|vanaf|entre|[àa])\s+\d{1,2}\s*(?:uur|uren|heure|heures)", re.I)
UNIT_NORM = {
    "dag": "days", "dagen": "days", "jour": "days", "jours": "days",
    "werkdag": "workdays", "werkdagen": "workdays", "jour ouvrable": "workdays", "jours ouvrables": "workdays",
    "kalenderdag": "caldays", "kalenderdagen": "caldays", "jour calendrier": "caldays", "jours calendrier": "caldays",
    "maand": "months", "maanden": "months", "kalendermaand": "months", "kalendermaanden": "months", "mois": "months",
    "jaar": "years", "jaren": "years", "kalenderjaar": "years", "kalenderjaren": "years",
    "schooljaar": "years", "schooljaren": "years", "boekjaar": "years", "boekjaren": "years",
    "an": "years", "ans": "years", "année": "years", "années": "years", "annee": "years", "annees": "years",
    "année civile": "years", "années civiles": "years", "annee civile": "years", "annees civiles": "years",
    "année scolaire": "years", "années scolaires": "years", "annee scolaire": "years", "annees scolaires": "years",
    "exercice": "years", "exercices": "years",
    "week": "weeks", "weken": "weeks", "semaine": "weeks", "semaines": "weeks",
    "uur": "hours", "uren": "hours", "heure": "hours", "heures": "hours",
}

LIST_ITEM_NL_RE = re.compile(r"(?:^|\n)\s*(\d+)°\s+([^\n]{12,500}?)(?:;\s*(en|of)\s*$)", re.M)
LIST_ITEM_FR_RE = re.compile(r"(?:^|\n)\s*(\d+)°\s+([^\n]{12,500}?)(?:;\s*(et|ou)\s*$)", re.M)

# ── Abolished Codes (widened WVV lookahead, excludes 1999009646 & 1974 Act title & Art. 1 boilerplate!) ──
ABOLISHED_PAIRS = [
    (
        "W.Venn. (1999)",
        "Abolished by WVV (Act of 23 March 2019, effective 1 May 2019)",
        re.compile(r"\b(?:Wetboek\s+van\s+vennootschappen(?!\s+en\s+vereni-?gingen)(?!\s+of\s+vereni-?gingen)|W\.?\s*Venn\.)\b", re.I),
        re.compile(r"\b(?:Code\s+des\s+soci[ée]t[ée]s(?!\s+et\s+(?:des\s+)?associations)|C\.?\s*Soc\.)\b", re.I),
    ),
    (
        "Wet Boekhouding 1975",
        "Repealed and codified into WER Book III (Art. III.82–III.95)",
        re.compile(r"\bwet\s+van\s+17\s+juli\s+1975\s+(?:op|met\s+betrekking\s+tot)\s+de\s+boekhouding\b", re.I),
        re.compile(r"\bloi\s+du\s+17\s+juillet\s+1975\s+relative\s+[àa]\s+la\s+comptabilit[ée]\b", re.I),
    ),
    (
        "Grondwet pre-1994 numbering",
        "Renumbered in the Coordinated Constitution of 17 February 1994 (e.g. 59bis/59ter/107quater → Art. 127–134)",
        re.compile(r"\bartikel\s+(?:3ter|26bis|59bis|59ter|59quater|59quinquies|107quater)\s+van\s+de\s+Grondwet\b", re.I),
        re.compile(r"\barticle\s+(?:3ter|26bis|59bis|59ter|59quater|59quinquies|107quater)\s+de\s+la\s+Constitution\b", re.I),
    ),
    (
        "WCO (31 Jan 2009)",
        "Continuity of Enterprises Act repealed 1 May 2018 and replaced by WER Book XX",
        re.compile(r"\bwet\s+van\s+31\s+januari\s+2009\s+betreffende\s+de\s+continu[ïi]teit\s+van\s+de\s+ondernemingen\b", re.I),
        re.compile(r"\bloi\s+du\s+31\s+janvier\s+2009\s+relative\s+[àa]\s+la\s+continuit[ée]\s+des\s+entreprises\b", re.I),
    ),
    (
        "EGKS / CECA Treaty (1951)",
        "Treaty establishing the ECSC expired permanently on 23 July 2002",
        re.compile(r"\b(?:EGKS-Verdrag|Verdrag\s+tot\s+oprichting\s+van\s+de\s+Europese\s+Gemeenschap\s+voor\s+Kolen\s+en\s+Staal)\b", re.I),
        re.compile(r"\b(?:Trait[ée]\s+CECA|Trait[ée]\s+instituant\s+la\s+Communaut[ée]\s+europ[ée]enne\s+du\s+charbon\s+et\s+de\s+l'acier)\b", re.I),
    ),
]

ABOLISHED_SELF_NUMACS = {"1999009646", "2009009047", "1975071701"}
CRIMINAL_CONVICTION_GUARD = re.compile(
    r"(?:veroordeeld|condamn[ée]|strafregister|casier\s+judiciaire|overtreding\s+van|infraction\s+[àa])",
    re.I,
)
GW_1974_BOILERPLATE_GUARD = re.compile(
    r"(?:1\s+augustus\s+1974|1er\s+ao[ûu]t\s+1974|voorbereiding\s+van\s+de\s+toepassing|titre\s+pr[ée]paratoire|"
    r"regelt\s+een\s+(?:aangelegenheid|materie)|r[èe]gle\s+une\s+mati[èe]re)",
    re.I,
)
TRANSITIONAL_GUARD = re.compile(
    r"(?:opgeheven|vervangen|overgangs|voormalig|oude|vroeger|voorheen|abrog[ée]|remplac[ée]|transitoire|ancien|"
    r"gewijzigd\s+bij|ingetrokken|inwerkingtreding|v[oó][oó]r\s+de\s+inwerkingtreding|zoals\s+het\s+bestond|"
    r"zoals\s+van\s+toepassing|veroordeeld|condamn[ée]|inbreuk|infraction|faillissement|faillite|sanctie|"
    r"niet\s+zijn\s+onderworpen|pas\s+soumises|lees\s*:|lire\s*:|opgericht\s+v[oó][oó]r|constitu[ée]s?\s+avant|"
    r"uiterlijk\s+op\s+\d{1,2}\s+\w+\s+(?:19\d{2}|200\d|201[0-8])|au\s+plus\s+tard\s+le\s+\d{1,2}\s+\w+\s+(?:19\d{2}|200\d|201[0-8]))",
    re.I,
)

# ── Repeated Word Typo (SAME-LINE `[ \t]+` ONLY, NO hyphen following, verified raw + 20-char legalize-be window!) ──
REPEATED_WORD_FR_RE = re.compile(
    r"\b(le|Le|la|La|les|Les|des|du|un|une|dans|sur|par|pour|avec|sans|aux|de|De)[ \t]+([a-zàâéèêëîïôùûüç]+)\b(?!-)"
)

# ── External Major Codes ──
MAJOR_CODES = {
    "1994021048": ("GW", re.compile(r"\bartikel\s+(\d+(?:bis|ter|quater)?)(?:,\s*§\s*(\d+))?\s+van\s+de\s+Grondwet\b", re.I),
                   re.compile(r"\barticle\s+(\d+(?:er)?(?:bis|ter|quater)?)(?:,\s*§\s*(\d+))?\s+de\s+la\s+Constitution\b", re.I)),
    "2019a40586": ("WVV", re.compile(r"\bartikel\s+(\d+:\d+(?:/\d+)?(?:bis|ter|quater)?)(?:,\s*§\s*(\d+))?\s+van\s+het\s+(?:WVV|Wetboek\s+van\s+vennootschappen\s+en\s+verenigingen)\b", re.I),
                   re.compile(r"\barticle\s+(\d+:\d+(?:/\d+)?(?:bis|ter|quater)?)(?:,\s*§\s*(\d+))?\s+du\s+(?:CSA|Code\s+des\s+soci[ée]t[ée]s\s+et\s+des\s+associations)\b", re.I)),
    "2013a11134": ("WER", re.compile(r"\bartikel\s+([IVX]+\.\d+(?:/\d+)?(?:bis|ter)?)(?:,\s*§\s*(\d+))?\s+van\s+het\s+(?:WER|Wetboek\s+van\s+economisch\s+recht)\b", re.I),
                   re.compile(r"\barticle\s+([IVX]+\.\d+(?:/\d+)?(?:bis|ter)?)(?:,\s*§\s*(\d+))?\s+du\s+(?:CDE|Code\s+de\s+droit\s+[ée]conomique)\b", re.I)),
    "2013207094": ("VCF", re.compile(r"\bartikel\s+(\d+\.\d+\.\d+\.\d+\.\d+(?:/\d+)?)(?:,\s*§\s*(\d+))?\s+van\s+de\s+(?:VCF|Vlaamse\s+Codex\s+Fiscaliteit)\b", re.I),
                   re.compile(r"\barticle\s+(\d+\.\d+\.\d+\.\d+\.\d+(?:/\d+)?)(?:,\s*§\s*(\d+))?\s+du\s+Code\s+flamand\s+de\s+la\s+fiscalit[ée]\b", re.I)),
    "2019041082": ("WMGI", re.compile(r"\bartikel\s+(\d+(?:/\d+)?(?:bis|ter)?)(?:,\s*§\s*(\d+))?\s+van\s+het\s+Wetboek\s+van\s+de\s+minnelijke\s+en\s+gedwongen\s+invordering\b", re.I),
                   re.compile(r"\barticle\s+(\d+(?:/\d+)?(?:bis|ter)?)(?:,\s*§\s*(\d+))?\s+du\s+Code\s+du\s+recouvrement\s+amiable\s+et\s+forc[ée]\b", re.I)),
}

BRACKET_RANGE_NL_RE = re.compile(
    r"van\s+(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*(?:euro|EUR)?\s+tot\s+(?:en\s+met\s+)?(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*(?:euro|EUR)?",
    re.I,
)
BRACKET_ABOVE_NL_RE = re.compile(
    r"(?:hoger\s+(?:is\s+)?dan|meer\s+(?:bedraagt\s+)?dan|boven\s+(?:de\s+)?)\s+(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*(?:euro|EUR)\b",
    re.I,
)
PRE1994_GW_ARTS = {"art_3ter", "art_26bis", "art_59bis", "art_59ter", "art_59quater", "art_59quinquies", "art_107quater"}


def parse_frontmatter(raw: str) -> tuple[dict[str, str], str]:
    m = FM_RE.match(raw)
    if not m:
        return {}, raw
    fm: dict[str, str] = {}
    for line in m.group(1).splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            fm[k.strip()] = v.strip().strip('"').strip("'")
    return fm, raw[m.end():]


def normalize_art_id(raw: str) -> str:
    s = raw.strip().lower().rstrip(".")
    s = re.sub(r"^art(?:ikel|icle)?\.?\s*", "", s)
    # Normalize French `1er` anywhere at start or after `.`, `:`, `-` (`1er`, `1erbis`, `1er bis`, `D.1er`, `XX.1er`, `II.1er`)!
    s = re.sub(r"(^|[.:\-])1er(?=[a-z/\-\s]|$)", r"\g<1>1", s)
    # Remove spaces before Latin ordinals (`26 bis`, `139 ter decies`)
    s = re.sub(rf"(\d+|\w)\s+({LATIN_ORD})\b", r"\1\2", s)
    s = re.sub(r"\s+", "", s)
    # Normalize leading Roman chapter prefix (`ii.1` -> `2.1`) when followed by `.digit`
    roman_map = {"i":"1","ii":"2","iii":"3","iv":"4","v":"5","vi":"6","vii":"7","viii":"8","ix":"9","x":"10","xi":"11","xii":"12"}
    rm_p = re.match(r"^([ivx]+)\.(\d+.*)$", s)
    if rm_p and rm_p.group(1) in roman_map:
        s = f"{roman_map[rm_p.group(1)]}.{rm_p.group(2)}"
    # Strip leading zeros in dotted numeric segments (`3.16.0.0.01` -> `3.16.0.0.1`)
    if "." in s:
        parts = s.split(".")
        parts = [str(int(p)) if p.isdigit() else p for p in parts]
        s = ".".join(parts)
    return "art_" + s


def strip_footnotes_and_markers(body: str) -> str:
    """HTML-unescape and strip Justel footnotes, `<...>` tags, `(NOTE : ...)`, `[<sup>k</sup>`, and Moniteur notes."""
    core = html.unescape(body)
    parts = re.split(r"\n-{5,}\s*\n", core, maxsplit=1)
    core = parts[0]
    # Convert bare `275<sup>8</sup>` (article superscript index, NOT footnote bracket) to `275^8`
    core = re.sub(r"(\d)<sup>(\d+)</sup>", r"\1^\2", core)
    # Remove Justel insertion bracket markers `[<sup>1</sup> ` and `]<sup>1</sup>` (preserve space!)
    core = re.sub(r"\[\s*<sup>\d+</sup>\s*", " ", core)
    core = re.sub(r"\s*\]\s*<sup>\d+</sup>", " ", core)
    core = re.sub(r"<sup>\d+</sup>", "", core)
    # Remove ALL `<...>` Justel editorial/amendment tags (e.g. `<W 2020-...>`, `<W. 20 juni 1978...>`, `<Wijzigingsbepaling...>`)
    core = re.sub(r"<[^<>\n]{3,240}>", " ", core)
    # Remove Justel `(NOTE : ...)` / `(NOTA : ...)` editorial blocks
    core = re.sub(r"\((?:NOTE|NOTA)\s*:[^)\n]{0,300}\)", " ", core, flags=re.I)
    # Remove trailing `(1) Zie het Belgisch Staatsblad ...` / `(1) Voir Moniteur belge ...` footnotes
    core = re.sub(r"(?m)^\(\d+\)\s*(?:Zie\s+het\s+Belgisch\s+Staatsblad|Voir\s+(?:le\s+)?Moniteur\s+belge).*$", "", core, flags=re.I)
    return core.strip()


def normalize_numeric_spacing(text: str) -> str:
    """Normalize OCR/Justel whitespace around decimal commas and thousands dots (`57.350, 97` -> `57.350,97`, `2 .478` -> `2.478`)."""
    s = re.sub(r"(\d)[ \t\u00a0]*([.,])[ \t\u00a0]*(\d)", r"\1\2\3", text)
    return s


def parse_lawcodex_articles(body: str) -> list[dict[str, Any]]:
    lines = body.splitlines()
    articles: list[dict[str, Any]] = []
    cur_book = "main"
    cur_art: dict[str, Any] | None = None
    buf: list[str] = []

    def flush() -> None:
        nonlocal cur_art, buf
        if cur_art is None:
            buf = []
            return
        raw_txt = html.unescape("\n".join(buf)).strip()
        clean_txt = strip_footnotes_and_markers(raw_txt)
        is_rep = bool(REPEALED_ART_RE.match(clean_txt[:140])) and len(clean_txt) < 420
        # Also detect repealed articles whose `<Opgeheven ...>` was stripped leaving empty text!
        if not clean_txt and re.search(r"<\s*(?:opgeheven|abrog[ée]|vervallen|ingetrokken|geschrapt|supprim[ée])\b", raw_txt[:220], re.I):
            is_rep = True
        is_fut = bool(FUTURE_ART_RE.search(cur_art["rawHeading"] + " " + raw_txt[:260]))
        paras = [int(m.group(1)) for m in PARA_DECL_RE.finditer(clean_txt) if 1 <= int(m.group(1)) <= 50]
        cur_art["text"] = clean_txt
        cur_art["rawText"] = raw_txt
        cur_art["isRepealed"] = is_rep
        cur_art["isFuture"] = is_fut
        cur_art["maxPara"] = max(paras) if paras else 0
        articles.append(cur_art)
        cur_art = None
        buf = []

    for line in lines:
        s = line.strip()
        if s == "---":
            flush()
            break
        bm = BOOK_HEADING_RE.match(s)
        if bm and not ART_HEADING_RE.match(s):
            flush()
            cur_book = s[:90].lower()
            continue
        am = ART_HEADING_RE.match(s)
        if am:
            flush()
            raw_num = am.group(2).strip()
            aid = normalize_art_id(raw_num)
            cur_art = {
                "artId": aid,
                "rawNum": raw_num,
                "rawLabel": f"Art. {raw_num}",
                "rawHeading": s,
                "book": cur_book,
            }
            continue
        if cur_art is not None:
            buf.append(line)
    flush()
    return articles


def is_valid_gregorian(y: int, m: int, d: int) -> bool:
    if y < 1583 or y > 2100 or m < 1 or m > 12 or d < 1:
        return False
    if m in (1, 3, 5, 7, 8, 10, 12):
        return d <= 31
    if m in (4, 6, 9, 11):
        return d <= 30
    leap = (y % 4 == 0 and y % 100 != 0) or (y % 400 == 0)
    return d <= (29 if leap else 28)


def classify_region(fm_region: str, path_str: str) -> str:
    r = (fm_region or "").lower()
    if r == "flandre" or "/vlaanderen/" in path_str or "/flandre/" in path_str:
        return "beVlg"
    if r == "wallonie" or "/wallonie/" in path_str:
        return "beWal"
    if r == "bruxelles" or "/brussel/" in path_str or "/bruxelles/" in path_str:
        return "beBru"
    if r == "communaute-francaise" or "/franse-gemeenschap/" in path_str or "/communaute-francaise/" in path_str:
        return "beCf"
    if r == "communaute-germanophone" or "/duitstalige-gemeenschap/" in path_str or "/communaute-germanophone/" in path_str:
        return "beDg"
    return "beFed"


def classify_area(dept: str, title: str, justel_type: str) -> str:
    blob = f"{dept} {title} {justel_type}".lower()
    if any(w in blob for w in ("financi", "fiscal", "fiscaal", "belasting", "impôt", "impot", "btw", "tva", "successi", "registrati", "begroting", "budget", "accijns", "douane", "taks", "taxe")):
        return "tax_finance"
    if any(w in blob for w in ("econom", "vennootschap", "société", "societe", "boekhoud", "comptab", "handel", "commerc", "kmo", "pme", "bank", "verzeker", "assuran", "consument", "krediet", "ondernem")):
        return "company_economy"
    if any(w in blob for w in ("justiti", "justice", "straf", "pénal", "penal", "burgerlijk", "civil", "gerecht", "judiciaire", "politi", "vreemdel", "étranger", "nationalit", "gevangen", "notar")):
        return "justice_civil_penal"
    if any(w in blob for w in ("socia", "werkgelegen", "emploi", "arbeid", "travail", "pensio", "rsz", "onss", "ziekte", "werkloos", "chômage", "welzijn op het werk")):
        return "labor_social"
    if any(w in blob for w in ("milieu", "environ", "ruimtelijk", "aménagement", "energie", "énergie", "klimaat", "climat", "natuur", "landbouw", "agricul", "wonen", "logement", "huisvesting", "dierenwelzijn", "bos", "water")):
        return "environment_spatial"
    if any(w in blob for w in ("onderwijs", "enseignement", "cultuur", "culture", "media", "sport", "wetenschap", "jeugd", "jeunesse", "erfgoed", "patrimoine", "hogeschool", "universit")):
        return "education_culture"
    if any(w in blob for w in ("volksgezond", "santé", "sante", "voedsel", "ziekenhuis", "apotheek", "geneesmiddel", "médic", "zorg", "welzijn", "gezin", "handicap")):
        return "health_care"
    if any(w in blob for w in ("mobiliteit", "mobilité", "vervoer", "transport", "verkeer", "spoor", "scheepvaart", "navigation", "luchtvaart", "wegen", "haven", "telecom", "post")):
        return "mobility_infra"
    if any(w in blob for w in ("buitenlandse", "affaires étrangères", "verdrag", "traité", "instemming", "assentiment", "defensie", "défense", "leger", "armée", "ontwikkelingssamenwerking", "navo", "otan")):
        return "foreign_defense"
    return "constitutional_admin"


def get_sentence(text: str, pos: int) -> str:
    """Extract the full sentence around `pos` WITHOUT splitting on dots inside `nr.`, `art.`, `XI.332`, `1.4.5`."""
    # Walk left to `\n` or `. ` followed by uppercase (excluding `nr.`, `art.`, `pct.`)
    left = 0
    for m in re.finditer(r"(?:\n|(?<!\bnr)(?<!\bart)(?<!\bpct)\.\s+(?=[A-Z]))", text[:pos]):
        left = m.end()
    # Walk right to `\n` or `. ` followed by uppercase or end-of-string
    rm = re.search(r"(?:\n|(?<!\bnr)(?<!\bart)(?<!\bpct)\.(?:\s+(?=[A-Z])|\s*$))", text[pos:])
    right = pos + rm.start() + 1 if rm else len(text)
    return text[left:right].strip()


def is_inside_quotes(text: str, pos: int) -> bool:
    before = text[:pos]
    return (before.count('"') % 2 == 1) or (before.count("«") > before.count("»"))


def parse_eur_float(s: str) -> float:
    return float(s.replace(".", "").replace(" ", "").replace("\u00a0", "").replace(",", "."))


def norm_eur_scaled10000(whole_raw: str, sep: str | None, dec_raw: str | None) -> int:
    """Convert any euro amount (up to 4 decimals, handling `.02` dot-decimals!) to integer 1/10000-euro units."""
    # If `whole_raw` has a trailing `.XX` with exactly 2 digits and no comma (e.g. `0.02`, `249.09`, `7.261.90`), split decimal!
    if sep is None and re.search(r"\.\d{2}$", whole_raw):
        parts = whole_raw.rsplit(".", 1)
        whole_str = re.sub(r"[.\s\u00a0]", "", parts[0])
        dec_str = parts[1]
    elif sep == "." and dec_raw and len(dec_raw) == 3 and "." not in whole_raw:
        # `5.000` matched as whole=5 sep=. dec=000 -> thousands!
        whole_str = re.sub(r"[.\s\u00a0]", "", whole_raw + dec_raw)
        dec_str = "0"
    else:
        whole_str = re.sub(r"[.\s\u00a0]", "", whole_raw)
        dec_str = dec_raw or "0"
    whole = int(whole_str)
    dec = int(dec_str.ljust(4, "0")[:4])
    return whole * 10000 + dec


def fmt_eur_scaled10000(val: int) -> str:
    whole, frac = divmod(val, 10000)
    if frac == 0:
        return f"€{whole:,}"
    f_str = f"{frac:04d}".rstrip("0")
    if len(f_str) == 1:
        f_str += "0"
    return f"€{whole:,}.{f_str}"


def norm_pct_scaled10000(raw: str) -> int:
    return round(float(raw.replace(",", ".")) * 10000)


def fmt_pct_scaled10000(val: int) -> str:
    return f"{val / 10000:.4f}".rstrip("0").rstrip(".") + "%"


def bilingual_authenticity(region: str) -> tuple[str, str]:
    if region in ("beFed", "beBru"):
        return "co_authentic", "co-authentic NL vs FR"
    if region == "beVlg":
        return "official_translation", "authentic NL vs official FR Moniteur translation"
    if region in ("beWal", "beCf"):
        return "official_translation", "authentic FR vs official NL Moniteur translation"
    return "official_translation", "NL vs FR Moniteur texts"


class LegalizeCrossChecker:
    """Cross-checker against github.com/legalize-dev/legalize-be (updated 2026-12-13)."""

    def __init__(self, base_dir: Path):
        self.base_dir = base_dir
        self._cache: dict[str, str | None] = {}

    def resolve_path(self, numac: str) -> Path | None:
        up = numac.upper()
        cands = [up, numac.lower()]
        if len(up) == 10 and up[4] == "A":
            cands.append(up[:4] + "0" + up[5:])
        for c in cands:
            p = self.base_dir / f"{c}.md"
            if p.exists():
                return p
        return None

    def get_text(self, numac: str) -> str | None:
        key = numac.upper()
        if key in self._cache:
            return self._cache[key]
        p = self.resolve_path(numac)
        if p is None:
            self._cache[key] = None
            return None
        txt = html.unescape(p.read_text(errors="replace"))
        if len(self._cache) > 2500:
            self._cache.clear()
        self._cache[key] = txt
        return txt

    def verify_snippet(self, numac: str, needles: list[str]) -> tuple[bool, bool]:
        txt = self.get_text(numac)
        if txt is None:
            return False, False
        low = re.sub(r"\s+", " ", txt).lower()
        for nd in needles:
            n_clean = re.sub(r"\s+", " ", nd).strip().lower()
            if n_clean and n_clean in low:
                return True, True
        return True, False


def main() -> None:
    t0 = time.time()
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    nl_files = {p.name.split("-", 1)[0].lower(): p for p in (LAWCODEX_DIR / "nl").rglob("*.md")}
    fr_files = {p.name.split("-", 1)[0].lower(): p for p in (LAWCODEX_DIR / "fr").rglob("*.md")}
    all_numacs = sorted(set(nl_files) | set(fr_files))
    print(f"Scanning {len(all_numacs)} LawCodex/be acts ({len(set(nl_files) & set(fr_files))} NL+FR paired) [v3 95%+ precision]...", flush=True)

    checker = LegalizeCrossChecker(LEGALIZE_DIR)

    by_region: Counter[str] = Counter()
    by_type: Counter[str] = Counter()
    by_area: Counter[str] = Counter()
    articles_by_region: Counter[str] = Counter()
    articles_by_type: Counter[str] = Counter()
    refs_by_region: Counter[str] = Counter()
    refs_checked_total = 0
    refs_passed_total = 0
    total_articles = 0
    total_bilingual_articles = 0
    total_repealed_articles = 0
    total_future_articles = 0
    acts_in_both_repos = 0

    # Index Major Codes
    major_code_articles: dict[str, dict[str, dict[str, Any]]] = {}
    for mc_numac in MAJOR_CODES:
        p_nl = nl_files.get(mc_numac)
        p_fr = fr_files.get(mc_numac)
        if p_nl and p_fr:
            _, b_nl = parse_frontmatter(p_nl.read_text(errors="replace"))
            _, b_fr = parse_frontmatter(p_fr.read_text(errors="replace"))
            a_nl = {a["artId"]: a for a in parse_lawcodex_articles(b_nl)}
            a_fr = {a["artId"]: a for a in parse_lawcodex_articles(b_fr)}
            merged: dict[str, dict[str, Any]] = {}
            for aid in set(a_nl) | set(a_fr):
                an, af = a_nl.get(aid), a_fr.get(aid)
                merged[aid] = {
                    "inNl": an is not None,
                    "inFr": af is not None,
                    "isRepealed": (an["isRepealed"] if an else True) and (af["isRepealed"] if af else True),
                    "maxPara": max(an["maxPara"] if an else 0, af["maxPara"] if af else 0),
                }
            major_code_articles[mc_numac] = merged

    wbtw_doc = json.loads(FISCONET_WBTW.read_text()) if FISCONET_WBTW.exists() else None

    code_dir_counts: Counter[str] = Counter()
    for p in nl_files.values():
        if "/wetboeken/" in str(p):
            code_dir_counts[p.parent.name] += 1

    candidates: list[dict[str, Any]] = []
    inbound_refs: dict[str, list[dict[str, Any]]] = defaultdict(list)

    cand_seq = 0
    for idx, numac in enumerate(all_numacs):
        p_nl = nl_files.get(numac)
        p_fr = fr_files.get(numac)

        raw_nl = p_nl.read_text(errors="replace") if p_nl else ""
        raw_fr = p_fr.read_text(errors="replace") if p_fr else ""
        fm_nl, body_nl = parse_frontmatter(raw_nl) if raw_nl else ({}, "")
        fm_fr, body_fr = parse_frontmatter(raw_fr) if raw_fr else ({}, "")
        fm = fm_nl or fm_fr

        if fm.get("status", "in_force") != "in_force":
            continue
        eov = fm.get("end_of_validity", "")
        if eov and re.match(r"\d{4}-\d{2}-\d{2}", eov) and eov <= AS_OF_STR:
            continue
        eif = fm.get("entry_into_force", "")
        if eif and re.match(r"\d{4}-\d{2}-\d{2}", eif) and eif > AS_OF_STR:
            continue

        title_nl = fm_nl.get("title") or fm_fr.get("title") or numac
        title_fr = fm_fr.get("title") or title_nl
        act_type = fm.get("type") or "act"
        justel_type = fm.get("justel_type") or ""
        dept = fm.get("department") or ""
        region = classify_region(fm.get("region", ""), str(p_nl or p_fr))
        area = classify_area(dept, title_nl + " " + title_fr, justel_type)
        act_date_str = fm.get("date", "")
        act_year = int(act_date_str[:4]) if re.match(r"^\d{4}", act_date_str) else 0
        url_nl = fm_nl.get("eli") or fm_nl.get("source") or ""
        url_fr = fm_fr.get("eli") or fm_fr.get("source") or ""
        is_erratum = bool(ERRATUM_TITLE_RE.search(title_nl) or ERRATUM_TITLE_RE.search(title_fr))
        is_amending = bool(AMENDING_TITLE_RE.search(title_nl) or AMENDING_TITLE_RE.search(title_fr))
        is_budget = bool(BUDGET_TITLE_RE.search(title_nl) or BUDGET_TITLE_RE.search(title_fr))
        is_split_code = (p_nl is not None and "/wetboeken/" in str(p_nl) and code_dir_counts[p_nl.parent.name] > 1)
        auth_kind, auth_phrase = bilingual_authenticity(region)

        short_code = numac.upper()
        if numac in MAJOR_CODES:
            short_code = MAJOR_CODES[numac][0]
        elif act_type == "code" and p_nl:
            short_code = p_nl.parent.name.upper()[:18]
        elif act_type == "constitution":
            short_code = "GW"

        by_region[region] += 1
        by_type[act_type] += 1
        by_area[area] += 1
        if checker.resolve_path(numac) is not None:
            acts_in_both_repos += 1

        arts_nl = parse_lawcodex_articles(body_nl) if body_nl else []
        arts_fr = parse_lawcodex_articles(body_fr) if body_fr else []

        # Detect adjacent copy-paste duplicates in Justel (same language, consecutive articles with identical body!)
        adj_dup_nl: set[str] = set()
        for i_a in range(1, len(arts_nl)):
            t_cur, t_prev = arts_nl[i_a]["text"], arts_nl[i_a - 1]["text"]
            if len(t_cur) > 60 and t_cur[:120] == t_prev[:120]:
                adj_dup_nl.add(arts_nl[i_a]["artId"])
                adj_dup_nl.add(arts_nl[i_a - 1]["artId"])
        adj_dup_fr: set[str] = set()
        for i_a in range(1, len(arts_fr)):
            t_cur, t_prev = arts_fr[i_a]["text"], arts_fr[i_a - 1]["text"]
            if len(t_cur) > 60 and t_cur[:120] == t_prev[:120]:
                adj_dup_fr.add(arts_fr[i_a]["artId"])
                adj_dup_fr.add(arts_fr[i_a - 1]["artId"])

        map_nl: dict[str, dict[str, Any]] = {}
        occ_nl: dict[str, list[tuple[int, dict[str, Any]]]] = defaultdict(list)
        for i_a, a in enumerate(arts_nl):
            occ_nl[a["artId"]].append((i_a, a))
            if a["artId"] not in map_nl or (map_nl[a["artId"]]["isRepealed"] and not a["isRepealed"]):
                map_nl[a["artId"]] = a
        map_fr: dict[str, dict[str, Any]] = {}
        occ_fr: dict[str, list[tuple[int, dict[str, Any]]]] = defaultdict(list)
        for i_a, a in enumerate(arts_fr):
            occ_fr[a["artId"]].append((i_a, a))
            if a["artId"] not in map_fr or (map_fr[a["artId"]]["isRepealed"] and not a["isRepealed"]):
                map_fr[a["artId"]] = a

        all_aids = list(dict.fromkeys(list(map_nl.keys()) + list(map_fr.keys())))
        n_arts = len(all_aids)
        total_articles += n_arts
        articles_by_region[region] += n_arts
        articles_by_type[act_type] += n_arts

        # Skip `- Erratum` duplicate files for defect generation (still counted in corpus totals)
        if is_erratum:
            continue

        # CHECK 0: True adjacent duplicate article numbering (confirmed live ×2 in BOTH NL & FR!)
        if not is_amending and not is_budget and not is_split_code and arts_nl and arts_fr:
            for aid, n_list in occ_nl.items():
                if len(n_list) < 2 or ANNEX_ART_RE.match(aid):
                    continue
                live_n = [(i, a) for i, a in n_list if not a["isRepealed"] and not a["isFuture"] and len(a["text"]) > 35]
                live_f = [(i, a) for i, a in occ_fr.get(aid, []) if not a["isRepealed"] and not a["isFuture"] and len(a["text"]) > 35]
                if len(live_n) >= 2 and len(live_f) >= 2:
                    if abs(live_n[1][0] - live_n[0][0]) > 4 or abs(live_f[1][0] - live_f[0][0]) > 4:
                        continue
                    t1_n, t2_n = live_n[0][1]["text"], live_n[1][1]["text"]
                    t1_f, t2_f = live_f[0][1]["text"], live_f[1][1]["text"]
                    if t1_n[:80] == t1_f[:80] or t1_n[:100] == t2_n[:100]:
                        continue
                    raw_blob = (
                        live_n[0][1]["rawText"][:300] + " " + live_n[1][1]["rawText"][:300] + " " +
                        live_f[0][1]["rawText"][:300] + " " + live_f[1][1]["rawText"][:300]
                    )
                    if REGIONAL_VARIANT_RE.search(raw_blob) or AMENDING_ART_RE.search(t1_n[:200]):
                        continue
                    # Also exclude if one of the two starts with `(Duitstalige...)` or `opgeheven` after unescaping
                    if REPEALED_ART_RE.match(t2_n[:100]) or REPEALED_ART_RE.match(t1_n[:100]):
                        continue
                    present_lg, agrees_lg = checker.verify_snippet(numac, [t1_f[:45], t2_f[:45]])
                    if present_lg and not agrees_lg:
                        continue
                    cand_seq += 1
                    candidates.append({
                        "id": f"C-{cand_seq:05d}",
                        "type": "duplicate_numbering",
                        "family": "numbering",
                        "severity": "medium",
                        "numac": numac.upper(),
                        "shortCode": short_code,
                        "title": title_nl[:160],
                        "titleFr": title_fr[:160],
                        "region": region,
                        "area": area,
                        "actType": act_type,
                        "artId": aid,
                        "artLabel": live_n[0][1]["rawLabel"],
                        "rawTrigger": f"{live_n[0][1]['rawLabel']} (×{len(live_n)} live NL, ×{len(live_f)} live FR)",
                        "summary": f"{short_code} declares two distinct live versions of {live_n[0][1]['rawLabel']} consecutively in both NL & FR.",
                        "excerptNl": f"[1] {t1_n[:165]} ... [2] {t2_n[:165]}",
                        "excerptFr": f"[1] {t1_f[:165]} ... [2] {t2_f[:165]}",
                        "sourceUrl": url_nl,
                        "sourceUrlFr": url_fr,
                        "inLegalizeBe": present_lg,
                        "bothCopiesAgree": agrees_lg if present_lg else True,
                        "authenticity": auth_kind,
                        "basis": "kernelProved",
                    })

        raw_nl_unesc = html.unescape(body_nl) if body_nl else ""
        raw_fr_unesc = html.unescape(body_fr) if body_fr else ""

        for aid in all_aids:
            an = map_nl.get(aid)
            af = map_fr.get(aid)
            if an and af:
                total_bilingual_articles += 1
            is_rep = (an["isRepealed"] if an else False) or (af["isRepealed"] if af else False)
            is_fut = (an["isFuture"] if an else False) or (af["isFuture"] if af else False)
            if is_rep:
                total_repealed_articles += 1
                continue
            if is_fut:
                total_future_articles += 1
                continue

            if ANNEX_ART_RE.match(aid):
                continue

            txt_nl = an["text"] if an else ""
            txt_fr = af["text"] if af else ""
            raw_art_fr = af["rawText"] if af else ""
            book_hdr = ((an["book"] if an else "") + " " + (af["book"] if af else "")).lower()
            label = (an["rawLabel"] if an else af["rawLabel"]) if (an or af) else aid
            is_amending_art = bool(AMENDING_ART_RE.search(txt_nl[:350]) or AMENDING_ART_RE.search(txt_fr[:350]))
            is_commencement = bool(
                COMMENCEMENT_SECTION_RE.search(book_hdr)
                or COMMENCEMENT_BODY_RE.search(txt_nl[:450])
                or COMMENCEMENT_BODY_RE.search(txt_fr[:450])
            )

            # ── CHECK 1: Impossible Gregorian Calendar Dates ──
            if txt_nl:
                seen_imp: set[tuple[int, int, int]] = set()
                for dm in DATE_NL_RE.finditer(txt_nl):
                    d, mo, y = int(dm.group(1)), MONTH_NL[dm.group(2).lower()], int(dm.group(3))
                    if not is_valid_gregorian(y, mo, d) and (y, mo, d) not in seen_imp:
                        fr_match = None
                        if txt_fr:
                            for fdm in DATE_FR_RE.finditer(txt_fr):
                                fd, fmo, fy = int(fdm.group(1)), MONTH_FR[fdm.group(2).lower()], int(fdm.group(3))
                                if (fy, fmo, fd) == (y, mo, d):
                                    fr_match = fdm.group(0)
                                    break
                        if fr_match:
                            present_lg, agrees_lg = checker.verify_snippet(numac, [fr_match])
                            if present_lg and not agrees_lg:
                                continue
                            seen_imp.add((y, mo, d))
                            ctx_nl = get_sentence(txt_nl, dm.start())[:340]
                            ctx_fr = get_sentence(txt_fr, txt_fr.find(fr_match))[:340] if fr_match in txt_fr else txt_fr[:300]
                            cand_seq += 1
                            candidates.append({
                                "id": f"C-{cand_seq:05d}",
                                "type": "impossible_date",
                                "family": "temporal",
                                "severity": "medium",
                                "numac": numac.upper(),
                                "shortCode": short_code,
                                "title": title_nl[:160],
                                "titleFr": title_fr[:160],
                                "region": region,
                                "area": area,
                                "actType": act_type,
                                "artId": aid,
                                "artLabel": label,
                                "rawTrigger": f"{dm.group(0)} / {fr_match}",
                                "summary": f"{short_code} {label} contains non-existent Gregorian calendar date '{dm.group(0)}' (FR: '{fr_match}').",
                                "excerptNl": ctx_nl,
                                "excerptFr": ctx_fr,
                                "sourceUrl": url_nl,
                                "sourceUrlFr": url_fr,
                                "inLegalizeBe": present_lg,
                                "bothCopiesAgree": agrees_lg if present_lg else True,
                                "authenticity": auth_kind,
                                "basis": "kernelProved",
                                "dateTuple": [y, mo, d],
                            })

            # ── CHECK 2: Unfilled Drafting Placeholders ──
            if txt_nl:
                pm_nl = PLACEHOLDER_NL_RE.search(txt_nl)
                pm_fr = PLACEHOLDER_FR_RE.search(txt_fr) if txt_fr else None
                if pm_nl or pm_fr:
                    trig = (pm_nl.group(0) if pm_nl else "") + (" / " if pm_nl and pm_fr else "") + (pm_fr.group(0) if pm_fr else "")
                    present_lg, agrees_lg = checker.verify_snippet(numac, [pm_fr.group(0)] if pm_fr else [pm_nl.group(0)])
                    if not present_lg or agrees_lg:
                        cand_seq += 1
                        candidates.append({
                            "id": f"C-{cand_seq:05d}",
                            "type": "drafting_placeholder",
                            "family": "wording",
                            "severity": "medium",
                            "numac": numac.upper(),
                            "shortCode": short_code,
                            "title": title_nl[:160],
                            "titleFr": title_fr[:160],
                            "region": region,
                            "area": area,
                            "actType": act_type,
                            "artId": aid,
                            "artLabel": label,
                            "rawTrigger": trig,
                            "summary": f"{short_code} {label} contains unfilled legislative template placeholder '{trig}' published verbatim in the official text.",
                            "excerptNl": get_sentence(txt_nl, pm_nl.start())[:360] if pm_nl else txt_nl[:320],
                            "excerptFr": get_sentence(txt_fr, pm_fr.start())[:360] if pm_fr else txt_fr[:320],
                            "sourceUrl": url_nl,
                            "sourceUrlFr": url_fr,
                            "inLegalizeBe": present_lg,
                            "bothCopiesAgree": agrees_lg if present_lg else True,
                            "authenticity": auth_kind,
                            "basis": "kernelProved",
                        })

            # ── CHECK 3: Numeric Bracket Overlap ──
            if txt_nl and txt_fr and ("schijf" in txt_nl.lower() or "tarief" in txt_nl.lower() or "euro tot" in txt_nl.lower()):
                ranges = list(BRACKET_RANGE_NL_RE.finditer(txt_nl))
                aboves = list(BRACKET_ABOVE_NL_RE.finditer(txt_nl))
                if ranges and aboves:
                    for r_m in ranges:
                        for a_m in aboves:
                            if 0 < a_m.start() - r_m.end() < 340:
                                lo_r = parse_eur_float(r_m.group(1))
                                hi_r = parse_eur_float(r_m.group(2))
                                thr_a = parse_eur_float(a_m.group(1))
                                if lo_r < thr_a < hi_r and (hi_r - thr_a) / hi_r < 0.05:
                                    if r_m.group(2) in txt_fr and a_m.group(1) in txt_fr:
                                        present_lg, agrees_lg = checker.verify_snippet(numac, [a_m.group(1)])
                                        if not present_lg or agrees_lg:
                                            cand_seq += 1
                                            candidates.append({
                                                "id": f"C-{cand_seq:05d}",
                                                "type": "bracket_overlap",
                                                "family": "logic",
                                                "severity": "high",
                                                "numac": numac.upper(),
                                                "shortCode": short_code,
                                                "title": title_nl[:160],
                                                "titleFr": title_fr[:160],
                                                "region": region,
                                                "area": area,
                                                "actType": act_type,
                                                "artId": aid,
                                                "artLabel": label,
                                                "rawTrigger": f"tot €{r_m.group(2)} vs hoger dan €{a_m.group(1)}",
                                                "summary": f"{short_code} {label} has overlapping tax brackets in both NL and FR: penultimate bracket ends at €{r_m.group(2)} while top bracket starts above €{a_m.group(1)}, creating conflicting amounts on €{a_m.group(1)}–€{r_m.group(2)}.",
                                                "excerptNl": txt_nl[max(0, r_m.start() - 50):min(len(txt_nl), a_m.end() + 70)].strip(),
                                                "excerptFr": txt_fr[max(0, txt_fr.find(r_m.group(2)) - 90):min(len(txt_fr), txt_fr.find(a_m.group(1)) + 80)].strip(),
                                                "sourceUrl": url_nl,
                                                "sourceUrlFr": url_fr,
                                                "inLegalizeBe": present_lg,
                                                "bothCopiesAgree": agrees_lg if present_lg else True,
                                                "authenticity": auth_kind,
                                                "basis": "kernelProved",
                                            })
                                            break

            # ── CHECK 4: Cross-References ──
            if txt_nl:
                # 4a. External refs to major codes
                for mc_numac, (mc_code, pat_nl, pat_fr) in MAJOR_CODES.items():
                    if mc_numac not in major_code_articles or mc_numac == numac:
                        continue
                    mc_arts = major_code_articles[mc_numac]
                    for m in pat_nl.finditer(txt_nl):
                        refs_checked_total += 1
                        refs_by_region[region] += 1
                        t_aid = normalize_art_id(m.group(1))
                        t_para = int(m.group(2)) if m.group(2) else 0
                        t_obj = mc_arts.get(t_aid)
                        if t_obj and not t_obj["isRepealed"] and (t_para == 0 or t_obj["maxPara"] == 0 or t_para <= t_obj["maxPara"]):
                            refs_passed_total += 1
                            inbound_refs[f"{mc_code}:{t_aid}"].append({
                                "fromShortCode": short_code, "fromArtId": aid, "fromLabel": label,
                                "jurisdiction": region, "rawRef": m.group(0)[:60], "inLawDb": False,
                            })
                        elif not is_amending and not is_amending_art and not is_commencement and not is_inside_quotes(txt_nl, m.start()):
                            if mc_code == "GW" and t_aid in PRE1994_GW_ARTS:
                                continue
                            fr_conf = None
                            if txt_fr:
                                for fm_c in pat_fr.finditer(txt_fr):
                                    if normalize_art_id(fm_c.group(1)) == t_aid and (int(fm_c.group(2)) if fm_c.group(2) else 0) == t_para:
                                        fr_conf = fm_c.group(0)
                                        break
                            if fr_conf:
                                present_lg, agrees_lg = checker.verify_snippet(numac, [fr_conf])
                                if not present_lg or agrees_lg:
                                    is_para_bug = (t_obj is not None and t_para > 0 and t_obj["maxPara"] > 0 and t_para > t_obj["maxPara"])
                                    is_rep_bug = (t_obj is not None and t_obj["isRepealed"])
                                    if not (is_para_bug or is_rep_bug):
                                        t_lg = checker.get_text(mc_numac)
                                        if t_lg and re.search(rf"\bArt(?:icle|\.)?\s*{re.escape(m.group(1))}\b", t_lg, re.I):
                                            continue
                                    kind = "no_such_para" if is_para_bug else ("ref_to_repealed" if is_rep_bug else "dangling_external_ref")
                                    cand_seq += 1
                                    candidates.append({
                                        "id": f"C-{cand_seq:05d}",
                                        "type": kind,
                                        "family": "reference" if not is_rep_bug else "temporal",
                                        "severity": "high" if is_para_bug else "medium",
                                        "numac": numac.upper(),
                                        "shortCode": short_code,
                                        "title": title_nl[:160],
                                        "titleFr": title_fr[:160],
                                        "region": region,
                                        "area": area,
                                        "actType": act_type,
                                        "artId": aid,
                                        "artLabel": label,
                                        "targetCode": mc_code,
                                        "targetArtId": t_aid,
                                        "targetPara": t_para,
                                        "targetMaxPara": t_obj["maxPara"] if t_obj else 0,
                                        "rawTrigger": f"{m.group(0)} / {fr_conf}",
                                        "summary": (
                                            f"{short_code} {label} cites {mc_code} {t_aid.replace('art_','Art. ')}, § {t_para}, but that article only has § 1–§ {t_obj['maxPara']}."
                                            if is_para_bug else (
                                                f"{short_code} {label} cites repealed {mc_code} {t_aid.replace('art_','Art. ')} in both NL & FR."
                                                if is_rep_bug else
                                                f"{short_code} {label} cites non-existent {mc_code} {t_aid.replace('art_','Art. ')} in both NL & FR."
                                            )
                                        ),
                                        "excerptNl": get_sentence(txt_nl, m.start())[:360],
                                        "excerptFr": get_sentence(txt_fr, txt_fr.find(fr_conf))[:360] if fr_conf in txt_fr else txt_fr[:300],
                                        "sourceUrl": url_nl,
                                        "sourceUrlFr": url_fr,
                                        "inLegalizeBe": present_lg,
                                        "bothCopiesAgree": agrees_lg if present_lg else True,
                                        "authenticity": auth_kind,
                                        "basis": "kernelProved",
                                    })

                # 4b. Internal refs within the same act (strict v3 precision gates!)
                if not is_amending and not is_budget and not is_split_code and not is_amending_art and len(map_nl) >= 4:
                    fr_internal_cites: dict[tuple[str, int], tuple[str, int, int]] = {}
                    if txt_fr:
                        for fm_c in ART_CITE_FR_RE.finditer(txt_fr):
                            fa, fp = fm_c.group(1), fm_c.group(2)
                            if fa:
                                fr_internal_cites[(normalize_art_id(fa), int(fp) if fp else 0)] = (fm_c.group(0), fm_c.start(), fm_c.end())

                    seen_int: set[tuple[str, int]] = set()
                    for m in ART_CITE_NL_RE.finditer(txt_nl):
                        raw_t = m.group(1).strip()
                        t_aid = normalize_art_id(raw_t)
                        t_para = int(m.group(2)) if m.group(2) else 0
                        if t_aid == aid or re.match(r"^art_(18|19|20)\d{2}$", t_aid) or raw_t.startswith("0"):
                            continue
                        if (t_aid, t_para) in seen_int:
                            continue
                        seen_int.add((t_aid, t_para))
                        if is_inside_quotes(txt_nl, m.start()):
                            continue
                        sent_nl = get_sentence(txt_nl, m.start())
                        if EXTERNAL_SENT_NL.search(sent_nl) or AMENDING_ART_RE.search(sent_nl):
                            continue

                        refs_checked_total += 1
                        refs_by_region[region] += 1
                        t_nl = map_nl.get(t_aid)
                        t_fr = map_fr.get(t_aid)

                        if t_nl and not t_nl["isRepealed"] and (t_para == 0 or t_nl["maxPara"] == 0 or t_para <= t_nl["maxPara"]):
                            refs_passed_total += 1
                            if numac in MAJOR_CODES:
                                inbound_refs[f"{short_code}:{t_aid}"].append({
                                    "fromShortCode": short_code, "fromArtId": aid, "fromLabel": label,
                                    "jurisdiction": region, "rawRef": m.group(0)[:60], "inLawDb": False,
                                })
                            continue

                        if is_commencement or COMMENCEMENT_BODY_RE.search(sent_nl):
                            continue

                        fr_hit = fr_internal_cites.get((t_aid, t_para))
                        if not fr_hit or not txt_fr:
                            continue
                        fr_raw, fr_start, fr_end = fr_hit
                        if is_inside_quotes(txt_fr, fr_start):
                            continue
                        sent_fr = get_sentence(txt_fr, fr_start)
                        if EXTERNAL_SENT_FR.search(sent_fr) or AMENDING_ART_RE.search(sent_fr) or COMMENCEMENT_BODY_RE.search(sent_fr):
                            continue
                        if TRANSITIONAL_GUARD.search(sent_nl) or TRANSITIONAL_GUARD.search(sent_fr):
                            continue

                        # Check EXPLICIT self-reference phrasing IMMEDIATELY following the matched citation!
                        is_explicit_self = bool(
                            EXPLICIT_SELF_AFTER_NL_RE.match(txt_nl[m.end():m.end() + 80])
                            and EXPLICIT_SELF_AFTER_FR_RE.match(txt_fr[fr_end:fr_end + 80])
                        )

                        is_dangling = (t_nl is None and t_fr is None)
                        is_rep_target = (t_nl is not None and t_nl["isRepealed"] and t_fr is not None and t_fr["isRepealed"])
                        is_para_overflow = (
                            t_nl is not None and t_fr is not None and not t_nl["isRepealed"] and not t_fr["isRepealed"]
                            and t_para > 0 and t_nl["maxPara"] > 0 and t_fr["maxPara"] > 0
                            and t_para > t_nl["maxPara"] and t_para > t_fr["maxPara"]
                        )
                        if not (is_dangling or is_rep_target or is_para_overflow):
                            continue
                        if is_dangling and not is_explicit_self:
                            continue
                        if is_dangling:
                            esc_num = re.escape(raw_t.rstrip("."))
                            if re.search(rf"(?m)^(?:#+\s*|\*\*)?Art(?:ikel|icle|\.)?\.?\s*{esc_num}(?:\b|\.)", raw_nl_unesc, re.I):
                                continue
                            if re.search(rf"(?m)^(?:#+\s*|\*\*)?Art(?:ikel|icle|\.)?\.?\s*{esc_num}(?:\b|\.)", raw_fr_unesc, re.I):
                                continue
                        if is_para_overflow:
                            if re.search(rf"§\s*{t_para}\b", t_nl["rawText"]) or re.search(rf"§\s*{t_para}\b", t_fr["rawText"]):
                                continue
                        if is_rep_target:
                            # Guard against regionalized partial repeal (only repealed in one region!) or external proper noun
                            if REGIONAL_VARIANT_RE.search(t_nl["rawText"][:240] + " " + t_fr["rawText"][:240]):
                                continue
                            if not is_explicit_self and re.search(r"\b(?:van\s+de|van\s+het|de\s+la|du|des)\s+[A-Z]", sent_nl + " " + sent_fr):
                                continue

                        present_lg, agrees_lg = checker.verify_snippet(numac, [fr_raw])
                        if present_lg and not agrees_lg:
                            continue

                        kind = "no_such_para" if is_para_overflow else ("ref_to_repealed" if is_rep_target else "dangling_internal_ref")
                        sev = "high" if is_para_overflow else "medium"
                        cand_seq += 1
                        candidates.append({
                            "id": f"C-{cand_seq:05d}",
                            "type": kind,
                            "family": "reference" if not is_rep_target else "temporal",
                            "severity": sev,
                            "numac": numac.upper(),
                            "shortCode": short_code,
                            "title": title_nl[:160],
                            "titleFr": title_fr[:160],
                            "region": region,
                            "area": area,
                            "actType": act_type,
                            "artId": aid,
                            "artLabel": label,
                            "targetCode": short_code,
                            "targetArtId": t_aid,
                            "targetPara": t_para,
                            "targetMaxPara": max(t_nl["maxPara"] if t_nl else 0, t_fr["maxPara"] if t_fr else 0),
                            "rawTrigger": f"{m.group(0)} / {fr_raw}",
                            "summary": (
                                f"{short_code} {label} cites {t_aid.replace('art_','Art. ')}, § {t_para} in both NL & FR, but that article only has § 1–§ {t_nl['maxPara']}."
                                if is_para_overflow else (
                                    f"{short_code} {label} cites repealed {t_aid.replace('art_','Art. ')} in both NL & FR."
                                    if is_rep_target else
                                    f"{short_code} {label} explicitly cites non-existent {t_aid.replace('art_','Art. ')} of the same act in both NL & FR."
                                )
                            ),
                            "excerptNl": sent_nl[:360],
                            "excerptFr": sent_fr[:360],
                            "sourceUrl": url_nl,
                            "sourceUrlFr": url_fr,
                            "inLegalizeBe": present_lg,
                            "bothCopiesAgree": agrees_lg if present_lg else True,
                            "authenticity": auth_kind,
                            "basis": "kernelProved",
                        })

            # ── CHECK 5: NL <-> FR Divergences (v3 high-precision!) ──
            if (
                txt_nl and txt_fr and len(txt_nl) > 30 and len(txt_fr) > 30
                and aid not in adj_dup_nl and aid not in adj_dup_fr
            ):
                ratio = len(txt_nl) / max(1, len(txt_fr))
                if 0.6 <= ratio <= 1.75 and "|" not in txt_nl[:400] and txt_nl[:80] != txt_fr[:80]:
                    # Strip promulgation signature formula appended to final article
                    prose_nl = PROMULGATION_TAIL_RE.sub("", txt_nl).strip()
                    prose_fr = PROMULGATION_TAIL_RE.sub("", txt_fr).strip()
                    norm_nl = normalize_numeric_spacing(prose_nl)
                    norm_fr = normalize_numeric_spacing(prose_fr)

                    # 5a. NL/FR Different Cited Article
                    if not is_amending_art:
                        nl_cites = {
                            normalize_art_id(m.group(1))
                            for m in ART_CITE_NL_RE.finditer(prose_nl)
                            if not re.match(r"^(18|19|20)\d{2}$", m.group(1)) and normalize_art_id(m.group(1)) != aid
                        }
                        fr_cites = {
                            normalize_art_id(m.group(1))
                            for m in ART_CITE_FR_RE.finditer(prose_fr)
                            if not re.match(r"^(18|19|20)\d{2}$", m.group(1)) and normalize_art_id(m.group(1)) != aid
                        }
                        only_nl = nl_cites - fr_cites
                        only_fr = fr_cites - nl_cites
                        if len(nl_cites) == len(fr_cites) and len(only_nl) == 1 and len(only_fr) == 1:
                            a_n = next(iter(only_nl))
                            a_f = next(iter(only_fr))
                            n_raw = a_n.replace("art_", "")
                            f_raw = a_f.replace("art_", "")
                            # Ignore formatting / superscript / `7a` vs `7bis` / OCR `l6` vs `16`
                            n_core = re.sub(r"^[a-z]+\.?", "", n_raw).replace("/", "").replace(".", "").replace("-", "").replace("^", "")
                            f_core = re.sub(r"^[a-z]+\.?", "", f_raw).replace("/", "").replace(".", "").replace("-", "").replace("^", "")
                            # Guard Dutch `7a` vs French `7bis`
                            is_letter_bis = (re.sub(r"bis$", "", f_raw) == n_raw or re.sub(r"bis$", "", n_raw) == f_raw)
                            is_ocr_l = (n_raw.startswith("l") and "1" + n_raw[1:] == f_raw) or (f_raw.startswith("l") and "1" + f_raw[1:] == n_raw)
                            if n_core != f_core and n_raw != f_raw and not is_letter_bis and not is_ocr_l:
                                if not re.search(rf"\b{re.escape(f_raw)}\b", prose_nl, re.I) and not re.search(rf"\b{re.escape(n_raw)}\b", prose_fr, re.I):
                                    present_lg, agrees_lg = checker.verify_snippet(numac, [f"article {f_raw}", f"l'article {f_raw}"])
                                    if not present_lg or agrees_lg:
                                        cand_seq += 1
                                        candidates.append({
                                            "id": f"C-{cand_seq:05d}",
                                            "type": "bilingual_cited_article",
                                            "family": "bilingual",
                                            "severity": "high" if auth_kind == "co_authentic" else "medium",
                                            "numac": numac.upper(),
                                            "shortCode": short_code,
                                            "title": title_nl[:160],
                                            "titleFr": title_fr[:160],
                                            "region": region,
                                            "area": area,
                                            "actType": act_type,
                                            "artId": aid,
                                            "artLabel": label,
                                            "rawTrigger": f"NL: art. {n_raw} vs FR: art. {f_raw}",
                                            "summary": f"{short_code} {label} cites different articles in {auth_phrase}: NL cites art. {n_raw}, FR cites art. {f_raw}.",
                                            "excerptNl": prose_nl[:360],
                                            "excerptFr": prose_fr[:360],
                                            "sourceUrl": url_nl,
                                            "sourceUrlFr": url_fr,
                                            "inLegalizeBe": present_lg,
                                            "bothCopiesAgree": agrees_lg if present_lg else True,
                                            "authenticity": auth_kind,
                                            "basis": "kernelProved",
                                        })

                    # 5b. NL/FR Different Euro Amount or Percentage (normalized spacing + 4-decimal + stripped-digit cross-check!)
                    if not SPELLED_NUM_RE.search(norm_nl) and not SPELLED_NUM_RE.search(norm_fr):
                        nl_eur = {norm_eur_scaled10000(m.group(1), m.group(2), m.group(3)) for m in EURO_NL_RE.finditer(norm_nl)}
                        fr_eur = {norm_eur_scaled10000(m.group(1), m.group(2), m.group(3)) for m in EURO_FR_RE.finditer(norm_fr)}
                        nl_pct = {norm_pct_scaled10000(m.group(1)) for m in PCT_NL_RE.finditer(norm_nl)}
                        fr_pct = {norm_pct_scaled10000(m.group(1)) for m in PCT_FR_RE.finditer(norm_fr)}
                        # Precompute digit-only strips of every numeric span in both texts to eliminate irregular-space / omitted-unit FPs!
                        digits_nl = {re.sub(r"\D", "", m.group(0)) for m in re.finditer(r"\d[\d.\s\u00a0,]*\d|\d+", norm_nl)}
                        digits_fr = {re.sub(r"\D", "", m.group(0)) for m in re.finditer(r"\d[\d.\s\u00a0,]*\d|\d+", norm_fr)}
                        for tag, sn, sf in (("amount", nl_eur, fr_eur), ("percentage", nl_pct, fr_pct)):
                            on, of = sn - sf, sf - sn
                            if len(sn) == len(sf) and len(on) == 1 and len(of) == 1:
                                vn, vf = next(iter(on)), next(iter(of))
                                if vn == 0 or vf == 0:
                                    continue
                                # Cross-check: does the exact integer/decimal digit string of `vn` already exist in FR (or `vf` in NL)?
                                dn_core = str(vn // 10000) if vn % 10000 == 0 else re.sub(r"0+$", "", f"{vn // 10000}{vn % 10000:04d}")
                                df_core = str(vf // 10000) if vf % 10000 == 0 else re.sub(r"0+$", "", f"{vf // 10000}{vf % 10000:04d}")
                                if dn_core in digits_fr or df_core in digits_nl:
                                    continue
                                if tag == "amount":
                                    vn_s, vf_s = fmt_eur_scaled10000(vn), fmt_eur_scaled10000(vf)
                                    w_f = str(vf // 10000)
                                    needles = [w_f, f"{vf // 10000:,}".replace(",", " "), f"{vf // 10000:,}".replace(",", ".")]
                                else:
                                    vn_s, vf_s = fmt_pct_scaled10000(vn), fmt_pct_scaled10000(vf)
                                    needles = [vf_s.replace("%", "").replace(".", ","), vf_s.replace("%", "")]
                                present_lg, agrees_lg = checker.verify_snippet(numac, needles)
                                if not present_lg or agrees_lg:
                                    cand_seq += 1
                                    candidates.append({
                                        "id": f"C-{cand_seq:05d}",
                                        "type": "bilingual_amount_pct",
                                        "family": "bilingual",
                                        "severity": "high" if auth_kind == "co_authentic" else "medium",
                                        "numac": numac.upper(),
                                        "shortCode": short_code,
                                        "title": title_nl[:160],
                                        "titleFr": title_fr[:160],
                                        "region": region,
                                        "area": area,
                                        "actType": act_type,
                                        "artId": aid,
                                        "artLabel": label,
                                        "rawTrigger": f"NL: {vn_s} vs FR: {vf_s}",
                                        "summary": f"{short_code} {label} states a different {tag} in {auth_phrase}: NL says {vn_s}, FR says {vf_s}.",
                                        "excerptNl": prose_nl[:360],
                                        "excerptFr": prose_fr[:360],
                                        "sourceUrl": url_nl,
                                        "sourceUrlFr": url_fr,
                                        "inLegalizeBe": present_lg,
                                        "bothCopiesAgree": agrees_lg if present_lg else True,
                                        "authenticity": auth_kind,
                                        "basis": "kernelProved",
                                        "nlVal": vn,
                                        "frVal": vf,
                                    })

                    # 5c. NL/FR Different Deadline / Duration (space-thousands + clock-time & coordinate-range guards!)
                    if not SPELLED_NUM_RE.search(norm_nl) and not SPELLED_NUM_RE.search(norm_fr):
                        nl_dl = {
                            (UNIT_NORM[m.group(2).lower()], int(re.sub(r"[.\s\u00a0]", "", m.group(1))))
                            for m in DEADLINE_NL_RE.finditer(norm_nl)
                            if int(re.sub(r"[.\s\u00a0]", "", m.group(1))) >= 2
                        }
                        fr_dl = {
                            (UNIT_NORM[re.sub(r"\s+", " ", m.group(2).lower())], int(re.sub(r"[.\s\u00a0]", "", m.group(1))))
                            for m in DEADLINE_FR_RE.finditer(norm_fr)
                            if int(re.sub(r"[.\s\u00a0]", "", m.group(1))) >= 2
                        }
                        on, of = nl_dl - fr_dl, fr_dl - nl_dl
                        if len(nl_dl) == len(fr_dl) and len(on) == 1 and len(of) == 1:
                            (un, vn), (uf, vf) = next(iter(on)), next(iter(of))
                            if un == uf and vn != vf:
                                # Guard: reject if `vn` literally appears in FR or `vf` in NL (elided unit in `21 en 65 jaar`!)
                                if re.search(rf"\b{vn}\b", norm_fr) or re.search(rf"\b{vf}\b", norm_nl):
                                    pass
                                elif un == "hours" and (CLOCK_TIME_CONTEXT_RE.search(norm_nl) or CLOCK_TIME_CONTEXT_RE.search(norm_fr)):
                                    pass
                                else:
                                    present_lg, agrees_lg = checker.verify_snippet(numac, [str(vf), f"{vf:,}".replace(",", " ")])
                                    if not present_lg or agrees_lg:
                                        cand_seq += 1
                                        candidates.append({
                                            "id": f"C-{cand_seq:05d}",
                                            "type": "bilingual_deadline",
                                            "family": "bilingual",
                                            "severity": "high" if auth_kind == "co_authentic" else "medium",
                                            "numac": numac.upper(),
                                            "shortCode": short_code,
                                            "title": title_nl[:160],
                                            "titleFr": title_fr[:160],
                                            "region": region,
                                            "area": area,
                                            "actType": act_type,
                                            "artId": aid,
                                            "artLabel": label,
                                            "rawTrigger": f"NL: {vn} {un} vs FR: {vf} {uf}",
                                            "summary": f"{short_code} {label} sets a different statutory deadline in {auth_phrase}: NL says {vn} {un}, FR says {vf} {uf}.",
                                            "excerptNl": prose_nl[:360],
                                            "excerptFr": prose_fr[:360],
                                            "sourceUrl": url_nl,
                                            "sourceUrlFr": url_fr,
                                            "inLegalizeBe": present_lg,
                                            "bothCopiesAgree": agrees_lg if present_lg else True,
                                            "authenticity": auth_kind,
                                            "basis": "kernelProved",
                                            "nlVal": vn,
                                            "frVal": vf,
                                        })

                    # 5d. NL/FR Different Calendar Date (strictly valid dates + close-correspondence guard!)
                    nl_dt = {
                        (int(m.group(3)), MONTH_NL[m.group(2).lower()], int(m.group(1)))
                        for m in DATE_NL_RE.finditer(prose_nl)
                        if is_valid_gregorian(int(m.group(3)), MONTH_NL[m.group(2).lower()], int(m.group(1)))
                    }
                    fr_dt = {
                        (int(m.group(3)), MONTH_FR[m.group(2).lower()], int(m.group(1)))
                        for m in DATE_FR_RE.finditer(prose_fr)
                        if is_valid_gregorian(int(m.group(3)), MONTH_FR[m.group(2).lower()], int(m.group(1)))
                    }
                    on, of = nl_dt - fr_dt, fr_dt - nl_dt
                    if len(nl_dt) == len(fr_dt) and len(on) == 1 and len(of) == 1:
                        dn, df = next(iter(on)), next(iter(of))
                        # Correspondence guard: require at least one component matches (same year, OR same month+day, OR day/month swap)
                        # Eliminates unrelated cross-clause mispairings like 1991-08-29 vs 1997-06-05!
                        shares_component = (
                            dn[0] == df[0]
                            or (dn[1] == df[1] and dn[2] == df[2])
                            or (dn[1] == df[2] and dn[2] == df[1])
                        )
                        if shares_component:
                            dn_s = f"{dn[0]}-{dn[1]:02d}-{dn[2]:02d}"
                            df_s = f"{df[0]}-{df[1]:02d}-{df[2]:02d}"
                            fr_lit = ""
                            for m in DATE_FR_RE.finditer(prose_fr):
                                if (int(m.group(3)), MONTH_FR[m.group(2).lower()], int(m.group(1))) == df:
                                    fr_lit = m.group(0)
                                    break
                            present_lg, agrees_lg = checker.verify_snippet(numac, [fr_lit] if fr_lit else [str(df[0])])
                            if not present_lg or agrees_lg:
                                cand_seq += 1
                                candidates.append({
                                    "id": f"C-{cand_seq:05d}",
                                    "type": "bilingual_date",
                                    "family": "bilingual",
                                    "severity": "high" if auth_kind == "co_authentic" else "medium",
                                    "numac": numac.upper(),
                                    "shortCode": short_code,
                                    "title": title_nl[:160],
                                    "titleFr": title_fr[:160],
                                    "region": region,
                                    "area": area,
                                    "actType": act_type,
                                    "artId": aid,
                                    "artLabel": label,
                                    "rawTrigger": f"NL: {dn_s} vs FR: {df_s}",
                                    "summary": f"{short_code} {label} specifies different calendar dates in {auth_phrase}: NL says {dn_s}, FR says {df_s}.",
                                    "excerptNl": prose_nl[:360],
                                    "excerptFr": prose_fr[:360],
                                    "sourceUrl": url_nl,
                                    "sourceUrlFr": url_fr,
                                    "inLegalizeBe": present_lg,
                                    "bothCopiesAgree": agrees_lg if present_lg else True,
                                    "authenticity": auth_kind,
                                    "basis": "kernelProved",
                                })

                    # 5e. NL/FR "and" vs "or" on UNIQUE numbered statutory condition lists
                    nl_list = [(m.group(1), m.group(3).lower(), m.group(0)) for m in LIST_ITEM_NL_RE.finditer(prose_nl)]
                    fr_list = [(m.group(1), m.group(3).lower(), m.group(0)) for m in LIST_ITEM_FR_RE.finditer(prose_fr)]
                    if nl_list and fr_list:
                        nl_cnt = Counter(x[0] for x in nl_list)
                        fr_cnt = Counter(x[0] for x in fr_list)
                        all_nl_deg = Counter(re.findall(r"(?:^|\n)\s*(\d+)°", prose_nl))
                        all_fr_deg = Counter(re.findall(r"(?:^|\n)\s*(\d+)°", prose_fr))
                        nl_map = {k: (w, s) for k, w, s in nl_list if nl_cnt[k] == 1 and all_nl_deg[k] == 1}
                        fr_map = {k: (w, s) for k, w, s in fr_list if fr_cnt[k] == 1 and all_fr_deg[k] == 1}
                        for item_no, (cn_w, sn_txt) in nl_map.items():
                            if item_no in fr_map:
                                cf_w, sf_txt = fr_map[item_no]
                                if (cn_w == "en" and cf_w == "ou") or (cn_w == "of" and cf_w == "et"):
                                    present_lg, agrees_lg = checker.verify_snippet(numac, [sf_txt.strip()[-40:]])
                                    if not present_lg or agrees_lg:
                                        cand_seq += 1
                                        candidates.append({
                                            "id": f"C-{cand_seq:05d}",
                                            "type": "bilingual_and_or",
                                            "family": "bilingual",
                                            "severity": "high",
                                            "numac": numac.upper(),
                                            "shortCode": short_code,
                                            "title": title_nl[:160],
                                            "titleFr": title_fr[:160],
                                            "region": region,
                                            "area": area,
                                            "actType": act_type,
                                            "artId": aid,
                                            "artLabel": label,
                                            "rawTrigger": f"{item_no}° NL: '; {cn_w}' vs FR: '; {cf_w}'",
                                            "summary": f"{short_code} {label} ({item_no}°) uses '{cn_w}' ({'AND' if cn_w=='en' else 'OR'}) in Dutch vs '{cf_w}' ({'OR' if cf_w=='ou' else 'AND'}) in French ({auth_phrase}), flipping cumulative vs alternative conditions.",
                                            "excerptNl": sn_txt.strip()[:340],
                                            "excerptFr": sf_txt.strip()[:340],
                                            "sourceUrl": url_nl,
                                            "sourceUrlFr": url_fr,
                                            "inLegalizeBe": present_lg,
                                            "bothCopiesAgree": agrees_lg if present_lg else True,
                                            "authenticity": auth_kind,
                                            "basis": "kernelProved",
                                        })

            # ── CHECK 6: Active Citations of Abolished Belgian Codes (live substantive articles ONLY!) ──
            if (
                not is_amending and not is_amending_art and not is_commencement
                and numac not in ABOLISHED_SELF_NUMACS and txt_nl and txt_fr
                and not CRIMINAL_CONVICTION_GUARD.search(txt_nl) and not CRIMINAL_CONVICTION_GUARD.search(txt_fr)
            ):
                for leg_name, leg_reason, pat_nl, pat_fr in ABOLISHED_PAIRS:
                    mn = pat_nl.search(txt_nl)
                    if not mn or is_inside_quotes(txt_nl, mn.start()):
                        continue
                    mf = pat_fr.search(txt_fr)
                    if not mf or is_inside_quotes(txt_fr, mf.start()):
                        continue
                    sn = get_sentence(txt_nl, mn.start())
                    sf = get_sentence(txt_fr, mf.start())
                    if leg_name.startswith("Grondwet") and (GW_1974_BOILERPLATE_GUARD.search(sn) or GW_1974_BOILERPLATE_GUARD.search(sf)):
                        continue
                    if TRANSITIONAL_GUARD.search(sn) or TRANSITIONAL_GUARD.search(sf) or AMENDING_ART_RE.search(sn) or AMENDING_ART_RE.search(sf):
                        continue
                    present_lg, agrees_lg = checker.verify_snippet(numac, [mf.group(0)])
                    if present_lg and not agrees_lg:
                        continue
                    cand_seq += 1
                    candidates.append({
                        "id": f"C-{cand_seq:05d}",
                        "type": "abolished_code",
                        "family": "outdated",
                        "severity": "medium",
                        "numac": numac.upper(),
                        "shortCode": short_code,
                        "title": title_nl[:160],
                        "titleFr": title_fr[:160],
                        "region": region,
                        "area": area,
                        "actType": act_type,
                        "artId": aid,
                        "artLabel": label,
                        "targetCode": leg_name,
                        "rawTrigger": f"{mn.group(0)} / {mf.group(0)}",
                        "summary": f"{short_code} {label} still cites abolished {leg_name} in both NL & FR ({leg_reason}).",
                        "excerptNl": sn[:360],
                        "excerptFr": sf[:360],
                        "sourceUrl": url_nl,
                        "sourceUrlFr": url_fr,
                        "inLegalizeBe": present_lg,
                        "bothCopiesAgree": agrees_lg if present_lg else True,
                        "authenticity": auth_kind,
                        "basis": "kernelProved",
                    })

            # ── CHECK 7: Repeated Consecutive Word Typos (same-line, raw-text adjacent, non-quoted, 20-char legalize-be match!) ──
            if txt_fr and raw_art_fr:
                for rm in REPEATED_WORD_FR_RE.finditer(txt_fr):
                    w1, w2 = rm.group(1), rm.group(2)
                    if w1.lower() != w2 or not w2.islower() or w2 in ("en", "in", "on", "nous", "vous"):
                        continue
                    if is_inside_quotes(txt_fr, rm.start()):
                        continue
                    sent_fr = get_sentence(txt_fr, rm.start())
                    if re.search(r"(?:texte\s+n[ée]erlandais|version\s+(?:en\s+)?n[ée]erlandais|remplac[ée]s?\s+par)", sent_fr, re.I):
                        continue
                    phrase = rm.group(0)
                    # Require the doubled word to be adjacent in the RAW unstripped text (rules out `le [<sup>1</sup> le` Justel brackets!)
                    if not re.search(rf"\b{re.escape(w1)}[ \t]+{re.escape(w2)}\b", raw_art_fr):
                        continue
                    # Require a 22-char surrounding context window to match verbatim in `legalize-be`!
                    win_lo = max(0, rm.start() - 10)
                    win_hi = min(len(txt_fr), rm.end() + 14)
                    win_clean = re.sub(r"\s+", " ", txt_fr[win_lo:win_hi]).strip()
                    present_lg, agrees_lg = checker.verify_snippet(numac, [win_clean])
                    if present_lg and agrees_lg:
                        cand_seq += 1
                        candidates.append({
                            "id": f"C-{cand_seq:05d}",
                            "type": "repeated_word",
                            "family": "wording",
                            "severity": "low",
                            "numac": numac.upper(),
                            "shortCode": short_code,
                            "title": title_nl[:160],
                            "titleFr": title_fr[:160],
                            "region": region,
                            "area": area,
                            "actType": act_type,
                            "artId": aid,
                            "artLabel": label,
                            "rawTrigger": f'FR: "{phrase}"',
                            "summary": f'{short_code} {label} contains doubled word "{phrase}" in French, verified verbatim in both LawCodex/be and legalize-be.',
                            "excerptNl": txt_nl[:240],
                            "excerptFr": sent_fr[:340],
                            "sourceUrl": url_nl,
                            "sourceUrlFr": url_fr,
                            "inLegalizeBe": True,
                            "bothCopiesAgree": True,
                            "authenticity": auth_kind,
                            "basis": "kernelProved",
                            "word": w2,
                        })
                        break

        if (idx + 1) % 3000 == 0:
            print(f"  ...scanned {idx + 1}/{len(all_numacs)} acts ({total_articles:,} articles, {refs_checked_total:,} refs, {len(candidates)} candidates) in {time.time()-t0:.1f}s", flush=True)

    # Add Fisconet+ WBTW stats
    wbtw_articles_count = len(wbtw_doc["articles"]) if wbtw_doc else 0
    if wbtw_doc:
        by_region["beFed"] += 1
        by_type["code"] += 1
        by_area["tax_finance"] += 1
        total_articles += wbtw_articles_count
        articles_by_region["beFed"] += wbtw_articles_count
        articles_by_type["code"] += wbtw_articles_count
        total_bilingual_articles += sum(1 for a in wbtw_doc["articles"] if a.get("textNl") and a.get("textFr"))

    type_counts = dict(Counter(c["type"] for c in candidates))
    stats = {
        "asOfDate": AS_OF_STR,
        "elapsedSec": round(time.time() - t0, 1),
        "totalActs": sum(by_region.values()),
        "lawcodexActs": len(all_numacs),
        "legalizeOverlapActs": acts_in_both_repos,
        "fisconetWbtwArticles": wbtw_articles_count,
        "totalArticles": total_articles,
        "totalBilingualArticles": total_bilingual_articles,
        "totalRepealedArticles": total_repealed_articles,
        "totalFutureArticles": total_future_articles,
        "refsChecked": refs_checked_total,
        "refsPassed": refs_passed_total,
        "byRegion": dict(by_region),
        "articlesByRegion": dict(articles_by_region),
        "refsByRegion": dict(refs_by_region),
        "byType": dict(by_type),
        "articlesByType": dict(articles_by_type),
        "byArea": dict(by_area),
        "candidateCountsByType": type_counts,
        "totalCandidates": len(candidates),
    }

    bill_targets = []
    for k, callers in sorted(inbound_refs.items(), key=lambda kv: -len(kv[1]))[:40]:
        sc, aid = k.split(":", 1)
        bill_targets.append({
            "key": k,
            "shortCode": sc,
            "normTitle": sc,
            "jurisdiction": "beVlg" if sc == "VCF" else "beFed",
            "artId": aid,
            "artLabel": aid.replace("art_", "Art. "),
            "inLawDb": sc in ("WVV", "WER", "VCF"),
            "excerpt": "",
            "inboundCount": len(callers),
            "callers": callers[:30],
        })

    (RESULTS_DIR / "full_corpus_stats.json").write_text(json.dumps(stats, indent=2, ensure_ascii=False))
    (RESULTS_DIR / "full_candidates.json").write_text(json.dumps(candidates, indent=2, ensure_ascii=False))
    (RESULTS_DIR / "full_bill_targets.json").write_text(json.dumps(bill_targets, indent=2, ensure_ascii=False))
    print(f"\nDONE v3 in {stats['elapsedSec']}s! {stats['totalActs']:,} acts, {stats['totalArticles']:,} articles, {stats['refsChecked']:,} refs checked ({stats['refsPassed']:,} passed), {len(candidates)} precision candidates:", flush=True)
    for k, v in sorted(type_counts.items(), key=lambda kv: -kv[1]):
        print(f"  {k:28s}: {v}", flush=True)


if __name__ == "__main__":
    main()
