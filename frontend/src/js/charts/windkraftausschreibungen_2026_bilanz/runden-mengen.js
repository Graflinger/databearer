(function() {
  const chartDom = document.getElementById('windkraft-2026-runden-mengen');
  if (!chartDom) {
    console.error('Chart container "windkraft-2026-runden-mengen" not found');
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
    const xData = ["2017-05-01","2017-08-01","2017-11-01","2018-02-01","2018-05-01","2018-08-01","2018-10-01","2019-02-01","2019-05-01","2019-08-01","2019-09-01","2019-10-01","2019-12-01","2020-02-01","2020-03-01","2020-06-01","2020-07-01","2020-09-01","2020-10-01","2020-12-01","2021-02-01","2021-05-01","2021-09-01","2022-02-01","2022-05-01","2022-09-01","2022-12-01","2023-02-01","2023-05-01","2023-08-01","2023-11-01","2024-02-01","2024-05-01","2024-08-01","2024-11-01","2025-02-01","2025-05-01","2025-08-01","2025-11-01","2026-02-01","2026-05-01","2026-08-01","2026-11-01"];
    const seriesData = [{"key":"Ausschreibungsvolumen_MW","name":"Ausschreibungsvolumen (MW)","data":[800,1000,1000,700,670.2,670.2,670.2,700,650,650,500,675,500,900,300,825.5,275.2,366.9,825.5,366.9,1500,1243.2,1492,1328.2,1319.8,1319.8,603.9,3210,2865.9,1666.8,2086.6,2486.3,2795.5,2708.9,4093.6,4093.6,3443.2,3443.2,3450.4,3445.5,2494.6,2520.1,2495],"color":"#64748b","lineType":[6,5],"lineWidth":2,"showSymbol":false,"z":4},{"key":"Zuschlagsmenge_MW","name":"Zuschlagsmenge (MW)","data":[806.7,1012.9,1000.4,708.9,604.1,666.5,363.2,476.3,269.8,208.2,179.4,204.1,509,523,150.9,464,191.1,284.9,658.6,399.7,691.5,1110.4,1493.9,1332.2,930.8,772.7,189.4,1441.2,1535.5,1433.3,1967.2,1795.4,2379.2,2723.5,4098.1,4094.2,3446.8,3448,3456.3,3445.5,2499.5,2523.3,2518.1],"color":"#1f4e5f","lineType":"solid","lineWidth":3.5,"showSymbol":true,"z":2},{"key":"Gebotsmenge_MW","name":"Gebotsmenge (MW)","data":[2136.7,2926.9,2590.8,989.3,604.1,708.6,388.4,499.4,295,239.2,187.8,204.1,685.8,526.5,193.8,467.6,191.1,310.4,769,657.1,718.8,1161.4,1823.8,1356.4,946.9,772.7,203.1,1501.5,1597,1435.6,1981.3,1835.9,2485.4,2960.7,6082.8,4896.1,4971.8,5738.5,8155.4,7858.3,6409.1,5249.6,5833.2],"color":"#c4ad61","lineType":"solid","lineWidth":2,"showSymbol":true,"z":3}];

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
      title: undefined,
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
      legend: {
        data: seriesData.map(s => s.name),
        top: '5%',
        textStyle: {
          color: colors.textColor
        }
      },
      xAxis: {
        type: 'category',
        data: xData,
        name: "Gebotstermin",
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
          color: colors.textColor
        },
        splitLine: {
          lineStyle: {
            color: colors.splitLineColor
          }
        }
      },
      yAxis: {
        type: 'value',
        name: "Leistung (MW)",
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
      },
      series: seriesData.map((series, index) => ({
        name: series.name,
        data: series.data,
        type: 'line',
        smooth: false,
        showSymbol: series.showSymbol,
        z: series.z,
        lineStyle: {
          width: series.lineWidth,
          type: series.lineType,
          color: series.color || colors.defaultColors[index % colors.defaultColors.length]
        },
        itemStyle: {
          color: series.color || colors.defaultColors[index % colors.defaultColors.length]
        },
        emphasis: {
          focus: 'series'
        },
        blur: {
          lineStyle: { opacity: 0.2 },
          itemStyle: { opacity: 0.2 }
        },
        symbolSize: 6
      })),
      grid: {
        left: '10%',
        right: '10%',
        bottom: '15%',
        top: chartDom.clientWidth < 600 ? "28%" : '18%'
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
      if (chart) chart.resize();
      updateChart();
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