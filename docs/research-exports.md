# Research export and language support (v3.0.0)

The Greek/English switch preserves converter inputs and selection. English labels cover all 95 unit IDs, categories, controls and principal headings. Greek names of historical units are retained in English display. Original source titles remain in their source languages. Catalogue notes, evidence scopes and comparative descriptions have English translations; the original Greek data are retained. The number parser remains Greek-first for both locales; English output uses en-GB formatting.

## Downloads

| File | Scope |
|---|---|
| metron-conversion.csv / .json | Current conversion, numerical inputs and output, unit IDs and factors, evidence records, approximate flag |
| metron-catalog.csv / .json | Complete 95-unit catalogue (not filtered), original and English unit names, English notes and ratios, unit identifiers, systems, factors, historical notes, evidence status, sources and alternatives |
| metron-comparison.csv / .json | Selected comparison scenario, quantity, factors, results, relations, scope, source links |
| metron-architecture.csv / .json | All evaluated standards and dimensions, measured and reconstructed lengths, subdivision, tolerance, residuals, RMS and compatibility |

CSV uses UTF-8 BOM, comma separation, CRLF line endings and quoted text fields. Nested values are encoded as JSON text in CSV cells. Text starting with a spreadsheet formula marker is prefixed with an apostrophe to reduce formula-injection risk. Numbers use decimal dots; they are not rounded to display precision. Import CSV as UTF-8 with comma delimiter. JSON retains nested structure, original text, schema version, development edition, export kind and UTC creation time. CSV users should retain the corresponding JSON for schema/version provenance. Export does not change calculation inputs or catalogue data. Invalid calculations cannot be exported. Data are generated locally in the browser.

Historical factors are conventional estimates. Full decimal representations preserve computational reproducibility, not historical precision. Architectural numerical compatibility is not evidence of historical attribution; the tolerance is researcher-selected, not a confidence interval. Preserve source-specific scope and uncertainty when reusing the dataset.

English scholarly translations do not constitute independent historical verification.
