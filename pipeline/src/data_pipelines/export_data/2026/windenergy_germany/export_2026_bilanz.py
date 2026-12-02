"""Frozen article export: German onshore wind power auctions 2017–2026 (full-year 2026).

Run from ``pipeline/`` with local copies of the Bundesnetzagentur workbooks::

    PYTHONPATH=. python src/data_pipelines/export_data/2026/windenergy_germany/export_2026_bilanz.py \\
        --statistik-xlsx /path/to/Statistik_Onshore.xlsx \\
        --november-xlsx /path/to/ListeZuschlaegeNov2026.xlsx

    PYTHONPATH=. python src/data_pipelines/export_data/2026/windenergy_germany/export_2026_bilanz.py \\
        --statistik-xlsx /path/to/Statistik_Onshore.xlsx \\
        --november-xlsx /path/to/ListeZuschlaegeNov2026.xlsx \\
        --output-dir ../frontend/src/data_ingestion/data/2026/windkraftausschreibungen-2026-bilanz

No network requests are made during export. As of 2026-12-02, the Bundesnetzagentur
cumulative workbook ``Statistik_Onshore.xlsx`` (v=18) covers the 42 EEG Wind rounds
from 2017-05-01 through 2026-08-01, while the 2026-11-01 results were published on
2026-12-01 on the official auction pages and in ``ListeZuschlaegeNov2026.xlsx``.
This exporter reconciles both official sources and verifies totals to the single kW.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import math
import os
import tempfile
from pathlib import Path

import pandas as pd

VERSION = "1.0.0"
DEFAULT_OUTPUT = Path(".data/output/windkraftausschreibungen-2026-bilanz")
MANIFEST = "windkraftausschreibungen_2026_bilanz_metadata.json"

ROUNDS_FILE = "windkraft_2026_runden.csv"
YEARLY_FILE = "windkraft_2026_jahre.csv"
STATES_FILE = "windkraft_2026_bundeslaender.csv"
REGIONS_FILE = "windkraft_2026_regionen_chart.csv"

ROUNDS_COLUMNS = [
    "Gebotstermin",
    "Jahr",
    "Ausschreibungsvolumen_MW",
    "Gebotsmenge_MW",
    "Zuschlagsmenge_MW",
    "Ausschreibungsvolumen_kW",
    "Gebotsmenge_kW",
    "Zuschlagsmenge_kW",
    "Ueberzeichnung_Faktor",
    "Hoechstwert_ct_kWh",
    "Zuschlagswert_ct_kWh",
    "Zuschlagswert_Min_ct_kWh",
    "Zuschlagswert_Max_ct_kWh",
    "Anzahl_Gebote",
    "Anzahl_Zuschlaege",
]

YEARLY_COLUMNS = [
    "Jahr",
    "Runden",
    "Ausschreibungsvolumen_GW",
    "Gebotsmenge_GW",
    "Zuschlagsmenge_GW",
    "Ausschreibungsvolumen_kW",
    "Gebotsmenge_kW",
    "Zuschlagsmenge_kW",
    "Ueberzeichnung_Faktor",
    "Zuschlagswert_Gew_Mittel_ct_kWh",
]

STATES_COLUMNS = [
    "Bundesland",
    "Zuschlagsmenge_2025_kW",
    "Zuschlagsmenge_2026_kW",
    "Zuschlagsmenge_2025_MW",
    "Zuschlagsmenge_2026_MW",
    "Anteil_2025_Prozent",
    "Anteil_2026_Prozent",
]

REGIONS_COLUMNS = [
    "Region",
    "Region_Lang",
    "Zuschlagsmenge_2025_MW",
    "Zuschlagsmenge_2026_MW",
    "Anteil_2025_Prozent",
    "Anteil_2026_Prozent",
]

CONTRACTS = {
    ROUNDS_FILE: ROUNDS_COLUMNS,
    YEARLY_FILE: YEARLY_COLUMNS,
    STATES_FILE: STATES_COLUMNS,
    REGIONS_FILE: REGIONS_COLUMNS,
}

GERMAN_STATES = [
    "Baden-Württemberg",
    "Bayern",
    "Berlin",
    "Brandenburg",
    "Bremen",
    "Hamburg",
    "Hessen",
    "Mecklenburg-Vorpommern",
    "Niedersachsen",
    "Nordrhein-Westfalen",
    "Rheinland-Pfalz",
    "Saarland",
    "Sachsen",
    "Sachsen-Anhalt",
    "Schleswig-Holstein",
    "Thüringen",
]

# Official BNetzA figures for Gebotstermin 2026-11-01 (published 2026-12-01 on
# BeendeteAusschreibungen/start.html, GT01112026/start.html and press release 20261201_Wind.html).
NOVEMBER_2026_SUMMARY = {
    "datum": "2026-11-01",
    "ausschreibungsvolumen_kw": 2495009,
    "hoechstwert_ct_kwh": 7.25,
    "gebotsmenge_kw": 5833185,
    "anzahl_gebote": 490,
    "zuschlagsmenge_kw": 2518149,
    "anzahl_zuschlaege": 228,
    "zuschlagswert_min_ct_kwh": 3.75,
    "zuschlagswert_max_ct_kwh": 4.74,
    "zuschlagswert_ct_kwh": 4.48,
}

REGION_GROUPS = [
    ("NI", "Niedersachsen", ["Niedersachsen"]),
    ("NW", "Nordrhein-Westfalen", ["Nordrhein-Westfalen"]),
    ("BB", "Brandenburg", ["Brandenburg"]),
    ("MV", "Mecklenburg-Vorpommern", ["Mecklenburg-Vorpommern"]),
    ("SH", "Schleswig-Holstein", ["Schleswig-Holstein"]),
    ("BW+BY", "Baden-Württemberg & Bayern", ["Baden-Württemberg", "Bayern"]),
    (
        "Übrige",
        "Übrige Bundesländer",
        [
            "Sachsen-Anhalt",
            "Rheinland-Pfalz",
            "Sachsen",
            "Hessen",
            "Thüringen",
            "Saarland",
            "Hamburg",
            "Bremen",
            "Berlin",
        ],
    ),
]


class ValidationError(ValueError):
    """Input or output does not satisfy the documented contract."""


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ValidationError(message)


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    return sha256_bytes(path.read_bytes())


def serialize_csv(columns: list[str], rows: list[dict[str, object]]) -> bytes:
    buf = io.StringIO(newline="")
    writer = csv.DictWriter(buf, fieldnames=columns, lineterminator="\n")
    writer.writeheader()
    for row in rows:
        require(set(row.keys()) == set(columns), "row columns do not match contract")
        writer.writerow(row)
    return buf.getvalue().encode("utf-8")


def load_rounds_from_statistik(statistik_xlsx: Path) -> list[dict[str, object]]:
    raw = pd.read_excel(statistik_xlsx, sheet_name="Übersicht", skiprows=6, header=[0, 1])
    eeg = raw[raw.iloc[:, 0] == "EEG Wind"].copy()
    require(len(eeg) >= 42, f"expected at least 42 EEG Wind rows, found {len(eeg)}")
    records = []
    for _, r in eeg.iterrows():
        datum = pd.to_datetime(r.iloc[1]).strftime("%Y-%m-%d")
        rec = {
            "datum": datum,
            "ausschreibungsvolumen_kw": int(round(float(r.iloc[3]))),
            "hoechstwert_ct_kwh": round(float(r.iloc[4]), 2),
            "gebotsmenge_kw": int(round(float(r.iloc[5]))),
            "anzahl_gebote": int(round(float(r.iloc[6]))),
            "zuschlagsmenge_kw": int(round(float(r.iloc[13]))),
            "anzahl_zuschlaege": int(round(float(r.iloc[14]))),
            "zuschlagswert_min_ct_kwh": round(float(r.iloc[18]), 2),
            "zuschlagswert_max_ct_kwh": round(float(r.iloc[19]), 2),
            "zuschlagswert_ct_kwh": round(float(r.iloc[20]), 2),
        }
        records.append(rec)
    return records


def load_november_awards_by_state(november_xlsx: Path) -> tuple[int, int, dict[str, int]]:
    df_nov = pd.read_excel(november_xlsx, skiprows=3)
    require("Gebotsmenge" in df_nov.columns, "missing Gebotsmenge column in November workbook")
    require("Angegebener Standort der Anlage" in df_nov.columns, "missing Standort column in November workbook")
    df_nov = df_nov.dropna(subset=["Gebotsmenge"]).copy()

    by_state = {state: 0 for state in GERMAN_STATES}
    for _, row in df_nov.iterrows():
        location = str(row["Angegebener Standort der Anlage"]).strip()
        state = location.split(",", 1)[0].strip()
        require(state in by_state, f"unexpected Bundesland in November awards: {state!r}")
        kw = int(round(float(row["Gebotsmenge"])))
        require(kw > 0, f"non-positive award capacity: {kw}")
        by_state[state] += kw

    total_awards = len(df_nov)
    total_kw = sum(by_state.values())
    require(
        total_awards == NOVEMBER_2026_SUMMARY["anzahl_zuschlaege"],
        f"November award count mismatch: {total_awards} != {NOVEMBER_2026_SUMMARY['anzahl_zuschlaege']}",
    )
    require(
        total_kw == NOVEMBER_2026_SUMMARY["zuschlagsmenge_kw"],
        f"November award sum mismatch: {total_kw} != {NOVEMBER_2026_SUMMARY['zuschlagsmenge_kw']}",
    )
    return total_awards, total_kw, by_state


def load_states_from_statistik(statistik_xlsx: Path) -> dict[str, dict[str, int]]:
    raw = pd.read_excel(statistik_xlsx, sheet_name="Übersicht_Bundesland", skiprows=5, header=[0, 1])
    states = [str(raw.columns[i][1]).strip() for i in range(18, 35)]
    require(set(GERMAN_STATES).issubset(set(states)), "missing Bundesland columns in Übersicht_Bundesland")
    dates = pd.to_datetime(raw.iloc[:, 0], errors="coerce")
    mask = dates.notna()
    z = raw.loc[mask, raw.columns[18:35]].copy()
    z.columns = states
    z = z.fillna(0)

    by_round: dict[str, dict[str, int]] = {}
    for datum_ts, (_, row) in zip(dates[mask], z.iterrows()):
        datum = datum_ts.strftime("%Y-%m-%d")
        state_map = {state: int(round(float(row[state]))) for state in GERMAN_STATES}
        keine_angabe = int(round(float(row.get("Keine Angabe", 0))))
        require(keine_angabe == 0, f"unexpected unassigned state capacity in {datum}: {keine_angabe}")
        by_round[datum] = state_map
    return by_round


def build_datasets(
    statistik_xlsx: Path,
    november_xlsx: Path,
) -> tuple[dict[str, bytes], dict[str, object]]:
    round_records = load_rounds_from_statistik(statistik_xlsx)
    existing_dates = {rec["datum"] for rec in round_records}
    if NOVEMBER_2026_SUMMARY["datum"] not in existing_dates:
        round_records.append(dict(NOVEMBER_2026_SUMMARY))
    round_records.sort(key=lambda item: item["datum"])

    require(len(round_records) == 43, f"expected 43 total EEG Wind rounds, found {len(round_records)}")
    require(round_records[0]["datum"] == "2017-05-01", "unexpected first round date")
    require(round_records[-1]["datum"] == "2026-11-01", "unexpected last round date")

    # 1. Per-round dataset
    rounds_rows: list[dict[str, object]] = []
    for rec in round_records:
        vol_kw = rec["ausschreibungsvolumen_kw"]
        bid_kw = rec["gebotsmenge_kw"]
        award_kw = rec["zuschlagsmenge_kw"]
        require(vol_kw > 0 and bid_kw > 0 and award_kw > 0, f"non-positive quantities in {rec['datum']}")
        for key in ("hoechstwert_ct_kwh", "zuschlagswert_ct_kwh", "zuschlagswert_min_ct_kwh", "zuschlagswert_max_ct_kwh"):
            val = rec[key]
            require(isinstance(val, float) and math.isfinite(val) and 0 < val < 20, f"invalid price {key} in {rec['datum']}")
        rounds_rows.append({
            "Gebotstermin": rec["datum"],
            "Jahr": int(rec["datum"][:4]),
            "Ausschreibungsvolumen_MW": f"{vol_kw / 1000:.1f}",
            "Gebotsmenge_MW": f"{bid_kw / 1000:.1f}",
            "Zuschlagsmenge_MW": f"{award_kw / 1000:.1f}",
            "Ausschreibungsvolumen_kW": vol_kw,
            "Gebotsmenge_kW": bid_kw,
            "Zuschlagsmenge_kW": award_kw,
            "Ueberzeichnung_Faktor": f"{bid_kw / vol_kw:.2f}",
            "Hoechstwert_ct_kWh": f"{rec['hoechstwert_ct_kwh']:.2f}",
            "Zuschlagswert_ct_kWh": f"{rec['zuschlagswert_ct_kwh']:.2f}",
            "Zuschlagswert_Min_ct_kWh": f"{rec['zuschlagswert_min_ct_kwh']:.2f}",
            "Zuschlagswert_Max_ct_kWh": f"{rec['zuschlagswert_max_ct_kwh']:.2f}",
            "Anzahl_Gebote": rec["anzahl_gebote"],
            "Anzahl_Zuschlaege": rec["anzahl_zuschlaege"],
        })

    # 2. Yearly dataset (2017–2026)
    yearly_rows: list[dict[str, object]] = []
    for year in range(2017, 2027):
        subset = [rec for rec in round_records if rec["datum"].startswith(f"{year}-")]
        require(len(subset) >= 3, f"unexpected round count for {year}: {len(subset)}")
        vol_kw = sum(r["ausschreibungsvolumen_kw"] for r in subset)
        bid_kw = sum(r["gebotsmenge_kw"] for r in subset)
        award_kw = sum(r["zuschlagsmenge_kw"] for r in subset)
        weighted_price = sum(r["zuschlagswert_ct_kwh"] * r["zuschlagsmenge_kw"] for r in subset) / award_kw
        yearly_rows.append({
            "Jahr": year,
            "Runden": len(subset),
            "Ausschreibungsvolumen_GW": f"{vol_kw / 1_000_000:.2f}",
            "Gebotsmenge_GW": f"{bid_kw / 1_000_000:.2f}",
            "Zuschlagsmenge_GW": f"{award_kw / 1_000_000:.2f}",
            "Ausschreibungsvolumen_kW": vol_kw,
            "Gebotsmenge_kW": bid_kw,
            "Zuschlagsmenge_kW": award_kw,
            "Ueberzeichnung_Faktor": f"{bid_kw / vol_kw:.2f}",
            "Zuschlagswert_Gew_Mittel_ct_kWh": f"{weighted_price:.2f}",
        })

    # 3. Bundesländer 2025 vs 2026
    states_by_round = load_states_from_statistik(statistik_xlsx)
    _, _, nov_states = load_november_awards_by_state(november_xlsx)
    if NOVEMBER_2026_SUMMARY["datum"] not in states_by_round:
        states_by_round[NOVEMBER_2026_SUMMARY["datum"]] = nov_states

    totals_by_year_state: dict[int, dict[str, int]] = {}
    for year in (2025, 2026):
        year_rounds = [d for d in sorted(states_by_round) if d.startswith(f"{year}-")]
        require(len(year_rounds) == 4, f"expected 4 state rounds in {year}, got {len(year_rounds)}")
        totals_by_year_state[year] = {
            state: sum(states_by_round[d][state] for d in year_rounds)
            for state in GERMAN_STATES
        }
        expected_total = sum(r["zuschlagsmenge_kw"] for r in round_records if r["datum"].startswith(f"{year}-"))
        actual_total = sum(totals_by_year_state[year].values())
        require(
            actual_total == expected_total,
            f"state sum mismatch in {year}: {actual_total} != {expected_total}",
        )

    tot_2025 = sum(totals_by_year_state[2025].values())
    tot_2026 = sum(totals_by_year_state[2026].values())
    ordered_states = sorted(
        GERMAN_STATES,
        key=lambda state: (-totals_by_year_state[2026][state], -totals_by_year_state[2025][state], state),
    )

    states_rows: list[dict[str, object]] = []
    for state in ordered_states:
        kw_25 = totals_by_year_state[2025][state]
        kw_26 = totals_by_year_state[2026][state]
        states_rows.append({
            "Bundesland": state,
            "Zuschlagsmenge_2025_kW": kw_25,
            "Zuschlagsmenge_2026_kW": kw_26,
            "Zuschlagsmenge_2025_MW": f"{kw_25 / 1000:.1f}",
            "Zuschlagsmenge_2026_MW": f"{kw_26 / 1000:.1f}",
            "Anteil_2025_Prozent": f"{kw_25 / tot_2025 * 100:.1f}",
            "Anteil_2026_Prozent": f"{kw_26 / tot_2026 * 100:.1f}",
        })

    # 4. Compact region chart CSV (7 categories reconciling all 16 states)
    covered_states = [s for _, _, members in REGION_GROUPS for s in members]
    require(sorted(covered_states) == sorted(GERMAN_STATES), "REGION_GROUPS must partition all 16 German states")
    regions_rows: list[dict[str, object]] = []
    for code, label, members in REGION_GROUPS:
        kw_25 = sum(totals_by_year_state[2025][s] for s in members)
        kw_26 = sum(totals_by_year_state[2026][s] for s in members)
        regions_rows.append({
            "Region": code,
            "Region_Lang": label,
            "Zuschlagsmenge_2025_MW": f"{kw_25 / 1000:.1f}",
            "Zuschlagsmenge_2026_MW": f"{kw_26 / 1000:.1f}",
            "Anteil_2025_Prozent": f"{kw_25 / tot_2025 * 100:.1f}",
            "Anteil_2026_Prozent": f"{kw_26 / tot_2026 * 100:.1f}",
        })

    payloads = {
        ROUNDS_FILE: serialize_csv(ROUNDS_COLUMNS, rounds_rows),
        YEARLY_FILE: serialize_csv(YEARLY_COLUMNS, yearly_rows),
        STATES_FILE: serialize_csv(STATES_COLUMNS, states_rows),
        REGIONS_FILE: serialize_csv(REGIONS_COLUMNS, regions_rows),
    }

    row_counts = {
        ROUNDS_FILE: len(rounds_rows),
        YEARLY_FILE: len(yearly_rows),
        STATES_FILE: len(states_rows),
        REGIONS_FILE: len(regions_rows),
    }

    manifest = {
        "schema_version": 1,
        "kind": "frozen_windkraftausschreibungen_2026_bilanz_article",
        "methodology_version": VERSION,
        "snapshot_date": "2026-12-02",
        "period": {
            "first_round": "2017-05-01",
            "last_round": "2026-11-01",
            "rounds": len(rounds_rows),
            "years": [2017, 2026],
            "complete_years": 10,
        },
        "sources": {
            "statistik_onshore": {
                "name": "Bundesnetzagentur – Statistiken: Windenergieanlagen an Land – Ausschreibungen",
                "url": "https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Ausschreibungen/_DL/Statistiken/Statistik_Onshore.xlsx?__blob=publicationFile&v=18",
                "overview_url": "https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Ausschreibungen/Wind_Onshore/BeendeteAusschreibungen/start.html",
                "retrieved_on": "2026-12-02",
                "coverage": "2017-05-01 to 2026-08-01 (42 EEG Wind rounds)",
                "sha256": sha256_file(statistik_xlsx),
                "license": "Datenlizenz Deutschland – Namensnennung – Version 2.0",
                "license_url": "https://www.govdata.de/dl-de/by-2-0",
                "terms_url": "https://www.bundesnetzagentur.de/DE/Service/Impressum/start.html",
            },
            "november_2026_round": {
                "name": "Bundesnetzagentur – Wind an Land: Gebotstermin 1. November 2026 (Zuschlagsliste & Bekanntgabe)",
                "url": "https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Ausschreibungen/_DL/Onshore/Zuschlagslisten/ListeZuschlaegeNov2026.xlsx?__blob=publicationFile&v=2",
                "announcement_url": "https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Ausschreibungen/Wind_Onshore/GT01112026/start.html",
                "press_release_url": "https://www.bundesnetzagentur.de/SharedDocs/Pressemitteilungen/DE/2026/20261201_Wind.html",
                "published_on": "2026-12-01",
                "retrieved_on": "2026-12-02",
                "coverage": "2026-11-01 (1 EEG Wind round, 228 awards)",
                "sha256": sha256_file(november_xlsx),
                "license": "Datenlizenz Deutschland – Namensnennung – Version 2.0",
                "license_url": "https://www.govdata.de/dl-de/by-2-0",
                "terms_url": "https://www.bundesnetzagentur.de/DE/Service/Impressum/start.html",
            },
        },
        "files": {
            name: {
                "sha256": sha256_bytes(data),
                "bytes": len(data),
                "rows": row_counts[name],
                "columns": CONTRACTS[name],
            }
            for name, data in payloads.items()
        },
    }
    return payloads, manifest


def write_atomic(target: Path, content: bytes) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(dir=target.parent, prefix=f".{target.name}.")
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(content)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_name, target)
    except Exception:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise


def export_package(statistik_xlsx: Path, november_xlsx: Path, output_dir: Path) -> dict[str, object]:
    payloads, manifest = build_datasets(statistik_xlsx, november_xlsx)
    # Write data payloads first, then promote the manifest last.
    for name, data in payloads.items():
        write_atomic(output_dir / name, data)
    manifest_bytes = (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
    write_atomic(output_dir / MANIFEST, manifest_bytes)
    return manifest


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Export frozen 2017–2026 onshore wind auction evidence.")
    parser.add_argument("--statistik-xlsx", type=Path, required=True, help="Local copy of Statistik_Onshore.xlsx")
    parser.add_argument("--november-xlsx", type=Path, required=True, help="Local copy of ListeZuschlaegeNov2026.xlsx")
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT, help="Target output directory")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> None:
    args = parse_args(argv)
    manifest = export_package(args.statistik_xlsx, args.november_xlsx, args.output_dir)
    print(f"Exported {len(manifest['files'])} CSVs + {MANIFEST} to {args.output_dir}")


if __name__ == "__main__":
    main()
