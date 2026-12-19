#!/usr/bin/env python3
"""Regenerate tests/fixtures/tmm_reference.json from the independent `tmm` package.

The runtime solver (src/tmm.js) has no dependencies. These fixtures are a
development-time cross-check against Steven Byrnes' `tmm` Python package
(https://github.com/sbyrnes321/tmm, BSD-3-Clause), itself validated against
SF13 and other reference implementations.

Usage:
    python -m pip install tmm
    python scripts/make_reference.py
"""
import json
import math
import random
from pathlib import Path

import tmm
from importlib.metadata import version

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "tests" / "fixtures" / "tmm_reference.json"


def rounded(x):
    return round(x, 4)


def main():
    rng = random.Random(20261219)
    cases = []

    def add(case_id, wavelength, layers, exit_medium, angle, pol):
        n_list = [1.0] + [complex(l["n"], l["k"]) for l in layers] + [complex(exit_medium["n"], exit_medium["k"])]
        d_list = [math.inf] + [l["d"] for l in layers] + [math.inf]
        res = tmm.coh_tmm(pol, n_list, d_list, math.radians(angle), wavelength)
        cases.append({
            "id": case_id,
            "wavelengthNm": wavelength,
            "layers": layers,
            "exit": exit_medium,
            "angleDeg": angle,
            "polarization": pol,
            "reference": {"R": res["R"], "T": res["T"], "A": 1 - res["R"] - res["T"]},
        })

    # A metallic stack with strong absorption and a lossy exit medium.
    gold_layers = [
        {"n": 3.1812, "k": 3.3291, "d": 5},
        {"n": 0.4241, "k": 2.4721, "d": 80},
    ]
    for ang in (0, 20, 60):
        for pol in ("s", "p"):
            add(f"gold-{ang}-{pol}", 550, gold_layers, {"n": 4.077, "k": 0.028}, ang, pol)

    # Quarter-wave dielectric stack near its stop band.
    bragg_layers = []
    for _ in range(4):
        bragg_layers.append({"n": 2.4358, "k": 0.0, "d": 56})
        bragg_layers.append({"n": 1.4661, "k": 0.0, "d": 94})
    for wl in (420, 520, 660):
        add(f"bragg-{wl}", wl, bragg_layers, {"n": 1.4661, "k": 0.0}, 10, "s")
        add(f"bragg-p-{wl}", wl, bragg_layers, {"n": 1.4661, "k": 0.0}, 10, "p")

    # Free-standing absorbing film in air (lossless exit, lossy layer).
    add("soap", 600, [{"n": 1.3274, "k": 0.0, "d": 320}], {"n": 1.0, "k": 0.0}, 10, "s")
    add("lossy-film-air", 500, [{"n": 1.3274, "k": 0.02, "d": 320}], {"n": 1.0, "k": 0.0}, 30, "p")

    # Zero-thickness layer must behave like no layer at all.
    add("zero-thickness", 550, [{"n": 2.1, "k": 0.0, "d": 0}], {"n": 1.5, "k": 0.0}, 40, "s")

    # Deterministic random stacks: 0–4 layers, metal-like and dielectric-like
    # optical constants, both polarisations, wide angle range.
    for i in range(36):
        n_layers = rng.randint(0, 4)
        layers = []
        for _ in range(n_layers):
            if rng.random() < 0.45:
                layers.append({"n": rounded(rng.uniform(0.05, 1.5)), "k": rounded(rng.uniform(0.5, 4.5)),
                               "d": rounded(rng.uniform(3, 160))})
            else:
                layers.append({"n": rounded(rng.uniform(1.2, 2.8)), "k": rounded(rng.choice([0.0, 0.0, 0.0, rng.uniform(0.001, 0.15)])),
                               "d": rounded(rng.uniform(10, 500))})
        if rng.random() < 0.5:
            exit_medium = {"n": rounded(rng.uniform(1.0, 4.2)), "k": rounded(rng.choice([0.0, 0.0, rng.uniform(0.01, 1.2)]))}
        else:
            exit_medium = {"n": rounded(rng.uniform(1.3, 2.2)), "k": 0.0}
        wl = rng.randint(380, 780)
        ang = rng.choice([0, 0, rng.randint(1, 85)])
        pol = rng.choice(["s", "p"])
        add(f"random-{i:02d}", wl, layers, exit_medium, ang, pol)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "generator": "scripts/make_reference.py",
        "library": f"tmm {version('tmm')}",
        "note": "A = 1 - R - T is absorption in the layers only; T includes power entering a lossy exit medium.",
        "cases": cases,
    }
    OUT.write_text(json.dumps(payload, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {len(cases)} reference cases to {OUT}")


if __name__ == "__main__":
    main()
