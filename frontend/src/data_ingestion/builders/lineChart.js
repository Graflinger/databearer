/**
 * Line Chart Builder for Apache ECharts
 *
 * @param {Array} data - Array of objects with x and y properties (or multiple y keys for multi-series)
 * @param {Object} options - Configuration options
 * @param {string} options.containerId - DOM element ID for the chart
 * @param {string} options.title - Chart title (optional)
 * @param {string} options.xAxisLabel - X-axis label (optional)
 * @param {string} options.yAxisLabel - Y-axis label (optional)
 * @param {string} options.xKey - Key for x-axis data (default: 'x')
 * @param {string} options.yKey - Key for y-axis data (default: 'y') - single series only
 * @param {Array<string>} options.seriesKeys - Array of keys for multiple series (e.g., ['sales', 'expenses'])
 * @param {Array<string>} options.seriesNames - Array of display names for series (e.g., ['Sales', 'Expenses'])
 * @param {Array<string>} options.colors - Custom colors for series (optional)
 * @param {boolean} options.smooth - Smooth line curve (default: false)
 * @param {string} options.secondaryYAxisLabel - Adds a right-hand y-axis (optional)
 * @param {Array<number>} options.seriesYAxisIndex - Axis (0 left, 1 right) per series key
 * @param {string} options.narrowGridTop - Grid top below 600px width, for wrapping legends (optional)
 * @param {boolean} options.narrowShortYearLabels - Below 600px, show every year label as '’19' (optional)
 * @param {Array<string|Array<number>>} options.seriesLineTypes - Line style per series ('solid', 'dashed', 'dotted', or dash array like [6, 5])
 * @param {Array<number>} options.seriesLineWidths - Line width in px per series (positive numbers)
 * @param {Array<boolean>} options.seriesShowSymbols - Whether to render point symbols per series (still shown on hover)
 * @param {Array<boolean|string>} options.seriesStep - Step line mode per series (false, true, 'start', 'middle', 'end')
 * @param {Array<number>} options.seriesZ - Drawing z-order per series (higher draws on top, independent of legend order)
 * @param {boolean} options.focusSeries - Fade non-hovered series on line or legend hover (default: false)
 * @returns {string} JavaScript code for the chart
 */
function buildLineChart(data, options = {}) {
  const {
    containerId,
    title = '',
    xAxisLabel = '',
    yAxisLabel = '',
    xKey = 'x',
    yKey = 'y',
    seriesKeys = null,
    seriesNames = null,
    colors = null,
    smooth = false,
    secondaryYAxisLabel = '',
    seriesYAxisIndex = null,
    narrowGridTop = '',
    narrowShortYearLabels = false,
    seriesLineTypes = null,
    seriesLineWidths = null,
    seriesShowSymbols = null,
    seriesStep = null,
    seriesZ = null,
    focusSeries = false,
  } = options;

  if (!containerId) {
    throw new Error('containerId is required');
  }

  const xData = data.map((d) => d[xKey]);
  const hasSecondaryAxis = Boolean(secondaryYAxisLabel);
  if (hasSecondaryAxis && !(Array.isArray(seriesKeys) && Array.isArray(seriesYAxisIndex)
    && seriesYAxisIndex.length === seriesKeys.length && seriesYAxisIndex.every((axis) => axis === 0 || axis === 1))) {
    throw new Error('secondaryYAxisLabel requires seriesKeys and one seriesYAxisIndex (0 or 1) per key');
  }

  // Multi-series mode
  const isMultiSeries = seriesKeys && Array.isArray(seriesKeys) && seriesKeys.length > 0;

  const isValidLineType = (value) => (
    value === 'solid' || value === 'dashed' || value === 'dotted'
    || (Array.isArray(value) && value.length > 0 && value.every((n) => typeof n === 'number' && Number.isFinite(n) && n > 0))
  );
  const isValidStep = (value) => (
    value === false || value === true || value === 'start' || value === 'middle' || value === 'end'
  );
  const validateSeriesOption = (name, values, predicate, description) => {
    if (values === null || values === undefined) return false;
    if (!(isMultiSeries && Array.isArray(values) && values.length === seriesKeys.length && values.every(predicate))) {
      throw new Error(`${name} requires seriesKeys and one ${description} per key`);
    }
    return true;
  };

  const hasSeriesLineTypes = validateSeriesOption(
    'seriesLineTypes',
    seriesLineTypes,
    isValidLineType,
    "line type ('solid', 'dashed', 'dotted', or positive dash array)",
  );
  const hasSeriesLineWidths = validateSeriesOption(
    'seriesLineWidths',
    seriesLineWidths,
    (width) => typeof width === 'number' && Number.isFinite(width) && width > 0,
    'positive line width',
  );
  const hasSeriesShowSymbols = validateSeriesOption(
    'seriesShowSymbols',
    seriesShowSymbols,
    (flag) => typeof flag === 'boolean',
    'boolean showSymbol flag',
  );
  const hasSeriesStep = validateSeriesOption(
    'seriesStep',
    seriesStep,
    isValidStep,
    "step mode (false, true, 'start', 'middle', or 'end')",
  );
  const hasSeriesZ = validateSeriesOption(
    'seriesZ',
    seriesZ,
    (z) => typeof z === 'number' && Number.isFinite(z),
    'finite z-order number',
  );

  let seriesData;
  if (isMultiSeries) {
    seriesData = seriesKeys.map((key, index) => ({
      key,
      name: seriesNames && seriesNames[index] ? seriesNames[index] : key,
      data: data.map((d) => d[key]),
      color: colors && colors[index] ? colors[index] : null,
      ...(hasSecondaryAxis ? { yAxisIndex: seriesYAxisIndex[index] } : {}),
      ...(hasSeriesLineTypes ? { lineType: seriesLineTypes[index] } : {}),
      ...(hasSeriesLineWidths ? { lineWidth: seriesLineWidths[index] } : {}),
      ...(hasSeriesShowSymbols ? { showSymbol: seriesShowSymbols[index] } : {}),
      ...(hasSeriesStep ? { step: seriesStep[index] } : {}),
      ...(hasSeriesZ ? { z: seriesZ[index] } : {}),
    }));
  } else {
    const yData = data.map((d) => d[yKey]);
    seriesData = [{ key: yKey, name: yAxisLabel || yKey, data: yData, color: null }];
  }

  return `
(function() {
  const chartDom = document.getElementById('${containerId}');
  if (!chartDom) {
    console.error('Chart container "${containerId}" not found');
    return;
  }

  let chart = null;
  let isInitialized = false;
  const hasAuthoredLabel = chartDom.hasAttribute('aria-labelledby') || chartDom.hasAttribute('aria-label');

  // Detect dark mode
  const isDarkMode = () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

  // Get theme colors (Databearer editorial palette)
  const getThemeColors = () => {
    const dark = isDarkMode();
    const defaultColors = dark
      ? ['#6ab4cc', '#d9c176', '#e0936e', '#8cc7a7', '#9aa7b8', '#b79ac4']
      : ['#1f4e5f', '#c4ad61', '#bc6c4a', '#376c56', '#64748b', '#7c5c86'];

    return {
      textColor: dark ? '#e0e0e0' : '#333333',
      mutedTextColor: dark ? '#b0b0b0' : '#595959',
      backgroundColor: dark ? 'transparent' : 'transparent',
      defaultColors: defaultColors,
      axisLineColor: dark ? '#4a4a45' : '#cfcbb9',
      splitLineColor: dark ? '#333330' : '#e5e3dc',
      tooltipBg: dark ? 'rgba(34, 34, 32, 0.96)' : 'rgba(255, 255, 255, 0.97)',
      tooltipBorder: dark ? '#4a4a45' : '#d8d5c9'
    };
  };

  const updateChart = () => {
    if (!chart) return;

    const colors = getThemeColors();
    const xData = ${JSON.stringify(xData)};
    const seriesData = ${JSON.stringify(seriesData)};

    const option = {
      aria: {
        enabled: true,
        // Keep the article's authored accessible name and summary when present.
        label: {
          enabled: !hasAuthoredLabel
        }
      },
      backgroundColor: colors.backgroundColor,
      textStyle: {
        fontFamily: "'Inter Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      },
      title: ${
        title
          ? `{
        text: ${JSON.stringify(title)},
        left: 'center',
        textStyle: {
          color: colors.textColor
        }
      }`
          : 'undefined'
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: colors.tooltipBg,
        borderColor: colors.tooltipBorder,
        borderWidth: 1,
        padding: [10, 14],
        textStyle: {
          color: colors.textColor,
          fontSize: 13
        }
      },
      ${
        isMultiSeries
          ? `legend: {
        data: seriesData.map(s => s.name),
        top: ${title ? "'12%'" : "'5%'"},
        textStyle: {
          color: colors.textColor
        }
      },`
          : ''
      }
      xAxis: {
        type: 'category',
        data: xData,
        name: ${JSON.stringify(xAxisLabel)},
        nameLocation: 'middle',
        nameGap: 30,
        nameTextStyle: {
          color: colors.textColor
        },
        axisLine: {
          lineStyle: {
            color: colors.axisLineColor
          }
        },
        axisLabel: {
          color: colors.textColor${narrowShortYearLabels ? `,
          ...(chartDom.clientWidth < 600 ? {
            // Keep every year, incl. the marked last one, visible on phones.
            interval: 0,
            formatter: (value) => '\u2019' + String(value).slice(2)
          } : {})` : ''}
        },
        splitLine: {
          lineStyle: {
            color: colors.splitLineColor
          }
        }
      },
      ${
        hasSecondaryAxis
          ? `yAxis: [{
        type: 'value',
        name: ${JSON.stringify(yAxisLabel)},
        nameLocation: 'middle',
        nameGap: 50,
        nameTextStyle: {
          color: colors.textColor
        },
        axisLine: {
          lineStyle: {
            color: colors.axisLineColor
          }
        },
        axisLabel: {
          color: colors.textColor
        },
        splitLine: {
          lineStyle: {
            color: colors.splitLineColor
          }
        }
      }, {
        type: 'value',
        name: ${JSON.stringify(secondaryYAxisLabel)},
        nameLocation: 'middle',
        nameGap: 50,
        nameTextStyle: {
          color: colors.textColor
        },
        axisLine: {
          lineStyle: {
            color: colors.axisLineColor
          }
        },
        axisLabel: {
          color: colors.textColor
        },
        splitLine: {
          show: false
        }
      }],`
          : `yAxis: {
        type: 'value',
        name: ${JSON.stringify(yAxisLabel)},
        nameLocation: 'middle',
        nameGap: 50,
        nameTextStyle: {
          color: colors.textColor
        },
        axisLine: {
          lineStyle: {
            color: colors.axisLineColor
          }
        },
        axisLabel: {
          color: colors.textColor
        },
        splitLine: {
          lineStyle: {
            color: colors.splitLineColor
          }
        }
      },`
      }
      series: seriesData.map((series, index) => ({
        name: series.name,
        data: series.data,
        type: 'line',
        smooth: ${smooth},${hasSecondaryAxis ? '\n        yAxisIndex: series.yAxisIndex,' : ''}${hasSeriesStep ? '\n        step: series.step,' : ''}${hasSeriesShowSymbols ? '\n        showSymbol: series.showSymbol,' : ''}${hasSeriesZ ? '\n        z: series.z,' : ''}
        lineStyle: {
          width: ${hasSeriesLineWidths ? 'series.lineWidth' : '2.5'},${hasSeriesLineTypes ? '\n          type: series.lineType,' : ''}
          color: series.color || colors.defaultColors[index % colors.defaultColors.length]
        },
        itemStyle: {
          color: series.color || colors.defaultColors[index % colors.defaultColors.length]
        },${focusSeries ? "\n        emphasis: {\n          focus: 'series'\n        },\n        blur: {\n          lineStyle: { opacity: 0.2 },\n          itemStyle: { opacity: 0.2 }\n        }," : ''}
        symbolSize: 6
      })),
      grid: {
        left: '10%',
        right: '10%',
        bottom: '15%',
        top: ${narrowGridTop ? `chartDom.clientWidth < 600 ? ${JSON.stringify(narrowGridTop)} : ` : ''}${isMultiSeries ? (title ? "'25%'" : "'18%'") : title ? "'15%'" : "'10%'"}
      },
      animation: true,
      animationDuration: 1000,
      animationEasing: 'cubicOut'
    };

    chart.setOption(option);
  };

  const initChart = () => {
    if (isInitialized) return;
    isInitialized = true;

    if (!chartDom.hasAttribute('role')) chartDom.setAttribute('role', 'img');
    chart = echarts.init(chartDom);
    updateChart();

    // Listen for theme changes
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateChart);
    }

    // Make chart responsive
    window.addEventListener('resize', function() {
      if (chart) chart.resize();${narrowGridTop || narrowShortYearLabels ? '\n      updateChart();' : ''}
    });
  };

  // Use Intersection Observer to lazy load chart when visible
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          initChart();
          observer.unobserve(chartDom);
        }
      });
    }, {
      rootMargin: '50px' // Start loading 50px before entering viewport
    });

    observer.observe(chartDom);
  } else {
    // Fallback for browsers without IntersectionObserver
    initChart();
  }
})();
`.trim();
}

module.exports = { buildLineChart };
