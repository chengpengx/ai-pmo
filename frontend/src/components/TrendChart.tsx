import ReactECharts from 'echarts-for-react';
import { Card, Row, Col, Statistic, Tag, Table } from 'antd';
import { LineChartOutlined } from '@ant-design/icons';

interface TrendData {
  projectId: number;
  metricsSeries: Array<{
    name: string;
    category: string;
    unit: string;
    target: number;
    data: Array<{ date: string; value: number }>;
  }>;
  categorySummary: Record<string, {
    metrics: Array<{ name: string; latest: number; target: number; metPercent: number }>;
    avgTargetMet: number;
  }>;
  monthlyActivities: Array<{ month: string; count: number; tasksCompleted: number; risksIdentified: number; statusChanges: number }>;
  totalMetrics: number;
}

const CATEGORY_LABEL: Record<string, string> = {
  accuracy: '准确率', latency: '延迟', cost: '成本', data_quality: '数据质量', user_satisfaction: '用户满意度', other: '其他',
};
const CATEGORY_COLOR: Record<string, string> = {
  accuracy: '#52c41a', latency: '#1890ff', cost: '#ff4d4f', data_quality: '#722ed1', user_satisfaction: '#faad14', other: '#999',
};

export default function TrendChart({ data }: { data: TrendData }) {
  const { metricsSeries, categorySummary, monthlyActivities } = data;

  // 主趋势图：所有指标时间序列
  const trendOption = {
    tooltip: { trigger: 'axis' as const },
    legend: { type: 'scroll' as const, bottom: 0 },
    grid: { left: 60, right: 30, top: 40, bottom: 60 },
    xAxis: {
      type: 'category' as const,
      data: [...new Set(metricsSeries.flatMap(s => s.data.map(d => d.date)))].sort(),
    },
    yAxis: { type: 'value' as const, name: '值' },
    series: metricsSeries.map(s => ({
      name: s.name,
      type: 'line' as const,
      smooth: true,
      lineStyle: { width: 2 },
      data: s.data.map(d => d.value),
      markLine: s.target > 0 ? {
        silent: true,
        data: [{ yAxis: s.target, name: '目标', lineStyle: { type: 'dashed' as const, color: '#ff4d4f' } }],
      } : undefined,
    })),
  };

  // 类别达标率柱状图
  const catNames = Object.keys(categorySummary);
  const catOption = {
    tooltip: { trigger: 'axis' as const },
    grid: { left: 80, right: 30, top: 30, bottom: 30 },
    xAxis: { type: 'value' as const, max: 100, name: '达标率%' },
    yAxis: { type: 'category' as const, data: catNames.map(c => CATEGORY_LABEL[c] || c) },
    series: [{
      type: 'bar' as const,
      data: catNames.map(c => ({
        value: categorySummary[c].avgTargetMet,
        itemStyle: { color: categorySummary[c].avgTargetMet >= 80 ? '#52c41a' : categorySummary[c].avgTargetMet >= 50 ? '#faad14' : '#ff4d4f', borderRadius: [0, 4, 4, 0] },
      })),
      barWidth: 20,
      label: { show: true, position: 'right' as const, formatter: '{c}%' },
    }],
  };

  // 月度活动趋势
  const actOption = monthlyActivities.length > 0 ? {
    tooltip: { trigger: 'axis' as const },
    legend: { bottom: 0 },
    grid: { left: 50, right: 20, top: 20, bottom: 40 },
    xAxis: { type: 'category' as const, data: monthlyActivities.map(a => a.month) },
    yAxis: { type: 'value' as const },
    series: [
      { name: '任务完成', type: 'bar', stack: 'total', data: monthlyActivities.map(a => a.tasksCompleted), itemStyle: { color: '#52c41a' } },
      { name: '风险识别', type: 'bar', stack: 'total', data: monthlyActivities.map(a => a.risksIdentified), itemStyle: { color: '#ff4d4f' } },
      { name: '状态变更', type: 'bar', stack: 'total', data: monthlyActivities.map(a => a.statusChanges), itemStyle: { color: '#1890ff' } },
    ],
  } : null;

  // 类别指标明细表
  const catColumns = [
    { title: '类别', dataIndex: 'category', key: 'category', render: (v: string) => <Tag color={CATEGORY_COLOR[v]}>{CATEGORY_LABEL[v] || v}</Tag> },
    { title: '指标', dataIndex: 'name', key: 'name' },
    { title: '最新值', dataIndex: 'latest', key: 'latest', render: (v: number) => typeof v === 'number' ? v.toFixed(4) : v },
    { title: '目标', dataIndex: 'target', key: 'target', render: (v: number) => typeof v === 'number' ? v.toFixed(4) : v },
    { title: '达标率', dataIndex: 'metPercent', key: 'metPercent', render: (v: number) => <Tag color={v >= 80 ? 'green' : v >= 50 ? 'orange' : 'red'}>{v}%</Tag> },
  ];
  const catRows: any[] = [];
  Object.entries(categorySummary).forEach(([cat, cs]) => {
    cs.metrics.forEach((m, i) => catRows.push({ key: `${cat}-${i}`, category: i === 0 ? cat : '', name: m.name, latest: m.latest, target: m.target, metPercent: m.metPercent }));
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 统计卡片 */}
      <Row gutter={16}>
        <Col span={8}><Card size="small"><Statistic title="监控指标数" value={data.totalMetrics} prefix={<LineChartOutlined />} /></Card></Col>
        <Col span={8}><Card size="small"><Statistic title="指标类别" value={catNames.length} suffix="类" /></Card></Col>
        <Col span={8}><Card size="small">
          <Statistic title="平均达标率" value={catNames.length > 0 ? Math.round(catNames.reduce((s, c) => s + categorySummary[c].avgTargetMet, 0) / catNames.length) : 0} suffix="%" valueStyle={{ color: '#1890ff' }} />
        </Card></Col>
      </Row>

      {/* 主趋势图 */}
      <Card title="指标趋势" extra={<Tag color="blue">{data.totalMetrics}条指标</Tag>}>
        <ReactECharts option={trendOption} style={{ height: 360 }} notMerge />
      </Card>

      <Row gutter={16}>
        {/* 类别达标率 */}
        <Col span={12}>
          <Card title="各类别达标率" size="small">
            <ReactECharts option={catOption} style={{ height: 200 }} notMerge />
          </Card>
        </Col>
        {/* 月度活动 */}
        <Col span={12}>
          {actOption ? (
            <Card title="月度活动" size="small">
              <ReactECharts option={actOption} style={{ height: 200 }} notMerge />
            </Card>
          ) : (
            <Card title="月度活动" size="small"><div style={{ textAlign: 'center', color: '#999', padding: 40 }}>暂无活动数据</div></Card>
          )}
        </Col>
      </Row>

      {/* 指标明细表 */}
      <Card title="指标达标明细" size="small">
        <Table rowKey="key" columns={catColumns} dataSource={catRows} pagination={false} size="small" />
      </Card>
    </div>
  );
}
