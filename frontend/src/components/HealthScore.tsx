import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { getHealthColor } from '../utils';

interface HealthScoreProps {
  score: number;
  size?: number;
}

export default function HealthScore({ score, size = 80 }: HealthScoreProps) {
  const color = getHealthColor(score);

  const option = useMemo(
    () => ({
      series: [
        {
          type: 'gauge',
          startAngle: 90,
          endAngle: -270,
          radius: '90%',
          pointer: { show: false },
          progress: {
            show: true,
            overlap: false,
            roundCap: true,
            clip: false,
            itemStyle: { color },
          },
          axisLine: {
            lineStyle: {
              width: size * 0.12,
              color: [[1, '#f0f0f0']],
            },
          },
          splitLine: { show: false },
          axisTick: { show: false },
          axisLabel: { show: false },
          detail: {
            fontSize: size * 0.22,
            offsetCenter: [0, 0],
            valueAnimation: true,
            formatter: '{value}',
            color,
          },
          data: [{ value: score }],
        },
      ],
    }),
    [score, size, color],
  );

  return <ReactECharts option={option} style={{ width: size, height: size }} />;
}
