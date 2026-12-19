<div align="center">

# Thin-Film Studio

**Stack nanometre films. Tilt the beam. Watch light answer in colour.**

An interactive, dependency-free thin-film optics bench that runs entirely in your browser.

[![Live demo](https://img.shields.io/badge/live%20demo-liuyi--07.github.io-10130F?style=flat-square)](https://liuyi-07.github.io/thin-film-studio/)
[![CI](https://github.com/liuyi-07/thin-film-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/liuyi-07/thin-film-studio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-F0441B?style=flat-square)](LICENSE)
[![Runtime dependencies: 0](https://img.shields.io/badge/runtime%20dependencies-0-10130F?style=flat-square)](#quick-start)

[中文 README](README.zh-CN.md)

<img src="docs/screenshots/hero.png" alt="Thin-Film Studio — desktop interface in Chinese" width="900">

</div>

---

## What is it?

Thin-Film Studio is a browser-based laboratory bench for multilayer optical coatings. Add up to 12 layers of real materials, type or drag their thicknesses, tilt the angle of incidence from 0° to 85°, and switch between unpolarised, s- and p-polarised light. Everything you see — the reflected colour, the R / T / A numbers, the spectral curves and the thickness-versus-colour ribbon — is recomputed on the spot from a coherent 2×2 transfer-matrix solver.

It was built to answer a simple question well: **what does this stack look like, and why?** No install, no account, no tracking, no network calls while the page is open. Just physics, typography and a colour you can almost touch.

| | |
| --- | --- |
| ![Gold mirror bench](docs/screenshots/bench-gold.png) | ![Exported share card](docs/screenshots/share-card.png) |
| *Six ready specimens; here a 5 nm Cr / 80 nm Au mirror on Si at 20°.* | *Every state exports as a 1600×1000 PNG share card.* |

<p align="center">
  <img src="docs/screenshots/mobile-hero.png" alt="Mobile layout" width="250">
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-bench.png" alt="Mobile bench" width="250">
</p>

## Features

- **Real materials, not placeholders.** 16 datasets for the visible range: TiO₂, HfO₂, ZrO₂, Ta₂O₅, Si₃N₄, Al₂O₃, SiO₂, MgF₂, Si, Ag, Au, Al, Cr, Cu, Ti and water (20 °C), with complex refractive index `N = n + ik` at 81 wavelengths (380–780 nm, 5 nm steps).
- **Oblique incidence and both polarisations.** 0–85°, with s (TE), p (TM) and unpolarised light. Absorbing layers and absorbing substrates are solved as complex media.
- **Coherent transfer-matrix solver.** Multiple reflections, interference fringes, Fabry–Pérot resonances, metallic absorption and Bragg mirrors come out of the same 2×2 characteristic matrix — roughly 200 lines of dependency-free JavaScript.
- **Colour you can read.** The reflected spectrum is integrated against CIE 1931 2° colour-matching functions and illuminant D65, converted to sRGB, and rendered with a constant-luminance gamut mapping instead of harsh channel clipping. When a colour lies outside sRGB, the interface tells you how much it was desaturated.
- **Thickness → colour ribbon.** Each layer gets a colour ribbon computed from 161 thickness samples. Click or drag it to retune that layer and watch the swatch, the metrics and the spectrum move together. Fully keyboard-operable (←/→ ±1 nm, Shift ±10 nm, PageUp/PageDown, Home/End).
- **Spectrum chart.** R, T and A from 380 to 780 nm, 81 samples, with a pointer crosshair that reads out the exact wavelength, R, T and A, plus an `aria-label` summary for assistive technology.
- **Six ready specimens.** Silicon wafer, soap film, MgF₂ antireflection coating, a four-pair TiO₂/SiO₂ Bragg mirror, a Cr/Au mirror and titania on glass. Every preset is an ordinary state — edit it freely.
- **Share your stack.** Copy a short permalink (`#l=sio2:300,tio2:56,si&a=20&p=u`), export the spectrum as CSV (81 rows, R+T+A=1), or save a 1600×1000 PNG share card.
- **Bilingual and responsive.** English and 简体中文; layouts tested from 320 px phones to wide desktops. Respects `prefers-reduced-motion`.
- **Zero runtime dependencies, zero build step.** Plain ES modules, one stylesheet, self-hosted fonts, generated data committed to the repository.

### Presets at a glance

Mean R and T are equally averaged over the 81 wavelengths of 380–780 nm (not photopically weighted), at the preset's own angle and polarisation.

| Specimen | Stack (incident side first) | Mean R / T |
| --- | --- | --- |
| Silicon wafer | 300 nm SiO₂ → Si | 24.8% / 73.6% |
| Soap film | 320 nm H₂O → air | 3.9% / 96.1% |
| Antireflection | 98 nm MgF₂ → Si | 16.0% / 83.8% |
| Bragg mirror | 4 × (56 nm TiO₂ / 94 nm SiO₂) → SiO₂ | 56.2% / 42.5% |
| Gold mirror | 5 nm Cr / 80 nm Au → Si | 58.7% / 0.7% |
| Titania on glass | 120 nm TiO₂ → SiO₂ | 18.7% / 81.2% |

## Quick start

Requires Node.js ≥ 20 (only for the tiny preview server). Nothing to install.

```bash
git clone https://github.com/liuyi-07/thin-film-studio.git
cd thin-film-studio
npm start
# → Thin-Film Studio → http://127.0.0.1:4173
```

Any static file server works too, for example `python -m http.server 4173`. Open the printed URL; `file://` won't work because browsers block ES module imports from local files.

```bash
npm test            # 26 unit tests: solver, colour, optics, state, fixtures
```

### Using the bench

1. **Build the stack.** Pick a material and a thickness from 0 to 2000 nm (0.1 nm granularity). New layers are added on top; remove any layer with ×. The first material listed is closest to the light source.
2. **Aim the beam.** Drag the angle slider or use the arrow keys. Switch between unpolarised (the mean intensity of s and p), s (TE) and p (TM).
3. **Read the observation.** The swatch shows the computed reflected colour; R, T and A are equal-weight spectral means; the note under them explains when the colour was gamut-mapped.
4. **Tune with the ribbon.** The ribbon's range adapts to the selected layer (twice its optical half-wave thickness near 550 nm). Drag the marker or focus it and use the keys.
5. **Take it with you.** Copy link, Export CSV or Save PNG. The URL hash updates live, so you can also just copy the address bar.

CSV and PNG downloads are named like `thin-film-studio-DCB7A9-20deg.csv` — computed colour, angle and file type.

## How it works

### 1. Coherent transfer matrices

All optical constants enter as a complex refractive index `N = n + ik`. In the incident medium (air, `n₀ = 1`) at angle `θ`, the conserved in-plane component is `α = n₀ sin θ`. Each medium gets a normal wavevector component and an optical admittance, with the square-root branch chosen so that `Re q ≥ 0`, `Im q ≥ 0` (the field decays in a lossy medium):

```
q = sqrt(N² − α²)            η_s = q            η_p = N² / q
δ = 2π d q / λ               (d = thickness, λ = vacuum wavelength)

M_j = [  cos δ      −i sin δ / η_j ]
      [ −i η_j sin δ     cos δ     ]

M = M_1 · M_2 · … · M_N       B = M₀₀ + M₀₁ η_exit       C = M₁₀ + M₁₁ η_exit
```

With `η₀ = n₀ cos θ` for s and `η₀ = n₀² / (n₀ cos θ)` for p, the complex amplitude reflection coefficient and the power quantities are

```
r = (η₀ B − C) / (η₀ B + C)          R = |r|²
T = 4 η₀ Re(η_exit) / |η₀ B + C|²    A = 1 − R − T
```

`T` is the power flux entering the semi-infinite exit medium; for an absorbing substrate it also counts the power absorbed there, following the convention of Byrnes' `tmm` package. `A` is therefore the absorption inside the layers. For unpolarised light, R and T are arithmetic means of the s and p results. All quantities are clamped to their physical ranges against floating-point noise.

The sign of the `−i sin δ` off-diagonal is the part that is easy to get wrong: it must match the `e^{−iωt}` convention used for `N = n + ik`. Mixing the two conventions leaves lossless dielectrics almost unchanged at normal incidence but breaks absorbing metals. The test suite catches that.

### 2. From spectrum to colour

1. Weighted reflected radiance `R(λ) · D65(λ)` on the 81-point grid.
2. Integrate against the CIE 1931 2° colour-matching functions → CIE XYZ (normalised so a perfect mirror is white, Y = 100).
3. XYZ → linear sRGB with the IEC 61966-2-1 matrix.
4. If a linear channel falls outside [0, 1], move the colour toward its own luminance `Y = 0.2126 R + 0.7152 G + 0.0722 B` until it reaches the sRGB cube boundary (desaturation at constant luminance), rather than clipping channels. In-gamut colours pass through untouched. The interface shows the desaturation percentage when this happens.
5. Apply the sRGB transfer function, quantise to 8 bits, output `#RRGGBB`.

The result is a perceptual rendering of specular reflectance on an sRGB display. It is deterministic and good for comparing stacks, but it is not a measurement of what a particular film or screen will show.

### 3. Validation

- **Independent reference:** the runtime solver is compared against Steven Byrnes' Python [`tmm`](https://github.com/sbyrnes321/tmm) package (BSD-3-Clause) on **51 randomised cases** — 0–2 absorbing/dielectric layers, arbitrary exit medium, 0–80° incidence, s and p polarisation, wavelengths across the grid. The reference JSON is committed; regenerate it with `python scripts/make_reference.py` after `pip install tmm`. Maximum absolute deviation is below **1 × 10⁻¹³**.
- **Analytic checks in `npm test`:** Fresnel reflection at a single dielectric interface at any angle, Brewster-angle extinction of p-polarised reflection, lossless R + T = 1, absorbing-substrate power accounting, unpolarised = mean of s and p, spectrum solver equals single-wavelength solver, thickness sweep consistency.
- **Colour tests:** a perfect mirror maps to white, an ideal R = 1/3 × RGB(3,0,0) filter to red, gamut mapping preserves Y and stays in the unit cube, black and white swatch ink meets WCAG AA.
- **State tests:** URL hash round-trips, clamping and rejection of malformed input, 12-layer cap, default fallback.
- **CI:** GitHub Actions runs the whole suite on every push and pull request (`.github/workflows/ci.yml`).

## Accuracy and limitations

**The model is exact for what it assumes, and it assumes a lot.**

- The exit medium and the incident medium are semi-infinite; layers are flat, homogeneous, isotropic, non-magnetic and parallel-sided.
- Light is a coherent plane wave. Roughness, interdiffusion, thickness gradients, porosity, scattering, fluorescence and thermal drift are not modelled; real films of the "same" material vary with deposition method, density, stoichiometry, oxidation and temperature.
- Optical constants come from literature measurements of specific films (see [docs/SOURCES.md](docs/SOURCES.md)); a 4-decimal interpolation to 5 nm spacing cannot capture sharp resonances between grid points.
- Wavelength range is 380–780 nm only; UV and IR behaviour, and colour of transmitted light, are out of scope.
- Thickness is limited to 0–2000 nm per layer and 12 layers; the angle is limited to 0–85°. Incident medium is always air (`n = 1.000`).
- Swatch and share-card colours are sRGB renderings with equal-weight spectral sampling; they are not spectrophotometric measurements and are not a substitute for a calibrated display pipeline.
- The PNG card uses English labels regardless of the interface language, so it travels well across communities.

If you need ellipsometry-grade analysis, graded layers or thousands of wavelengths, use a dedicated solver like `tmm`, OpenFilters or Lumerical; this project is the fast, tangible bench in front of it.

## Under the hood

```
index.html            semantic page: hero, bench, specimens, method, footer
styles.css            one stylesheet; design tokens, components, responsive rules
src/
  app.js              UI state wiring, rendering, events, exports, clipboard
  tmm.js              complex helpers + the 2×2 transfer-matrix solver
  optics.js           material lookup, R/T/A spectrum, thickness sweep, colour
  color.js            CIE XYZ ↔ sRGB, gamut mapping, hex, swatch ink contrast
  catalog.js          material labels (en/zh) and category metadata
  presets.js          six ready stacks
  state.js            bounds, clone, URL-hash encode/decode
  charts.js           inline-SVG spectrum chart with pointer crosshair + aria-label summary
  sharecard.js        1600×1000 canvas share card renderer
  i18n.js             English / 简体中文 strings and formatting
  data/materials.js   generated: 16 materials × 81 wavelengths (n, k)
  data/observers.js   generated: CIE 1931 2° CMFs and D65 at 5 nm
assets/fonts/         self-hosted Bricolage Grotesque, Instrument Sans, IBM Plex Mono (+ OFL texts)
scripts/
  serve.mjs           zero-dependency local preview server
  build_materials.py  rebuild src/data/materials.js from refractiveindex.info (CC0-1.0)
  build_cmf.py        rebuild src/data/observers.js from the official CIE CSVs
  make_reference.py   rebuild tests/fixtures/tmm_reference.json with Python `tmm`
tests/                node:test suites + committed reference fixture
docs/SOURCES.md       per-material references, DOIs and dataset spans
docs/screenshots/     images used in this README
.github/workflows/    ci.yml (tests) and pages.yml (GitHub Pages deployment)
```

### URL state

```
#l=<material>:<thickness_nm>,<material>:<thickness_nm>,<substrate>&a=<angle_deg>&p=<u|s|p>
#l=sio2:300,tio2:56,si&a=20&p=u
```

Only layers carry a colon; the final bare material is the substrate. Parameters that are missing or unparseable fall back to defaults, numbers are clamped, unknown or extra layers over the cap invalidate the link, and a malformed hash never breaks the page. The hash is written with `history.replaceState`, so editing never floods the back button.

### Regenerating data

The generated files are committed; contributors don't need to run any of this to use or modify the site.

```bash
python scripts/build_cmf.py                       # CIE 1931 2° + D65 (official CSVs)
GITHUB_TOKEN=… python scripts/build_materials.py   # refractiveindex.info datasets (API; --cache DIR for offline copies)
python -m pip install tmm && python scripts/make_reference.py
npm test
```

Python ≥ 3.10 is needed for the build scripts (standard library only, except `tmm` for the reference fixture). `docs/SOURCES.md` is written by `build_materials.py` together with the data.

### Deploying

The page is fully static. A push to `main` triggers `.github/workflows/pages.yml`, which uploads the repository root as a Pages artifact and deploys it. No build step, no secrets, no server.

## Contributing

Issues and pull requests are welcome — especially new specimen presets, additional well-sourced materials, accessibility fixes and independent validation. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first. In short: keep the runtime dependency-free, add a test for every physics or state change, and cite a DOI when you touch data.

## Data, credits and licence

- Code and documentation: [MIT](LICENSE).
- Optical constants: [refractiveindex.info database](https://github.com/polyanskiy/refractiveindex.info-database), CC0-1.0. Full per-material citations, DOIs and dataset spans: [docs/SOURCES.md](docs/SOURCES.md).
- Colour matching functions and D65: official CIE datasets ([CIE 1931 2° CMFs](https://www.cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer), [CIE D65](https://www.cie.co.at/datatable/cie-standard-illuminant-d65)).
- Fonts: [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque), [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans), [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono), SIL Open Font License 1.1 (licence texts in `assets/fonts/`).
- Independent validation: Steven Byrnes' [`tmm`](https://github.com/sbyrnes321/tmm) (BSD-3-Clause).
- J. A. Macleod, *Thin-Film Optical Filters*, for the characteristic-matrix formulation used here.

If this little bench helped you see why a soap bubble is colourful, a star is worth leaving. ⭐
