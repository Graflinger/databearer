# Windkraftausschreibungen 2026 – Jahresbilanz (technische Dokumentation)

Diese Dokumentation beschreibt Datenherkunft, Aufbereitung, Kontrakte und
Reproduzierbarkeit für den Artikel `/posts/2026/windkraftausschreibungen-2026-bilanz/`.

## Quellen und Lizenz

Alle Daten stammen aus amtlichen Veröffentlichungen der Bundesnetzagentur für
das Ausschreibungsverfahren **EEG Wind** (Windenergieanlagen an Land), abgerufen
am **2. Dezember 2026**:

1. **Gesamtstatistik (`Statistik_Onshore.xlsx`, `v=18`)**
   - URL: `https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Ausschreibungen/_DL/Statistiken/Statistik_Onshore.xlsx?__blob=publicationFile&v=18`
   - Übersichtsseite: `https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Ausschreibungen/Wind_Onshore/BeendeteAusschreibungen/start.html`
   - Umfang: 42 Gebotstermine (`2017-05-01` bis `2026-08-01`), Tabellenblätter
     `Übersicht` und `Übersicht_Bundesland`.
   - SHA-256: `3ab578704e6a5676eb5a693ad4d82a5a709755897893373c2248fbed108085e3`
   - Lizenz (laut Impressum der Bundesnetzagentur, Punkt 4):
     [Datenlizenz Deutschland – Namensnennung – Version 2.0](https://www.govdata.de/dl-de/by-2-0).
2. **Gebotstermin 1. November 2026 (`ListeZuschlaegeNov2026.xlsx`, `v=2`, sowie Bekanntgabe und Pressemitteilung vom 1. Dezember 2026)**
   - Zuschlagsliste: `https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Ausschreibungen/_DL/Onshore/Zuschlagslisten/ListeZuschlaegeNov2026.xlsx?__blob=publicationFile&v=2`
   - Bekanntgabe: `https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Ausschreibungen/Wind_Onshore/GT01112026/start.html`
   - Pressemitteilung: `https://www.bundesnetzagentur.de/SharedDocs/Pressemitteilungen/DE/2026/20261201_Wind.html`
   - Umfang: 43. Gebotstermin (`2026-11-01`), 228 Zuschläge mit zusammen 2.518.149 kW.
   - SHA-256 (`ListeZuschlaegeNov2026.xlsx`): `5a3814a76a38da7e16a28689ce3ca3e024d0d0d5d0477df5a67bab7a46e1bbb1`
   - Lizenz der `.xlsx`-Daten: Datenlizenz Deutschland – Namensnennung – Version 2.0.

### Zusammenführung zum Stichtag 2. Dezember 2026

Am 2. Dezember 2026 – einen Tag nach der Veröffentlichung der Novemberrunde –
enthielt die kumulative Datei `Statistik_Onshore.xlsx` (`v=18`) noch die 42
Gebotstermine bis `2026-08-01`, während die Übersichtsseite
`BeendeteAusschreibungen/start.html`, die Terminseite `GT01112026/start.html`,
die Pressemitteilung und `ListeZuschlaegeNov2026.xlsx` bereits die vollständigen
amtlichen Ergebnisse für `2026-11-01` enthielten.

Der Exporter `pipeline/src/data_pipelines/export_data/2026/windenergy_germany/export_2026_bilanz.py`
führt beide Quellen deterministisch zusammen und prüft:

- exakte Übereinstimmung der 228 Einzelzuschläge aus `ListeZuschlaegeNov2026.xlsx`
  mit der amtlichen Gesamtsumme von `2.518.149 kW`,
- eindeutige Zuordnung jedes Zuschlags der Novemberrunde zu einem der 16
  Bundesländer (Abgleich mit der Pressemitteilung: Niedersachsen 585.821 kW /
  586 MW, NRW 480.509 kW / 481 MW, Schleswig-Holstein 445.802 kW / 446 MW),
- exakte Aufsummierung aller 16 Bundesländer auf die Jahressummen 2025
  (`14.445.230 kW`) und 2026 (`10.986.483 kW`),
- exakte Abstimmung der Jahrestabelle (2017–2026) mit den 43 Einzelrunden.

Falls eine spätere Fassung von `Statistik_Onshore.xlsx` den Gebotstermin
`2026-11-01` bereits selbst enthält, verwendet der Exporter diesen Datensatz
ohne Dubletten.

## Eingefrorenes Datenpaket

Pfad: `frontend/src/data_ingestion/data/2026/windkraftausschreibungen-2026-bilanz/`

- `windkraft_2026_runden.csv`: 43 Gebotstermine (`2017-05-01` bis `2026-11-01`),
  Mengen in MW (1 Dezimalstelle) und exaktem kW, Überzeichnungsfaktor,
  Höchstwert sowie mengengewichteter Ø-, Minimal- und Maximal-Zuschlagswert in
  ct/kWh.
- `windkraft_2026_jahre.csv`: 10 vollständige Kalenderjahre (`2017` bis `2026`),
  Jahressummen in GW und kW sowie mit der Zuschlagsmenge gewichteter
  Jahresdurchschnitt des Zuschlagswerts.
- `windkraft_2026_bundeslaender.csv`: alle 16 Bundesländer für 2025 und 2026 in
  kW, MW und Prozentanteilen.
- `windkraft_2026_regionen_chart.csv`: 7 kompakte Regionen (`NI`, `NW`, `BB`,
  `MV`, `SH`, `BW+BY`, `Übrige`) für das Balkendiagramm, die alle 16
  Bundesländer vollständig partitionieren.
- `windkraftausschreibungen_2026_bilanz_metadata.json`: Manifest mit
  Dateigrößen, Zeilenzahlen, Spaltenkontrakten, SHA-256-Prüfsummen und
  Quellenmetadaten.

## Methodik und Grenzen

- **Gewichteter Jahrespreis:** Der Jahresdurchschnitt
  `Zuschlagswert_Gew_Mittel_ct_kWh` gewichtet die rundenspezifischen
  Durchschnittswerte mit der jeweiligen `Zuschlagsmenge_kW` (nicht als
  ungewichtetes Mittel der vier Termine).
- **Wiederholte Gebote:** Nicht bezuschlagte Projekte können an späteren
  Gebotsterminen erneut teilnehmen; die summierte Gebotsmenge eines Jahres misst
  die Nachfrage über alle vier Termine, nicht zwingend ebenso viele eindeutige
  Projekte.
- **Vergleichbarkeit mit 2017:** Die niedrigen Zuschlagswerte der Runden August
  und November 2017 entstanden unter Sonderregeln für
  Bürgerenergiegesellschaften ohne BImSchG-Genehmigung (Realisierungsraten laut
  Bundesnetzagentur: 5,55 % bzw. 0,74 %).
- **Realisierungsrisiko:** Zuschläge verpflichten zur Inbetriebnahme innerhalb
  gesetzlicher Fristen, garantieren jedoch keine sofortige Einspeisung.

## Reproduktion und Prüfungen

```bash
# Export (aus pipeline/, ohne Netzwerkzugriffe)
cd pipeline
PYTHONPATH=. python src/data_pipelines/export_data/2026/windenergy_germany/export_2026_bilanz.py \
  --statistik-xlsx /pfad/zu/Statistik_Onshore.xlsx \
  --november-xlsx /pfad/zu/ListeZuschlaegeNov2026.xlsx \
  --output-dir ../frontend/src/data_ingestion/data/2026/windkraftausschreibungen-2026-bilanz

# Offline-Vertragstest in pipeline/
PYTHONPATH=. python -m unittest discover -s tests -p 'test_windkraftausschreibungen_2026_bilanz.py' -v

# Frontend-Validierung, Charts, Tests, Lint, Build und SEO-Ausgabeprüfung (Node 20)
cd ../frontend
npm run build:charts
npm test -- --runInBand
npm run lint
npm run build
npm run test:seo-output
npm run test:v2
```
