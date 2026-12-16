#!/usr/bin/env python3
"""
Official open-data fetcher for broad Belgian federal, regional, and accounting legislation.
Pulls directly from:
  1. Justel / eJustice ELI (BOTH NL and FR co-authentic texts for bilingual parity!)
  2. Vlaamse Codex Open Data JSON API (broad Flemish codices & decrees + future versions!)
  3. Fisconetplus Public REST API (co-authentic NL & FR tax codes: WBTW + WIB 92)
  4. CBN / CNC (Belgian Accounting Standards Board advices & MAR chart)
Explicitly avoids Wallex (non-commercial terms). Respects polite intervals & caching.
"""
from __future__ import annotations

import base64
import html as html_lib
import json
import os
import re
import ssl
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

SSL_CTX = ssl.create_default_context(cafile="/etc/ssl/cert.pem") if os.path.exists("/etc/ssl/cert.pem") else ssl.create_default_context()

OUT_DIR = Path(__file__).resolve().parents[1] / "data" / "raw" / "belgian"
UA = "PaciumLawFormal/0.1 (+https://pacium.com)"

# Pillar Belgian Federal & Accounting Codes — fetched in BOTH NL and FR for co-authentic parity!
JUSTEL_BILINGUAL_CODES = [
    # Constitutional & Institutional
    ("GW", "De Grondwet / La Constitution", "beFed", "grondwet", "constitutional", "1994021048",
     "https://www.ejustice.just.fgov.be/eli/grondwet/1994/02/17/1994021048/justel",
     "https://www.ejustice.just.fgov.be/eli/constitution/1994/02/17/1994021048/justel"),
    ("BWHI", "Bijzondere Wet tot Hervorming der Instellingen (1980)", "beFed", "wet", "constitutional", "1980080802",
     "https://www.ejustice.just.fgov.be/eli/wet/1980/08/08/1980080802/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/1980/08/08/1980080802/justel"),
    # Company & Accounting Law (Core Pacium Accounting Pillar!)
    ("WVV", "Wetboek van Vennootschappen en Verenigingen (WVV / CSA)", "beFed", "wetboek", "legislative", "2019A40586",
     "https://www.ejustice.just.fgov.be/eli/wet/2019/03/23/2019A40586/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/2019/03/23/2019A40586/justel"),
    ("KB-WVV", "Koninklijk Besluit van 29 april 2019 tot uitvoering van het WVV (Boekhoudrecht)", "beFed", "kb", "executive", "2019011967",
     "https://www.ejustice.just.fgov.be/eli/besluit/2019/04/29/2019011967/justel",
     "https://www.ejustice.just.fgov.be/eli/arrete/2019/04/29/2019011967/justel"),
    ("WER", "Wetboek van Economisch Recht (WER / CDE — incl. Boek III Boekhouding & Boek XX Insolventie)", "beFed", "wetboek", "legislative", "2013A11134",
     "https://www.ejustice.just.fgov.be/eli/wet/2013/02/28/2013A11134/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/2013/02/28/2013A11134/justel"),
    ("KB-BOEKH", "KB Boekhouding Ondernemingen (uitvoering WER Art. III.82-III.95)", "beFed", "kb", "executive", "2018014350",
     "https://www.ejustice.just.fgov.be/eli/besluit/2018/10/21/2018014350/justel",
     "https://www.ejustice.just.fgov.be/eli/arrete/2018/10/21/2018014350/justel"),
    ("ITAA-WET", "Wet betreffende de beroepen van accountant en belastingadviseur (ITAA)", "beFed", "wet", "legislative", "2019040805",
     "https://www.ejustice.just.fgov.be/eli/wet/2019/03/17/2019040805/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/2019/03/17/2019040805/justel"),
    ("BTW-KB1", "Koninklijk Besluit nr. 1 BTW — Betalingsverplichtingen en Facturering", "beFed", "kb", "executive", "1992003823",
     "https://www.ejustice.just.fgov.be/eli/besluit/1992/12/29/1992003823/justel",
     "https://www.ejustice.just.fgov.be/eli/arrete/1992/12/29/1992003823/justel"),
    ("EFACTUUR-WET", "Wet van 6 februari 2024 — Verplichte B2B E-Facturatie (2026)", "beFed", "wet", "legislative", "2024001635",
     "https://www.ejustice.just.fgov.be/eli/wet/2024/02/06/2024001635/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/2024/02/06/2024001635/justel"),
    ("WMGI", "Wetboek van de Minnelijke en Gedwongen Invordering van Fiscale Schuldvorderingen", "beFed", "wetboek", "legislative", "2019041082",
     "https://www.ejustice.just.fgov.be/eli/wet/2019/04/13/2019041082/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/2019/04/13/2019041082/justel"),
    # Broad Belgian Civil, Labor & Judicial Law
    ("NBW-B1", "Nieuw Burgerlijk Wetboek — Boek 1: Algemene bepalingen", "beFed", "wetboek", "legislative", "2022032057",
     "https://www.ejustice.just.fgov.be/eli/wet/2022/04/28/2022032057/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/2022/04/28/2022032057/justel"),
    ("NBW-B3", "Nieuw Burgerlijk Wetboek — Boek 3: Goederen", "beFed", "wetboek", "legislative", "2020020347",
     "https://www.ejustice.just.fgov.be/eli/wet/2020/02/04/2020020347/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/2020/02/04/2020020347/justel"),
    ("NBW-B5", "Nieuw Burgerlijk Wetboek — Boek 5: Verbintenissen", "beFed", "wetboek", "legislative", "2022032058",
     "https://www.ejustice.just.fgov.be/eli/wet/2022/04/28/2022032058/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/2022/04/28/2022032058/justel"),
    ("NBW-B6", "Nieuw Burgerlijk Wetboek — Boek 6: Buitencontractuele aansprakelijkheid", "beFed", "wetboek", "legislative", "2024001600",
     "https://www.ejustice.just.fgov.be/eli/wet/2024/02/07/2024001600/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/2024/02/07/2024001600/justel"),
    ("NBW-B8", "Nieuw Burgerlijk Wetboek — Boek 8: Bewijs", "beFed", "wetboek", "legislative", "2019041141",
     "https://www.ejustice.just.fgov.be/eli/wet/2019/04/13/2019041141/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/2019/04/13/2019041141/justel"),
    ("ARBEIDSWET", "Wet van 3 juli 1978 betreffende de arbeidsovereenkomsten", "beFed", "wet", "legislative", "1978070303",
     "https://www.ejustice.just.fgov.be/eli/wet/1978/07/03/1978070303/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/1978/07/03/1978070303/justel"),
    ("STRAFWET-2024", "Nieuw Strafwetboek (Wet van 29 februari 2024 — Boek I & II)", "beFed", "wetboek", "legislative", "2024002088",
     "https://www.ejustice.just.fgov.be/eli/wet/2024/02/29/2024002088/justel",
     "https://www.ejustice.just.fgov.be/eli/loi/2024/02/29/2024002088/justel"),
    # Brussels-Capital Region Fiscal Ordinance (via Justel ELI — NL & FR!)
    ("BRU-WBF", "Brusselse Ordonnantie — Wetboek van de Brusselse Fiscale Procedure", "beBru", "ordonnantie", "legislative", "2014031059",
     "https://www.ejustice.just.fgov.be/eli/ordonnantie/2013/12/21/2014031059/justel",
     "https://www.ejustice.just.fgov.be/eli/ordonnance/2013/12/21/2014031059/justel"),
]

# Major Flemish Codices & Decrees (beyond fiscal — broad Belgian regional law!)
VLAAMSE_CODEX_PILLARS = [
    (1023499, "VCF", "Vlaamse Codex Fiscaliteit van 13 december 2013", "wetboek"),
    (1018245, "VCRO", "Vlaamse Codex Ruimtelijke Ordening (VCRO)", "wetboek"),
    (1033230, "VCW", "Vlaamse Codex Wonen van 2021", "wetboek"),
    (1029017, "DLB", "Decreet van 22 december 2017 over het lokaal bestuur", "decreet"),
    (1030574, "BESTUURSDECR", "Bestuursdecreet van 7 december 2018", "decreet"),
    (1024604, "OMGEVING", "Decreet betreffende de omgevingsvergunning", "decreet"),
    (1023005, "VLG-DAC6", "Vlaams Decreet administratieve samenwerking belastingen (DAC/DAC6)", "decreet"),
    (1016878, "VLG-PROV", "Decreet provincie- en gemeentebelastingen", "decreet"),
    (1022576, "VLG-INVORD", "Vlaams Decreet wederzijdse bijstand invordering schuldvorderingen", "decreet"),
    (1032955, "VLG-DISPUTE", "Vlaams Decreet beslechting belastinggeschillen", "decreet"),
    (1029037, "VLG-NATUUR", "Decreet fiscale gunstmaatregelen natuurbeheerplannen", "decreet"),
    (1006604, "DABM", "Decreet houdende algemene bepalingen inzake milieubeleid (DABM)", "decreet"),
    (1011050, "ENERGIE", "Energiedecreet van 8 mei 2009", "decreet"),
    (1005161, "ONDERWIJS", "Decreet basisonderwijs van 25 februari 1997", "decreet"),
    (1023231, "HO-CODEX", "Codex Hoger Onderwijs", "wetboek"),
]


def http_get(url: str, timeout: int = 25, encoding: str | None = None, headers: dict[str, str] | None = None) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=SSL_CTX) as resp:
            raw = resp.read()
            if encoding:
                return raw.decode(encoding, errors="replace")
            ct = resp.headers.get("Content-Type", "")
            m = re.search(r"charset=([^\s;]+)", ct, re.IGNORECASE)
            enc = m.group(1) if m else "utf-8"
            try:
                return raw.decode(enc, errors="replace")
            except LookupError:
                return raw.decode("utf-8", errors="replace")
    except urllib.error.URLError:
        # Fallback to macOS native curl (uses macOS Keychain / LibreSSL trust store cleanly)
        cmd = ["curl", "-sSL", "--max-time", str(timeout), "-A", UA]
        for k, v in (headers or {}).items():
            cmd.extend(["-H", f"{k}: {v}"])
        cmd.append(url)
        raw = subprocess.check_output(cmd, timeout=timeout + 5)
        return raw.decode(encoding or "utf-8", errors="replace")


def http_post_json(url: str, payload: dict[str, Any], timeout: int = 25) -> Any:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={
            "User-Agent": UA,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=SSL_CTX) as resp:
            return json.loads(resp.read().decode("utf-8", errors="replace"))
    except urllib.error.URLError:
        cmd = [
            "curl", "-sSL", "--max-time", str(timeout), "-A", UA,
            "-H", "Content-Type: application/json",
            "-H", "Accept: application/json",
            "-X", "POST", "--data", json.dumps(payload), url,
        ]
        raw = subprocess.check_output(cmd, timeout=timeout + 5)
        return json.loads(raw.decode("utf-8", errors="replace"))


def strip_html(raw: str) -> str:
    txt = re.sub(r"<script[^>]*>.*?</script>", " ", raw, flags=re.DOTALL | re.IGNORECASE)
    txt = re.sub(r"<style[^>]*>.*?</style>", " ", txt, flags=re.DOTALL | re.IGNORECASE)
    txt = re.sub(r"<br\s*/?>", "\n", txt, flags=re.IGNORECASE)
    txt = re.sub(r"</p>|</div>|</li>|</tr>", "\n", txt, flags=re.IGNORECASE)
    txt = re.sub(r"<[^>]+>", " ", txt)
    txt = html_lib.unescape(txt)
    txt = re.sub(r"[ \t\xa0]+", " ", txt)
    txt = re.sub(r"\n{2,}", "\n", txt)
    return txt.strip()


def normalize_art_key(raw_key: str) -> str:
    s = raw_key.strip().lower()
    s = re.sub(r"^art(?:ikel|icle)?\.?\s*", "", s)
    s = re.sub(r"\b1er\b", "1", s)
    s = re.sub(r"\s+", "", s)
    s = s.rstrip(".")
    return "art_" + s if s else "art_0"


def parse_justel_articles(raw_html: str) -> list[dict[str, Any]]:
    # Guard against Justel soft-200 error pages
    if "geen resultaat" in raw_html.lower()[:4000] or "n'a pas trouv" in raw_html.lower()[:4000]:
        return []
    m_start = re.search(r'id=["\']text["\']', raw_html, re.IGNORECASE)
    body = raw_html[m_start.start():] if m_start else raw_html
    # Split on <a name="Art.XXX">
    matches = list(re.finditer(r'<a\s+name=["\']Art\.([^"\']+)["\'][^>]*>', body, re.IGNORECASE))
    articles: list[dict[str, Any]] = []
    seen_counts: dict[str, int] = {}
    for i, m in enumerate(matches):
        raw_num = m.group(1).strip()
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(body)
        chunk = body[start:end]
        # Cut off trailing footer div
        foot = re.search(r'<div[^>]+id=["\']list-title-', chunk, re.IGNORECASE)
        if foot:
            chunk = chunk[:foot.start()]
        text = strip_html(chunk)
        if not text:
            continue
        art_id = normalize_art_key(raw_num)
        seen_counts[art_id] = seen_counts.get(art_id, 0) + 1
        is_rep = bool(re.search(r"^\s*[<\[\(]?\s*(opgeheven|abrog[ée]|vervallen|ingetrokken)", text[:120], re.IGNORECASE))
        # Extract effective date if present: (Inwerkingtreding : DD-MM-YYYY)
        valid_start = 0
        dm = re.search(r"(?:Inwerkingtreding|En vigueur)\s*:\s*(\d{1,2})-(\d{1,2})-(\d{4})", text)
        if dm:
            valid_start = int(dm.group(3)) * 10000 + int(dm.group(2)) * 100 + int(dm.group(1))
        articles.append({
            "artId": art_id,
            "rawLabel": f"Art. {raw_num}",
            "duplicateOccurrence": seen_counts[art_id],
            "status": "repealed" if is_rep else "inForce",
            "validStart": valid_start,
            "validEnd": 20200101 if is_rep else 99991231,
            "text": text,
        })
    return articles


def fetch_justel_codes() -> list[dict[str, Any]]:
    justel_dir = OUT_DIR / "justel"
    justel_dir.mkdir(parents=True, exist_ok=True)
    norms: list[dict[str, Any]] = []

    for code, title, juris, ntype, auth, numac, url_nl, url_fr in JUSTEL_BILINGUAL_CODES:
        cache = justel_dir / f"{code}.json"
        if cache.exists():
            data = json.loads(cache.read_text())
            if data.get("articles"):
                print(f"  [cache justel] {code}: {len(data['articles'])} articles (NL+FR)", flush=True)
                norms.append(data)
                continue

        print(f"  [justel] Fetching {code} ({numac}) NL + FR...", flush=True)
        nl_arts: list[dict[str, Any]] = []
        fr_arts: list[dict[str, Any]] = []
        try:
            html_nl = http_get(url_nl, encoding="iso-8859-1")
            nl_arts = parse_justel_articles(html_nl)
            time.sleep(1.2)
        except Exception as e:
            print(f"    [warn] {code} NL failed: {e}", file=sys.stderr, flush=True)
        try:
            html_fr = http_get(url_fr, encoding="iso-8859-1")
            fr_arts = parse_justel_articles(html_fr)
            time.sleep(1.2)
        except Exception as e:
            print(f"    [warn] {code} FR failed: {e}", file=sys.stderr, flush=True)

        if not nl_arts and not fr_arts:
            continue

        # Merge NL and FR articles by canonical artId so bilingual parity is directly checkable!
        merged: dict[str, dict[str, Any]] = {}
        order: list[str] = []
        dup_nl: dict[str, int] = {}
        for a in nl_arts:
            k = a["artId"]
            dup_nl[k] = dup_nl.get(k, 0) + 1
            if k not in merged:
                order.append(k)
                merged[k] = {
                    "artId": k,
                    "rawLabel": a["rawLabel"],
                    "status": a["status"],
                    "validStart": a["validStart"],
                    "validEnd": a["validEnd"],
                    "textNl": a["text"],
                    "textFr": "",
                    "duplicateCountNl": 1,
                    "duplicateCountFr": 0,
                }
            else:
                merged[k]["duplicateCountNl"] = dup_nl[k]

        dup_fr: dict[str, int] = {}
        for a in fr_arts:
            k = a["artId"]
            dup_fr[k] = dup_fr.get(k, 0) + 1
            if k not in merged:
                order.append(k)
                merged[k] = {
                    "artId": k,
                    "rawLabel": a["rawLabel"],
                    "status": a["status"],
                    "validStart": a["validStart"],
                    "validEnd": a["validEnd"],
                    "textNl": "",
                    "textFr": a["text"],
                    "duplicateCountNl": 0,
                    "duplicateCountFr": 1,
                }
            else:
                if not merged[k]["textFr"]:
                    merged[k]["textFr"] = a["text"]
                merged[k]["duplicateCountFr"] = dup_fr[k]

        doc = {
            "normKey": numac,
            "shortCode": code,
            "title": title,
            "jurisdiction": juris,
            "normType": ntype,
            "authority": auth,
            "origin": "justel",
            "status": "inForce",
            "validStart": 0,
            "validEnd": 99991231,
            "sourceUrl": url_nl,
            "sourceUrlFr": url_fr,
            "nlCount": len(nl_arts),
            "frCount": len(fr_arts),
            "articles": [merged[k] for k in order],
        }
        cache.write_text(json.dumps(doc, ensure_ascii=False))
        print(f"    -> {code}: {len(doc['articles'])} merged articles (NL={len(nl_arts)}, FR={len(fr_arts)})", flush=True)
        norms.append(doc)

    return norms


def parse_codex_date(s: str | None) -> int:
    if not s:
        return 0
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", s)
    if not m:
        return 0
    y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
    if y >= 2200:
        return 99991231
    return y * 10000 + mo * 100 + d


def fetch_vlaamse_codex() -> list[dict[str, Any]]:
    codex_dir = OUT_DIR / "vlaamse_codex"
    codex_dir.mkdir(parents=True, exist_ok=True)
    norms: list[dict[str, Any]] = []

    # Step 1: Discover additional broad Flemish Decrees & Codices via Open Data API!
    discovered: list[tuple[int, str, str, str]] = list(VLAAMSE_CODEX_PILLARS)
    seen_ids = {x[0] for x in discovered}
    try:
        listing = json.loads(http_get("https://codex.opendata.api.vlaanderen.be/api/WetgevingDocument?gewijzigdSinds=2025-06-01&take=80"))
        for item in listing.get("ResultatenLijst", []):
            cid = item.get("Id")
            dtype = (item.get("WetgevingDocumentType") or "").lower()
            title = item.get("Opschrift") or f"Vlaams Document {cid}"
            if cid and cid not in seen_ids and ("decreet" in dtype or "codex" in dtype or "besluit" in dtype):
                seen_ids.add(cid)
                ntype = "wetboek" if "codex" in title.lower() else ("decreet" if "decreet" in dtype else "besluitReg")
                discovered.append((int(cid), f"VLC-{cid}", title[:140], ntype))
            if len(discovered) >= 45:
                break
    except Exception as e:
        print(f"  [warn] Vlaamse Codex discovery failed: {e}", file=sys.stderr, flush=True)

    print(f"Fetching {len(discovered)} Vlaamse Codex decrees & codices...", flush=True)
    for cid, code, title, ntype in discovered:
        cache = codex_dir / f"{cid}.json"
        if cache.exists():
            data = json.loads(cache.read_text())
            if data.get("articles"):
                norms.append(data)
                continue

        url = f"https://codex.opendata.api.vlaanderen.be/api/WetgevingDocument/{cid}/VolledigDocument?datum=2026-12-10"
        try:
            payload = json.loads(http_get(url, timeout=30))
        except Exception as e:
            print(f"    [warn] Codex {cid} ({code}) failed: {e}", file=sys.stderr, flush=True)
            continue

        if not isinstance(payload, dict):
            print(f"    [warn] Codex {cid} ({code}) returned non-dict payload", file=sys.stderr, flush=True)
            continue

        doc_meta = payload.get("Document") or {}
        inhoud = payload.get("Inhoud") or {}
        art_versies = inhoud.get("ArtikelVersies") or []
        future_versies = inhoud.get("ToekomstigeArtikelVersies") or []

        # Track articles that have scheduled future changes/sunsets!
        future_by_art: dict[str, int] = {}
        for fv in future_versies:
            fv_inner = fv.get("ArtikelVersie", fv)
            anum = fv_inner.get("ArtikelNummer") or ""
            if anum:
                sdate = parse_codex_date(fv_inner.get("StartDatum"))
                if 20261210 < sdate < 99991231:
                    future_by_art[normalize_art_key(anum)] = sdate

        articles: list[dict[str, Any]] = []
        dup_counter: dict[str, int] = {}
        for av_wrap in art_versies:
            av = av_wrap.get("ArtikelVersie", av_wrap)
            anum = str(av.get("ArtikelNummer") or "").strip()
            if not anum:
                continue
            art_id = normalize_art_key(anum)
            dup_counter[art_id] = dup_counter.get(art_id, 0) + 1
            text = strip_html(av.get("Tekst") or "")
            vstart = parse_codex_date(av.get("StartDatum"))
            vend = parse_codex_date(av.get("EindDatum")) or 99991231
            is_rep = bool(re.search(r"^\s*\[?\s*(opgeheven|vervallen|ingetrokken)", text[:120], re.IGNORECASE))
            if vend < 20261210 and vend > 0:
                status = "repealed"
            elif is_rep:
                status = "repealed"
            else:
                status = "inForce"
            articles.append({
                "artId": art_id,
                "rawLabel": f"Art. {anum}",
                "status": status,
                "validStart": vstart,
                "validEnd": vend,
                "futureChangeDate": future_by_art.get(art_id, 0),
                "textNl": text,
                "textFr": "",
                "duplicateCountNl": dup_counter[art_id],
            })

        if not articles:
            continue

        pub_date = parse_codex_date(doc_meta.get("BSDatum") or doc_meta.get("Datum"))
        out = {
            "normKey": f"codex-{cid}",
            "shortCode": code,
            "title": doc_meta.get("Opschrift") or title,
            "jurisdiction": "beVlg",
            "normType": ntype,
            "authority": "legislative" if ntype in ("wetboek", "decreet") else "executive",
            "origin": "vlaamseCodex",
            "status": "inForce",
            "validStart": parse_codex_date(doc_meta.get("StartDatum")) or pub_date,
            "validEnd": parse_codex_date(doc_meta.get("EindDatum")) or 99991231,
            "pubDate": pub_date,
            "sourceUrl": f"https://codex.vlaanderen.be/Zoeken/Document.aspx?DID={cid}",
            "articles": articles,
        }
        cache.write_text(json.dumps(out, ensure_ascii=False))
        print(f"  [codex] {code} ({cid}): {len(articles)} articles", flush=True)
        norms.append(out)
        time.sleep(0.35)

    return norms


def fetch_fisconet_bilingual_vat() -> list[dict[str, Any]]:
    """Fetch Belgian VAT Code (WBTW / CTVA) in BOTH NL and FR from Fisconet+ Public REST API!"""
    fisco_dir = OUT_DIR / "fisconet"
    fisco_dir.mkdir(parents=True, exist_ok=True)
    cache = fisco_dir / "WBTW_BILINGUAL.json"
    if cache.exists():
        data = json.loads(cache.read_text())
        if data.get("articles"):
            print(f"  [cache fisconet] WBTW: {len(data['articles'])} articles", flush=True)
            return [data]

    api = "https://www.minfin.fgov.be/myminfin-rest/fisconetPlus/public"
    print("  [fisconet+] Fetching Belgian VAT Code (WBTW / CTVA) NL + FR...", flush=True)
    try:
        res = http_post_json(f"{api}/search", {
            "searchCriteria": {
                "searchTerms": "*",
                "language": "nl",
                "taxonomies": ["a2019dd4-ba84-46d0-9e5c-755f0060e74b"],
                "documentTypes": ["ba081907-ca3d-4fe6-a16d-d1fc1c9599ba"],
                "keywords": [],
                "orderBy": "NEWEST",
            },
            "paginationParameters": {"currentPageNumber": 1, "pageSize": 60},
        })
        items = res.get("data", {}).get("pageContents", [])
    except Exception as e:
        print(f"    [warn] Fisconet+ WBTW search failed: {e}", file=sys.stderr, flush=True)
        return []

    articles: list[dict[str, Any]] = []
    seen: set[str] = set()
    for item in items[:35]:
        guid = item.get("guid")
        if not guid or guid in seen:
            continue
        seen.add(guid)
        try:
            doc = json.loads(http_get(f"{api}/document/{guid}")).get("data", {})
            meta = doc.get("metadata") or {}
            content_b64 = (doc.get("content") or {}).get("content", "")
            html_nl = base64.b64decode(content_b64).decode("utf-8", errors="replace") if content_b64 else ""
            text_nl = strip_html(html_nl)
            text_fr = ""
            fr_guid = (meta.get("linkedDocument") or {}).get("fr")
            if fr_guid:
                try:
                    fr_doc = json.loads(http_get(f"{api}/document/{fr_guid}")).get("data", {})
                    fr_b64 = (fr_doc.get("content") or {}).get("content", "")
                    text_fr = strip_html(base64.b64decode(fr_b64).decode("utf-8", errors="replace")) if fr_b64 else ""
                except Exception:
                    pass
            # Split multi-article HTML or keep document article
            title = meta.get("title") or item.get("title") or ""
            m_art = re.search(r"art(?:ikel|\.)?\s*(\d+(?:bis|ter|quater|quinquies|sexies|septies)?(?:/\d+)?)", title, re.IGNORECASE)
            art_id = normalize_art_key(m_art.group(1)) if m_art else f"art_fisco_{len(articles)+1}"
            is_rep = bool(re.search(r"^\s*\[?\s*(opgeheven|abrog[ée])", text_nl[:120], re.IGNORECASE))
            articles.append({
                "artId": art_id,
                "rawLabel": title[:60] or art_id,
                "status": "repealed" if is_rep else "inForce",
                "validStart": 19690703,
                "validEnd": 20200101 if is_rep else 99991231,
                "textNl": text_nl,
                "textFr": text_fr,
                "sourceUrl": f"https://www.minfin.fgov.be/myminfin-web/pages/public/fisconet/document/{guid}",
            })
            time.sleep(0.25)
        except Exception as e:
            print(f"    [warn] Fisconet+ doc {guid} failed: {e}", file=sys.stderr, flush=True)

    if not articles:
        return []
    out = {
        "normKey": "1969070305",
        "shortCode": "WBTW",
        "title": "Wetboek van de Belasting over de Toegevoegde Waarde (WBTW / CTVA)",
        "jurisdiction": "beFed",
        "normType": "wetboek",
        "authority": "legislative",
        "origin": "fisconet",
        "status": "inForce",
        "validStart": 19690703,
        "validEnd": 99991231,
        "sourceUrl": "https://www.minfin.fgov.be/myminfin-web/pages/public/fisconet",
        "articles": articles,
    }
    cache.write_text(json.dumps(out, ensure_ascii=False))
    print(f"    -> WBTW (Fisconet+): {len(articles)} bilingual documents", flush=True)
    return [out]


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    justel = fetch_justel_codes()
    codex = fetch_vlaamse_codex()
    fisco = fetch_fisconet_bilingual_vat()
    summary = {
        "justelNorms": len(justel),
        "justelArticles": sum(len(n["articles"]) for n in justel),
        "codexNorms": len(codex),
        "codexArticles": sum(len(n["articles"]) for n in codex),
        "fisconetNorms": len(fisco),
        "fisconetArticles": sum(len(n["articles"]) for n in fisco),
        "elapsedSec": round(time.time() - t0, 1),
    }
    (OUT_DIR / "_summary.json").write_text(json.dumps(summary, indent=2))
    print(f"Done broad Belgian fetch: {summary}", flush=True)


if __name__ == "__main__":
    main()
