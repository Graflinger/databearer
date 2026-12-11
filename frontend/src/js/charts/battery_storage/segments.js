(function() {
  const chartDom = document.getElementById('battery-storage-segments');
  if (!chartDom) {
    console.error('Chart container "battery-storage-segments" not found');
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
    const xData = [2019,2020,2021,2022,2023,2024,2025,"2026*"];
    const seriesData = [{"key":"Klein_GWh","name":"Klein","data":[0.345651328,0.741590321,1.253808458,1.967650699,5.554733047,5.060271857,4.591402349,3.694521683],"color":null},{"key":"Mittel_GWh","name":"Mittel","data":[0.03210927,0.057739367,0.08098626,0.117977497,0.245655918,0.315559698,0.439436825,0.439540803],"color":null},{"key":"Gross_GWh","name":"Groß","data":[0.081737,0.0904114,0.050847,0.54412872,0.311616752,0.827139801,1.73729859,3.76815745],"color":null}];
    const stacked = true;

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
        axisPointer: {
          type: 'shadow'
        },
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
        name: "Inbetriebnahmejahr (2026* bis 26. September)",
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
          color: colors.textColor,
          ...(chartDom.clientWidth < 600 ? {
            // Keep every year, incl. the marked last one, visible on phones.
            interval: 0,
            formatter: (value) => '’' + String(value).slice(2)
          } : {})
        },
        splitLine: {
          lineStyle: {
            color: colors.splitLineColor
          }
        }
      },
      yAxis: {
        type: 'value',
        name: "Speicherkapazität (GWh)",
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
        type: 'bar',
        stack: stacked ? 'total' : undefined,
        itemStyle: {
          color: series.color || colors.defaultColors[index % colors.defaultColors.length],
          borderRadius: stacked ? 0 : [3, 3, 0, 0]
        }
      })),
      grid: {
        left: '10%',
        right: '10%',
        bottom: '15%',
        top: '18%'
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