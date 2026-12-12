---
layout: supporting_sites
title: Quellen, Methodik & Korrekturen
description: Wie Databearer Daten auswählt, aufbereitet und korrigiert – samt Übersicht der zentralen Primärquellen wie SMARD, Bundesnetzagentur, Destatis und AMECO.
---

# Quellen, Methodik & Korrekturen

## Arbeitsweise und Datenauswahl

Alle Analysen und Visualisierungen auf Databearer stützen sich – soweit möglich – auf öffentlich zugängliche Primärquellen wie amtliche Statistiken, Behördenregister und internationale Forschungsdatenbanken. Jedes Diagramm und jeder Artikel nennt die konkret verwendete Quelle, den Datenstand sowie den betrachteten Zeitraum direkt am jeweiligen Inhalt.

Um Auswertungen nachvollziehbar zu halten, ist der Code für Datenaufbereitung und Darstellung öffentlich zugänglich:

- [Datenpipeline auf GitHub (`pipeline/`)](https://github.com/Graflinger/databearer/tree/main/pipeline)
- [Frontend und Diagramm-Skripte auf GitHub (`frontend/`)](https://github.com/Graflinger/databearer/tree/main/frontend)

## Eingefrorene Artikeldaten und Live-Dashboard

Databearer trennt klar zwischen zwei Arten von Datensätzen:

- **Artikeldaten:** Die Datensätze einzelner Blogbeiträge werden zum jeweiligen Stand der Veröffentlichung eingefroren. So bleiben die im Text genannten Zahlen, Diagramme und Einordnungen dauerhaft überprüfbar und verändern sich nicht stillschweigend im Nachhinein.
- **Live-Dashboard:** Das [Strom-Dashboard für Deutschland](/dashboards/strom/) aktualisiert seine Strommarkt-Reihen (Stundendaten, laufende Tageshistorie und monatlichen Handel) automatisch täglich aus SMARD. Angaben zu Ausbau, Speicherleistung und Netzengpassmanagement folgen einem separaten manuellen bzw. höchstens monatlichen Zyklus. Die jeweilige Abdeckung und Methodik steht direkt im [Methodik-Abschnitt des Strom-Dashboards](/dashboards/strom/#electricity-method-heading).

## Abweichende Zahlen zwischen Quellen

Zahlen verschiedener Institutionen können für dasselbe Thema leicht voneinander abweichen – etwa wegen unterschiedlicher Stichtage, Gebietsabgrenzungen, Revisionen oder Berechnungsmethoden. So unterscheidet sich beispielsweise die Staatsverschuldung oder das Bruttoinlandsprodukt für Deutschland je nach Abgrenzung zwischen Destatis und Eurostat bzw. AMECO.

Für faire Vergleiche werden Kennzahlen innerhalb eines Diagramms deshalb möglichst aus einer einheitlichen Datenbasis bezogen. Zwischen verschiedenen Artikeln können sich Werte dennoch unterscheiden, wenn spätere Revisionen oder andere Abgrenzungen vorliegen.

## Häufig genutzte Primärquellen

### Deutsche Quellen

- [Statistisches Bundesamt (Destatis): GENESIS-Online](https://www-genesis.destatis.de/datenbank/) – amtliche deutsche Statistik (u. a. Steuereinnahmen und Volkswirtschaftliche Gesamtrechnungen).
- [Bundesnetzagentur: SMARD](https://www.smard.de/) – Stromerzeugung, Netzlast, Day-Ahead-Börsenpreise, Stromhandel sowie Ausbau- und Netzengpassdaten.
- [Bundesnetzagentur: Beendete Ausschreibungen Wind an Land](https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Ausschreibungen/Wind_Onshore/BeendeteAusschreibungen/start.html) – Gebotsmengen, Zuschlagsmengen und Zuschlagswerte der EEG-Ausschreibungen.
- [Bundesnetzagentur: Marktstammdatenregister (MaStR)](https://www.marktstammdatenregister.de/) – Anlagenregister für Stromerzeugungs- und Batteriespeicheranlagen in Deutschland.
- [Fraunhofer ISE: Energy-Charts](https://energy-charts.info/) – aufbereitete Daten zur Stromerzeugung und zu Erneuerbaren-Anteilen.

### Europäische Quellen

- [Europäische Kommission: AMECO-Datenbank](https://economy-finance.ec.europa.eu/economic-research-and-databases/economic-databases/ameco-database_en) – makroökonomische Zeitreihen und Prognosen (u. a. BIP und Staatsverschuldung im EU-Vergleich).
- [Europäische Zentralbank (EZB)](https://data.ecb.europa.eu/) – Referenzkurse (z. B. USD/EUR-Umrechnung für internationale Rohstoffpreise).

### Internationale Quellen

- [World Bank: Commodity Price Data & Climate Change Knowledge Portal](https://www.worldbank.org/en/research/commodity-markets) – Rohstoffpreise (u. a. europäischer Gaspreis) und Klimaprojektionen.
- [Our World in Data: Energie](https://ourworldindata.org/energy) – aufbereitete internationale Zeitreihen mit Verweisen auf die jeweiligen Originalquellen (u. a. IRENA, IEA, Ember). Die einzelnen Artikel verlinken die konkret verwendeten Datensätze.

Die Nutzungs- und Lizenzbedingungen unterscheiden sich je nach Quelle und Datensatz. Diese Übersicht ersetzt deshalb nicht die Quellen- und Lizenzhinweise beim jeweiligen Artikel oder Diagramm.

## Korrekturrichtlinie

Fehler in Zahlen, Einheiten, Diagrammen oder Quellenangaben werden offen und nachvollziehbar korrigiert:

1. **Sichtbare Kennzeichnung:** Bei einer inhaltlichen oder datenbezogenen Korrektur erhält der Artikel ein aktualisiertes Datum (*Aktualisiert am …*) sowie einen kurzen kursiven Korrekturhinweis im Beitrag, der benennt, was geändert wurde und ob sich Daten oder Grafiken verändert haben.
2. **Reine Format- oder Tippfehlerkorrekturen** (ohne Änderung von Aussagen oder Zahlen) werden ohne neues Aktualisierungsdatum behoben.
3. **Fehler melden:** Hinweise auf mögliche Daten-, Quellen- oder Darstellungsfehler können jederzeit als [GitHub-Issue im öffentlichen Repository](https://github.com/Graflinger/databearer/issues) oder über die Kontaktmöglichkeiten im [Impressum](/impressum/) eingereicht werden – idealerweise mit Artikel-Link, betroffener Zahl und einer überprüfbaren Primärquelle.
