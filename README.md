# ΜΕΤΡΟΝ — Historical Units v3.0.0

[Διαδραστική εφαρμογή / Live application](https://itzortzak.github.io/metron-historical-units/) · [GitHub releases](https://github.com/itzortzak/metron-historical-units/releases)

Το ΜΕΤΡΟΝ είναι δίγλωσσο ερευνητικό εργαλείο ιστορικής και σύγχρονης μετρολογίας, με έμφαση στην τεκμηρίωση, στην ιστορία της πρόσληψης και στην αρχιτεκτονική μετρολογία.

## Περιεχόμενο / Features

- 95 μονάδες (31 σύγχρονες, 64 ιστορικές), σε τέσσερις κατηγορίες: 36 μήκους, 13 επιφάνειας, 18 μάζας, 28 χωρητικότητας.
- 95 δελτία τεκμηρίωσης, με πρωτότυπες και αγγλικές ονομασίες, αναλογίες, συμβατικές τιμές και όρια τεκμηρίωσης.
- Αρχαιοελληνικά, ρωμαϊκά, πρώιμα βυζαντινά, βενετικά, οθωμανικά, κρητικά και γαλλικά προμετρικά πρότυπα.
- 4 συγκριτικές περιπτώσεις ιστορικών ανακατασκευών.
- Εργαστήριο αρχιτεκτονικής μετρολογίας για έως 100 διαστάσεις, κλασματικά βήματα, ανοχή, αποκλίσεις και RMS.
- Εναλλαγή EL/EN και εξαγωγή CSV/JSON από τέσσερις ενότητες.

METRON is a bilingual research aid for historical and modern measurement. It preserves original terminology, distinguishes defined modern relationships from approximate historical reconstructions, and exposes source scope and limitations. The architectural laboratory explores numerical compatibility, not historical attribution.

## Μεθοδολογία / Methodology

Οι συντελεστές ιστορικών μονάδων αποτελούν συμβατικές ανακατασκευές. Η αριθμητική συνέπεια δεν πιστοποιεί την ιστορική εγκυρότητα κάθε αγκύρωσης. Από τα 95 δελτία, 31 αφορούν σύγχρονες σχέσεις, 50 έχουν μερική βιβλιογραφική τεκμηρίωση και 14 απαιτούν ειδικότερη τεκμηρίωση. Οι πρωτότυποι βιβλιογραφικοί τίτλοι διατηρούνται. Η αγγλική απόδοση των σχολίων αποτελεί μετάφραση του υπάρχοντος υλικού, όχι νέα ανεξάρτητη ιστορική επαλήθευση.

- [Μετρολογικός έλεγχος v3, αρχική βάση 73 μονάδων](docs/metrology-audit.md)
- [Δεδομένα και παραπομπές ανά μονάδα](app/unit-evidence.json)
- [Συγκριτικά δεδομένα](app/comparison-cases.json)
- [Εξαγωγές και διγλωσσία](docs/research-exports.md)
- [Αλλαγές έκδοσης](CHANGELOG.md)

## Local development and checks

Node.js 22.13 or later.

```bash
npm ci
npm run dev
npm run test:research
npm run test:pages
```

GitHub Actions runs research regression checks, Next.js static export checks and Chromium interaction tests at 320, 390 and 1280 px. The browser test requires Playwright and a Chromium installation, provided by the CI workflow. GitHub Pages deploys the static export after successful checks.

## Citation

Tzortzakakis, I. K. (2026). *ΜΕΤΡΟΝ — Historical Units* (Version 3.0.0) [Software]. GitHub. https://github.com/itzortzak/metron-historical-units

See [CITATION.cff](CITATION.cff). The DOI recorded for the previous release v2 (https://doi.org/10.5281/zenodo.24794123) is not the DOI of v3.0.0. A version-specific DOI must be confirmed on Zenodo before being cited.
