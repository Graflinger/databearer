(function() {
  const chartDom = document.getElementById('battery-storage-daily-price');
  if (!chartDom) {
    console.error('Chart container "battery-storage-daily-price" not found');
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
    const xData = ["00:00","01:00","02:00","03:00","04:00","05:00","06:00","07:00","08:00","09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00","18:00","19:00","20:00","21:00","22:00","23:00"];
    const seriesData = [{"key":"Preis_EUR_MWh","name":"Day-Ahead-Preis (EUR/MWh)","data":[150.360666667,141.834333333,136.290333333,133.079,133.394,143.286,171.26,188.501,170.635,132.551666667,99.197666667,69.002666667,48.302333333,37.942666667,41.701,58.12,86.044666667,136.715333333,194.671333333,248.932666667,234.049666667,198.777333333,181.413333333,163.497666667],"color":null}];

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
      
      xAxis: {
        type: 'category',
        data: xData,
        name: "Stunde (Europe/Berlin)",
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
        name: "Day-Ahead-Preis (EUR/MWh)",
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
        lineStyle: {
          width: 2.5,
          color: series.color || colors.defaultColors[index % colors.defaultColors.length]
        },
        itemStyle: {
          color: series.color || colors.defaultColors[index % colors.defaultColors.length]
        },
        symbolSize: 6
      })),
      grid: {
        left: '10%',
        right: '10%',
        bottom: '15%',
        top: '10%'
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