"""Offline contract tests for the 2026 full-year onshore wind auctions export."""

from __future__ import annotations

import csv
import hashlib
import importlib.util
import json
import unittest
from pathlib import Path

PIPELINE_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = PIPELINE_ROOT.parent
FROZEN_DIR = REPO_ROOT / "frontend/src/data_ingestion/data/2026/windkraftausschreibungen-2026-bilanz"


def _load_exporter():
    path = PIPELINE_ROOT / "src/data_pipelines/export_data/2026/windenergy_germany/export_2026_bilanz.py"
    spec = importlib.util.spec_from_file_location("export_2026_bilanz", path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


EXPORTER = _load_exporter()
CONTRACTS = EXPORTER.CONTRACTS
GERMAN_STATES = EXPORTER.GERMAN_STATES
MANIFEST = EXPORTER.MANIFEST
NOVEMBER_2026_SUMMARY = EXPORTER.NOVEMBER_2026_SUMMARY
REGIONS_FILE = EXPORTER.REGIONS_FILE
ROUNDS_FILE = EXPORTER.ROUNDS_FILE
STATES_FILE = EXPORTER.STATES_FILE
YEARLY_FILE = EXPORTER.YEARLY_FILE


def read_csv_rows(path: Path) -> tuple[list[str], list[dict[str, str]]]:
    with path.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        return list(reader.fieldnames or []), list(reader)


class TestWindkraftausschreibungen2026Bilanz(unittest.TestCase):
    def test_manifest_hashes_and_contracts_match_frozen_files(self) -> None:
        manifest_path = FROZEN_DIR / MANIFEST
        self.assertTrue(manifest_path.is_file())
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        self.assertEqual(manifest["schema_version"], 1)
        self.assertEqual(manifest["kind"], "frozen_windkraftausschreibungen_2026_bilanz_article")
        self.assertEqual(sorted(manifest["files"].keys()), sorted(CONTRACTS.keys()))

        for name, expected_columns in CONTRACTS.items():
            file_path = FROZEN_DIR / name
            raw = file_path.read_bytes()
            entry = manifest["files"][name]
            self.assertEqual(len(raw), entry["bytes"])
            self.assertEqual(hashlib.sha256(raw).hexdigest(), entry["sha256"])
            self.assertEqual(entry["columns"], expected_columns)
            headers, rows = read_csv_rows(file_path)
            self.assertEqual(headers, expected_columns)
            self.assertEqual(len(rows), entry["rows"])

    def test_rounds_and_yearly_reconcile_to_exact_kw(self) -> None:
        _, rounds = read_csv_rows(FROZEN_DIR / ROUNDS_FILE)
        _, yearly = read_csv_rows(FROZEN_DIR / YEARLY_FILE)

        self.assertEqual(len(rounds), 43)
        self.assertEqual(rounds[0]["Gebotstermin"], "2017-05-01")
        self.assertEqual(rounds[-1]["Gebotstermin"], NOVEMBER_2026_SUMMARY["datum"])
        self.assertEqual(int(rounds[-1]["Zuschlagsmenge_kW"]), NOVEMBER_2026_SUMMARY["zuschlagsmenge_kw"])
        self.assertEqual(float(rounds[-1]["Zuschlagswert_ct_kWh"]), NOVEMBER_2026_SUMMARY["zuschlagswert_ct_kwh"])

        self.assertEqual([int(r["Jahr"]) for r in yearly], list(range(2017, 2027)))
        for yrow in yearly:
            year = yrow["Jahr"]
            sub = [r for r in rounds if r["Jahr"] == year]
            self.assertEqual(len(sub), int(yrow["Runden"]))
            self.assertEqual(sum(int(r["Zuschlagsmenge_kW"]) for r in sub), int(yrow["Zuschlagsmenge_kW"]))
            self.assertEqual(sum(int(r["Gebotsmenge_kW"]) for r in sub), int(yrow["Gebotsmenge_kW"]))
            self.assertEqual(sum(int(r["Ausschreibungsvolumen_kW"]) for r in sub), int(yrow["Ausschreibungsvolumen_kW"]))

    def test_states_and_regions_reconcile_2025_and_2026_totals(self) -> None:
        _, yearly = read_csv_rows(FROZEN_DIR / YEARLY_FILE)
        _, states = read_csv_rows(FROZEN_DIR / STATES_FILE)
        _, regions = read_csv_rows(FROZEN_DIR / REGIONS_FILE)

        self.assertEqual(sorted(r["Bundesland"] for r in states), sorted(GERMAN_STATES))
        y25 = next(r for r in yearly if r["Jahr"] == "2025")
        y26 = next(r for r in yearly if r["Jahr"] == "2026")

        self.assertEqual(sum(int(r["Zuschlagsmenge_2025_kW"]) for r in states), int(y25["Zuschlagsmenge_kW"]))
        self.assertEqual(sum(int(r["Zuschlagsmenge_2026_kW"]) for r in states), int(y26["Zuschlagsmenge_kW"]))
        self.assertAlmostEqual(
            sum(float(r["Zuschlagsmenge_2025_MW"]) for r in regions),
            int(y25["Zuschlagsmenge_kW"]) / 1000.0,
            places=0,
        )
        self.assertAlmostEqual(
            sum(float(r["Zuschlagsmenge_2026_MW"]) for r in regions),
            int(y26["Zuschlagsmenge_kW"]) / 1000.0,
            places=0,
        )


if __name__ == "__main__":
    unittest.main()
