(function() {
  const chartDom = document.getElementById('windkraft-2026-zuschlagswert');
  if (!chartDom) {
    console.error('Chart container "windkraft-2026-zuschlagswert" not found');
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
    const seriesData = [{"key":"Zuschlagswert_ct_kWh","name":"Ø Zuschlagswert (ct/kWh)","data":[5.71,4.28,3.82,4.73,5.73,6.16,6.26,6.11,6.13,6.2,6.19,6.2,6.11,6.18,6.07,6.14,6.14,6.2,6.11,5.91,6,5.91,5.79,5.76,5.85,5.84,5.87,7.34,7.34,7.32,7.31,7.34,7.33,7.33,7.15,7,6.83,6.57,6.06,5.54,5.06,4.79,4.48],"color":"#1f4e5f","lineType":"solid","lineWidth":3,"showSymbol":true,"step":false,"z":2},{"key":"Hoechstwert_ct_kWh","name":"Zulässiger Höchstwert (ct/kWh)","data":[7,7,7,6.3,6.3,6.3,6.3,6.2,6.2,6.2,6.2,6.2,6.2,6.2,6.2,6.2,6.2,6.2,6.2,6.2,6,6,6,5.88,5.88,5.88,5.88,7.35,7.35,7.35,7.35,7.35,7.35,7.35,7.35,7.35,7.35,7.35,7.35,7.25,7.25,7.25,7.25],"color":"#bc6c4a","lineType":[6,5],"lineWidth":2,"showSymbol":false,"step":"end","z":3}];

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
        name: "ct/kWh",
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
        step: series.step,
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
        top: chartDom.clientWidth < 600 ? "24%" : '18%'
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