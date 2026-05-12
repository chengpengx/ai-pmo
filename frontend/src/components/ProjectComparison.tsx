import ReactECharts from 'echarts-for-react';
import { Table } from 'antd';
import type { ProjectComparison as ComparisonData } from '../types';

const AI_TYPE_MAP: Record<string, string> = {
  classification: '分类',
  generation: '生成式',
  embedding: '嵌入',
  agent: 'Agent',
  multimodal: '多模态',
  other: '其他',
};

export default function ProjectComparison({ data }: { data: ComparisonData[] }) {
  if (!data.length) return <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>暂无项目对比数据</div>;

  // 雷达图
  const indicators = [
    { name: '进度', max: 100 },
    { name: '健康度', max: 100 },
    { name: '任务完成', max: 100 },
    { name: '资源利用率', max: 100 },
  ];

  const radarOption = {
    tooltip: {},
    legend: {
      data: data.map(d => d.name),
      bottom: 0,
    },
    radar: {
      indicator: indicators,
      shape: 'polygon' as const,
      splitNumber: 4,
      axisName: { fontSize: 12 },
    },
    series: [{
      type: 'radar',
      data: data.map((d, i) => ({
        value: [d.progress, d.healthScore, d.taskCompletion, d.resourceUtilization],
        name: d.name,
        areaStyle: { opacity: 0.1 },
      })),
    }],
  };

  // 预算使用率柱状图
  const budgetOption = {
    tooltip: { trigger: 'axis' as const, formatter: '{b}: {c}%' },
    grid: { left: 120, right: 30, top: 20, bottom: 40 },
    xAxis: { type: 'value' as const, max: 120, axisLabel: { formatter: '{value}%' } },
    yAxis: { type: 'category' as const, data: data.map(d => d.name) },
    series: [{
      type: 'bar',
      data: data.map(d => ({
        value: d.budgetUsage,
        itemStyle: {
          color: d.budgetUsage > 90 ? '#ff4d4f' : d.budgetUsage > 70 ? '#faad14' : '#52c41a',
          borderRadius: [0, 4, 4, 0],
        },
      })),
      barMaxWidth: 24,
      markLine: {
        silent: true,
        data: [{ xAxis: 100, label: { formatter: '预算线', position: 'end' }, lineStyle: { color: '#ff4d4f', type: 'dashed' } }],
      },
    }],
  };

  // 对比表格
  const columns = [
    { title: '项目', dataIndex: 'name', key: 'name', width: 160 },
    { title: 'AI类型', dataIndex: 'aiType', key: 'aiType', width: 90, render: (v: string) => AI_TYPE_MAP[v] || v },
    { title: '进度', dataIndex: 'progress', key: 'progress', width: 80, render: (v: number) => v + '%' },
    { title: '健康度', dataIndex: 'healthScore', key: 'healthScore', width: 80, render: (v: number) => v + '' },
    { title: '任务完成', dataIndex: 'taskCompletion', key: 'taskCompletion', width: 90, render: (v: number) => v + '%' },
    { title: '未解决风险', dataIndex: 'openRisks', key: 'openRisks', width: 100, render: (v: number) => v + '个' },
    { title: '资源利用率', dataIndex: 'resourceUtilization', key: 'resourceUtilization', width: 100, render: (v: number) => v + '%' },
    { title: '预算使用', dataIndex: 'budgetUsage', key: 'budgetUsage', width: 90, render: (v: number) => v + '%' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div style={{ background: '#fff', padding: 16, borderRadius: 8 }}>
          <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 14 }}>项目综合能力雷达</div>
          <ReactECharts option={radarOption} style={{ height: 320 }} />
        </div>
        <div style={{ background: '#fff', padding: 16, borderRadius: 8 }}>
          <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 14 }}>预算使用率对比</div>
          <ReactECharts option={budgetOption} style={{ height: 320 }} />
        </div>
      </div>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={data}
        pagination={false}
        size="small"
        bordered
      />
    </div>
  );
}
