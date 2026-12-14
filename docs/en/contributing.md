# Contributing & Localization Guide

[简体中文](../contributing.md) | **English** | [日本語](../ja/contributing.md)

Thank you for contributing to `milthm-calculator-web`! Follow this guide for local development, chart-data updates, translations, and testing.

---

## 1. Local Development

Serve the repository root with any static HTTP server:

```bash
python3 -m http.server 8000
```

Key local URLs:
- Calculator: `http://localhost:8000/`
- Usage Guide: `http://localhost:8000/usage/usage.html`
- Milkloud Guide: `http://localhost:8000/usage/milkloud.html`
- Save Editor: `http://localhost:8000/prefedit.html`
- Milthm Wiki: `http://localhost:8000/wiki/index.html#/`

---

## 2. Editing the Homepage Template

**Always edit `index.model.html`, not just `index.html`.**

`push.py` generates `index.html` from `index.model.html` and stamps MD5 cache-busting query strings onto local JS assets. After editing `index.model.html` or any JS module, run:

```bash
python3 push.py --build-only
```

---

## 3. Updating Chart Constants & Wiki Data

1. Edit song/chart metadata in `resources/resources.json`.
2. Regenerate `js/constant.js`:
   ```bash
   cd js && python3 constant.py
   ```
3. To regenerate song pages and Wiki artifacts as well:
   ```bash
   python3 resources/updata.py
   ```

---

## 4. Internationalization (i18n)

MilthmCalc supports **9 languages**: `zh`, `zh-tw`, `en`, `ja`, `ko`, `ru`, `es`, `it`, and `vi`.

- **Homepage & Milkloud UI**: Edit `lang.json`. Keep identical key sets across all 9 locales (checked by the test suite).
- **User Guides (`usage/`)**: Edit `usage/docs/guide/<lang>.md` and `usage/docs/milkloud/<lang>.md`. Viewer chrome labels live in `UI_STRINGS` inside `usage/viewer.js`.
- **Heading Anchors**: `usage/viewer.js` lowercases headings, strips non-letter/number/space/hyphen punctuation, and collapses whitespace into `-`. The test suite checks every `#anchor` link in every language.

---

## 5. Running Tests Before Opening a PR

```bash
node tests/calc.test.cjs
node wiki/tests/regression.cjs
```
