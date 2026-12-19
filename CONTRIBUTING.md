# Contributing to Thin-Film Studio

Thanks for taking a look. Bug reports, corrections (especially in the physics or the material metadata) and small focused pull requests are welcome.

## Ground rules

- **Zero runtime dependencies, no build step.** The site is plain HTML, CSS and native ES modules; keep it that way unless there is a very strong reason.
- **No network at runtime.** Fonts, optical constants and CIE data are committed. The page must keep working offline once loaded.
- **Cite your sources.** New or changed optical constants need a DOI (or an equivalent permanent reference) and an entry in `docs/SOURCES.md`. Run the generators rather than hand-editing `src/data/*.js` or `tests/fixtures/*.json`.
- **Bring evidence.** For a numerical change, add or update a test. For a UI change, include a before/after screenshot at desktop width and one at ≤ 390 px. For a physics change, explain the convention and check against an independent implementation where you can.
- **Keep the scope tight.** One pull request should do one thing. Unrelated formatting churn makes review harder.

## Development

```bash
git clone https://github.com/liuyi-07/thin-film-studio.git
cd thin-film-studio
npm start          # http://127.0.0.1:4173
npm test           # node:test, no dependencies to install
```

Useful browser checks:

- Try every preset, then drag the thickness ribbon and confirm the swatch, numbers, chart and URL hash follow.
- Enter an invalid hash such as `#l=unobtainium:50` and confirm the app falls back to the default.
- Resize to 390 px and 1024 px: there should be no horizontal scrollbar.
- Export CSV and PNG; the CSV must have 81 rows plus the header and R + T + A ≈ 1 at every wavelength.

### Conventions worth knowing

- Time dependence is `e^{−iωt}` with `N = n + ik`. In the layer matrix the off-diagonal terms are `−i sin δ / η` and `−i η sin δ`. With the opposite sign you get nonsense for absorbing layers. `tests/tmm.test.js` compares against Python `tmm` and will catch it.
- `T` is the power entering the semi-infinite exit medium (Byrnes convention); `A = 1 − R − T` is absorption inside the layers.
- Unpolarised light averages the s and p intensities of R and T separately.
- Colour: R·D65 → XYZ → linear sRGB; out-of-gamut colours are desaturated at constant luminance `Y = 0.2126 R + 0.7152 G + 0.0722 B`, never clipped channel-wise.
- User-facing text lives in `src/i18n.js` for both `en` and `zh`. New strings need both; when the DOM changes also update the matching `data-i18n` defaults in `index.html`.
- URL hash parameters are short and lowercase (`u|s|p` for polarisation). Unknown or malformed input must degrade to something safe, never throw.

## Regenerating data (maintainers)

```bash
python scripts/build_cmf.py
GITHUB_TOKEN=… python scripts/build_materials.py [--cache DIR]
python -m pip install tmm && python scripts/make_reference.py
npm test
```

`docs/SOURCES.md` is rewritten by `build_materials.py` together with `src/data/materials.js`; commit both. The token is only used against the GitHub contents API to download CC0 datasets from `polyanskiy/refractiveindex.info-database`. Never commit credentials.

## Reporting bugs

Please include what you did, what you expected, what happened, and (for numerical issues) your browser, the URL hash of the state, and the values shown. Screenshots help for visual issues.

By contributing you agree that your code contributions are licensed under the MIT License and that any data you add may be distributed under the terms stated in `docs/SOURCES.md`.
