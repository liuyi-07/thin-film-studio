#!/usr/bin/env python3
"""Build src/data/materials.js from open optical-constant datasets.

Sources
-------
* n, k datasets: https://github.com/polyanskiy/refractiveindex.info-database (CC0-1.0)
* Water: Daimon & Masumura (2007) Sellmeier formula from the same database.

Usage
-----
    GITHUB_TOKEN=... python scripts/build_materials.py [--cache DIR]

The generated file is committed, so the site itself never touches the network.
"""
from __future__ import annotations

import argparse
import base64
import json
import math
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GRID = list(range(380, 781, 5))
DB_REPO = "polyanskiy/refractiveindex.info-database"
DB_REF = "https://github.com/" + DB_REPO


def rii_page(book: str, page: str) -> str:
    return f"https://refractiveindex.info/?shelf=main&book={book}&page={page}"


# id, symbol, English name, Chinese name, category, book, page, reference, DOI, note
DEFS = [
    dict(id="tio2", symbol="TiO₂", en="Titanium dioxide", zh="二氧化钛", category="high",
         book="TiO2", page="Siefke", ref="Siefke et al., Adv. Opt. Mater. 4, 1780 (2016)",
         doi="10.1002/adom.201600250",
         noteEn="High-index dielectric, ALD film (350 nm).", noteZh="高折射率介质，ALD 薄膜（350 nm）。"),
    dict(id="hfo2", symbol="HfO₂", en="Hafnium dioxide", zh="二氧化铪", category="high",
         book="HfO2", page="Franta", ref="Franta et al., Appl. Opt. 54, 9108 (2015)",
         doi="10.1364/AO.54.009108",
         noteEn="High-index dielectric, e-beam film (112.7 nm).", noteZh="高折射率介质，电子束蒸发薄膜（112.7 nm）。"),
    dict(id="zro2", symbol="ZrO₂", en="Zirconium dioxide", zh="二氧化锆", category="high",
         book="ZrO2", page="Synowicki", ref="Synowicki & Tiwald, Thin Solid Films 455–456, 248 (2004)",
         doi="10.1016/j.tsf.2004.02.028",
         noteEn="High-index dielectric, oscillator model.", noteZh="高折射率介质，振子模型。"),
    dict(id="ta2o5", symbol="Ta₂O₅", en="Tantalum pentoxide", zh="五氧化二钽", category="high",
         book="Ta2O5", page="Rodriguez-de Marcos", ref="Rodríguez-de Marcos et al., Opt. Mater. Express 6, 3622 (2016)",
         doi="10.1364/OME.6.003622",
         noteEn="High-index dielectric, sputtered film.", noteZh="高折射率介质，溅射薄膜。"),
    dict(id="sin", symbol="Si₃N₄", en="Silicon nitride", zh="氮化硅", category="high",
         book="Si3N4", page="Beliaev", ref="Beliaev et al., Thin Solid Films 763, 139568 (2022)",
         doi="10.1016/j.tsf.2022.139568",
         noteEn="PECVD silicon nitride film.", noteZh="PECVD 氮化硅薄膜。"),
    dict(id="al2o3", symbol="Al₂O₃", en="Aluminium oxide", zh="氧化铝", category="high",
         book="Al2O3", page="Franta", ref="Franta et al., Proc. SPIE 9628, 96281U (2015)",
         doi="10.1117/12.2190104",
         noteEn="High-index dielectric, e-beam film (121.5 nm).", noteZh="高折射率介质，电子束蒸发薄膜（121.5 nm）。"),
    dict(id="sio2", symbol="SiO₂", en="Silicon dioxide", zh="二氧化硅", category="low",
         book="SiO2", page="Rodriguez-de Marcos", ref="Rodríguez-de Marcos et al., Opt. Mater. Express 6, 3622 (2016)",
         doi="10.1364/OME.6.003622",
         noteEn="Low-index dielectric, thin film data.", noteZh="低折射率介质，薄膜数据。"),
    dict(id="mgf2", symbol="MgF₂", en="Magnesium fluoride", zh="氟化镁", category="low",
         book="MgF2", page="Rodriguez-de Marcos", ref="Rodríguez-de Marcos et al., Opt. Mater. Express 7, 989 (2017)",
         doi="10.1364/OME.7.000989",
         noteEn="Low-index dielectric, thin film data.", noteZh="低折射率介质，薄膜数据。"),
    dict(id="si", symbol="Si", en="Crystalline silicon", zh="晶体硅", category="semi",
         book="Si", page="Green-2008", ref="Green, Sol. Energ. Mat. Sol. Cells 92, 1305 (2008)",
         doi="10.1016/j.solmat.2008.06.009",
         noteEn="Intrinsic silicon at 300 K, KK-consistent.", noteZh="300 K 本征硅，满足 Kramers–Kronig 一致性。"),
    dict(id="ag", symbol="Ag", en="Silver", zh="银", category="metal",
         book="Ag", page="Johnson", ref="Johnson & Christy, Phys. Rev. B 6, 4370 (1972)",
         doi="10.1103/PhysRevB.6.4370",
         noteEn="Evaporated metal film, room temperature.", noteZh="蒸发金属薄膜，室温。"),
    dict(id="au", symbol="Au", en="Gold", zh="金", category="metal",
         book="Au", page="Johnson", ref="Johnson & Christy, Phys. Rev. B 6, 4370 (1972)",
         doi="10.1103/PhysRevB.6.4370",
         noteEn="Evaporated metal film, room temperature.", noteZh="蒸发金属薄膜，室温。"),
    dict(id="al", symbol="Al", en="Aluminium", zh="铝", category="metal",
         book="Al", page="Rakic", ref="Rakić, Appl. Opt. 34, 4755 (1995)",
         doi="10.1364/AO.34.004755",
         noteEn="Evaporated aluminium film.", noteZh="蒸发铝薄膜。"),
    dict(id="cr", symbol="Cr", en="Chromium", zh="铬", category="metal",
         book="Cr", page="Johnson", ref="Johnson & Christy, Phys. Rev. B 9, 5056 (1974)",
         doi="10.1103/PhysRevB.9.5056",
         noteEn="Metal film, room temperature.", noteZh="金属薄膜，室温。"),
    dict(id="cu", symbol="Cu", en="Copper", zh="铜", category="metal",
         book="Cu", page="Johnson", ref="Johnson & Christy, Phys. Rev. B 6, 4370 (1972)",
         doi="10.1103/PhysRevB.6.4370",
         noteEn="Evaporated metal film, room temperature.", noteZh="蒸发金属薄膜，室温。"),
    dict(id="ti", symbol="Ti", en="Titanium", zh="钛", category="metal",
         book="Ti", page="Johnson", ref="Johnson & Christy, Phys. Rev. B 9, 5056 (1974)",
         doi="10.1103/PhysRevB.9.5056",
         noteEn="Metal film, room temperature.", noteZh="金属薄膜，室温。"),
    dict(id="h2o", symbol="H₂O", en="Water (20 °C)", zh="水（20 °C）", category="liquid",
         book="H2O", page="Daimon-20.0C", ref="Daimon & Masumura, Appl. Opt. 46, 3811 (2007)",
         doi="10.1364/AO.46.003811",
         noteEn="Liquid water at 20 °C, Sellmeier formula (k = 0).", noteZh="20 °C 液态水，Sellmeier 公式（取 k = 0）。"),
]


def cache_name(d: dict) -> str:
    return f"{d['book']}_{d['page'].replace(' ', '_')}.yml"


def fetch_source(d: dict, cache: Path | None, token: str | None) -> str:
    if cache is not None:
        p = cache / cache_name(d)
        if p.exists():
            return p.read_text(encoding="utf-8")
    rel = f"database/data/main/{d['book']}/nk/{d['page']}.yml"
    url = f"https://api.github.com/repos/{DB_REPO}/contents/{urllib.parse.quote(rel)}"
    headers = {"User-Agent": "thin-film-studio-data-builder", "Accept": "application/vnd.github+json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, headers=headers)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return base64.b64decode(json.load(r)["content"]).decode("utf-8")
        except Exception as exc:  # network hiccup: wait and retry
            print(f"  retry {attempt + 1} for {rel}: {exc}", file=sys.stderr)
            time.sleep(2 + attempt * 2)
    raise RuntimeError(f"could not download {rel}; pass --cache with local copies")


def parse_tabulated(text: str) -> list[tuple[float, float, float]]:
    """Rows of (wavelength_um, n, k) from the first tabulated-nk block."""
    m = re.search(r"-\s*type:\s*tabulated nk\s*\n\s*data:\s*\|\s*\n((?:[ \t]+\S[^\n]*\n?)+)", text)
    if not m:
        raise ValueError("no tabulated nk block")
    rows = []
    for line in m.group(1).splitlines():
        parts = line.split()
        if len(parts) >= 3:
            try:
                w, n, k = (float(x) for x in parts[:3])
            except ValueError:
                continue
            rows.append((w, n, k))
    if len(rows) < 2:
        raise ValueError("tabulated nk block has too few rows")
    rows.sort(key=lambda r: r[0])
    return rows


def parse_formula2(text: str, wavelength_um: float) -> float:
    """refractiveindex.info 'formula 2': n^2 - 1 = c1 + sum c2*l^2/(l^2 - c3^2)."""
    m = re.search(r"type:\s*formula 2\s*\n\s*wavelength_range:[^\n]*\n\s*coefficients:\s*([^\n]+)", text)
    if not m:
        raise ValueError("no formula 2 block")
    c = [float(x) for x in m.group(1).split()]
    l2 = wavelength_um * wavelength_um
    val = c[0]
    for i in range(1, len(c) - 1, 2):
        val += c[i] * l2 / (l2 - c[i + 1] ** 2)
    return math.sqrt(max(val + 1.0, 1e-12))


def interp(rows: list[tuple[float, float, float]], wavelength_um: float):
    """Linear interpolation in wavelength; clamps at the edges."""
    if wavelength_um <= rows[0][0]:
        return rows[0][1], rows[0][2]
    if wavelength_um >= rows[-1][0]:
        return rows[-1][1], rows[-1][2]
    lo, hi = 0, len(rows) - 1
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if rows[mid][0] <= wavelength_um:
            lo = mid
        else:
            hi = mid
    a, b = rows[lo], rows[hi]
    t = (wavelength_um - a[0]) / (b[0] - a[0])
    return a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])


def build_material(d: dict, text: str) -> dict:
    data_start = text.split("DATA:", 1)[-1]
    if "tabulated nk" in data_start:
        rows = parse_tabulated(text)
        lo, hi = rows[0][0] * 1000, rows[-1][0] * 1000
        if lo > 380.01 or hi < 779.99:
            raise ValueError(f"{d['id']}: data range {lo:.1f}-{hi:.1f} nm does not cover 380-780 nm")
        ns, ks = [], []
        for wl in GRID:
            n, k = interp(rows, wl / 1000.0)
            ns.append(round(n, 4))
            ks.append(round(max(k, 0.0), 4))
        kind = "tabulated"
        raw_lo, raw_hi = lo, hi
    elif "formula 2" in data_start:
        ns, ks = [], []
        for wl in GRID:
            n = parse_formula2(text, wl / 1000.0)
            ks.append(0.0)
            ns.append(round(n, 4))
        kind = "formula 2"
        raw_lo, raw_hi = 380.0, 780.0
    else:
        raise ValueError(f"{d['id']}: unsupported dataset format")
    return {
        "id": d["id"],
        "symbol": d["symbol"],
        "name": {"en": d["en"], "zh": d["zh"]},
        "category": d["category"],
        "note": {"en": d["noteEn"], "zh": d["noteZh"]},
        "source": {
            "ref": d["ref"],
            "doi": "https://doi.org/" + d["doi"],
            "database": rii_page(d["book"], d["page"]),
            "dataset": f"{d['book']}/{d['page']}",
        },
        "n": ns,
        "k": ks,
    }, kind, (raw_lo, raw_hi)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", type=Path, default=None, help="directory with cached .yml files")
    args = ap.parse_args()
    token = os.environ.get("GITHUB_TOKEN")
    materials, provenance = [], []
    for d in DEFS:
        text = fetch_source(d, args.cache, token)
        mat, kind, (lo, hi) = build_material(d, text)
        materials.append(mat)
        provenance.append((d, kind, lo, hi))
        n_vis = mat["n"][GRID.index(550)]
        k_vis = mat["k"][GRID.index(550)]
        print(f"  {d['id']:6s} {d['symbol']:6s} n(550)={n_vis:<7} k(550)={k_vis:<7} [{kind}, {lo:.0f}-{hi:.0f} nm]")

    out = ROOT / "src" / "data" / "materials.js"
    out.parent.mkdir(parents=True, exist_ok=True)
    header = (
        "// Generated by scripts/build_materials.py — do not edit by hand.\n"
        "// Optical constants: refractiveindex.info database (CC0-1.0), https://github.com/polyanskiy/refractiveindex.info-database\n"
        "// Values are linearly interpolated to 380–780 nm in 5 nm steps; k is clamped to >= 0.\n"
    )
    payload = json.dumps(materials, ensure_ascii=False, indent=2)
    out.write_text(
        header
        + "export const GRID_MIN = 380;\nexport const GRID_MAX = 780;\nexport const GRID_STEP = 5;\n"
        + "export const MATERIALS = " + payload + ";\nexport default MATERIALS;\n",
        encoding="utf-8",
    )
    print(f"wrote {out.relative_to(ROOT)} ({out.stat().st_size} bytes, {len(materials)} materials)")

    lines = [
        "# Data sources",
        "",
        "All optical constants come from the public-domain [refractiveindex.info database](https://github.com/polyanskiy/refractiveindex.info-database) (CC0-1.0).",
        "Each dataset was linearly interpolated in wavelength to 380–780 nm at 5 nm spacing; `k` values were clamped to zero.",
        "The last column gives the wavelength span of the raw dataset in micrometres (as published upstream); the app only samples 81 wavelengths inside 380–780 nm.",
        "The committed `src/data/materials.js` is generated by `scripts/build_materials.py`.",
        "",
        "| Material | Dataset | Reference | DOI | Raw dataset span |",
        "| --- | --- | --- | --- | --- |",
    ]
    for d, kind, lo, hi in provenance:
        lines.append(
            f"| {d['symbol']} | `{d['book']}/{d['page']}` | {d['ref']} | [{d['doi']}](https://doi.org/{d['doi']}) | {lo / 1000:.4g}–{hi / 1000:.4g} µm |"
        )
    lines += [
        "",
        "Notes",
        "",
        "- These are measurements or dispersion models of *specific* films. Real films vary with deposition method, density, stoichiometry, oxidation and temperature.",
        "- Water is evaluated from the Daimon & Masumura Sellmeier coefficients; its extinction coefficient is set to zero in the visible.",
        "- Colour matching functions and illuminant D65 are the official CIE datasets:",
        "  [CIE 1931 2° colour-matching functions](https://www.cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer) and",
        "  [CIE standard illuminant D65](https://www.cie.co.at/datatable/cie-standard-illuminant-d65).",
        "",
    ]
    (ROOT / "docs" / "SOURCES.md").write_text("\n".join(lines), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
