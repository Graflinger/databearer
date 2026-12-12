const { validateWindkraftausschreibungen2026Bilanz, DIRECTORY } = require('../utils/windkraftausschreibungen2026BilanzValidation');

// Fails the chart build before generation if the frozen dataset is incomplete or edited.
validateWindkraftausschreibungen2026Bilanz();

const YEARLY = `${DIRECTORY}/windkraft_2026_jahre.csv`;
const ROUNDS = `${DIRECTORY}/windkraft_2026_runden.csv`;
const REGIONS = `${DIRECTORY}/windkraft_2026_regionen_chart.csv`;

module.exports = [
  {
    type: 'bar',
    dataFile: YEARLY,
    outputFile: 'jahresmengen.js',
    containerId: 'windkraft-2026-jahresmengen',
    xKey: 'Jahr',
    xAxisLabel: 'Jahr',
    yAxisLabel: 'Leistung (GW)',
    seriesKeys: ['Gebotsmenge_GW', 'Zuschlagsmenge_GW'],
    seriesNames: ['Gebotsmenge (GW)', 'Zuschlagsmenge (GW)'],
    colors: ['#c4ad61', '#1f4e5f'],
    narrowShortYearLabels: true,
  },
  {
    type: 'line',
    dataFile: ROUNDS,
    outputFile: 'runden-mengen.js',
    containerId: 'windkraft-2026-runden-mengen',
    xKey: 'Gebotstermin',
    xAxisLabel: 'Gebotstermin',
    yAxisLabel: 'Leistung (MW)',
    seriesKeys: ['Ausschreibungsvolumen_MW', 'Zuschlagsmenge_MW', 'Gebotsmenge_MW'],
    seriesNames: ['Ausschreibungsvolumen (MW)', 'Zuschlagsmenge (MW)', 'Gebotsmenge (MW)'],
    colors: ['#64748b', '#1f4e5f', '#c4ad61'],
    // Option A: dashed reference line on top (z: 4) plus wider awarded series underneath so overlaps stay visible.
    seriesLineTypes: [[6, 5], 'solid', 'solid'],
    seriesLineWidths: [2, 3.5, 2],
    seriesShowSymbols: [false, true, true],
    seriesZ: [4, 2, 3],
    focusSeries: true,
    narrowGridTop: '28%',
    smooth: false,
  },
  {
    type: 'line',
    dataFile: ROUNDS,
    outputFile: 'zuschlagswert.js',
    containerId: 'windkraft-2026-zuschlagswert',
    xKey: 'Gebotstermin',
    xAxisLabel: 'Gebotstermin',
    yAxisLabel: 'ct/kWh',
    seriesKeys: ['Zuschlagswert_ct_kWh', 'Hoechstwert_ct_kWh'],
    seriesNames: ['Ø Zuschlagswert (ct/kWh)', 'Zulässiger Höchstwert (ct/kWh)'],
    colors: ['#1f4e5f', '#bc6c4a'],
    // Option B: dashed step reference line on top of solid award line so 2019–2024 overlaps stay two-tone.
    seriesLineTypes: ['solid', [6, 5]],
    seriesLineWidths: [3, 2],
    seriesShowSymbols: [true, false],
    seriesStep: [false, 'end'],
    seriesZ: [2, 3],
    focusSeries: true,
    narrowGridTop: '24%',
    smooth: false,
  },
  {
    type: 'bar',
    dataFile: REGIONS,
    outputFile: 'bundeslaender.js',
    containerId: 'windkraft-2026-bundeslaender',
    xKey: 'Region',
    xAxisLabel: 'Bundesland / Region',
    yAxisLabel: 'Zuschlagsmenge (MW)',
    seriesKeys: ['Zuschlagsmenge_2025_MW', 'Zuschlagsmenge_2026_MW'],
    seriesNames: ['2025 (MW)', '2026 (MW)'],
    colors: ['#c4ad61', '#1f4e5f'],
    allXAxisLabels: true,
  },
];
