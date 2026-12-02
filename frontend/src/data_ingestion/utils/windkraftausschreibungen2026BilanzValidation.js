const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');
const { parse } = require('csv-parse/sync');

// Frozen evidence for /posts/2026/windkraftausschreibungen-2026-bilanz/.
// Produced by pipeline/src/data_pipelines/export_data/2026/windenergy_germany/export_2026_bilanz.py.
const DIRECTORY = '2026/windkraftausschreibungen-2026-bilanz';
const MANIFEST = 'windkraftausschreibungen_2026_bilanz_metadata.json';

const CONTRACTS = {
  'windkraft_2026_runden.csv': [
    'Gebotstermin', 'Jahr', 'Ausschreibungsvolumen_MW', 'Gebotsmenge_MW', 'Zuschlagsmenge_MW',
    'Ausschreibungsvolumen_kW', 'Gebotsmenge_kW', 'Zuschlagsmenge_kW', 'Ueberzeichnung_Faktor',
    'Hoechstwert_ct_kWh', 'Zuschlagswert_ct_kWh', 'Zuschlagswert_Min_ct_kWh', 'Zuschlagswert_Max_ct_kWh',
    'Anzahl_Gebote', 'Anzahl_Zuschlaege',
  ],
  'windkraft_2026_jahre.csv': [
    'Jahr', 'Runden', 'Ausschreibungsvolumen_GW', 'Gebotsmenge_GW', 'Zuschlagsmenge_GW',
    'Ausschreibungsvolumen_kW', 'Gebotsmenge_kW', 'Zuschlagsmenge_kW',
    'Ueberzeichnung_Faktor', 'Zuschlagswert_Gew_Mittel_ct_kWh',
  ],
  'windkraft_2026_bundeslaender.csv': [
    'Bundesland', 'Zuschlagsmenge_2025_kW', 'Zuschlagsmenge_2026_kW',
    'Zuschlagsmenge_2025_MW', 'Zuschlagsmenge_2026_MW',
    'Anteil_2025_Prozent', 'Anteil_2026_Prozent',
  ],
  'windkraft_2026_regionen_chart.csv': [
    'Region', 'Region_Lang', 'Zuschlagsmenge_2025_MW', 'Zuschlagsmenge_2026_MW',
    'Anteil_2025_Prozent', 'Anteil_2026_Prozent',
  ],
};

const TEXT_COLUMNS = new Set(['Gebotstermin', 'Bundesland', 'Region', 'Region_Lang']);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function requireValid(condition, message) {
  if (!condition) throw new Error(`Windkraftausschreibungen 2026 Bilanz: ${message}`);
}

/** Verify hashes, CSV contracts, chronology and reconciled totals; returns parsed rows per file. */
function validateWindkraftausschreibungen2026Bilanz(dataDir = path.join(__dirname, '../data', DIRECTORY)) {
  const read = (name) => {
    const filename = path.join(dataDir, name);
    requireValid(fs.lstatSync(filename).isFile(), `${name} must be a regular file`);
    return fs.readFileSync(filename);
  };

  const metadata = JSON.parse(read(MANIFEST).toString('utf8'));
  requireValid(
    metadata.schema_version === 1 && metadata.kind === 'frozen_windkraftausschreibungen_2026_bilanz_article',
    'manifest schema/kind mismatch',
  );
  requireValid(
    metadata.period?.first_round === '2017-05-01'
    && metadata.period?.last_round === '2026-11-01'
    && metadata.period?.rounds === 43
    && metadata.period?.complete_years === 10,
    'period mismatch',
  );
  requireValid(same(Object.keys(metadata.files).sort(), Object.keys(CONTRACTS).sort()), 'manifest file allowlist mismatch');
  requireValid(
    metadata.sources?.statistik_onshore?.license === 'Datenlizenz Deutschland – Namensnennung – Version 2.0'
    && metadata.sources?.november_2026_round?.license === 'Datenlizenz Deutschland – Namensnennung – Version 2.0',
    'source licenses missing',
  );

  const tables = {};
  for (const [name, columns] of Object.entries(CONTRACTS)) {
    const entry = metadata.files[name];
    const bytes = read(name);
    requireValid(
      bytes.length === entry.bytes && createHash('sha256').update(bytes).digest('hex') === entry.sha256,
      `${name} size/hash mismatch`,
    );
    requireValid(same(entry.columns, columns), `${name} column contract mismatch`);
    const records = parse(bytes, { skip_empty_lines: false });
    requireValid(same(records[0], columns) && records.length === entry.rows + 1, `${name} header/row count mismatch`);
    tables[name] = records.slice(1).map((values) => {
      requireValid(values.length === columns.length, `${name} ragged record`);
      return Object.fromEntries(columns.map((column, index) => {
        if (TEXT_COLUMNS.has(column)) return [column, values[index]];
        const number = Number(values[index]);
        requireValid(values[index] !== '' && Number.isFinite(number), `${name} ${column} is not numeric`);
        return [column, number];
      }));
    });
  }

  const rounds = tables['windkraft_2026_runden.csv'];
  requireValid(rounds.length === 43, 'expected 43 auction rounds');
  requireValid(rounds[0].Gebotstermin === '2017-05-01' && rounds.at(-1).Gebotstermin === '2026-11-01', 'round bounds mismatch');
  for (let i = 0; i < rounds.length; i += 1) {
    const row = rounds[i];
    if (i > 0) requireValid(row.Gebotstermin > rounds[i - 1].Gebotstermin, `rounds not strictly ascending at ${row.Gebotstermin}`);
    requireValid(row.Ausschreibungsvolumen_kW > 0 && row.Gebotsmenge_kW > 0 && row.Zuschlagsmenge_kW > 0, `${row.Gebotstermin} non-positive capacity`);
    requireValid(row.Zuschlagswert_ct_kWh > 0 && row.Zuschlagswert_ct_kWh <= row.Hoechstwert_ct_kWh, `${row.Gebotstermin} award price out of bounds`);
  }

  const yearly = tables['windkraft_2026_jahre.csv'];
  requireValid(same(yearly.map((r) => r.Jahr), [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]), 'yearly rows must cover 2017..2026');
  for (const row of yearly) {
    const sub = rounds.filter((r) => r.Jahr === row.Jahr);
    requireValid(sub.length === row.Runden, `${row.Jahr} round count mismatch`);
    const sumAward = sub.reduce((acc, r) => acc + r.Zuschlagsmenge_kW, 0);
    const sumBid = sub.reduce((acc, r) => acc + r.Gebotsmenge_kW, 0);
    const sumVol = sub.reduce((acc, r) => acc + r.Ausschreibungsvolumen_kW, 0);
    requireValid(sumAward === row.Zuschlagsmenge_kW && sumBid === row.Gebotsmenge_kW && sumVol === row.Ausschreibungsvolumen_kW, `${row.Jahr} annual sum mismatch`);
  }

  const states = tables['windkraft_2026_bundeslaender.csv'];
  requireValid(states.length === 16, 'expected all 16 German states');
  const y2025 = yearly.find((r) => r.Jahr === 2025);
  const y2026 = yearly.find((r) => r.Jahr === 2026);
  requireValid(states.reduce((acc, r) => acc + r.Zuschlagsmenge_2025_kW, 0) === y2025.Zuschlagsmenge_kW, '2025 state sum mismatch');
  requireValid(states.reduce((acc, r) => acc + r.Zuschlagsmenge_2026_kW, 0) === y2026.Zuschlagsmenge_kW, '2026 state sum mismatch');

  const regions = tables['windkraft_2026_regionen_chart.csv'];
  requireValid(regions.length === 7, 'expected 7 region chart categories');
  const sumReg25 = regions.reduce((acc, r) => acc + r.Zuschlagsmenge_2025_MW, 0);
  const sumReg26 = regions.reduce((acc, r) => acc + r.Zuschlagsmenge_2026_MW, 0);
  requireValid(Math.abs(sumReg25 - y2025.Zuschlagsmenge_kW / 1000) < 0.5, '2025 region MW sum mismatch');
  requireValid(Math.abs(sumReg26 - y2026.Zuschlagsmenge_kW / 1000) < 0.5, '2026 region MW sum mismatch');

  return { metadata, rounds, yearly, states, regions };
}

module.exports = { validateWindkraftausschreibungen2026Bilanz, DIRECTORY };
