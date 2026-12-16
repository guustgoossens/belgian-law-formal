#!/usr/bin/env python3
"""
Fast parallel fetcher for the complete Belgian VAT Code (WBTW / CTVA)
from Fisconetplus Public REST API — BOTH co-authentic NL and FR versions!
Plugs the #1 gap for Belgian accountants (LawDB's 1969070305 copy holds Justel chrome).
"""
from __future__ import annotations

import base64
import concurrent.futures
import html as html_lib
import json
import re
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

API = "https://www.minfin.fgov.be/myminfin-rest/fisconetPlus/public"
OUT_PATH = Path(__file__).resolve().parents[1] / "data" / "raw" / "belgian" / "fisconet" / "WBTW.json"
UA = "PaciumLawFormal/0.2 (+https://pacium.com)"

VAT_TAXONOMY = "a2019dd4-ba84-46d0-9e5c-755f0060e74b"
CODE_DOCTYPE = "ba081907-ca3d-4fe6-a16d-d1fc1c9599ba"

SUFFIX_MAP = {
    "00": "",
    "02": "bis",
    "03": "ter",
    "04": "quater",
    "05": "quinquies",
    "06": "sexies",
    "07": "septies",
    "08": "octies",
    "09": "novies",
    "10": "decies",
    "11": "undecies",
    "12": "duodecies",
}


def curl_json(url: str, payload: dict[str, Any] | None = None, timeout: int = 20) -> Any:
    cmd = ["curl", "-sSL", "--max-time", str(timeout), "-A", UA, "-H", "Accept: application/json"]
    if payload is not None:
        cmd.extend(["-H", "Content-Type: application/json", "-X", "POST", "--data", json.dumps(payload)])
    cmd.append(url)
    for attempt in range(2):
        try:
            raw = subprocess.check_output(cmd, timeout=timeout + 5)
            return json.loads(raw.decode("utf-8", errors="replace"))
        except Exception:
            if attempt == 1:
                raise
            time.sleep(0.5)


def strip_html(raw: str) -> str:
    txt = re.sub(r"<script[^>]*>.*?</script>", " ", raw, flags=re.DOTALL | re.IGNORECASE)
    txt = re.sub(r"<style[^>]*>.*?</style>", " ", txt, flags=re.DOTALL | re.IGNORECASE)
    txt = re.sub(r"<br\s*/?>", "\n", txt, flags=re.IGNORECASE)
    txt = re.sub(r"</p>|</div>|</li>|</tr>", "\n", txt, flags=re.IGNORECASE)
    txt = re.sub(r"<[^>]+>", " ", txt)
    txt = html_lib.unescape(txt).lstrip("\ufeff")
    txt = re.sub(r"\[(?:historiek|historique|Top)\]", " ", txt, flags=re.IGNORECASE)
    txt = re.sub(r"[ \t\xa0]+", " ", txt)
    txt = re.sub(r"\n{2,}", "\n", txt)
    return txt.strip()


def normalize_art_key(raw: str) -> str:
    s = raw.strip().lower().rstrip(".")
    s = re.sub(r"^art(?:ikel|icle)?\.?\s*", "", s)
    s = re.sub(r"\s+", "", s)
    return "art_" + s


def decode_doc_html(doc_data: dict[str, Any]) -> str:
    content_obj = doc_data.get("content") or {}
    b64 = content_obj.get("content") or ""
    if not b64:
        return ""
    raw = base64.b64decode(b64)
    try:
        return raw.decode("utf-8")
    except UnicodeDecodeError:
        return raw.decode("iso-8859-1", errors="replace")


def split_bundle_html(raw_html: str) -> list[tuple[str, str]]:
    """Split multi-article Fisconet+ HTML on `<a name="art_NNN_SS[_KK]">` anchors."""
    anchors = list(re.finditer(r'<a\s+name=["\'](art_(\d+)_(\d+)(?:_(\d+))?)["\'][^>]*>', raw_html, re.IGNORECASE))
    # Filter out _noot / historical anchors
    clean_anchors = []
    seen_ids: set[str] = set()
    for m in anchors:
        num = str(int(m.group(2)))
        suf = SUFFIX_MAP.get(m.group(3), "")
        sub = f"/{int(m.group(4))}" if m.group(4) else ""
        aid = f"art_{num}{suf}{sub}"
        if aid not in seen_ids:
            seen_ids.add(aid)
            clean_anchors.append((aid, m))
    out: list[tuple[str, str]] = []
    for i, (aid, m) in enumerate(clean_anchors):
        start = m.end()
        end = clean_anchors[i + 1][1].start() if i + 1 < len(clean_anchors) else len(raw_html)
        chunk_txt = strip_html(raw_html[start:end])
        if chunk_txt:
            out.append((aid, chunk_txt))
    return out


def fetch_doc_pair(item: dict[str, Any]) -> dict[str, Any] | None:
    guid = item.get("guid")
    title = item.get("title") or ""
    fr_guid = (item.get("linkedDocument") or {}).get("fr")
    if not guid:
        return None
    try:
        nl_resp = curl_json(f"{API}/document/{guid}")
        nl_data = nl_resp.get("data") or {}
        nl_html = decode_doc_html(nl_data)
        if not fr_guid:
            fr_guid = ((nl_data.get("metadata") or {}).get("linkedDocument") or {}).get("fr")
        fr_html = ""
        if fr_guid:
            try:
                fr_resp = curl_json(f"{API}/document/{fr_guid}")
                fr_html = decode_doc_html(fr_resp.get("data") or {})
            except Exception:
                pass
        return {
            "guid": guid,
            "frGuid": fr_guid or "",
            "title": title,
            "nlHtml": nl_html,
            "frHtml": fr_html,
        }
    except Exception as e:
        print(f"  [warn] {guid} ({title[:40]}): {e}", file=sys.stderr, flush=True)
        return None


def main() -> None:
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    t0 = time.time()

    # Step 1: Fetch all 4 search pages of current WBTW
    all_items: list[dict[str, Any]] = []
    seen_guids: set[str] = set()
    for page in range(1, 6):
        res = curl_json(f"{API}/search", {
            "searchCriteria": {
                "searchTerms": "*",
                "language": "nl",
                "taxonomies": [VAT_TAXONOMY],
                "documentTypes": [CODE_DOCTYPE],
                "keywords": [],
                "orderBy": "NEWEST",
            },
            "paginationParameters": {"currentPageNumber": page, "pageSize": 100},
        })
        data = res.get("data") or {}
        contents = data.get("pageContents") or []
        for it in contents:
            g = it.get("guid")
            if g and g not in seen_guids:
                seen_guids.add(g)
                all_items.append(it)
        max_p = (data.get("pageProperties") or {}).get("maxPageNumber", 1)
        if page >= max_p:
            break

    # Prioritize individual "Artikel X, Wetboek van de Btw" docs + chapter bundles "W.Btw, art. ..."
    single_art_re = re.compile(r"^Artikel\s+(\d+(?:bis|ter|quater|quinquies|sexies|septies|octies|novies|decies)?(?:/\d+)?)\s*,\s*Wetboek\s+van\s+de\s+Btw", re.IGNORECASE)
    bundle_re = re.compile(r"^W\.?Btw,\s*art\.", re.IGNORECASE)

    singles = [it for it in all_items if single_art_re.match(it.get("title") or "")]
    bundles = [it for it in all_items if bundle_re.match(it.get("title") or "")]
    print(f"Discovered {len(all_items)} WBTW items: {len(singles)} single-article pages + {len(bundles)} chapter bundles", flush=True)

    # Fetch all bundles + singles in parallel (bundles are ~35 docs covering the whole code; singles give cleaner current-only text for major articles!)
    to_fetch = bundles + singles
    articles: dict[str, dict[str, Any]] = {}

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        for res in pool.map(fetch_doc_pair, to_fetch):
            if not res:
                continue
            title = res["title"]
            src_url = f"https://www.minfin.fgov.be/myminfin-web/pages/public/fisconet/document/{res['guid']}"
            src_url_fr = f"https://www.minfin.fgov.be/myminfin-web/pages/public/fisconet/document/{res['frGuid']}" if res["frGuid"] else ""

            m_single = single_art_re.match(title)
            if m_single:
                aid = normalize_art_key(m_single.group(1))
                nl_txt = strip_html(res["nlHtml"])
                fr_txt = strip_html(res["frHtml"])
                if not nl_txt:
                    continue
                # If Fisconet+ page has an older history section after "(Historiek)" or "Oudere versies", keep the current version up front
                nl_cur = re.split(r"\n\s*(?:Oudere versies|Historiek|Vorige tekst)", nl_txt, maxsplit=1, flags=re.IGNORECASE)[0].strip()
                fr_cur = re.split(r"\n\s*(?:Anciennes versions|Historique|Texte pr[ée]c[ée]dent)", fr_txt, maxsplit=1, flags=re.IGNORECASE)[0].strip()
                is_rep = bool(re.search(r"(?:opgeheven|abrog[ée]|vervallen)", nl_cur[:180], re.IGNORECASE)) and len(nl_cur) < 320
                articles[aid] = {
                    "artId": aid,
                    "rawLabel": f"Art. {m_single.group(1)}",
                    "status": "repealed" if is_rep else "inForce",
                    "validStart": 19690703,
                    "validEnd": 20200101 if is_rep else 99991231,
                    "textNl": nl_cur,
                    "textFr": fr_cur,
                    "sourceUrl": src_url,
                    "sourceUrlFr": src_url_fr,
                }
            else:
                nl_parts = dict(split_bundle_html(res["nlHtml"]))
                fr_parts = dict(split_bundle_html(res["frHtml"]))
                for aid in sorted(set(nl_parts) | set(fr_parts)):
                    if aid in articles:
                        continue
                    nl_txt = nl_parts.get(aid, "")
                    fr_txt = fr_parts.get(aid, "")
                    if not nl_txt and not fr_txt:
                        continue
                    is_rep = bool(re.search(r"(?:opgeheven|abrog[ée]|vervallen)", (nl_txt or fr_txt)[:180], re.IGNORECASE)) and len(nl_txt or fr_txt) < 320
                    articles[aid] = {
                        "artId": aid,
                        "rawLabel": aid.replace("art_", "Art. "),
                        "status": "repealed" if is_rep else "inForce",
                        "validStart": 19690703,
                        "validEnd": 20200101 if is_rep else 99991231,
                        "textNl": nl_txt,
                        "textFr": fr_txt,
                        "sourceUrl": src_url,
                        "sourceUrlFr": src_url_fr,
                    }

    # Sort articles naturally by leading number
    def sort_key(a: dict[str, Any]) -> tuple[int, str]:
        m = re.match(r"art_(\d+)(.*)", a["artId"])
        return (int(m.group(1)), m.group(2)) if m else (99999, a["artId"])

    sorted_arts = sorted(articles.values(), key=sort_key)
    nl_c = sum(1 for a in sorted_arts if a["textNl"])
    fr_c = sum(1 for a in sorted_arts if a["textFr"])
    out = {
        "normKey": "1969070305",
        "shortCode": "WBTW",
        "title": "Wetboek van de Belasting over de Toegevoegde Waarde (WBTW / CTVA — Fisconet+)",
        "jurisdiction": "beFed",
        "normType": "wetboek",
        "authority": "legislative",
        "origin": "fisconet",
        "status": "inForce",
        "validStart": 19690703,
        "validEnd": 99991231,
        "sourceUrl": "https://www.minfin.fgov.be/myminfin-web/pages/public/fisconet",
        "sourceUrlFr": "https://www.minfin.fgov.be/myminfin-web/pages/public/fisconet",
        "nlCount": nl_c,
        "frCount": fr_c,
        "articles": sorted_arts,
    }
    OUT_PATH.write_text(json.dumps(out, ensure_ascii=False))
    print(f"Saved WBTW: {len(sorted_arts)} unique articles (NL={nl_c}, FR={fr_c}) in {time.time()-t0:.1f}s!", flush=True)


if __name__ == "__main__":
    main()
