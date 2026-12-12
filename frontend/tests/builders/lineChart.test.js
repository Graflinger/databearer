const { buildLineChart } = require('../../src/data_ingestion/builders/lineChart');

describe('buildLineChart', () => {
  it('requires a containerId', () => {
    expect(() => buildLineChart([], {})).toThrow('containerId is required');
  });

  it('builds single-series chart output', () => {
    const data = [
      { x: 'Jan', y: 10 },
      { x: 'Feb', y: 20 },
    ];

    const result = buildLineChart(data, {
      containerId: 'chart-1',
      title: 'Sales',
      xAxisLabel: 'Month',
      yAxisLabel: 'Revenue',
    });

    expect(result).toContain("document.getElementById('chart-1')");
    expect(result).toContain('text: "Sales"');
    expect(result).toContain('name: "Month"');
    expect(result).toContain('name: "Revenue"');
    expect(result).toContain("type: 'line'");
  });

  it('builds multi-series chart output', () => {
    const data = [
      { x: 'Jan', sales: 10, expenses: 5 },
      { x: 'Feb', sales: 12, expenses: 6 },
    ];

    const result = buildLineChart(data, {
      containerId: 'chart-2',
      xKey: 'x',
      seriesKeys: ['sales', 'expenses'],
      seriesNames: ['Sales', 'Expenses'],
      colors: ['#111111', '#222222'],
    });

    expect(result).toContain("document.getElementById('chart-2')");
    expect(result).toContain('Sales');
    expect(result).toContain('Expenses');
    expect(result).toContain('#111111');
  });

  it('adds an optional right-hand axis without changing default output', () => {
    const data = [{ x: '2025', a: 1, b: 100 }, { x: '2026*', a: 2, b: 200 }];
    const base = { containerId: 'dual', xKey: 'x', seriesKeys: ['a', 'b'], yAxisLabel: 'GWh' };
    expect(buildLineChart(data, base)).not.toContain('yAxisIndex');
    expect(buildLineChart(data, base)).not.toContain('clientWidth');
    const dual = buildLineChart(data, { ...base, secondaryYAxisLabel: 'Anzahl', seriesYAxisIndex: [0, 1] });
    expect(dual).toContain('yAxis: [{');
    expect(dual).toContain('name: "Anzahl"');
    expect(dual).toContain('yAxisIndex: series.yAxisIndex');
    expect(dual).toContain('"yAxisIndex":1');
    expect(() => buildLineChart(data, { ...base, secondaryYAxisLabel: 'Anzahl' })).toThrow('seriesYAxisIndex');
    expect(() => buildLineChart(data, { ...base, secondaryYAxisLabel: 'Anzahl', seriesYAxisIndex: [0, 2] })).toThrow('seriesYAxisIndex');
    const narrow = buildLineChart(data, { ...base, narrowGridTop: '30%', narrowShortYearLabels: true });
    expect(narrow).toContain('chartDom.clientWidth < 600 ? "30%"');
    expect(narrow).toContain('interval: 0');
  });

  it('supports optional per-series overlap styling (Option A and Option B) without changing defaults', () => {
    const data = [
      { x: '2024', award: 7.34, cap: 7.35 },
      { x: '2026', award: 4.48, cap: 7.25 },
    ];
    const base = { containerId: 'overlap', xKey: 'x', seriesKeys: ['award', 'cap'], yAxisLabel: 'ct/kWh' };
    const defaultOutput = buildLineChart(data, base);
    expect(defaultOutput).not.toContain('lineType');
    expect(defaultOutput).not.toContain('showSymbol');
    expect(defaultOutput).not.toContain('step:');
    expect(defaultOutput).not.toContain('z: series.z');
    expect(defaultOutput).not.toContain("focus: 'series'");

    // Option A: dashed reference line on top of solid primary line
    const optionA = buildLineChart(data, {
      ...base,
      seriesLineTypes: ['solid', [6, 5]],
      seriesLineWidths: [3, 2],
      seriesShowSymbols: [true, false],
      seriesZ: [2, 3],
      focusSeries: true,
    });
    expect(optionA).toContain('"lineType":[6,5]');
    expect(optionA).toContain('type: series.lineType');
    expect(optionA).toContain('width: series.lineWidth');
    expect(optionA).toContain('showSymbol: series.showSymbol');
    expect(optionA).toContain('z: series.z');
    expect(optionA).toContain("focus: 'series'");
    expect(optionA).not.toContain('step: series.step');

    // Option B: dashed step reference line for statutory caps
    const optionB = buildLineChart(data, {
      ...base,
      seriesLineTypes: ['solid', 'dashed'],
      seriesLineWidths: [3, 2],
      seriesShowSymbols: [true, false],
      seriesStep: [false, 'end'],
      seriesZ: [2, 3],
    });
    expect(optionB).toContain('"step":"end"');
    expect(optionB).toContain('step: series.step');
    expect(optionB).not.toContain("focus: 'series'");

    // Invalid per-series option arrays fail fast
    expect(() => buildLineChart(data, { ...base, seriesLineTypes: ['solid'] })).toThrow('seriesLineTypes');
    expect(() => buildLineChart(data, { ...base, seriesLineTypes: ['solid', 'wavy'] })).toThrow('seriesLineTypes');
    expect(() => buildLineChart(data, { ...base, seriesLineTypes: ['solid', [6, 0]] })).toThrow('seriesLineTypes');
    expect(() => buildLineChart(data, { ...base, seriesLineWidths: [3, 0] })).toThrow('seriesLineWidths');
    expect(() => buildLineChart(data, { ...base, seriesShowSymbols: [true, 'no'] })).toThrow('seriesShowSymbols');
    expect(() => buildLineChart(data, { ...base, seriesStep: [false, 'diagonal'] })).toThrow('seriesStep');
    expect(() => buildLineChart(data, { ...base, seriesZ: [2, Number.NaN] })).toThrow('seriesZ');
  });
});
