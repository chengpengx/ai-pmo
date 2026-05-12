import ReactECharts from 'echarts-for-react';
import { Card, Row, Col, Statistic, Progress } from 'antd';
import { FireOutlined } from '@ant-design/icons';

interface BurndownData {
  totalHours: number;
  doneHours: number;
  remainingHours: number;
  totalDays: number;
  idealBurndown: { date: string; hours: number }[];
  actualBurndown: { date: string; hours: number }[];
  taskDistribution: { status: string; count: number; hours: number }[];
  summary: { totalTasks: number; completedTasks: number; blockedTasks: number; inProgressTasks: number };
}

const STATUS_LABEL: Record<string, string> = {
  todo: '待办', in_progress: '进行中', review: '评审中', done: '已完成', blocked: '已阻塞',
};
const STATUS_COLOR: Record<string, string> = {
  todo: '#d9d9d9', in_progress: '#1890ff', review: '#faad14', done: '#52c41a', blocked: '#ff4d4f',
};

export default function BurndownChart({ data }: { data: BurndownData }) {
  const { totalHours, doneHours, remainingHours, idealBurndown, actualBurndown, taskDistribution, summary } = data;
  const pct = totalHours > 0 ? Math.round((doneHours / totalHours) * 100) : 0;

  const option = {
    tooltip: { trigger: 'axis' as const },
    legend: { data: ['理想燃尽', '实际剩余'] },
    grid: { left: 60, right: 30, top: 40, bottom: 30 },
    xAxis: {
      type: 'category' as const,
      data: actualBurndown.map(d => d.date.slice(5)), // MM-DD
      axisLabel: { rotate: 45, fontSize: 10, interval: Math.ceil(actualBurndown.length / 12) },
    },
    yAxis: { type: 'value' as const, name: '工时(h)', min: 0 },
    series: [
      {
        name: '理想燃尽', type: 'line', smooth: true, lineStyle: { type: 'dashed', color: '#999' },
        areaStyle: { color: 'rgba(150,150,150,0.05)' },
        data: idealBurndown.map(d => d.hours),
      },
      {
        name: '实际剩余', type: 'line', smooth: true, lineStyle: { color: '#1890ff', width: 2 },
        areaStyle: { color: 'rgba(24,144,255,0.1)' },
        itemStyle: { color: '#1890ff' },
        data: actualBurndown.map(d => d.hours),
      },
    ],
  };

  // 任务分布饼图
  const pieOption = {
    tooltip: { trigger: 'item' as const, formatter: '{b}: {c}h ({d}%)' },
    series: [{
      type: 'pie', radius: ['40%', '70%'],
      data: taskDistribution.map(t => ({
        name: STATUS_LABEL[t.status] || t.status,
        value: t.hours || 0,
        itemStyle: { color: STATUS_COLOR[t.status] || '#ccc' },
      })),
      label: { formatter: '{b}\n{d}%' },
    }],
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 统计卡片 */}
      <Row gutter={16}>
        <Col span={6}><Card size="small"><Statistic title="总工时" value={totalHours} suffix="h" /></Card></Col>
        <Col span={6}><Card size="small"><Statistic title="已完成" value={doneHours} suffix="h" valueStyle={{ color: '#52c41a' }} /></Card></Col>
        <Col span={6}><Card size="small"><Statistic title="剩余" value={remainingHours} suffix="h" valueStyle={{ color: '#ff4d4f' }} /></Card></Col>
        <Col span={6}><Card size="small">
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>完成进度</div>
            <Progress type="circle" percent={pct} size={64} strokeColor={pct >= 70 ? '#52c41a' : pct >= 40 ? '#faad14' : '#ff4d4f'} />
          </div>
        </Card></Col>
      </Row>

      {/* 燃尽图 */}
      <Card title={<><FireOutlined /> 燃尽图</>}>
        <ReactECharts option={option} style={{ height: 320 }} notMerge />
      </Card>

      {/* 任务分布 + 摘要 */}
      <Row gutter={16}>
        <Col span={12}>
          <Card title="任务工时分布" size="small">
            <ReactECharts option={pieOption} style={{ height: 240 }} notMerge />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="任务概况" size="small">
            <Row gutter={[16, 16]}>
              <Col span={8}><Statistic title="总任务" value={summary.totalTasks} /></Col>
              <Col span={8}><Statistic title="已完成" value={summary.completedTasks} valueStyle={{ color: '#52c41a' }} /></Col>
              <Col span={8}><Statistic title="进行中" value={summary.inProgressTasks} valueStyle={{ color: '#1890ff' }} /></Col>
              <Col span={8}><Statistic title="已阻塞" value={summary.blockedTasks} valueStyle={{ color: '#ff4d4f' }} /></Col>
              <Col span={8}><Statistic title="待办" value={summary.totalTasks - summary.completedTasks - summary.inProgressTasks - summary.blockedTasks} /></Col>
              <Col span={8}><Statistic title="总天数" value={data.totalDays} suffix="天" /></Col>
            </Row>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
