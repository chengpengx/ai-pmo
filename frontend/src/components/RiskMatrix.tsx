import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import type { Risk, RiskProbability, RiskImpact } from '../types';
import { RISK_PROBABILITY_MAP, RISK_IMPACT_MAP } from '../types';

interface RiskMatrixProps {
  risks: Risk[];
}

const probabilities: RiskProbability[] = ['high', 'medium', 'low'];
const impacts: RiskImpact[] = ['low', 'medium', 'high'];

function getColor(count: number, maxCount: number): string {
  if (count === 0) return '#f0f0f0';
  const intensity = count / Math.max(maxCount, 1);
  // 从浅黄到深红
  const r = Math.round(255);
  const g = Math.round(255 * (1 - intensity * 0.7));
  const b = Math.round(200 * (1 - intensity * 0.9));
  return `rgb(${r},${g},${b})`;
}

export default function RiskMatrix({ risks }: RiskMatrixProps) {
  const { matrix, maxCount } = useMemo(() => {
    const m: Record<string, number> = {};
    let mc = 0;
    for (const p of probabilities) {
      for (const i of impacts) {
        const key = `${p}-${i}`;
        const count = risks.filter(
          (r) => r.probability === p && r.impact === i,
        ).length;
        m[key] = count;
        if (count > mc) mc = count;
      }
    }
    return { matrix: m, maxCount: mc };
  }, [risks]);

  const option = useMemo(
    () => ({
      tooltip: {
        formatter(params: { data: number[] }) {
          const [, pIdx, iIdx, count] = params.data;
          return `${RISK_PROBABILITY_MAP[probabilities[pIdx] as RiskProbability]}概率 × ${RISK_IMPACT_MAP[impacts[iIdx] as RiskImpact]}影响: ${count}个风险`;
        },
      },
      grid: {
        left: 80,
        right: 40,
        top: 40,
        bottom: 60,
      },
      xAxis: {
        type: 'category',
        data: impacts.map((i) => RISK_IMPACT_MAP[i]),
        name: '影响',
        nameLocation: 'middle',
        nameGap: 36,
        splitArea: { show: true },
      },
      yAxis: {
        type: 'category',
        data: probabilities.map((p) => RISK_PROBABILITY_MAP[p]),
        name: '概率',
        nameLocation: 'middle',
        nameGap: 56,
        splitArea: { show: true },
      },
      series: [
        {
          type: 'scatter',
          symbolSize: (val: number[]) => Math.max(val[3] * 30 + 30, 30),
          data: probabilities.flatMap((p, pIdx) =>
            impacts.map((i, iIdx) => [iIdx, pIdx, matrix[`${p}-${i}`]]),
          ),
          itemStyle: {
            color: (params: { data: number[] }) => {
              const count = params.data[3] as number;
              return getColor(count, maxCount);
            },
          },
          label: {
            show: true,
            formatter: (params: { data: number[] }) => params.data[3],
            fontSize: 16,
            fontWeight: 'bold',
          },
        },
      ],
    }),
    [matrix, maxCount],
  );

  return <ReactECharts option={option} style={{ height: 320 }} />;
}
