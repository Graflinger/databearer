# Windkraftausschreibungen 2026 – Jahresbilanz (technische Dokumentation)

Datenpaket und Artikel `/posts/2026/windkraftausschreibungen-2026-bilanz/` beruhen
ausschließlich auf der offiziellen Gesamtstatistik `Statistik_Onshore.xlsx` der
Bundesnetzagentur. Werte aus Bekanntgaben oder Zuschlagslisten werden nicht von
Hand übernommen.

## Quelle und Lizenz

Einzige Quelle ist die Gesamtstatistik der Bundesnetzagentur für das Verfahren
**EEG Wind** (Windenergieanlagen an Land):

- `Statistik_Onshore.xlsx`, verlinkt auf
  `https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Ausschreibungen/Wind_Onshore/BeendeteAusschreibungen/start.html`
- Tabellenblätter `Übersicht` (Runden) und `Übersicht_Bundesland` (Zuschläge je Land)
- Lizenz laut Impressum der Bundesnetzagentur (Punkt 4):
  [Datenlizenz Deutschland – Namensnennung – Version 2.0](https://www.govdata.de/dl-de/by-2-0)

Verwendete Fassung: `v=19`, abgerufen am 10. Dezember 2026, SHA-256
`48433ecf47d357c6b51b4a72214162996a9803528320ec4bf7e80a00dde75651`, mit 43
Gebotsterminen bis einschließlich 1. November 2026 (`v=18` vom 2. Dezember 2026
endete noch mit dem 1. August 2026).

## Exporter

`pipeline/src/data_pipelines/export_data/2026/windenergy_germany/export_2026_bilanz.py`
liest nur `Statistik_Onshore.xlsx` und bricht ab, solange `2026-11-01` in
`Übersicht` oder `Übersicht_Bundesland` fehlt. Er prüft unter anderem 43 Runden
(`2017-05-01` bis `2026-11-01`), die exakte Abstimmung der Jahressummen mit den
Runden und die Summe der 16 Bundesländer mit den Jahressummen 2025 und 2026.

Ausgabe (Datenpaket `frontend/src/data_ingestion/data/2026/windkraftausschreibungen-2026-bilanz/`):
`windkraft_2026_runden.csv`, `windkraft_2026_jahre.csv`,
`windkraft_2026_bundeslaender.csv`, `windkraft_2026_regionen_chart.csv` und das
Manifest `windkraftausschreibungen_2026_bilanz_metadata.json`. Die Ausnahmen in
`frontend/src/data_ingestion/.gitignore` und der Build-Validator
`frontend/src/data_ingestion/utils/windkraftausschreibungen2026BilanzValidation.js`
sind bereits vorhanden.

## Reproduktion und Prüfungen

```bash
cd pipeline
PYTHONPATH=. python src/data_pipelines/export_data/2026/windenergy_germany/export_2026_bilanz.py \
  --statistik-xlsx /pfad/zu/Statistik_Onshore.xlsx --retrieved-on 2026-12-10 \
  --output-dir ../frontend/src/data_ingestion/data/2026/windkraftausschreibungen-2026-bilanz
PYTHONPATH=. python -m unittest discover -s tests -p 'test_windkraftausschreibungen_2026_bilanz.py' -v

cd ../frontend
npm test -- --runInBand && npm run lint && npm run build && npm run test:seo-output
```

## Methodische Hinweise

- Der Jahresdurchschnitt des Zuschlagswerts ist mit der Zuschlagsmenge je Runde gewichtet.
- Nicht bezuschlagte Projekte können erneut bieten; die Jahressumme der Gebote
  zählt Nachfrage über vier Termine, nicht eindeutige Projekte.
- Die niedrigen Werte von August und November 2017 entstanden unter Sonderregeln
  für Bürgerenergiegesellschaften ohne BImSchG-Genehmigung.
