# Windkraftausschreibungen 2026 – Jahresbilanz (technische Dokumentation)

Status: **wartet auf die offizielle Statistik.** Der Artikel
`/posts/2026/windkraftausschreibungen-2026-bilanz/` erscheint erst, wenn die
Bundesnetzagentur `Statistik_Onshore.xlsx` um den Gebotstermin 1. November 2026
ergänzt hat. Werte aus Bekanntgaben, Pressemitteilungen oder Zuschlagslisten
werden nicht von Hand übernommen.

## Quelle und Lizenz

Einzige Quelle ist die Gesamtstatistik der Bundesnetzagentur für das Verfahren
**EEG Wind** (Windenergieanlagen an Land):

- `Statistik_Onshore.xlsx`, verlinkt auf
  `https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Ausschreibungen/Wind_Onshore/BeendeteAusschreibungen/start.html`
- Tabellenblätter `Übersicht` (Runden) und `Übersicht_Bundesland` (Zuschläge je Land)
- Lizenz laut Impressum der Bundesnetzagentur (Punkt 4):
  [Datenlizenz Deutschland – Namensnennung – Version 2.0](https://www.govdata.de/dl-de/by-2-0)

Stand 2. Dezember 2026: Die Datei (`v=18`, SHA-256
`3ab578704e6a5676eb5a693ad4d82a5a709755897893373c2248fbed108085e3`) endet mit dem
Gebotstermin 1. August 2026. Die Ergebnisse vom 1. November 2026 sind seit dem
1. Dezember 2026 nur auf der Terminseite, in der Pressemitteilung und in der
Zuschlagsliste veröffentlicht.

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

## Sobald die Statistik aktualisiert ist

1. `Statistik_Onshore.xlsx` herunterladen und prüfen, dass `2026-11-01` enthalten ist.
2. Export ausführen:

   ```bash
   cd pipeline
   PYTHONPATH=. python src/data_pipelines/export_data/2026/windenergy_germany/export_2026_bilanz.py \
     --statistik-xlsx /pfad/zu/Statistik_Onshore.xlsx --retrieved-on YYYY-MM-DD \
     --output-dir ../frontend/src/data_ingestion/data/2026/windkraftausschreibungen-2026-bilanz
   ```

3. Den vorbereiteten Entwurf aus Commit `2e6c89f` wiederherstellen:

   ```bash
   git checkout 2e6c89f -- \
     frontend/src/posts/2026/windkraftausschreibungen-2026-bilanz.md \
     frontend/src/data_ingestion/charts/windkraftausschreibungen_2026_bilanz.js \
     frontend/tests/windkraftausschreibungen-2026-bilanz-post.test.js \
     pipeline/tests/test_windkraftausschreibungen_2026_bilanz.py
   ```

   Danach anpassen: Pipeline-Test (keine Novemberkonstante mehr), CI-Schritt im
   Job `pipeline`, Datenstand und Quellenabschnitt im Artikel (nur noch die
   Statistik), Rückverweis im Artikel zur Februarrunde 2026. Alle Zahlen im Text
   und in den Tabellen gegen den neuen Export prüfen.
4. Charts erzeugen und prüfen: `npm run build:charts`, `npm test -- --runInBand`,
   `npm run lint`, `npm run build`, `npm run test:seo-output`.

## Methodische Hinweise für den Artikel

- Der Jahresdurchschnitt des Zuschlagswerts ist mit der Zuschlagsmenge je Runde gewichtet.
- Nicht bezuschlagte Projekte können erneut bieten; die Jahressumme der Gebote
  zählt Nachfrage über vier Termine, nicht eindeutige Projekte.
- Die niedrigen Werte von August und November 2017 entstanden unter Sonderregeln
  für Bürgerenergiegesellschaften ohne BImSchG-Genehmigung.
