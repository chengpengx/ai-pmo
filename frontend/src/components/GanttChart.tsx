import ReactECharts from 'echarts-for-react';
import type { GanttData } from '../types';

const STATUS_COLOR: Record<string, string> = {
  not_started: '#d9d9d9',
  in_progress: '#1890ff',
  completed: '#52c41a',
  blocked: '#ff4d4f',
};

export default function GanttChart({ data }: { data: GanttData[] }) {
  if (!data.length) return <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>暂无项目时间线数据</div>;

  // 收集所有日期
  const allDates: number[] = [];
  data.forEach(p => {
    allDates.push(new Date(p.startDate).getTime());
    allDates.push(new Date(p.endDate).getTime());
    p.phases.forEach(ph => {
      if (ph.startDate) allDates.push(new Date(ph.startDate).getTime());
      if (ph.endDate) allDates.push(new Date(ph.endDate).getTime());
    });
  });
  const minDate = Math.min(...allDates);
  const maxDate = Math.max(...allDates);

  // 构建Y轴类别：项目名 + 阶段名
  const categories: string[] = [];
  const projectSeries: Array<{
    name: string;
    type: 'custom';
    renderItem: (params: any, api: any) => any;
    data: number[][];
    itemStyle: { color: string; opacity?: number };
    encode: { x: number[]; y: number };
    z: number;
  }> = [];

  data.forEach(p => {
    categories.push(p.name);
    // 项目条
    projectSeries.push({
      name: p.name,
      type: 'custom',
      renderItem: (_params: any, api: any) => {
        const categoryIndex = api.value(1);
        const start = api.coord([api.value(2), categoryIndex]);
        const end = api.coord([api.value(3), categoryIndex]);
        const barHeight = api.size([0, 1])[1] * 0.4;
        const rectShape = {
          x: start[0],
          y: start[1] - barHeight / 2,
          width: end[0] - start[0],
          height: barHeight,
          r: 3,
        };
        return {
          type: 'rect',
          shape: rectShape,
          style: {
            fill: '#1890ff',
            opacity: 0.25,
          },
        };
      },
      data: [[0, categories.length - 1, new Date(p.startDate).getTime(), new Date(p.endDate).getTime()]],
      itemStyle: { color: '#1890ff', opacity: 0.25 },
      encode: { x: [2, 3], y: 1 },
      z: 1,
    });

    // 阶段条
    p.phases.forEach(ph => {
      categories.push(`  ${ph.name}`);
      const color = STATUS_COLOR[ph.status] || '#1890ff';
      projectSeries.push({
        name: ph.name,
        type: 'custom',
        renderItem: (_params: any, api: any) => {
          const categoryIndex = api.value(1);
          const start = api.coord([api.value(2), categoryIndex]);
          const end = api.coord([api.value(3), categoryIndex]);
          const barHeight = api.size([0, 1])[1] * 0.55;
          const rectShape = {
            x: start[0],
            y: start[1] - barHeight / 2,
            width: end[0] - start[0],
            height: barHeight,
            r: 2,
          };
          return {
            type: 'rect',
            shape: rectShape,
            style: {
              fill: color,
            },
          };
        },
        data: [[1, categories.length - 1, new Date(ph.startDate).getTime(), new Date(ph.endDate).getTime()]],
        itemStyle: { color },
        encode: { x: [2, 3], y: 1 },
        z: 2,
      });
    });
  });

  const option = {
    tooltip: {
      formatter: (params: any) => {
        const d = params.data;
        const start = new Date(d[2]).toLocaleDateString('zh-CN');
        const end = new Date(d[3]).toLocaleDateString('zh-CN');
        return `${params.seriesName}<br/>${start} ~ ${end}`;
      },
    },
    dataZoom: [
      { type: 'slider', xAxisIndex: 0, bottom: 10, height: 20 },
    ],
    grid: { left: 160, right: 30, top: 10, bottom: 50 },
    xAxis: {
      type: 'time',
      min: minDate,
      max: maxDate,
      axisLabel: { formatter: '{yyyy}-{MM}' },
    },
    yAxis: {
      type: 'category',
      data: categories,
      axisLabel: { fontSize: 11 },
      splitLine: { show: true, lineStyle: { type: 'dashed' } },
    },
    series: projectSeries,
  };

  // 动态计算高度
  const height = Math.max(300, categories.length * 36 + 60);

  return <ReactECharts option={option} style={{ height }} notMerge />;
}
