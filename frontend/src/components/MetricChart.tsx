import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';

interface MetricChartProps {
  metrics: Array<{
    id: number;
    name: string;
    value: number;
    target: number;
    unit: string;
    recordDate: string;
    category: string;
    trend: string;
  }>;
}

export default function MetricChart({ metrics }: MetricChartProps) {
  const option = useMemo(() => {
    // 按 name 分组
    const grouped: Record<string, Array<{ date: string; value: number; target: number }>> = {};
    metrics.forEach((m) => {
      if (!grouped[m.name]) {
        grouped[m.name] = [];
      }
      grouped[m.name].push({ date: m.recordDate, value: m.value, target: m.target });
    });

    // 收集所有日期并排序
    const allDates = Array.from(new Set(metrics.map((m) => m.recordDate))).sort();

    // 构建系列
    const series = Object.entries(grouped).map(([name, items]) => {
      const dateValueMap: Record<string, number> = {};
      items.forEach((item) => {
        dateValueMap[item.date] = item.value;
      });

      return {
        name,
        type: 'line' as const,
        data: allDates.map((date) => dateValueMap[date] ?? null),
        smooth: true,
        connectNulls: true,
      };
    });

    // 取第一个有 target > 0 的指标做参考线
    const firstWithTarget = Object.entries(grouped).find(([, items]) =>
      items.some((item) => item.target > 0),
    );
    const targetValue = firstWithTarget
      ? firstWithTarget[1].find((item) => item.target > 0)?.target
      : undefined;

    // 取 unit
    const unit = metrics.length > 0 ? metrics[0].unit : '';

    return {
      tooltip: {
        trigger: 'axis' as const,
        formatter(params: Array<{ seriesName: string; value: number | null; marker: string; axisValue?: string }>) {
          if (!Array.isArray(params)) return '';
          let html = `<div>${params[0]?.axisValue ?? ''}</div>`;
          params.forEach((p) => {
            if (p.value !== null && p.value !== undefined) {
              html += `<div>${p.marker} ${p.seriesName}: <b>${p.value}${unit}</b></div>`;
            }
          });
          return html;
        },
      },
      legend: {
        data: Object.keys(grouped),
        bottom: 0,
      },
      grid: {
        left: 60,
        right: 30,
        top: 20,
        bottom: 40,
      },
      xAxis: {
        type: 'category' as const,
        data: allDates,
        axisLabel: {
          formatter: (val: string) => val.slice(0, 10),
        },
      },
      yAxis: {
        type: 'value' as const,
        axisLabel: {
          formatter: `{value}${unit}`,
        },
      },
      series,
      ...(targetValue !== undefined
        ? {
            markLine: {
              silent: true,
              data: [
                {
                  yAxis: targetValue,
                  lineStyle: { color: '#ff4d4f', type: 'dashed' as const },
                  label: {
                    formatter: `目标: ${targetValue}${unit}`,
                    position: 'insideEndTop' as const,
                  },
                },
              ],
            },
          }
        : {}),
    };
  }, [metrics]);

  // markLine 需要放在第一个 series 里
  const finalOption = useMemo(() => {
    const firstWithTarget = metrics.find((m) => m.target > 0);
    if (!firstWithTarget || option.series.length === 0) return option;

    const targetValue = firstWithTarget.target;
    const unit = metrics[0]?.unit ?? '';

    return {
      ...option,
      series: option.series.map((s: Record<string, unknown>, idx: number) =>
        idx === 0
          ? {
              ...s,
              markLine: {
                silent: true,
                data: [
                  {
                    yAxis: targetValue,
                    lineStyle: { color: '#ff4d4f', type: 'dashed' },
                    label: {
                      formatter: `目标: ${targetValue}${unit}`,
                      position: 'insideEndTop',
                    },
                  },
                ],
              },
            }
          : s,
      ),
    };
  }, [option, metrics]);

  if (metrics.length === 0) {
    return (
      <div style={{ textAlign: 'center', color: '#bfbfbf', padding: 48 }}>
        暂无指标数据
      </div>
    );
  }

  return <ReactECharts option={finalOption} style={{ height: 360 }} />;
}
