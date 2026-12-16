#!/usr/bin/env python3
"""
Read-only exporter for Pacium's live Convex `lawdb` component.
Uses `corpusIntegrity:listVersionsByKey` + `batchDiffBodies:inForceBodiesByVersionId`
to export the real Belgian & EU fiscal/accounting corpus WITHOUT downloading giant
1024-dim vector embeddings. Never writes to Convex.
"""
from __future__ import annotations

import concurrent.futures
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[1]
APP_ROOT = Path(os.environ.get("PACIUM_APP_ROOT", str(REPO_ROOT.parent / "app")))
OUT_DIR = REPO_ROOT / "data" / "raw" / "lawdb"
EVALS_DIR = APP_ROOT / "packages" / "convex-lawdb" / "evals"

CORE_LAWDB_TARGETS = [
    # Federal Belgian tax codes (federalBaseline.json)
    {"keyKind": "numac", "key": "1992041032", "shortCode": "WIB92-LAWDB", "title": "Wetboek van de Inkomstenbelastingen 1992 (WIB 92 — lawdb)", "jurisdiction": "beFed", "normType": "wetboek", "authority": "legislative", "sourceUrl": "https://www.ejustice.just.fgov.be/cgi_loi/change_lg.pl?language=nl&la=N&cn=1992041032&table_name=wet"},
    {"keyKind": "numac", "key": "1939113050", "shortCode": "WREG-LAWDB", "title": "Wetboek der registratie-, hypotheek- en griffierechten (lawdb)", "jurisdiction": "beFed", "normType": "wetboek", "authority": "legislative", "sourceUrl": "https://www.ejustice.just.fgov.be/cgi_loi/change_lg.pl?language=nl&la=N&cn=1939113050&table_name=wet"},
    {"keyKind": "numac", "key": "1936033102", "shortCode": "WSUCC-LAWDB", "title": "Wetboek der successierechten (lawdb)", "jurisdiction": "beFed", "normType": "wetboek", "authority": "legislative", "sourceUrl": "https://www.ejustice.just.fgov.be/cgi_loi/change_lg.pl?language=nl&la=N&cn=1936033102&table_name=wet"},
    {"keyKind": "numac", "key": "fisconet-wib92", "shortCode": "WIB92-FISCO", "title": "WIB 92 — Fisconet+ Actuele Versie (lawdb)", "jurisdiction": "beFed", "normType": "wetboek", "authority": "legislative", "sourceUrl": "https://www.minfin.fgov.be/myminfin-web/pages/public/fisconet"},
    # Flemish Codex (baseline.json + multiBaseline.json)
    {"keyKind": "numac", "key": "codex-1023499", "shortCode": "VCF-LAWDB", "title": "Vlaamse Codex Fiscaliteit van 13 december 2013 (lawdb)", "jurisdiction": "beVlg", "normType": "wetboek", "authority": "legislative", "sourceUrl": "https://codex.vlaanderen.be/Zoeken/Document.aspx?DID=1023499"},
    {"keyKind": "numac", "key": "codex-1016878", "shortCode": "VLG-1016878", "title": "Decreet provincie- en gemeentebelastingen (lawdb)", "jurisdiction": "beVlg", "normType": "decreet", "authority": "legislative", "sourceUrl": "https://codex.vlaanderen.be/Zoeken/Document.aspx?DID=1016878"},
    {"keyKind": "numac", "key": "codex-1029037", "shortCode": "VLG-1029037", "title": "Decreet fiscale gunstmaatregelen natuurbeheerplannen (lawdb)", "jurisdiction": "beVlg", "normType": "decreet", "authority": "legislative", "sourceUrl": "https://codex.vlaanderen.be/Zoeken/Document.aspx?DID=1029037"},
    {"keyKind": "numac", "key": "codex-1023005", "shortCode": "VLG-DAC6", "title": "Vlaams Decreet administratieve samenwerking belastingen / DAC6 (lawdb)", "jurisdiction": "beVlg", "normType": "decreet", "authority": "legislative", "sourceUrl": "https://codex.vlaanderen.be/Zoeken/Document.aspx?DID=1023005"},
    {"keyKind": "numac", "key": "codex-1022576", "shortCode": "VLG-INVORD", "title": "Vlaams Decreet wederzijdse bijstand invordering schuldvorderingen (lawdb)", "jurisdiction": "beVlg", "normType": "decreet", "authority": "legislative", "sourceUrl": "https://codex.vlaanderen.be/Zoeken/Document.aspx?DID=1022576"},
    {"keyKind": "numac", "key": "codex-1032955", "shortCode": "VLG-DISPUTE", "title": "Vlaams Decreet beslechting belastinggeschillen EU (lawdb)", "jurisdiction": "beVlg", "normType": "decreet", "authority": "legislative", "sourceUrl": "https://codex.vlaanderen.be/Zoeken/Document.aspx?DID=1032955"},
    # EU Directives (ELI-keyed in lawdb)
    {"keyKind": "eli", "key": "http://data.europa.eu/eli/dir/2006/112/oj", "shortCode": "EU-VAT-DIR", "title": "Council Directive 2006/112/EC on the common system of VAT (lawdb)", "jurisdiction": "eu", "normType": "euDirective", "authority": "supranational", "sourceUrl": "https://eur-lex.europa.eu/eli/dir/2006/112/oj"},
    {"keyKind": "eli", "key": "http://data.europa.eu/eli/dir/2011/16/oj", "shortCode": "EU-DAC-DIR", "title": "Council Directive 2011/16/EU on administrative cooperation in taxation (DAC — lawdb)", "jurisdiction": "eu", "normType": "euDirective", "authority": "supranational", "sourceUrl": "https://eur-lex.europa.eu/eli/dir/2011/16/oj"},
]


def run_convex_query(fn: str, args: dict[str, Any]) -> Any:
    cmd = ["pnpm", "exec", "convex", "run", "--component", "lawdb", fn, json.dumps(args)]
    proc = subprocess.run(cmd, cwd=APP_ROOT, capture_output=True, text=True, timeout=60)
    if proc.returncode != 0:
        raise RuntimeError(f"convex run {fn} failed: {proc.stderr[:300]}")
    out = proc.stdout.strip()
    # Strip any leading spinner/log lines before JSON starts
    idx = min([i for i in (out.find("{"), out.find("[")) if i != -1], default=0)
    return json.loads(out[idx:])


def list_all_versions(key_kind: str, key: str) -> list[dict[str, Any]]:
    versions: list[dict[str, Any]] = []
    cursor = None
    for _ in range(40):
        res = run_convex_query("corpusIntegrity:listVersionsByKey", {
            "keyKind": key_kind,
            "key": key,
            "cursor": cursor,
        })
        batch = res.get("versions", [])
        versions.extend(batch)
        if res.get("isDone", True) or not res.get("continueCursor"):
            break
        cursor = res["continueCursor"]
    return versions


def fetch_bodies_batch(version_ids: list[str]) -> list[dict[str, Any]]:
    if not version_ids:
        return []
    try:
        res = run_convex_query("batchDiffBodies:inForceBodiesByVersionId", {
            "versionIds": version_ids,
        })
        if isinstance(res, dict):
            return res.get("bodies", []) or res.get("results", [])
        return res if isinstance(res, list) else []
    except Exception:
        # Adaptive split if CLI stdout truncated a very large batch
        if len(version_ids) <= 1:
            return []
        mid = len(version_ids) // 2
        return fetch_bodies_batch(version_ids[:mid]) + fetch_bodies_batch(version_ids[mid:])


def extract_article_id_from_text(text: str, idx: int) -> str:
    head = text.strip()[:160]
    m = re.match(
        r"^(?:Art(?:ikel|\.|icle)?\.?\s*)?(\d+(?:[.:]\d+)*(?:(?:/\d+)|(?:bis|ter|quater|quinquies|sexies|septies|octies|novies|decies))?(?:/\d+)?)",
        head,
        re.IGNORECASE,
    )
    if m:
        return "art_" + m.group(1).lower()
    return f"art_v{idx}"


def export_target(target: dict[str, Any]) -> dict[str, Any]:
    safe_name = re.sub(r"[^a-zA-Z0-9_-]+", "_", target["shortCode"])
    cache_path = OUT_DIR / f"{safe_name}.json"
    if cache_path.exists():
        data = json.loads(cache_path.read_text())
        if data.get("articles"):
            print(f"  [cache] {target['shortCode']}: {len(data['articles'])} articles", flush=True)
            return data

    t0 = time.time()
    versions = list_all_versions(target["keyKind"], target["key"])
    vids = [v["versionId"] for v in versions]
    in_force_map = {v["versionId"]: bool(v.get("inForce", True)) for v in versions}

    chunks = [vids[i:i + 12] for i in range(0, len(vids), 12)]
    bodies: list[dict[str, Any]] = []
    if chunks:
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            for res in pool.map(fetch_bodies_batch, chunks):
                bodies.extend(res)

    articles: list[dict[str, Any]] = []
    for idx, b in enumerate(bodies):
        if not b.get("found", True):
            continue
        langs = {lv.get("lang", "nl"): lv.get("content", "") for lv in b.get("languages", [])}
        primary_text = langs.get("nl") or langs.get("fr") or langs.get("en") or ""
        art_id = extract_article_id_from_text(primary_text, idx + 1)
        is_in_force = bool(b.get("inForce", in_force_map.get(b.get("versionId", ""), True)))
        is_repealed_text = bool(re.search(r"^\s*\[?\s*(opgeheven|abrog[ée]|vervallen|ingetrokken)", primary_text[:120], re.IGNORECASE))
        status = "repealed" if (not is_in_force or is_repealed_text) else "inForce"
        articles.append({
            "artId": art_id,
            "rawLabel": art_id.replace("art_", "Art. "),
            "status": status,
            "validStart": 19920101 if "WIB" in target["shortCode"] else 20140101,
            "validEnd": 20240101 if status == "repealed" else 99991231,
            "textNl": langs.get("nl", ""),
            "textFr": langs.get("fr", ""),
            "textEn": langs.get("en", ""),
            "lawdbVersionId": b.get("versionId", ""),
            "lawdbComponentId": b.get("componentId", ""),
            "contentHash": b.get("contentHash", ""),
        })

    out = {
        "normKey": target["key"],
        "shortCode": target["shortCode"],
        "title": target["title"],
        "jurisdiction": target["jurisdiction"],
        "normType": target["normType"],
        "authority": target["authority"],
        "origin": "lawdb",
        "status": "inForce",
        "validStart": 19920101,
        "validEnd": 99991231,
        "sourceUrl": target["sourceUrl"],
        "totalVersions": len(versions),
        "articles": articles,
    }
    cache_path.write_text(json.dumps(out, ensure_ascii=False))
    print(f"  [lawdb] {target['shortCode']}: {len(articles)} articles ({len(versions)} versions) in {time.time()-t0:.1f}s", flush=True)
    return out


def discover_extra_lawdb_keys() -> list[dict[str, Any]]:
    """Pull exact ELI keys from multiBaseline.json + sample CBN / SPW / Staatsblad / Fisconet secondary keys."""
    mb_path = EVALS_DIR / "multiBaseline.json"
    if not mb_path.exists():
        return []
    mb = json.loads(mb_path.read_text())
    extras: list[dict[str, Any]] = []
    for src in mb.get("sources", []):
        if src.get("template"):
            continue
        sname = src.get("source", "")
        # Update EUR-Lex exact ELIs from multiBaseline
        if sname in ("eurlex_vat", "eurlex_dac"):
            for entry in src.get("elis", src.get("numacs", [])):
                k = entry.get("eli") or entry.get("numac")
                if k:
                    extras.append({
                        "keyKind": "eli" if src.get("keyKind") == "eli" else "numac",
                        "key": k,
                        "shortCode": "EU-VAT-DIR" if sname == "eurlex_vat" else "EU-DAC-DIR",
                        "title": entry.get("label") or src.get("label", sname),
                        "jurisdiction": "eu",
                        "normType": "euDirective",
                        "authority": "supranational",
                        "sourceUrl": "https://eur-lex.europa.eu/eli/dir/2006/112/oj" if sname == "eurlex_vat" else "https://eur-lex.europa.eu/eli/dir/2011/16/oj",
                    })
        elif sname == "spw_fiscalite":
            # Pull all 41 SPW Wallonia fiscal guidance pages
            for i, entry in enumerate(src.get("numacs", [])):
                extras.append({
                    "keyKind": "numac",
                    "key": entry["numac"],
                    "shortCode": f"WAL-SPW-{i+1:02d}",
                    "title": f"SPW Fiscalité Wallonie: {entry['numac'].replace('www-wallonie-be-fr-demarches-', '').replace('-', ' ')[:90]}",
                    "jurisdiction": "beWal",
                    "normType": "circulaire",
                    "authority": "administrative",
                    "sourceUrl": "https://www.wallonie.be/fr/demarches/" + entry["numac"].replace("www-wallonie-be-fr-demarches-", ""),
                })
        elif sname == "cbn":
            # Pull 60 representative CBN/CNC accounting advisories directly from lawdb
            for i, entry in enumerate(src.get("numacs", [])[:60]):
                extras.append({
                    "keyKind": "numac",
                    "key": entry["numac"],
                    "shortCode": f"CBN-{entry['numac'][-14:]}",
                    "title": f"CBN/CNC Advies {entry['numac']}",
                    "jurisdiction": "cbn",
                    "normType": "cbnAdvies",
                    "authority": "accountingStd",
                    "sourceUrl": "https://www.cbn-cnc.be/nl/adviezen",
                })
        elif sname == "staatsblad":
            for i, entry in enumerate(src.get("numacs", [])[:40]):
                extras.append({
                    "keyKind": "numac",
                    "key": entry["numac"],
                    "shortCode": f"BS-{entry['numac']}",
                    "title": f"Belgisch Staatsblad {entry['numac']} (lawdb)",
                    "jurisdiction": "beFed",
                    "normType": "wet",
                    "authority": "legislative",
                    "sourceUrl": f"https://www.ejustice.just.fgov.be/cgi_loi/article.pl?language=nl&caller=SUM&view_numac={entry['numac']}n",
                })
    return extras


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    extras = discover_extra_lawdb_keys()
    # Replace placeholder EU ELIs with exact multiBaseline ELIs if discovered
    eu_keys = {e["shortCode"]: e for e in extras if e["shortCode"] in ("EU-VAT-DIR", "EU-DAC-DIR")}
    targets = []
    for t in CORE_LAWDB_TARGETS:
        if t["shortCode"] in eu_keys:
            targets.append(eu_keys[t["shortCode"]])
        else:
            targets.append(t)
    for e in extras:
        if e["shortCode"] not in ("EU-VAT-DIR", "EU-DAC-DIR"):
            targets.append(e)

    print(f"Exporting {len(targets)} live lawdb norms...", flush=True)
    results = []
    # Core large norms first sequentially (each fans out 4 threads internally), then smaller ones in parallel
    core = targets[:12]
    small = targets[12:]
    for t in core:
        try:
            results.append(export_target(t))
        except Exception as exc:
            print(f"  [warn] {t['shortCode']} failed: {exc}", file=sys.stderr, flush=True)

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futs = [pool.submit(export_target, t) for t in small]
        for fut in concurrent.futures.as_completed(futs):
            try:
                results.append(fut.result())
            except Exception as exc:
                print(f"  [warn] extra lawdb norm failed: {exc}", file=sys.stderr, flush=True)

    # Also capture the full multiBaseline census totals so the dashboard reports both
    # the full live lawdb footprint AND the exact Lean-verified subset.
    mb_path = EVALS_DIR / "multiBaseline.json"
    summary = {
        "exportedNorms": len(results),
        "exportedArticles": sum(len(r["articles"]) for r in results),
        "exportedVersions": sum(r.get("totalVersions", 0) for r in results),
        "hasMultiBaseline": mb_path.exists(),
    }
    (OUT_DIR / "_summary.json").write_text(json.dumps(summary, indent=2))
    print(f"Done lawdb export: {summary}", flush=True)


if __name__ == "__main__":
    main()
