"use client";

import { useMemo, useState, useEffect, createContext, useContext } from "react";
import { toCsv, toJson } from "./research-export.mjs";
import evidenceData from "./unit-evidence.json";
import englishLabels from "./english-labels.json";
import englishScholarship from "./english-scholarship.json";
import comparisonData from "./comparison-cases.json";
import { analyseSeries } from "./architecture-metrology.mjs";
import { parseLocalizedNumber, convertQuantity, normalizeSearch } from "./parse-number.mjs";

type UnitKind = "modern" | "historical";

type Unit = {
  id: string;
  name: string;
  symbol: string;
  system: string;
  toBase: number;
  kind: UnitKind;
  note: string;
  relation?: string;
};

type Example = {
  label: string;
  value: string;
  from: string;
  to: string;
};

type Category = {
  id: string;
  short: string;
  name: string;
  catalogTitle: string;
  description: string;
  baseName: string;
  baseSymbol: string;
  defaults: [string, string];
  examples: Example[];
  units: Unit[];
};

const SOURCES = {
  agora:
    "https://www.ascsa.edu.gr/uploads/media/oa_ebooks/oa_agora/Agora_X.pdf",
  wilsonJones: "https://doi.org/10.2307/506793",
  treccani:
    "https://www.treccani.it/enciclopedia/gli-strumenti-dello-scambio-i-sistemi-di-misura_%28Il-Mondo-dell%27Archeologia%29/",
  stelai: "https://www.ascsa.edu.gr/uploads/media/hesperia/147037.pdf",
  dyas:
    "https://humanitiesthesaurus.academyofathens.gr/HUMANITIES-THESAURUS/en/page/?uri=https%3A%2F%2Fhumanitiesthesaurus.academyofathens.gr%2Fdyas-resource%2FConcept%2F2363",
  bipm: "https://www.bipm.org/en/publications/si-brochure",
  nist:
    "https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors",
};

const categories: Category[] = [
  {
    id: "length",
    short: "ΜΗΚ",
    name: "Μήκος",
    catalogTitle: "Οι μονάδες του μήκους.",
    description: "Από τον δάκτυλο και τον αττικό πόδα έως το μίλι.",
    baseName: "μέτρο",
    baseSymbol: "m",
    defaults: ["stadion-attic", "m"],
    examples: [
      { label: "1 στάδιον → m", value: "1", from: "stadion-attic", to: "m" },
      { label: "6 πόδες → m", value: "6", from: "pous-attic", to: "m" },
      { label: "1 μίλι → km", value: "1", from: "mile", to: "km" },
    ],
    units: [
      { id: "mm", name: "Χιλιοστόμετρο", symbol: "mm", system: "SI", toBase: 0.001, kind: "modern", note: "Ακριβής δεκαδική υποδιαίρεση του μέτρου." },
      { id: "cm", name: "Εκατοστόμετρο", symbol: "cm", system: "SI", toBase: 0.01, kind: "modern", note: "Ακριβής δεκαδική υποδιαίρεση του μέτρου." },
      { id: "m", name: "Μέτρο", symbol: "m", system: "SI", toBase: 1, kind: "modern", note: "Βασική μονάδα μήκους στο SI." },
      { id: "km", name: "Χιλιόμετρο", symbol: "km", system: "SI", toBase: 1000, kind: "modern", note: "1.000 μέτρα ακριβώς." },
      { id: "inch", name: "Ίντσα", symbol: "in", system: "Διεθνές", toBase: 0.0254, kind: "modern", note: "Ορίζεται ακριβώς ως 25,4 mm." },
      { id: "foot", name: "Πόδι", symbol: "ft", system: "Διεθνές", toBase: 0.3048, kind: "modern", note: "Ορίζεται ακριβώς ως 0,3048 m." },
      { id: "yard", name: "Γιάρδα", symbol: "yd", system: "Διεθνές", toBase: 0.9144, kind: "modern", note: "Τρία διεθνή πόδια, ακριβώς." },
      { id: "mile", name: "Μίλι", symbol: "mi", system: "Διεθνές", toBase: 1609.344, kind: "modern", note: "1.760 γιάρδες, ακριβώς." },
      { id: "daktylos-attic", name: "Δάκτυλος", symbol: "δάκτ.", system: "Αττικό · βραχύς πούς", toBase: 0.296 / 16, kind: "historical", relation: "1/16 αττικού ποδός", note: "Συμβατική ανακατασκευή με αττικό πόδα 0,296 m." },
      { id: "palaiste-attic", name: "Παλαιστή", symbol: "παλ.", system: "Αττικό · βραχύς πούς", toBase: 0.296 / 4, kind: "historical", relation: "4 δάκτυλοι · 1/4 ποδός", note: "Η απόλυτη τιμή εξαρτάται από το επιλεγμένο πρότυπο ποδός." },
      { id: "pous-attic", name: "Πούς", symbol: "ποῦς", system: "Αττικό · βραχύ πρότυπο", toBase: 0.296, kind: "historical", relation: "16 δάκτυλοι", note: "Συμβατική τιμή 0,296 m εντός του παραδοσιακού βραχέος προτύπου 0,295–0,297 m. Η ονομασία «αττικός» δεν δηλώνει καθολικό πρότυπο." },
      { id: "pous-long", name: "Πούς αρχιτεκτονικός", symbol: "ποῦς μ.", system: "Μακρό πρότυπο", toBase: 0.327, kind: "historical", relation: "συμβατική τιμή εντός του εύρους 0,326–0,328 m", note: "Συμβατικό μακρό πρότυπο, συχνά αποκαλούμενο δωρικό. Το ανάγλυφο της Σαλαμίνας τεκμηριώνει πόδα περίπου 327 mm (Wilson Jones 2000). Δεν αποτελεί καθολικό αρχιτεκτονικό πρότυπο." },
      { id: "pechys-attic", name: "Πῆχυς", symbol: "πῆχυς", system: "Αττικό · βραχύς πούς", toBase: 0.296 * 1.5, kind: "historical", relation: "1½ πόδες · 24 δάκτυλοι", note: "Παράγωγη τιμή από το συμβατικό αττικό πρότυπο." },
      { id: "orgyia-attic", name: "Ὀργυιά", symbol: "ὀργ.", system: "Αττικό · βραχύς πούς", toBase: 0.296 * 6, kind: "historical", relation: "6 πόδες", note: "Απόσταση περίπου ίση με το άνοιγμα των χεριών." },
      { id: "plethron-linear", name: "Πλέθρον (μήκος)", symbol: "πλέθρ.", system: "Αττικό · βραχύς πούς", toBase: 0.296 * 100, kind: "historical", relation: "100 πόδες", note: "Γραμμικό πλέθρον· διακρίνεται από το τετραγωνικό πλέθρον." },
      { id: "stadion-attic", name: "Στάδιον", symbol: "στάδ.", system: "Αττικό · βραχύς πούς", toBase: 0.296 * 600, kind: "historical", relation: "600 πόδες", note: "Με βραχύ πόδα αποδίδεται περίπου 177,6 m· με μακρό πόδα θα ήταν αισθητά μεγαλύτερο." },
      { id: "pes-roman", name: "Pes (ρωμαϊκός πούς)", symbol: "pes", system: "Ρωμαϊκό", toBase: 0.296, kind: "historical", relation: "16 digiti", note: "Συμβατική τιμή κοντά στα 296 mm· τα υλικά πρότυπα εμφανίζουν αποκλίσεις." },
      { id: "passus-roman", name: "Passus", symbol: "passus", system: "Ρωμαϊκό", toBase: 1.48, kind: "historical", relation: "5 ρωμαϊκοί πόδες", note: "Το διπλό βήμα του ρωμαϊκού συστήματος." },
      { id: "mille-roman", name: "Mille passuum", symbol: "m.p.", system: "Ρωμαϊκό", toBase: 1480, kind: "historical", relation: "1.000 passus", note: "Συμβατική απόδοση του ρωμαϊκού μιλίου." },
      {id: "ligne-fr",name: "Ligne (γαλλική γραμμή)",symbol: "ligne",system: "Γαλλικό · pied du roi",toBase: 0.0022558290622969757,kind: "historical",relation: "1/12 pouce",note: "Ορισμός 1799: 443,296 lignes ανά μέτρο· ιστορική αναγωγή, όχι καθολική τοπική ισοδυναμία."},
      {id: "pouce-fr",name: "Pouce du roi",symbol: "pouce",system: "Γαλλικό · pied du roi",toBase: 0.027069948747563705,kind: "historical",relation: "12 lignes · 1/12 pied",note: "Παράγωγη τιμή από την αναγωγή του 1799."},
      {id: "pied-fr",name: "Pied du roi",symbol: "pied",system: "Γαλλικό · pied du roi",toBase: 0.3248393849707645,kind: "historical",relation: "12 pouces",note: "Παράγωγη τιμή από τις 443,296 lignes του μέτρου· όχι κάθε τοπικός γαλλικός πούς."},
      {id: "toise-fr",name: "Toise",symbol: "toise",system: "Γαλλικό · pied du roi",toBase: 1.9490363098245869,kind: "historical",relation: "6 pieds",note: "Παράγωγη τιμή της βασιλικής toise, όχι κάθε ομώνυμη μονάδα."},
      {id: "piede-veneto",name: "Piede veneto",symbol: "piede",system: "Βενετικό · piede veneto",toBase: 0.3477348,kind: "historical",relation: "1/5 passo · 1/5000 miglio",note: "Η Pedani δίνει στρογγυλοποιημένο 0,347 m· εδώ χρησιμοποιείται συνεκτική αναγωγή από το miglio 1.738,674 m."},
      {id: "passo-veneto",name: "Passo veneto",symbol: "passo",system: "Βενετικό · piede veneto",toBase: 1.738674,kind: "historical",relation: "5 piedi",note: "Παράγωγη τιμή από το miglio της πηγής· η στρογγυλοποιημένη τιμή της πηγής είναι 1,738 m."},
      {id: "cavezzo-veneto",name: "Pertica grande / cavezzo",symbol: "cavezzo",system: "Βενετικό · piede veneto",toBase: 2.0864088,kind: "historical",relation: "6 piedi",note: "Παράγωγη τιμή από το miglio· η πηγή δίνει 2,086 m."},
      {id: "miglio-veneto",name: "Miglio veneto",symbol: "miglio",system: "Βενετικό · piede veneto",toBase: 1738.674,kind: "historical",relation: "1.000 passi",note: "Τιμή αναφοράς της Pedani· δεν γενικεύεται σε κάθε βενετική κτήση ή εποχή."},
      {id: "mimar-arsini",name: "Mi’mar arşını (αρχιτεκτονικός πήχυς)",symbol: "arşın",system: "Οθωμανικό · αρχιτεκτονικό",toBase: 0.758,kind: "historical",relation: "2 kadem",note: "Αρχιτεκτονική εκδοχή του arşın, διακριτή από τον πήχυ υφασμάτων."},
      {id: "kadem-ottoman",name: "Kadem",symbol: "kadem",system: "Οθωμανικό · αρχιτεκτονικό",toBase: 0.379,kind: "historical",relation: "1/2 mi’mar arşını",note: "Παράγωγη τιμή από 0,758 m, συμφωνεί με τη δημοσιευμένη τιμή."},
      {id: "parmak-ottoman",name: "Parmak",symbol: "parmak",system: "Οθωμανικό · αρχιτεκτονικό",toBase: 0.03159,kind: "historical",relation: "Υποδιαίρεση mi’mar arşını",note: "Δημοσιευμένη στρογγυλοποιημένη τιμή· δεν επιβάλλεται τεχνητή ακριβής αναλογία."},
      {id: "cuhaci-arsini",name: "Çuhacı arşını (πήχυς υφασμάτων)",symbol: "arşın",system: "Οθωμανικό · υφάσματα",toBase: 0.68,kind: "historical",relation: "8 rub",note: "Διακριτή εμπορική εκδοχή, όχι αρχιτεκτονικός πήχυς."},
      {id: "rub-ottoman",name: "Rub",symbol: "rub",system: "Οθωμανικό · υφάσματα",toBase: 0.085,kind: "historical",relation: "1/8 çuhacı arşını",note: "Δημοσιευμένη τιμή 0,085 m."},
      {id: "pous-byzantine",name: "Πούς (βυζαντινή ανακατασκευή)",symbol: "ποῦς",system: "Πρώιμο βυζαντινό",toBase: 0.3123,kind: "historical",relation: "Συμβατική τιμή 0,3123 m",note: "Η πηγή αναφέρει 0,3123/0,315 m και τοπικές παραλλαγές· δεν είναι καθολικό πρότυπο."},
      {id: "pous-gortyn-mavropapa",name: "Πούς Γόρτυνας (Μαυρόπαπα)",symbol: "ποῦς",system: "Γόρτυνα · αρχαιολογικό τεκμήριο",toBase: 0.294,kind: "historical",relation: "16 δάκτυλοι (εγχάρακτοι)",note: "Δημοσιευμένη μέτρηση συγκεκριμένου τεκμηρίου· όχι πρότυπο όλης της Κρήτης."},
      {id: "pous-gortyn-baptistery",name: "Πούς Γόρτυνας (βαπτιστήριο)",symbol: "ποῦς",system: "Γόρτυνα · αρχαιολογικό τεκμήριο",toBase: 0.315,kind: "historical",relation: "Εγχάρακτο μέτρο",note: "Δημοσιευμένη μέτρηση συγκεκριμένου τεκμηρίου· όχι καθολικό πρότυπο."},
      {id: "actus-roman",name: "Actus (γραμμικός)",symbol: "actus",system: "Ρωμαϊκό",toBase: 35.519999999999996,kind: "historical",relation: "120 pedes",note: "Η πηγή τεκμηριώνει την αναλογία· αναγωγή με τον υφιστάμενο συμβατικό pes 0,296 m."},
    ],
  },
  {
    id: "area",
    short: "ΕΠΙ",
    name: "Επιφάνεια",
    catalogTitle: "Μονάδες μέτρησης εμβαδού.",
    description: "Σύγχρονες εκτάσεις και αττικές γεωμετρικές μονάδες.",
    baseName: "τετραγωνικό μέτρο",
    baseSymbol: "m²",
    defaults: ["plethron-square", "m2"],
    examples: [
      { label: "1 τετρ. πλέθρον → m²", value: "1", from: "plethron-square", to: "m2" },
      { label: "10 στρέμματα → ha", value: "10", from: "stremma", to: "hectare" },
      { label: "1 acre → m²", value: "1", from: "acre", to: "m2" },
    ],
    units: [
      { id: "cm2", name: "Τετραγωνικό εκατοστό", symbol: "cm²", system: "SI", toBase: 0.0001, kind: "modern", note: "Ακριβής μονάδα επιφάνειας." },
      { id: "m2", name: "Τετραγωνικό μέτρο", symbol: "m²", system: "SI", toBase: 1, kind: "modern", note: "Βασική μονάδα αναφοράς του μετατροπέα." },
      { id: "stremma", name: "Στρέμμα", symbol: "στρ.", system: "Σύγχρονο ελληνικό", toBase: 1000, kind: "modern", note: "1.000 m² ακριβώς." },
      { id: "hectare", name: "Εκτάριο", symbol: "ha", system: "SI αποδεκτή", toBase: 10000, kind: "modern", note: "10.000 m² ακριβώς." },
      { id: "km2", name: "Τετραγωνικό χιλιόμετρο", symbol: "km²", system: "SI", toBase: 1000000, kind: "modern", note: "1.000.000 m² ακριβώς." },
      { id: "sqft", name: "Τετραγωνικό πόδι", symbol: "ft²", system: "Διεθνές", toBase: 0.09290304, kind: "modern", note: "Παράγεται ακριβώς από το διεθνές πόδι." },
      { id: "sqyard", name: "Τετραγωνική γιάρδα", symbol: "yd²", system: "Διεθνές", toBase: 0.83612736, kind: "modern", note: "Παράγεται ακριβώς από τη διεθνή γιάρδα." },
      { id: "acre", name: "Acre", symbol: "ac", system: "Διεθνές", toBase: 4046.8564224, kind: "modern", note: "4.840 τετραγωνικές γιάρδες, ακριβώς." },
      { id: "pous-square", name: "Τετραγωνικός πούς", symbol: "ποῦς²", system: "Αττικό · βραχύς πούς", toBase: 0.296 ** 2, kind: "historical", relation: "1 × 1 αττικός πούς", note: "Παράγωγη επιφάνεια με βάση πόδα 0,296 m." },
      { id: "akaina-square", name: "Τετραγωνική ἄκαινα", symbol: "ἄκαινα²", system: "Αττικό · βραχύς πούς", toBase: (0.296 * 10) ** 2, kind: "historical", relation: "10 × 10 πόδες", note: "Παράγωγη γεωμετρική τιμή του αττικού προτύπου." },
      { id: "plethron-square", name: "Τετραγωνικό πλέθρον", symbol: "πλέθρ.²", system: "Αττικό · βραχύς πούς", toBase: (0.296 * 100) ** 2, kind: "historical", relation: "100 × 100 πόδες · 10.000 πόδες²", note: "Συμβατικά περίπου 876 m² με πόδα 0,296 m." },
      {id: "actus-quadratus",name: "Actus quadratus",symbol: "actus²",system: "Ρωμαϊκό",toBase: 1261.6703999999997,kind: "historical",relation: "120 × 120 pedes",note: "Παράγωγη τιμή με pes 0,296 m· η πρωτογενής πηγή τεκμηριώνει την αναλογία."},
      {id: "iugerum-roman",name: "Iugerum",symbol: "iug.",system: "Ρωμαϊκό",toBase: 2523.3407999999995,kind: "historical",relation: "2 actus quadrati · 28.800 pedes²",note: "Παράγωγη τιμή με pes 0,296 m· η πρωτογενής πηγή τεκμηριώνει την αναλογία."},
    ],
  },
  {
    id: "mass",
    short: "ΜΑΖ",
    name: "Μάζα",
    catalogTitle: "Οι μονάδες της μάζας.",
    description: "Από τον οβολό και τη μνᾶ έως το κιλό και τη λίβρα.",
    baseName: "γραμμάριο",
    baseSymbol: "g",
    defaults: ["talent-attic", "kg"],
    examples: [
      { label: "1 τάλαντον → kg", value: "1", from: "talent-attic", to: "kg" },
      { label: "100 δραχμές → g", value: "100", from: "drachma-attic", to: "g" },
      { label: "1 αιγιν. στατήρας → g", value: "1", from: "stater-aeginetan", to: "g" },
    ],
    units: [
      { id: "mg", name: "Χιλιοστόγραμμο", symbol: "mg", system: "SI", toBase: 0.001, kind: "modern", note: "Ακριβής δεκαδική υποδιαίρεση του γραμμαρίου." },
      { id: "g", name: "Γραμμάριο", symbol: "g", system: "SI", toBase: 1, kind: "modern", note: "1/1.000 του χιλιογράμμου ακριβώς." },
      { id: "kg", name: "Χιλιόγραμμο", symbol: "kg", system: "SI", toBase: 1000, kind: "modern", note: "Βασική μονάδα μάζας στο SI." },
      { id: "tonne", name: "Μετρικός τόνος", symbol: "t", system: "SI αποδεκτή", toBase: 1000000, kind: "modern", note: "1.000 kg ακριβώς." },
      { id: "ounce", name: "Ουγγιά", symbol: "oz", system: "Avoirdupois", toBase: 28.349523125, kind: "modern", note: "1/16 της διεθνούς λίβρας, ακριβώς." },
      { id: "pound", name: "Λίβρα", symbol: "lb", system: "Avoirdupois", toBase: 453.59237, kind: "modern", note: "Ορίζεται ακριβώς ως 0,45359237 kg." },
      { id: "obol-attic", name: "Ὀβολός", symbol: "ὀβ.", system: "Αττικό νομισματικό", toBase: 4.36 / 6, kind: "historical", relation: "1/6 δραχμής", note: "Συμβατική ονομαστική τιμή· πραγματικά νομίσματα και σταθμά αποκλίνουν." },
      { id: "drachma-attic", name: "Δραχμή", symbol: "δρ.", system: "Αττικό νομισματικό", toBase: 4.36, kind: "historical", relation: "6 οβολοί", note: "Συμβατική ονομαστική τιμή 4,36 g (Lang & Crosby 1964: 44, σημ. 10). Δεν ταυτίζεται με τη μάζα κάθε σωζόμενου νομίσματος." },
      { id: "mina-attic", name: "Μνᾶ (νομισματική)", symbol: "μνᾶ", system: "Αττικό νομισματικό", toBase: 436, kind: "historical", relation: "100 δραχμές", note: "Η ονομασία μνᾶ δεν είναι αυτάρκης χωρίς πρότυπο και χρήση." },
      { id: "mina-solonian", name: "Μνᾶ (Σολώνεια σταθμητική)", symbol: "μνᾶ Σ.", system: "Αττικό σταθμητικό", toBase: 457.8, kind: "historical", relation: "105 νομισματικές δραχμές", note: "Διακριτό εμπορικό/σταθμητικό πρότυπο από τη νομισματική μνᾶ." },
      { id: "mina-commercial", name: "Μνᾶ (εμπορική, 138 δρ.)", symbol: "μνᾶ ἐμ.", system: "Αττικό εμπορικό", toBase: 601.68, kind: "historical", relation: "138 νομισματικές δραχμές", note: "Ένα από τα μεταβαλλόμενα αθηναϊκά σταθμητικά πρότυπα (Lang & Crosby 1964: 17–21), όχι διαχρονική εμπορική μνᾶ." },
      { id: "talent-attic", name: "Τάλαντον", symbol: "τάλ.", system: "Αττικό νομισματικό", toBase: 4.36 * 6000, kind: "historical", relation: "60 μναῖ · 6.000 δραχμές", note: "Συμβατικά περίπου 26,2 kg. Άλλα ελληνικά τάλαντα είχαν διαφορετικό βάρος." },
      { id: "obol-aeginetan", name: "Ὀβολός (αιγινητικός)", symbol: "ὀβ. Αἰγ.", system: "Αιγινητικό", toBase: 6.2 / 6, kind: "historical", relation: "1/6 αιγινητικής δραχμής", note: "Ξεχωριστό, βαρύτερο πρότυπο· δεν ταυτίζεται με το αττικό." },
      { id: "drachma-aeginetan", name: "Δραχμή (αιγινητική)", symbol: "δρ. Αἰγ.", system: "Αιγινητικό", toBase: 6.2, kind: "historical", relation: "1/2 στατήρα", note: "Συμβατική απόδοση περίπου 6,2 g." },
      { id: "stater-aeginetan", name: "Στατήρας (αιγινητικός)", symbol: "στατ. Αἰγ.", system: "Αιγινητικό", toBase: 12.4, kind: "historical", relation: "2 αιγινητικές δραχμές", note: "Συμβατική απόδοση περίπου 12,4 g." },
      { id: "uncia-roman", name: "Uncia", symbol: "uncia", system: "Ρωμαϊκό", toBase: 327.45 / 12, kind: "historical", relation: "1/12 libra", note: "Συμβατική απόδοση από ρωμαϊκή libra περίπου 327,45 g." },
      { id: "libra-roman", name: "Libra", symbol: "libra", system: "Ρωμαϊκό", toBase: 327.45, kind: "historical", relation: "12 unciae", note: "Ιστορική εκτίμηση· τα σωζόμενα πρότυπα δεν είναι απολύτως ομοιόμορφα." },
      {id: "okka-sphakia",name: "Οκά (Σφακιά)",symbol: "okka",system: "Κρήτη · οθωμανική περίοδος",toBase: 1280,kind: "historical",relation: "Προσεγγιστική μάζα 1,28 kg",note: "Η μελέτη χρησιμοποιεί την ισοδυναμία 10 okkas ≈ 12,8 kg· όχι καθολικό οθωμανικό πρότυπο."},
    ],
  },
  {
    id: "capacity",
    short: "ΧΩΡ",
    name: "Χωρητικότητα",
    catalogTitle: "Οι μονάδες της χωρητικότητας.",
    description: "Υγρά, ξηρά και σύγχρονοι όγκοι σε κοινή βάση λίτρου.",
    baseName: "λίτρο",
    baseSymbol: "L",
    defaults: ["metretes-attic", "l"],
    examples: [
      { label: "1 μετρητής → L", value: "1", from: "metretes-attic", to: "l" },
      { label: "1 μέδιμνος → L", value: "1", from: "medimnos-attic", to: "l" },
      { label: "1 amphora → L", value: "1", from: "amphora-roman", to: "l" },
    ],
    units: [
      { id: "ml", name: "Χιλιοστόλιτρο", symbol: "mL", system: "SI", toBase: 0.001, kind: "modern", note: "1 cm³ ακριβώς." },
      { id: "l", name: "Λίτρο", symbol: "L", system: "SI αποδεκτή", toBase: 1, kind: "modern", note: "1 dm³ ή 10⁻³ m³ ακριβώς." },
      { id: "m3", name: "Κυβικό μέτρο", symbol: "m³", system: "SI", toBase: 1000, kind: "modern", note: "1.000 L ακριβώς." },
      { id: "tsp-us", name: "Κουταλάκι ΗΠΑ", symbol: "tsp", system: "US customary", toBase: 0.00492892159375, kind: "modern", note: "1/768 αμερικανικού υγρού γαλονιού, ακριβώς." },
      { id: "cup-us", name: "Φλιτζάνι ΗΠΑ", symbol: "cup", system: "US customary", toBase: 0.2365882365, kind: "modern", note: "8 αμερικανικές υγρές ουγγιές, ακριβώς." },
      { id: "pint-us", name: "Υγρή πίντα ΗΠΑ", symbol: "pt US", system: "US customary", toBase: 0.473176473, kind: "modern", note: "1/8 αμερικανικού υγρού γαλονιού, ακριβώς." },
      { id: "gallon-us", name: "Υγρό γαλόνι ΗΠΑ", symbol: "gal US", system: "US customary", toBase: 3.785411784, kind: "modern", note: "231 κυβικές ίντσες, ακριβώς." },
      { id: "pint-imperial", name: "Αυτοκρατορική πίντα", symbol: "pt imp", system: "Imperial", toBase: 0.56826125, kind: "modern", note: "1/8 αυτοκρατορικού γαλονιού, ακριβώς." },
      { id: "gallon-imperial", name: "Αυτοκρατορικό γαλόνι", symbol: "gal imp", system: "Imperial", toBase: 4.54609, kind: "modern", note: "4,54609 L ακριβώς." },
      { id: "kochliarion-attic", name: "Κοχλιάριον", symbol: "κοχλ.", system: "Αττικό · υγρά", toBase: 0.273 / 60, kind: "historical", relation: "1/60 κοτύλης", note: "Η σχέση διατηρείται από τον πίνακα του project· η αγκύρωση σε SI είναι σύγχρονη ανακατασκευή." },
      { id: "kyathos-attic", name: "Κύαθος", symbol: "κύαθ.", system: "Αττικό · υγρά", toBase: 0.273 / 6, kind: "historical", relation: "1/6 κοτύλης", note: "Περίπου 45,5 mL με κοτύλη 0,273 L." },
      { id: "oxybaphon-attic", name: "Ὀξύβαφον", symbol: "ὀξύβ.", system: "Αττικό · υγρά", toBase: 0.273 / 4, kind: "historical", relation: "1/4 κοτύλης", note: "Η εσωτερική αναλογία είναι σταθερή στο επιλεγμένο ανακατασκευασμένο σύστημα." },
      { id: "kotyle-attic", name: "Κοτύλη", symbol: "κοτ.", system: "Αττικό · υγρά", toBase: 0.273, kind: "historical", relation: "6 κύαθοι · 4 ὀξύβαφα", note: "Συμβατική ανακατασκευή 0,273 L (Lang & Crosby 1964: 44, σημ. 11). Δεν αποτελεί καθολική χωρητικότητα σωζόμενων αγγείων." },
      { id: "xestes-attic", name: "Ξέστης", symbol: "ξέστ.", system: "Αττικό · υγρά", toBase: 0.273 * 2, kind: "historical", relation: "2 κοτύλαι", note: "Στο αρχείο του project απαντά και η γραφή «ξέσης»." },
      { id: "chous-attic", name: "Χοῦς", symbol: "χοῦς", system: "Αττικό · υγρά", toBase: 0.273 * 12, kind: "historical", relation: "12 κοτύλαι · 6 ξέσται", note: "Συμβατικά περίπου 3,28 L." },
      { id: "metretes-attic", name: "Μετρητής", symbol: "μετρ.", system: "Αττικό · υγρά", toBase: 0.273 * 144, kind: "historical", relation: "12 χόες · 144 κοτύλαι", note: "Συμβατικά περίπου 39,3 L." },
      { id: "choinix-attic", name: "Χοῖνιξ", symbol: "χοῖν.", system: "Αττικό · ξηρά", toBase: 0.273 * 4, kind: "historical", relation: "4 κοτύλαι · 1/48 μεδίμνου", note: "Σύγχρονη ανακατασκευή περίπου 1,09 L. Ο ιστορικός πίνακας του project καταγράφει διαφορετική υποδιαίρεση." },
      { id: "hemiekton-attic", name: "Ἡμίεκτον", symbol: "ἡμίεκτ.", system: "Αττικό · ξηρά", toBase: 0.273 * 16, kind: "historical", relation: "16 κοτύλαι · 1/12 μεδίμνου", note: "Παράγωγη τιμή του συνεκτικού συστήματος κοτύλης 0,273 L." },
      { id: "hekteus-attic", name: "Ἑκτεύς", symbol: "ἑκτ.", system: "Αττικό · ξηρά", toBase: 0.273 * 32, kind: "historical", relation: "32 κοτύλαι · 1/6 μεδίμνου", note: "Συμβατικά περίπου 8,74 L." },
      { id: "medimnos-attic", name: "Μέδιμνος", symbol: "μέδ.", system: "Αττικό · ξηρά", toBase: 0.273 * 192, kind: "historical", relation: "48 χοίνικες · 192 κοτύλαι", note: "Παράγωγη εκτίμηση 52,416 L με 192 κοτύλες των 0,273 L (Lang & Crosby 1964: 44). Άλλες ανακατασκευές διαφέρουν." },
      { id: "cyathus-roman", name: "Cyathus", symbol: "cyath.", system: "Ρωμαϊκό · υγρά", toBase: 0.273 / 6, kind: "historical", relation: "1/12 sextarius", note: "Συμβατική ρωμαϊκή απόδοση, κοντά στον ελληνικό κύαθο." },
      { id: "hemina-roman", name: "Hemina", symbol: "hemina", system: "Ρωμαϊκό · υγρά", toBase: 0.273, kind: "historical", relation: "1/2 sextarius", note: "Συμβατική απόδοση περίπου 0,273 L." },
      { id: "sextarius-roman", name: "Sextarius", symbol: "sext.", system: "Ρωμαϊκό · υγρά", toBase: 0.546, kind: "historical", relation: "2 heminae · 12 cyathi", note: "Συμβατική απόδοση περίπου 0,546 L." },
      { id: "congius-roman", name: "Congius", symbol: "cong.", system: "Ρωμαϊκό · υγρά", toBase: 3.276, kind: "historical", relation: "6 sextarii", note: "Συμβατική απόδοση περίπου 3,28 L." },
      { id: "amphora-roman", name: "Amphora / quadrantal", symbol: "amph.", system: "Ρωμαϊκό · υγρά", toBase: 26.208, kind: "historical", relation: "8 congii · 48 sextarii", note: "Συμβατική απόδοση περίπου 26,2 L." },
      { id: "modius-roman", name: "Modius", symbol: "modius", system: "Ρωμαϊκό · ξηρά", toBase: 8.736, kind: "historical", relation: "16 sextarii", note: "Συμβατική απόδοση περίπου 8,74 L." },
      {id: "mouzouri-sphakia",name: "Μουζούρι (muzur / misura)",symbol: "muzur",system: "Κρήτη · οθωμανική περίοδος",toBase: 18.44,kind: "historical",relation: "Δημοσιευμένη χωρητικότητα",note: "Βενετοκρητική μονάδα όγκου· η ισοδύναμη μάζα εξαρτάται από την πυκνότητα του προϊόντος."},
      {id: "mistaton-oil-sphakia",name: "Μιστάτο (ελαιόλαδο, Σφακιά)",symbol: "mistaton",system: "Κρήτη · οθωμανική περίοδος",toBase: 12,kind: "historical",relation: "Περίπου 10 οκάδες ελαίου",note: "Η μελέτη εκτιμά περίπου 12 L για έλαιο και 12–15 L για κρασί. Δεν μεταφέρεται η τιμή του ελαίου στο κρασί."},
    ],
  },
];

const numberFormatter = new Intl.NumberFormat("el-GR", {
  maximumSignificantDigits: 9,
});

const catalogFormatter = new Intl.NumberFormat("el-GR", {
  maximumSignificantDigits: 15,
});
const historicalFormatter = new Intl.NumberFormat("el-GR", {
  maximumSignificantDigits: 4,
});

function formatValue(value: number, locale:"el"|"en"="el") {
  const absolute = Math.abs(value);
  if ((absolute > 0 && absolute < 0.000001) || absolute >= 1_000_000_000) {
    return locale==="en"?value.toExponential(8):value.toExponential(8).replace(".", ",");
  }
  return locale==="en"?new Intl.NumberFormat("en-GB",{maximumSignificantDigits:9}).format(value):numberFormatter.format(value);
}

type Evidence = {
  region: string; period: string; use: string; status: string; scope: string;
  refs: { source: string; scope: string }[];
  alternatives: { value?: number; min?: number; max?: number; label: string; source: string }[];
};
const evidenceRecords: Record<string, Evidence> = evidenceData.records;
const evidenceSources: Record<string, { label: string; url: string }> = evidenceData.sources;

type Locale = "el" | "en";
const LocaleContext = createContext<Locale>("el");
function useLanguage() { const locale = useContext(LocaleContext); return {locale, t:(el:string,en:string)=>locale==="en"?en:el}; }

const englishUnits:Record<string,string>=englishLabels.units;
const englishSystems:Record<string,string>=englishLabels.systems;
const englishCategories:Record<string,{name:string;short:string;description:string;catalogTitle:string;baseName:string;examples:string[]}>=englishLabels.category;
const scholarship:Record<string,string>=englishScholarship;
function scholarlyText(value:string,locale:Locale){return locale==="en"?(scholarship[value]??value):value;}
function displayUnit(unit:Unit,locale:Locale) {
  return locale==="el"?unit.name:(englishUnits[unit.id]??unit.name)+(unit.kind==="historical" && /[\u0370-\u03ff\u1f00-\u1fff]/u.test(unit.name)?" · "+unit.name:"");
}
function displaySystem(system:string,locale:Locale) {return locale==="en"?(englishSystems[system]??system):system;}

function ExportButtons({kind, columns, rows, payload, disabled=false}: {kind:string; columns:string[]; rows:Record<string,unknown>[]; payload:unknown; disabled?:boolean}) {
  const {t}=useLanguage();
  function save(extension:string, content:string, mime:string) {
    const url=URL.createObjectURL(new Blob([content],{type:mime}));
    const link=document.createElement("a");
    link.href=url; link.download="metron-"+kind+"."+extension;
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className="export-actions" role="group" aria-label={t("Εξαγωγή δεδομένων","Export data")}>
    <button type="button" disabled={disabled} onClick={()=>save("csv",toCsv(columns,rows),"text/csv;charset=utf-8")}>{t("Εξαγωγή CSV","Export CSV")}</button>
    <button type="button" disabled={disabled} onClick={()=>save("json",toJson(kind,payload),"application/json;charset=utf-8")}>{t("Εξαγωγή JSON","Export JSON")}</button>
  </div>;
}

function unitExport(unit:Unit, category:Category) {
  const evidence=evidenceRecords[unit.id];
  return {id:unit.id, name:unit.name, name_en:englishUnits[unit.id], note_en:scholarlyText(unit.note,"en"), relation_en:unit.relation?scholarlyText(unit.relation,"en"):null, symbol:unit.symbol, category:category.id, system:unit.system, kind:unit.kind,
    base_symbol:category.baseSymbol, factor:unit.toBase, relation:unit.relation??null, note:unit.note,
    evidence_status:evidence?.status??null, region:evidence?.region??null, period:evidence?.period??null, use:evidence?.use??null,
    evidence_scope:evidence?.scope??null, references:evidence?.refs.map(ref=>({...ref,...evidenceSources[ref.source]}))??[],
    alternatives:evidence?.alternatives.map(alt=>({...alt,reference:evidenceSources[alt.source]}))??[]};
}
const unitColumns=["id","name","name_en","note_en","relation_en","symbol","category","system","kind","base_symbol","factor","relation","note","evidence_status","region","period","use","evidence_scope","references","alternatives"];

function UnitEvidence({ unit, baseSymbol }: { unit: Unit; baseSymbol: string }) {
  const {locale,t}=useLanguage();
  const number=locale==="en"?new Intl.NumberFormat("en-GB",{maximumSignificantDigits:15}):catalogFormatter;
  const record = evidenceRecords[unit.id];
  if (!record) return null;
  const status = record.status === "defined" ? t("Σύγχρονος ορισμός / σχέση","Modern definition / relationship") :
    record.status === "partial" ? t("Μερική βιβλιογραφική τεκμηρίωση","Partial bibliographic evidence") : t("Ειδική τεκμηρίωση εκκρεμεί","Specific evidence pending");
  return (
    <details className="unit-evidence">
      <summary>{t("Δελτίο τεκμηρίωσης","Evidence dossier")}</summary>
      <p className="evidence-status">{status}</p>
      <dl>
        <dt>{t("Πρότυπο / περιοχή","Standard / region")}</dt><dd lang={locale}>{scholarlyText(record.region,locale)}</dd>
        <dt>{t("Χρονολόγηση","Dating")}</dt><dd lang={locale}>{scholarlyText(record.period,locale)}</dd>
        <dt>{t("Χρήση","Use")}</dt><dd lang={locale}>{scholarlyText(record.use,locale)}</dd>
        <dt>{t("Σχέση","Relationship")}</dt><dd lang={locale}>{scholarlyText(unit.relation ?? unit.note,locale)}</dd>
        <dt>{t("Τιμή του μοντέλου","Model value")}</dt><dd>{unit.kind === "historical" ? "≈ " : "= "}{number.format(unit.toBase)} {baseSymbol}</dd>
        <dt>{t("Όρια τεκμηρίωσης","Evidence limitations")}</dt><dd lang={locale}>{scholarlyText(record.scope,locale)}</dd>
      </dl>
      <h4>{t("Πηγές και αντικείμενο τεκμηρίωσης","Sources and scope of evidence")}</h4>
      {record.refs.length ? <ul>{record.refs.map((ref) => {
        const source = evidenceSources[ref.source];
        return <li key={ref.source}><a href={source.url} target="_blank" rel="noreferrer">{source.label}</a><p lang={locale}>{scholarlyText(ref.scope,locale)}</p></li>;
      })}</ul> : <p>{t("Δεν έχει ακόμη καταχωριστεί ειδική επαληθευμένη πηγή.","No specific verified source has yet been recorded.")}</p>}
      <h4>{t("Εναλλακτικές δημοσιευμένες εκτιμήσεις","Alternative published estimates")}</h4>
      {record.alternatives.length ? <ul>{record.alternatives.map((item, index) => (
        <li key={index}><strong>{item.value !== undefined ? number.format(item.value) : `${number.format(item.min!)}–${number.format(item.max!)}`} {baseSymbol}</strong> — <span lang={locale}>{scholarlyText(item.label,locale)}</span> (<a href={evidenceSources[item.source].url} target="_blank" rel="noreferrer">{evidenceSources[item.source].label}</a>).</li>
      ))}</ul> : <p>{t("Δεν έχουν καταχωριστεί εναλλακτικές τιμές.","No alternative values recorded.")}</p>}
      {unit.kind === "historical" && <p>{t("Τα ψηφία του συντελεστή αποτυπώνουν το μοντέλο υπολογισμού και όχι την ακρίβεια ιστορικής μέτρησης. Οι εναλλακτικές τιμές δεν αλλάζουν τη μετατροπή.","The coefficient's digits represent the computational model, not historical measurement precision. Alternatives do not affect conversion.")}</p>}
    </details>
  );
}

const comparisonLabels:Record<string,{title:string;input:string;rows:string[]}>={
 dry:{title:"Medimnos and choinix — ratios",input:"Number of medimnoi",rows:["Arbuthnot, 1754","Encyclopédie — Poids","Xenophon, 2005 edition"]},
 "dry-volume":{title:"Medimnos — capacity",input:"Number of medimnoi",rows:["METRON","Arbuthnot, 1754","Xenophon, 2005 edition"]},
 foot:{title:"Short and long foot",input:"Number of feet",rows:["METRON short standard","Long architectural standard"]},
 talent:{title:"Talent — monetary mass",input:"Number of talents",rows:["METRON","Xenophon, 2005 edition"]}
};

function HistoricalComparison() {
  const {locale,t}=useLanguage();
  const f=(value:number)=>formatValue(value,locale);
  const [caseId, setCaseId] = useState(comparisonData.cases[0].id);
  const [raw, setRaw] = useState("1");
  const scenario = comparisonData.cases.find(item => item.id === caseId) ?? comparisonData.cases[0];
  const parsed = parseLocalizedNumber(raw);
  const results = scenario.rows.map(row => parsed !== null && parsed >= 0 ? convertQuantity(parsed, row.factor, 1) : null);
  const invalid = parsed === null || parsed < 0 || results.some(value => value === null);
  const sources: Record<string, {label: string; url: string}> = comparisonData.sources;
  const max = invalid ? 0 : Math.max(...results.map(value => value ?? 0));
  const exportRows = scenario.rows.map((row,index)=>({case_id:scenario.id, quantity:parsed, symbol:scenario.symbol, label:row.label, factor:row.factor, result:results[index], relation:row.relation, scope:row.scope, reference:row.source?sources[row.source]:null, note:scenario.note}));
  return (
    <section className="comparison-section" id="comparison" aria-labelledby="comparison-title">
      <div className="section-heading compact">
        <p className="eyebrow"><span>04</span> {t("Συγκριτική μετρολογία","Comparative metrology")}</p>
        <div><h2 id="comparison-title">{t("Πρότυπα και ανακατασκευές.","Standards and reconstructions.")}</h2><p>{t("Παράλληλη ανάγνωση των μετρολογικών πινάκων, με διακριτή προέλευση κάθε τιμής.","Compare metrological tables while retaining the provenance of each value.")}</p></div>
      </div>
      <div className="comparison-controls">
        <label htmlFor="comparison-case">{t("Αντικείμενο σύγκρισης","Comparison topic")}
          <select id="comparison-case" value={caseId} onChange={event => {setCaseId(event.target.value); setRaw("1");}}>
            {comparisonData.cases.map(item => <option key={item.id} value={item.id}>{locale==="en"?comparisonLabels[item.id].title:item.title}</option>)}
          </select>
        </label>
        <label htmlFor="comparison-quantity">{locale==="en"?comparisonLabels[scenario.id].input:scenario.inputLabel}
          <input id="comparison-quantity" inputMode="decimal" value={raw} onChange={event => setRaw(event.target.value)} aria-invalid={invalid} aria-describedby={invalid ? "comparison-error" : undefined} />
        </label>
        <button type="button" onClick={() => setRaw("1")}>{t("Επαναφορά ποσότητας","Reset quantity")}</button>
      </div>
      {invalid && <p id="comparison-error" role="status">{t("Εισαγάγετε μη αρνητικό, έγκυρο αριθμό εντός των αριθμητικών ορίων.","Enter a valid non-negative number within numerical limits.")}</p>}
      <p className="comparison-note" lang={locale}>{scholarlyText(scenario.note,locale)}</p>
      <div className="comparison-results" aria-live="polite">
        {scenario.rows.map((row, index) => {
          const value = results[index];
          const source = row.source ? sources[row.source] : null;
          return <article className="comparison-row" key={row.label}>
            <h3>{locale==="en"?comparisonLabels[scenario.id].rows[index]:row.label}</h3>
            <p lang={locale}>{scholarlyText(row.relation,locale)}</p>
            <p className="comparison-number"><strong>{invalid || value === null ? "—" : f(value)}</strong> {scholarlyText(scenario.symbol,locale)}</p>
            <div className="comparison-track" aria-hidden="true"><div style={{width: !invalid && max > 0 && value !== null ? `${value / max * 100}%` : "0%"}} /></div>
            <p lang={locale}>{scholarlyText(row.scope,locale)}</p>
            {source && <a href={source.url} target="_blank" rel="noreferrer">{source.label}</a>}
          </article>;
        })}
      </div>
      <ExportButtons kind="comparison" columns={["case_id","quantity","symbol","label","factor","result","relation","scope","reference","note"]} rows={exportRows} payload={{scenario,quantity:parsed,rows:exportRows}} disabled={invalid}/>
      <p className="comparison-disclaimer">{t("Η ενότητα είναι ανεξάρτητη από τον βασικό μετατροπέα. Οι συγκρίσεις δεν τροποποιούν τις τιμές του καταλόγου και δεν συνιστούν πιστοποίηση ιστορικών μετρήσεων.","This module is independent of the converter. Comparisons do not change catalogue values or certify historical measurements.")}</p>
    </section>
  );
}

function ArchitectureLab() {
  const {locale,t}=useLanguage();
  const f=(value:number)=>formatValue(value,locale);
  const [dimensions, setDimensions] = useState("29,6\n14,8\n2,96");
  const [labels, setLabels] = useState("");
  const [inputUnit, setInputUnit] = useState("m");
  const [subdivisions, setSubdivisions] = useState(1);
  const [tolerance, setTolerance] = useState("1");
  const [custom, setCustom] = useState("");
  const [customEnabled, setCustomEnabled] = useState(false);
  const lines = dimensions.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const names = labels.split(/\r?\n/);
  const scale = inputUnit === "cm" ? 0.01 : inputUnit === "mm" ? 0.001 : 1;
  const parsed = lines.map(line => parseLocalizedNumber(line));
  const toleranceCm = parseLocalizedNumber(tolerance);
  const customM = parseLocalizedNumber(custom);
  const feet = [
    {id:"short", label:t("Βραχύ πρότυπο","Short standard"), foot:0.296},
    {id:"long", label:t("Μακρό αρχιτεκτονικό πρότυπο","Long architectural standard"), foot:0.327},
    {id:"roman", label:t("Ρωμαϊκός pes (ίδιος συντελεστής με το βραχύ πρότυπο)","Roman pes (same coefficient as short standard)"), foot:0.296},
    {id:"modern", label:t("Διεθνές πόδι (σύγχρονο σημείο αναφοράς)","International foot (modern reference)"), foot:0.3048},
  ];
  if (customEnabled && customM !== null && customM > 0) feet.push({id:"custom", label:t("Προσαρμοσμένο υποθετικό πρότυπο","Custom hypothetical standard"), foot:customM});
  const valid = lines.length > 0 && lines.length <= 100 && parsed.every(n=>n!==null && n>0) && toleranceCm!==null && toleranceCm>=0 && (!customEnabled || (customM!==null && customM>0));
  const values = parsed.map(n=>(n ?? 0)*scale);
  const analyses = valid ? feet.map(standard=>({...standard, analysis:analyseSeries(values,standard.foot,subdivisions,(toleranceCm ?? 0)/100)})) : [];
  const invalid = !valid || analyses.some(row=>row.analysis===null);
  const exportRows=analyses.flatMap(({id,label,foot,analysis})=>analysis?analysis.dimensions.map((row,index)=>({standard_id:id,standard:label,foot_m:foot,measurement_index:index+1,measurement:names[index]?.trim()||null,measured_m:values[index],subdivisions,tolerance_cm:toleranceCm,units:row.units,nearest:row.nearest,reconstructed_m:row.reconstructedM,signed_m:row.signedM,absolute_m:row.absoluteM,relative_percent:row.relativePercent,compatible:row.compatible,rms_m:analysis.rmsM,max_absolute_m:analysis.maxAbsoluteM,compatible_count:analysis.compatibleCount,reference:id==="long"?SOURCES.wilsonJones:null})):[]);
  return (
    <section className="architecture-section" id="architecture" aria-labelledby="architecture-title">
      <div className="section-heading compact">
        <p className="eyebrow"><span>05</span> {t("Αρχιτεκτονική μετρολογία","Architectural metrology")}</p>
        <div><h2 id="architecture-title">{t("Διαστάσεις και μετρολογικά πρότυπα.","Dimensions and metrological standards.")}</h2><p>{t("Διερεύνηση της αριθμητικής συμβατότητας με επιλεγμένες μονάδες μήκους.","Explore numerical compatibility with selected units of length.")}</p></div>
      </div>
      <p className="comparison-note">{t("Οι αρχικές διαστάσεις είναι συνθετικά παραδείγματα, όχι μετρήσεις υπαρκτού μνημείου. Η ανάλυση χρησιμοποιεί θετικά πολλαπλάσια του επιλεγμένου βήματος και δεν αποδίδει ιστορική ταυτότητα σε ένα πρότυπο.","Initial dimensions are synthetic examples, not measurements of a monument. The analysis uses positive multiples of the selected step and does not establish historical attribution.")}</p>
      <div className="architecture-inputs">
        <label htmlFor="architecture-dimensions">{t("Διαστάσεις (μία ανά γραμμή, έως 100)","Dimensions (one per line, up to 100)")}
          <textarea id="architecture-dimensions" rows={5} value={dimensions} onChange={event=>setDimensions(event.target.value)} />
        </label>
        <label htmlFor="architecture-labels">{t("Ονομασίες μετρήσεων (προαιρετικές, αντίστοιχες γραμμές)","Measurement labels (optional, corresponding lines)")}
          <textarea id="architecture-labels" rows={5} value={labels} onChange={event=>setLabels(event.target.value)} />
        </label>
      </div>
      <div className="comparison-controls">
        <label htmlFor="architecture-unit">{t("Μονάδα εισόδου","Input unit")}
          <select id="architecture-unit" value={inputUnit} onChange={event=>setInputUnit(event.target.value)}><option value="m">m</option><option value="cm">cm</option><option value="mm">mm</option></select>
        </label>
        <label htmlFor="architecture-step">{t("Βήμα ανασύνθεσης","Reconstruction step")}
          <select id="architecture-step" value={subdivisions} onChange={event=>setSubdivisions(Number(event.target.value))}><option value={1}>{t("Ακέραιοι πόδες","Whole feet")}</option><option value={2}>{t("1/2 ποδός","1/2 foot")}</option><option value={4}>{t("1/4 ποδός","1/4 foot")}</option><option value={8}>{t("1/8 ποδός","1/8 foot")}</option><option value={16}>{t("1/16 ποδός","1/16 foot")}</option></select>
        </label>
        <label htmlFor="architecture-tolerance">{t("Ανοχή (cm)","Tolerance (cm)")}
          <input id="architecture-tolerance" inputMode="decimal" value={tolerance} onChange={event=>setTolerance(event.target.value)} />
        </label>
      </div>
      <div className="comparison-controls">
        <label className="architecture-check"><span><input type="checkbox" checked={customEnabled} onChange={event=>setCustomEnabled(event.target.checked)} /> {t("Προσθήκη υποθετικού προτύπου","Add a hypothetical standard")}</span></label>
        {customEnabled && <label htmlFor="architecture-custom">{t("Μήκος υποθετικού ποδός (m)","Hypothetical foot length (m)")}<input id="architecture-custom" inputMode="decimal" value={custom} onChange={event=>setCustom(event.target.value)} /></label>}
        <button type="button" onClick={()=>{setDimensions("29,6\n14,8\n2,96");setLabels("");setInputUnit("m");setSubdivisions(1);setTolerance("1");setCustom("");setCustomEnabled(false);}}>{t("Επαναφορά παραδείγματος","Reset example")}</button>
      </div>
      {invalid ? <p id="architecture-error" role="status">{t("Ελέγξτε τις θετικές διαστάσεις, την ανοχή και το προσαρμοσμένο πρότυπο. Επιτρέπονται έως 100 έγκυρες μετρήσεις εντός των αριθμητικών ορίων.","Check positive dimensions, tolerance and the custom standard. Up to 100 valid measurements are supported.")}</p> :
        <div className="architecture-results">
          {analyses.map(({id,label,foot,analysis})=>analysis && <article key={id} className="architecture-standard" data-standard={id}>
            <h3>{label} · {f(foot)} m</h3>
            <p className="architecture-summary"><strong>{analysis.compatibleCount}/{values.length}</strong> {t("εντός ανοχής · RMS απόκλιση","within tolerance · RMS deviation")} {f(analysis.rmsM*100)} cm · {t("μέγιστη","maximum")} {f(analysis.maxAbsoluteM*100)} cm</p>
            <div className="architecture-table-wrap" tabIndex={0} role="region" aria-label={`${t("Αποτελέσματα","Results")}: ${label}`}>
              <table className="architecture-table"><thead><tr><th>{t("Μέτρηση","Measurement")}</th><th>m</th><th>{t("Πόδες","Feet")}</th><th>{t("Πλησιέστερο πολλαπλάσιο","Nearest multiple")}</th><th>{t("Ανασύνθεση (m)","Reconstruction (m)")}</th><th>{t("Διαφορά (cm)","Residual (cm)")}</th><th>{t("Απόκλιση (%)","Deviation (%)")}</th><th>{t("Εντός ανοχής","Within tolerance")}</th></tr></thead>
              <tbody>{analysis.dimensions.map((row,index)=><tr key={index}><th scope="row">{names[index]?.trim() || `${t("Μέτρηση","Measurement")} ${index+1}`}</th><td>{f(values[index])}</td><td>{f(row.units)}</td><td>{f(row.nearest)}</td><td>{f(row.reconstructedM)}</td><td>{f(row.signedM*100)}</td><td>{f(row.relativePercent)}</td><td>{row.compatible?t("Ναι","Yes"):t("Όχι","No")}</td></tr>)}</tbody></table>
            </div>
          </article>)}
        </div>}
      <ExportButtons kind="architecture" columns={["standard_id","standard","foot_m","measurement_index","measurement","measured_m","subdivisions","tolerance_cm","units","nearest","reconstructed_m","signed_m","absolute_m","relative_percent","compatible","rms_m","max_absolute_m","compatible_count","reference"]} rows={exportRows} payload={{input_unit:inputUnit,subdivisions,tolerance_cm:toleranceCm,rows:exportRows,method:"Nearest positive multiple; equally weighted RMS; numerical compatibility is not historical attribution."}} disabled={invalid}/>
      <details className="unit-evidence"><summary>{t("Μεθοδολογία και περιορισμοί","Methodology and limitations")}</summary>
        <p>{t("Διαφορά = μετρημένη − ανασυντεθειμένη διάσταση. Η σχετική απόκλιση διαιρεί την απόλυτη διαφορά με τη μετρημένη διάσταση. Η RMS είναι η τετραγωνική μέση ρίζα των διαφορών και χρησιμοποιεί ίσο βάρος για όλες τις μετρήσεις.","Residual = measured minus reconstructed dimension. Relative deviation divides the absolute residual by the measured dimension. RMS is the root mean square of equally weighted residuals.")}</p>
        <p>{t("Η ανοχή είναι επιλογή του ερευνητή, όχι στατιστικό διάστημα εμπιστοσύνης. Μικρότερο κλασματικό βήμα αυξάνει τις διαθέσιμες λύσεις. Ίσοι συντελεστές παράγουν ίσα αποτελέσματα και δεν διακρίνουν ιστορικά συστήματα. Δεν πραγματοποιείται αυτόματη αναγνώριση προτύπου.","Tolerance is a researcher-selected threshold, not a confidence interval. Finer subdivisions increase the number of possible fits. Equal coefficients give equal results and cannot distinguish historical systems. No automatic attribution is performed.")}</p>
        <p>{t("Για το μακρό πρότυπο, βλ.","For the long standard, see")} <a href={SOURCES.wilsonJones} target="_blank" rel="noreferrer">Wilson Jones (2000), {t("σ.","pp.")} 73–93</a>. {t("Οι τιμές των υπόλοιπων προτύπων προέρχονται από τον υπάρχοντα κατάλογο του ΜΕΤΡΟΝ.","Other values are drawn from the existing METRON catalogue.")}</p>
      </details>
    </section>
  );
}

function groupedOptions(units: Unit[]) {
  return {
    modern: units.filter((unit) => unit.kind === "modern"),
    historical: units.filter((unit) => unit.kind === "historical"),
  };
}

function UnitSelect({
  id,
  label,
  value,
  units,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  units: Unit[];
  onChange: (next: string) => void;
}) {
  const {locale,t}=useLanguage();
  const groups = groupedOptions(units);

  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        <optgroup label={t("Σύγχρονες μονάδες","Modern units")}>
          {groups.modern.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {displayUnit(unit,locale)} ({unit.symbol})
            </option>
          ))}
        </optgroup>
        <optgroup label={t("Ιστορικές μονάδες","Historical units")}>
          {groups.historical.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {displayUnit(unit,locale)} · {displaySystem(unit.system,locale)}
            </option>
          ))}
        </optgroup>
      </select>
    </label>
  );
}

export default function Home() {
  const [locale,setLocale]=useState<Locale>("el");
  useEffect(()=>{try{if(localStorage.getItem("metron-language")==="en")setLocale("en");}catch{}},[]);
  useEffect(()=>{document.documentElement.lang=locale;},[locale]);
  function changeLanguage(next:Locale){setLocale(next);try{localStorage.setItem("metron-language",next);}catch{}}
  return <LocaleContext.Provider value={locale}><HomeContent changeLanguage={changeLanguage}/></LocaleContext.Provider>;
}
function HomeContent({changeLanguage}:{changeLanguage:(locale:Locale)=>void}) {
  const {locale,t}=useLanguage();
  const f=(value:number)=>formatValue(value,locale);
  const [categoryId, setCategoryId] = useState(categories[0].id);
  const [rawValue, setRawValue] = useState("1");
  const [fromId, setFromId] = useState(categories[0].defaults[0]);
  const [toId, setToId] = useState(categories[0].defaults[1]);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogKind, setCatalogKind] = useState<"all" | UnitKind>("all");
  const [copyStatus, setCopyStatus] = useState("");

  const category = categories.find((item) => item.id === categoryId) ?? categories[0];
  const fromUnit = category.units.find((unit) => unit.id === fromId) ?? category.units[0];
  const toUnit = category.units.find((unit) => unit.id === toId) ?? category.units[1];
  const inputValue = parseLocalizedNumber(rawValue);
  const convertedValue = convertQuantity(inputValue, fromUnit.toBase, toUnit.toBase);
  const outsideRange = inputValue !== null && convertedValue === null;
  const isApproximate =
    fromId !== toId && (fromUnit.kind === "historical" || toUnit.kind === "historical");

  const conversionRows=[{category:category.id,input:inputValue,output:convertedValue,approximate:isApproximate,from_id:fromUnit.id,to_id:toUnit.id,from_factor:fromUnit.toBase,to_factor:toUnit.toBase,from:unitExport(fromUnit,category),to:unitExport(toUnit,category)}];
  const catalogRows=useMemo(()=>categories.flatMap(cat=>cat.units.map(unit=>unitExport(unit,cat))),[]);
  const filteredUnits = useMemo(() => {
    const query = normalizeSearch(catalogQuery.trim());
    return category.units.filter((unit) =>
      (catalogKind === "all" || unit.kind === catalogKind) &&
      (!query || normalizeSearch([unit.name, englishUnits[unit.id], unit.symbol, unit.system, englishSystems[unit.system], unit.note, unit.relation ?? ""].join(" ")).includes(query)),
    );
  }, [catalogQuery, catalogKind, category]);

  function changeCategory(nextId: string) {
    const nextCategory = categories.find((item) => item.id === nextId);
    if (!nextCategory) return;
    setCategoryId(nextId);
    setFromId(nextCategory.defaults[0]);
    setToId(nextCategory.defaults[1]);
    setCatalogQuery("");
    setCatalogKind("all");
    setCopyStatus("");
  }

  function resetConverter() {
    setRawValue("1");
    setFromId(category.defaults[0]);
    setToId(category.defaults[1]);
    setCopyStatus("");
  }

  function focusConverter() {
    document.getElementById("converter-title")?.focus({ preventScroll: true });
    document.getElementById("converter")?.scrollIntoView({ block: "start" });
  }

  function chooseCatalogUnit(unitId: string, side: "from" | "to") {
    if (side === "from") setFromId(unitId);
    else setToId(unitId);
    setCopyStatus("");
    focusConverter();
  }

  async function copyResult() {
    if (convertedValue === null || inputValue === null) return;
    const result = `${f(inputValue)} ${fromUnit.symbol} ${isApproximate ? "≈" : "="} ${f(convertedValue)} ${toUnit.symbol}`;
    try {
      await navigator.clipboard.writeText(result);
      setCopyStatus(t("Αντιγράφηκε.","Copied."));
    } catch {
      setCopyStatus(t("Η αντιγραφή δεν είναι διαθέσιμη. Επιλέξτε το αποτέλεσμα και αντιγράψτε το χειροκίνητα.","Copy unavailable. Select and copy the result manually."));
    }
  }

  function swapUnits() {
    setFromId(toId);
    setToId(fromId);
    setCopyStatus("");
  }

  function applyExample(example: Example) {
    setRawValue(example.value);
    setFromId(example.from);
    setToId(example.to);
    setCopyStatus("");
    focusConverter();
  }

  return (
    <main>
      <a className="skip-link" href="#converter-title">{t("Μετάβαση στον μετατροπέα","Skip to converter")}</a>
      <header className="site-header">
        <a className="wordmark" href="#top" aria-label={t("Μέτρον — αρχική","Metron — home")}>
          <span>ΜΕΤΡΟΝ</span>
          <small>{t("Ιστορικές μονάδες","Historical units")}</small>
        </a>
        <nav aria-label={t("Κύρια πλοήγηση","Main navigation")}>
          <a href="#converter">{t("Μετατροπέας","Converter")}</a>
          <a href="#catalog">{t("Κατάλογος","Catalogue")}</a>
          <a href="#comparison">{t("Συγκρίσεις","Comparisons")}</a>
          <a href="#architecture">{t("Αρχιτεκτονική","Architecture")}</a>
          <a href="#method">{t("Μεθοδολογία","Methodology")}</a>
        </nav>
        <div className="language-switch" role="group" aria-label={t("Γλώσσα","Language")}><button type="button" lang="el" aria-pressed={locale==="el"} onClick={()=>changeLanguage("el")}>EL</button><button type="button" lang="en" aria-pressed={locale==="en"} onClick={()=>changeLanguage("en")}>EN</button></div>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span>01</span> {t("Από την αρχαιότητα στο SI","From antiquity to SI")}</p>
          <h1>{t("Από τον δάκτυλο","From the finger")}<br />{t("στο χιλιόμετρο.","to the kilometre.")}</h1>
          <p className="hero-intro">
            {t("Μετατροπέας που αναδεικνύει τις ιστορικές αναλογίες και δηλώνει ρητά την αβεβαιότητα των τιμών.","A converter that makes historical ratios visible and uncertainty explicit.")}
          </p>
          <div className="hero-actions">
            <a className="primary-action" href="#converter">{t("Ξεκίνα μετατροπή","Start converting")}</a>
            <a className="text-action" href="#method">{t("Πώς διαβάζονται οι τιμές","How to read the values")}</a>
          </div>
        </div>
        <div className="hero-object" aria-hidden="true">
          <div className="measure-arc">
            <span className="arc-value">600</span>
            <span className="arc-label">{t("πόδες","feet")}</span>
          </div>
          <div className="measure-ruler">
            {Array.from({ length: 13 }).map((_, index) => <i key={index} />)}
          </div>
          <p><strong>{t("1 στάδιον","1 stadion")}</strong><span>≈ 177,6 m</span></p>
        </div>
      </section>

      {locale==="en" && <p className="language-notice" lang="en">English interface, catalogue commentary and comparative metrology. Original historical terminology and bibliographic titles are retained.</p>}
      <section className="converter-section" id="converter" aria-labelledby="converter-title">
        <div className="section-heading">
          <p className="eyebrow"><span>02</span> {t("Μετατροπέας","Converter")}</p>
          <div>
            <h2 id="converter-title" tabIndex={-1}>{t("Διάλεξε μέγεθος.","Choose a quantity.")}</h2>
            <p>{t("Οι σύγχρονες μονάδες είναι ακριβείς· οι αρχαίες επισημαίνονται ως εκτιμήσεις.","Modern units have defined relationships; historical values are estimates.")}</p>
          </div>
        </div>

        <div className="category-tabs" role="group" aria-label={t("Κατηγορία μεγέθους","Quantity category")}>
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={category.id === item.id}
              className={category.id === item.id ? "active" : ""}
              onClick={() => changeCategory(item.id)}
            >
              <span>{locale==="en"?englishCategories[item.id].short:item.short}</span>
              {locale==="en"?englishCategories[item.id].name:item.name}
            </button>
          ))}
        </div>

        <div className="converter-grid">
          <div className="converter-form">
            <div className="category-context">
              <p>{locale==="en"?englishCategories[category.id].description:category.description}</p>
              <span>{t("Βάση:","Base:")} {locale==="en"?englishCategories[category.id].baseName:category.baseName} ({category.baseSymbol})</span>
            </div>

            <label className="field value-field" htmlFor="quantity-value">
              <span>{t("Ποσότητα","Quantity")}</span>
              <input
                id="quantity-value"
                inputMode="decimal"
                autoComplete="off"
                value={rawValue}
                onChange={(event) => { setRawValue(event.target.value); setCopyStatus(""); }}
                aria-invalid={inputValue === null || outsideRange}
                aria-describedby={inputValue === null || outsideRange ? "quantity-help value-error" : "quantity-help"}
              />
              <small id="quantity-help">{t("Π.χ. 1.234,56 · 1,234.56 · 1,25e-8. Το κόμμα μόνο του δηλώνει δεκαδικά ψηφία.","E.g. 1.234,56 · 1,234.56 · 1,25e-8. A single comma is decimal; Greek-style groups of three digits separated by dots are thousands (e.g. 1.234 = 1234). Use 1,234 for a decimal 1.234.")}</small>
              {(inputValue === null || outsideRange) && (
                <small id="value-error" className="field-error">{outsideRange ? t("Το αποτέλεσμα υπερβαίνει τα αριθμητικά όρια της εφαρμογής.","The result exceeds numerical limits.") : t("Γράψε έναν έγκυρο αριθμό.","Enter a valid number.")}</small>
              )}
            </label>

            <div className="unit-row">
              <UnitSelect id="from-unit" label={t("Από","From")} value={fromId} units={category.units} onChange={(id) => { setFromId(id); setCopyStatus(""); }} />
              <button className="swap-button" type="button" onClick={swapUnits} aria-label={t("Αντιμετάθεση μονάδων","Swap units")}>
                <span aria-hidden="true">⇄</span>
              </button>
              <UnitSelect id="to-unit" label={t("Προς","To")} value={toId} units={category.units} onChange={(id) => { setToId(id); setCopyStatus(""); }} />
            </div>

            <div className="converter-actions">
              <button type="button" onClick={resetConverter}>{t("Επαναφορά μετατροπέα","Reset converter")}</button>
              <a href="#catalog">{t("Εύρεση μονάδας στον κατάλογο","Find a unit in the catalogue")}</a>
            </div>
            <div className="quick-examples" aria-label={t("Γρήγορα παραδείγματα","Quick examples")}>
              <span>{t("Δοκίμασε","Try")}</span>
              {category.examples.map((example,index) => (
                <button key={example.label} type="button" onClick={() => applyExample(example)}>{locale==="en"?englishCategories[category.id].examples[index]:example.label}</button>
              ))}
            </div>
          </div>

          <aside className="result-card" aria-label={t("Αποτέλεσμα μετατροπής","Conversion result")}>
            <div className="result-topline">
              <span>{t("Αποτέλεσμα","Result")}</span>
              <span className={isApproximate ? "status approximate" : "status exact"}>
                {isApproximate ? t("Εκτίμηση","Estimate") : t("Ακριβής σχέση","Defined relationship")}
              </span>
            </div>
            <div className="result-value" aria-live="polite" aria-atomic="true">
              <span>{isApproximate ? "≈" : "="}</span>
              <strong>{convertedValue === null ? "—" : f(convertedValue)}</strong>
              <em>{toUnit.symbol}</em>
            </div>
            <p className="conversion-line">
              1 {fromUnit.symbol} {isApproximate ? "≈" : "="} {f(fromUnit.toBase / toUnit.toBase)} {toUnit.symbol}
            </p>
            <div className="result-actions">
              <button type="button" disabled={convertedValue === null} onClick={copyResult}>{t("Αντιγραφή αποτελέσματος","Copy result")}</button>
              <span role="status">{copyStatus}</span>
            </div>
            <ExportButtons kind="conversion" columns={["category","input","output","approximate","from_id","to_id","from_factor","to_factor","from","to"]} rows={conversionRows} payload={conversionRows[0]} disabled={convertedValue===null}/>
            <div className="selected-unit-note">
              <span>{displaySystem(fromUnit.system,locale)}</span>
              <h3>{displayUnit(fromUnit,locale)}</h3>
              {fromUnit.relation && <p className="unit-relation" lang={locale}>{scholarlyText(fromUnit.relation,locale)}</p>}
              <p lang={locale}>{scholarlyText(fromUnit.note,locale)}</p>
            </div>
            {fromId !== toId && (
              <div className="selected-unit-note">
                <span>{t("Μονάδα προορισμού","Target unit")} · {displaySystem(toUnit.system,locale)}</span>
                <h3>{displayUnit(toUnit,locale)}</h3>
                {toUnit.relation && <p className="unit-relation" lang={locale}>{scholarlyText(toUnit.relation,locale)}</p>}
                <p lang={locale}>{scholarlyText(toUnit.note,locale)}</p>
              </div>
            )}
            <p className="conversion-line">{t("Το εμφανιζόμενο αποτέλεσμα στρογγυλοποιείται σε έως 9 σημαντικά ψηφία.","Displayed numbers are rounded to up to 9 significant figures.")}</p>
            {isApproximate && (
              <p className="uncertainty-note">
                {t("Το «≈» είναι ουσιώδες: η αρχαία μονάδα μεταβάλλεται ανά πρότυπο, τόπο, εποχή και σωζόμενο αντικείμενο.","The ≈ sign matters: historical units vary by standard, place, period and surviving artefact.")}
              </p>
            )}
          </aside>
        </div>
      </section>

      <section className="catalog-section" id="catalog" aria-labelledby="catalog-title">
        <div className="section-heading compact">
          <p className="eyebrow"><span>03</span> {t("Κατάλογος","Catalogue")}</p>
          <div>
            <h2 id="catalog-title">{locale==="en"?englishCategories[category.id].catalogTitle:category.catalogTitle}</h2>
            <p>{category.units.length} {t("σύγχρονες και ιστορικές εγγραφές, σε ένα συγκρίσιμο σύστημα.","modern and historical entries on a common scale.")}</p>
          </div>
        </div>
        <label className="catalog-search" htmlFor="catalog-query">
          <span>{t("Αναζήτηση μονάδας","Search for a unit")}</span>
          <input
            id="catalog-query"
            type="search"
            value={catalogQuery}
            onChange={(event) => setCatalogQuery(event.target.value)}
            placeholder={t("π.χ. στάδιον, SI, ρωμαϊκό…","e.g. stadion, SI, Roman…")}
          />
        </label>
        <div className="catalog-tools">
          <label htmlFor="catalog-kind">{t("Τύπος μονάδας","Unit type")} <select id="catalog-kind" value={catalogKind} onChange={(event) => setCatalogKind(event.target.value as "all" | UnitKind)}><option value="all">{t("Όλες","All")}</option><option value="historical">{t("Ιστορικές","Historical")}</option><option value="modern">{t("Σύγχρονες","Modern")}</option></select></label>
          <button type="button" onClick={() => { setCatalogQuery(""); setCatalogKind("all"); }}>{t("Καθαρισμός φίλτρων","Clear filters")}</button>
          <p role="status">{filteredUnits.length} {t("από","of")} {category.units.length} {t("μονάδες","units")}</p>
        </div>
        <p className="export-description">{t("Εξαγωγή πλήρους καταλόγου (95 μονάδες, ανεξάρτητα από τα φίλτρα).","Export the complete catalogue (95 units, irrespective of filters).")}</p>
        <ExportButtons kind="catalog" columns={unitColumns} rows={catalogRows} payload={{scope:"all catalog units",units:catalogRows}}/>
        <div className="unit-catalog">
          {filteredUnits.map((unit, index) => (
            <article className="unit-card" key={unit.id}>
              <div className="unit-index">{String(index + 1).padStart(2, "0")}</div>
              <div className="unit-card-main">
                <div className="unit-card-heading">
                  <div>
                    <span>{displaySystem(unit.system,locale)}</span>
                    <h3>{displayUnit(unit,locale)}</h3>
                  </div>
                  <strong>{unit.symbol}</strong>
                </div>
                <p lang={locale}>{scholarlyText(unit.note,locale)}</p>
                <div className="unit-equivalent">
                  <span>{unit.kind === "historical" ? "≈" : "="}</span>
                  <strong>{(locale==="en"?new Intl.NumberFormat("en-GB",{maximumSignificantDigits:unit.kind==="historical"?4:15}):unit.kind === "historical" ? historicalFormatter : catalogFormatter).format(unit.toBase)}</strong>
                  <em>{category.baseSymbol}</em>
                </div>
                <UnitEvidence unit={unit} baseSymbol={category.baseSymbol} />
                <div className="catalog-unit-actions">
                  <button type="button" aria-label={locale==="en"?`Use ${displayUnit(unit,locale)} as source unit`:`Χρήση ${unit.name} ως μονάδας προέλευσης`} onClick={() => chooseCatalogUnit(unit.id, "from")}>{t("Χρήση «Από»","Use as From")}</button>
                  <button type="button" aria-label={locale==="en"?`Use ${displayUnit(unit,locale)} as target unit`:`Χρήση ${unit.name} ως μονάδας προορισμού`} onClick={() => chooseCatalogUnit(unit.id, "to")}>{t("Χρήση «Προς»","Use as To")}</button>
                </div>
              </div>
            </article>
          ))}
          {filteredUnits.length === 0 && <p className="empty-state">{t("Δεν βρέθηκε μονάδα με αυτόν τον όρο.","No matching units.")}</p>}
        </div>
      </section>

      <HistoricalComparison />
      <ArchitectureLab />

      <section className="method-section" id="method" aria-labelledby="method-title">
        <div className="method-intro">
          <p className="eyebrow"><span>06</span> {t("Μεθοδολογία","Methodology")}</p>
          <h2 id="method-title">{t("Η ακρίβεια αρχίζει από την αμφιβολία.","Precision begins with doubt.")}</h2>
          <p>{t("Το αρχείο του project διατηρεί πολύτιμες αναλογίες ελληνικών και ρωμαϊκών μονάδων από τους πίνακες του Arbuthnot, όπως μεταφέρθηκαν στην Encyclopédie. Οι απόλυτες τιμές SI εδώ αγκυρώνονται σε νεότερη αρχαιολογική και μετρολογική βιβλιογραφία.","The project preserves ratios of Greek and Roman measures from Arbuthnot’s tables as transmitted in the Encyclopédie. Absolute SI values use modern archaeological and metrological reference values.")}</p>
        </div>
        <div className="method-grid">
          <article>
            <span className="method-number">I</span>
            <h3>{t("Αναλογία","Ratio")}</h3>
            <p>{t("Κρατάμε πρώτα την εσωτερική αλυσίδα: 1 τάλαντον = 60 μναῖ = 6.000 δραχμές.","Start with internal ratios: 1 talent = 60 minae = 6,000 drachmas.")}</p>
          </article>
          <article>
            <span className="method-number">II</span>
            <h3>{t("Τιμή αναφοράς","Reference value")}</h3>
            <p>{t("Εφαρμόζουμε μία δηλωμένη συμβατική τιμή, όπως δραχμή ≈ 4,36 g ή κοτύλη ≈ 0,273 L.","Apply a stated conventional reference value, e.g. drachma ≈ 4.36 g or kotyle ≈ 0.273 L.")}</p>
          </article>
          <article>
            <span className="method-number">III</span>
            <h3>{t("Επισήμανση","Qualification")}</h3>
            <p>{t("Κάθε ιστορική αναγωγή παίρνει «≈». Διαφορετικά πρότυπα παραμένουν ξεχωριστές μονάδες.","Historical estimates are marked ≈. Distinct standards remain separate units.")}</p>
          </article>
        </div>
        <div className="source-panel">
          <div>
            <span className="source-kicker">{t("Πηγές αναφοράς","References")}</span>
            <h3>{t("Από το εύρημα στον αριθμό.","From evidence to number.")}</h3>
            <p>{t("Οι σύνδεσμοι ανοίγουν τις βασικές επιστημονικές και θεσμικές πηγές που χρησιμοποιήθηκαν.","Links to key scholarly and institutional references.")}</p>
          </div>
          <ul>
            <li><a href={SOURCES.agora} target="_blank" rel="noreferrer">Athenian Agora X <span>↗</span></a></li>
            <li><a href={SOURCES.wilsonJones} target="_blank" rel="noreferrer">Wilson Jones (2000) — ανάγλυφο της Σαλαμίνας <span>↗</span></a></li>
            <li><a href={SOURCES.stelai} target="_blank" rel="noreferrer">The Attic Stelai <span>↗</span></a></li>
            <li><a href={SOURCES.treccani} target="_blank" rel="noreferrer">Treccani — συστήματα μέτρησης <span>↗</span></a></li>
            <li><a href={SOURCES.dyas} target="_blank" rel="noreferrer">Ακαδημία Αθηνών — ΔΥΑΣ <span>↗</span></a></li>
            <li><a href={SOURCES.bipm} target="_blank" rel="noreferrer">BIPM — SI Brochure <span>↗</span></a></li>
            <li><a href={SOURCES.nist} target="_blank" rel="noreferrer">NIST — συντελεστές μετατροπής <span>↗</span></a></li>
          </ul>
        </div>
        <div className="source-caveat">
          <strong>{t("Σημείωση πηγής.","Source note.")}</strong>
          <p>{t("Ο πίνακας ξηρών του αρχείου του project δίνει 1 μέδιμνο = 144 κοτύλες, ενώ η συνεκτική νεότερη αττική ανακατασκευή χρησιμοποιεί 192. Ο μετατροπέας υιοθετεί τη δεύτερη και διατηρεί τη διαφορά ορατή.","The project’s historical dry-measure table gives 1 medimnos = 144 kotylai, whereas the modern Attic reconstruction uses 192. The converter adopts the latter while keeping the discrepancy visible.")}</p>
        </div>
      </section>

      <details className="app-citation"><summary>{t("Σχετικά με την εφαρμογή · Παραπομπή","About · Citation")}</summary>
        <p>{t("Ιωάννης Κ. Τζωρτζακάκης · Έκδοση 3.0.0","Ioannis K. Tzortzakakis · Version 3.0.0")}</p>
        <p>{t("Μετατροπή μονάδων και σύγκριση των ιστορικών ανασυνθέσεων με τις ακριβείς σύγχρονες ισοδυναμίες.","Convert units and compare historical reconstructions with defined modern equivalents.")}</p>
        <p>{t("Τζωρτζακάκης, Ι. Κ. (2026).","Tzortzakakis, I. K. (2026).")} <cite>ΜΕΤΡΟΝ — Historical Units</cite> {t("(έκδοση 3.0.0) [Λογισμικό].","(Version 3.0.0) [Software].")}</p>
        <p><a href="https://github.com/itzortzak/metron-historical-units/releases">{t("Αρχείο εκδόσεων","Release archive")}</a> · <a href="https://doi.org/10.5281/zenodo.24794123">{t("DOI προηγούμενης έκδοσης (v2)","Previous release DOI (v2)") }</a> · <a href="https://github.com/itzortzak/metron-historical-units/blob/main/README.md">{t("Βιβλιογραφία του μετατροπέα.","Converter bibliography.")}</a></p>
      </details>

      <footer>
        <a className="wordmark footer-wordmark" href="#top"><span>ΜΕΤΡΟΝ</span><small>{t("Ιστορικές μονάδες","Historical units")}</small></a>
        <p>{t("Ερευνητικό βοήθημα · οι ιστορικές τιμές δεν είναι πρότυπα πιστοποίησης.","Research aid · historical values are not certification standards.")}</p>
        <a href="#top">{t("Επιστροφή επάνω ↑","Back to top ↑")}</a>
      </footer>
    </main>
  );
}
