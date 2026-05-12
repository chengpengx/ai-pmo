import { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Tag, Spin, message, Tooltip, Progress, List } from 'antd';
import {
  ProjectOutlined,
  PlayCircleOutlined,
  HeartOutlined,
  DollarOutlined,
  TeamOutlined,
  WarningOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { getDashboardStats, getDashboardAlerts, getWorkloadMatrix } from '../../api/dashboard';
import type { DashboardStats, Alert, WorkloadMatrixData } from '../../types';
import { PROJECT_STATUS_MAP } from '../../types';

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [workload, setWorkload] = useState<WorkloadMatrixData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [statsData, alertsData, workloadData] = await Promise.all([
          getDashboardStats(),
          getDashboardAlerts(),
          getWorkloadMatrix(),
        ]);
        setStats(statsData);
        setAlerts(alertsData);
        setWorkload(workloadData);
      } catch (err) {
        message.error('加载仪表盘数据失败');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 120 }}>
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  if (!stats) return null;

  // ===================== ECharts 配置 =====================

  // 健康度仪表盘
  const healthGaugeOption = {
    series: [
      {
        type: 'gauge',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 100,
        splitNumber: 10,
        itemStyle: {
          color: stats.averageHealthScore >= 80
            ? '#52c41a'
            : stats.averageHealthScore >= 60
              ? '#faad14'
              : '#ff4d4f',
        },
        progress: {
          show: true,
          width: 18,
        },
        pointer: { show: false },
        axisLine: {
          lineStyle: {
            width: 18,
            color: [[0.6, '#ff4d4f'], [0.8, '#faad14'], [1, '#52c41a']],
          },
        },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        title: {
          show: true,
          offsetCenter: [0, '30%'],
          fontSize: 14,
          color: '#8c8c8c',
        },
        detail: {
          valueAnimation: true,
          fontSize: 36,
          offsetCenter: [0, '10%'],
          formatter: '{value}',
          color: 'inherit',
        },
        data: [{ value: stats.averageHealthScore, name: '平均健康度' }],
      },
    ],
  };

  // 风险矩阵热力图
  const riskMatrix = stats.riskMatrix || {};
  const probLabels = ['low', 'medium', 'high'];
  const impactLabels = ['low', 'medium', 'high'];
  const riskHeatmapData: [number, number, number][] = [];
  const riskHeatmapLabels: { name: string }[][] = [];
  for (let pi = 0; pi < 3; pi++) {
    riskHeatmapLabels[pi] = [];
    for (let ii = 0; ii < 3; ii++) {
      const val = riskMatrix[probLabels[pi]]?.[impactLabels[ii]] || 0;
      riskHeatmapData.push([ii, pi, val]);
      riskHeatmapLabels[pi][ii] = { name: val.toString() };
    }
  }

  const riskHeatmapOption = {
    tooltip: {
      position: 'top',
      formatter: (params: { data: [number, number, number] }) => {
        const [, probIdx, val] = params.data;
        const probText = ['低', '中', '高'][probIdx] || '';
        const impactText = ['低', '中', '高'][probIdx] || '';
        return `概率: ${probText}<br/>影响: ${impactText}<br/>数量: ${val}`;
      },
    },
    grid: { left: 60, right: 40, top: 10, bottom: 40 },
    xAxis: {
      type: 'category',
      data: ['低影响', '中影响', '高影响'],
      splitArea: { show: true },
    },
    yAxis: {
      type: 'category',
      data: ['低概率', '中概率', '高概率'],
      splitArea: { show: true },
    },
    visualMap: {
      min: 0,
      max: Math.max(1, ...riskHeatmapData.map(d => d[2])),
      calculable: true,
      orient: 'vertical',
      right: 0,
      top: 'center',
      inRange: {
        color: ['#e6f7ff', '#1890ff', '#fa541c', '#f5222d'],
      },
    },
    series: [
      {
        type: 'heatmap',
        data: riskHeatmapData,
        label: {
          show: true,
          fontSize: 14,
          fontWeight: 'bold',
        },
        emphasis: {
          itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.5)' },
        },
      },
    ],
  };

  // 人力负荷热力图
  const workloadHeatmapOption = workload && workload.projects.length > 0
    ? {
        tooltip: {
          position: 'top',
          formatter: (params: { data: [number, number, number] }) => {
            const projIdx = params.data[0];
            const memIdx = params.data[1];
            const util = workload.utilizationMatrix[projIdx]?.[memIdx] || 0;
            const allocated = workload.matrix[projIdx]?.[memIdx] || 0;
            return `${workload.projects[projIdx]} × ${workload.members[memIdx]}<br/>分配: ${allocated}<br/>利用率: ${util}%`;
          },
        },
        grid: { left: 120, right: 80, top: 10, bottom: 60 },
        xAxis: {
          type: 'category',
          data: workload.members,
          axisLabel: { rotate: 30, fontSize: 11 },
          splitArea: { show: true },
        },
        yAxis: {
          type: 'category',
          data: workload.projects,
          axisLabel: { fontSize: 11 },
          splitArea: { show: true },
        },
        visualMap: {
          min: 0,
          max: 100,
          calculable: true,
          orient: 'vertical',
          right: 0,
          top: 'center',
          inRange: {
            color: ['#e6fffb', '#13c2c2', '#faad14', '#ff4d4f'],
          },
        },
        series: [
          {
            type: 'heatmap',
            data: workload.utilizationMatrix.flatMap((row, pi) =>
              row.map((val, mi) => [mi, pi, val] as [number, number, number])
            ),
            label: {
              show: true,
              formatter: (params: { data: [number, number, number] }) => `${params.data[2]}%`,
              fontSize: 10,
            },
            emphasis: {
              itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' },
            },
          },
        ],
      }
    : null;

  // ===================== 工具函数 =====================

  const formatMoney = (val: number) => {
    if (val >= 10000) return `${(val / 10000).toFixed(1)}万`;
    return val.toLocaleString();
  };

  const isOverdue = (endDate: string, status: string) => {
    if (!endDate || status === 'completed') return false;
    return new Date(endDate) < new Date();
  };

  const getProgressColor = (progress: number, endDate: string, status: string) => {
    if (isOverdue(endDate, status) && progress < 100) return '#ff4d4f';
    if (progress >= 80) return '#52c41a';
    if (progress >= 50) return '#1890ff';
    return '#faad14';
  };

  const severityColor: Record<string, string> = {
    high: 'red',
    medium: 'orange',
    low: 'blue',
  };

  const severityLabel: Record<string, string> = {
    high: '高',
    medium: '中',
    low: '低',
  };

  // ===================== 渲染 =====================

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* ===== 第一行：核心指标卡片 ===== */}
      <Row gutter={16}>
        <Col xs={24} sm={12} md={6} lg={5}>
          <Card hoverable>
            <Statistic
              title="项目总数"
              value={stats.totalProjects}
              prefix={<ProjectOutlined />}
            />
            <div style={{ color: '#8c8c8c', fontSize: 12, marginTop: 4 }}>
              进行中 {stats.activeProjects} · 已完成 {stats.completedProjects}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6} lg={5}>
          <Card hoverable>
            <Statistic
              title="平均健康度"
              value={stats.averageHealthScore}
              suffix="/ 100"
              prefix={<HeartOutlined />}
              valueStyle={{
                color: stats.averageHealthScore >= 80
                  ? '#52c41a'
                  : stats.averageHealthScore >= 60
                    ? '#faad14'
                    : '#ff4d4f',
              }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6} lg={5}>
          <Card hoverable>
            <Statistic
              title="预算使用率"
              value={stats.budgetUsageRate}
              suffix="%"
              prefix={<DollarOutlined />}
              valueStyle={{ color: stats.budgetUsageRate > 90 ? '#ff4d4f' : '#1890ff' }}
            />
            <div style={{ color: '#8c8c8c', fontSize: 12, marginTop: 4 }}>
              总预算 {formatMoney(stats.totalBudget)} · 已花 {formatMoney(stats.totalSpent)}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6} lg={5}>
          <Card hoverable>
            <Statistic
              title="人力平均负荷"
              value={stats.averageWorkload}
              suffix="%"
              prefix={<TeamOutlined />}
              valueStyle={{ color: stats.averageWorkload > 100 ? '#ff4d4f' : '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6} lg={4}>
          <Card hoverable style={{ borderLeft: '3px solid #ff4d4f' }}>
            <Statistic
              title="未关闭风险"
              value={stats.riskStats?.open ?? 0}
              prefix={<WarningOutlined />}
              valueStyle={{ color: stats.riskStats?.open > 0 ? '#ff4d4f' : '#52c41a' }}
            />
            <div style={{ color: '#8c8c8c', fontSize: 12, marginTop: 4 }}>
              高 {stats.riskStats?.high ?? 0} · 中 {stats.riskStats?.medium ?? 0} · 低 {stats.riskStats?.low ?? 0}
            </div>
          </Card>
        </Col>
      </Row>

      {/* ===== 第二行：健康度仪表盘 + 风险矩阵 ===== */}
      <Row gutter={16}>
        <Col xs={24} lg={12}>
          <Card title="📊 项目健康度" extra={stats.healthDistribution && (
            <span style={{ fontSize: 13 }}>
              <Tag color="green">健康 {stats.healthDistribution.healthy}</Tag>
              <Tag color="orange">警告 {stats.healthDistribution.warning}</Tag>
              <Tag color="red">危险 {stats.healthDistribution.danger}</Tag>
            </span>
          )}>
            <ReactECharts option={healthGaugeOption} style={{ height: 280 }} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="⚡ 风险矩阵（概率 × 影响）">
            <ReactECharts option={riskHeatmapOption} style={{ height: 280 }} />
          </Card>
        </Col>
      </Row>

      {/* ===== 第三行：项目进度一览 ===== */}
      <Card title="📋 项目进度与预算一览">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {stats.projectProgressList.map((proj) => {
            const overdue = isOverdue(proj.endDate, proj.status);
            const budgetRate = proj.budget > 0 ? Math.round(proj.spent / proj.budget * 100) : 0;
            const overBudget = budgetRate > 100;
            return (
              <div
                key={proj.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  padding: '8px 12px',
                  borderRadius: 6,
                  background: overdue ? '#fff1f0' : 'transparent',
                  borderBottom: '1px solid #f0f0f0',
                }}
              >
                {/* 项目名 & 状态 */}
                <div style={{ minWidth: 180, flexShrink: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    {proj.name}
                    {overdue && <Tag color="red" style={{ marginLeft: 6 }}>延期</Tag>}
                    {proj.status === 'completed' && <Tag color="green" style={{ marginLeft: 6 }}>已完成</Tag>}
                  </div>
                  <div style={{ color: '#8c8c8c', fontSize: 12 }}>
                    {PROJECT_STATUS_MAP[proj.status as keyof typeof PROJECT_STATUS_MAP] || proj.status}
                    {proj.endDate && ` · 截止 ${proj.endDate.slice(0, 10)}`}
                  </div>
                </div>

                {/* 进度条 */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: '#8c8c8c', width: 40, flexShrink: 0 }}>进度</span>
                    <Progress
                      percent={proj.progress}
                      strokeColor={getProgressColor(proj.progress, proj.endDate, proj.status)}
                      size="small"
                      format={(p) => `${p}%`}
                    />
                  </div>
                </div>

                {/* 预算消耗 */}
                <div style={{ width: 160, flexShrink: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: '#8c8c8c', width: 40, flexShrink: 0 }}>预算</span>
                    <Progress
                      percent={Math.min(budgetRate, 100)}
                      strokeColor={overBudget ? '#ff4d4f' : '#1890ff'}
                      size="small"
                      format={() => `${budgetRate}%`}
                    />
                  </div>
                  {overBudget && (
                    <div style={{ fontSize: 11, color: '#ff4d4f', marginTop: 2 }}>⚠ 超支</div>
                  )}
                </div>

                {/* 健康度 */}
                <Tooltip title="健康度">
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      border: '3px solid',
                      borderColor: proj.healthScore >= 80 ? '#52c41a' : proj.healthScore >= 60 ? '#faad14' : '#ff4d4f',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      color: proj.healthScore >= 80 ? '#52c41a' : proj.healthScore >= 60 ? '#faad14' : '#ff4d4f',
                      flexShrink: 0,
                    }}
                  >
                    {proj.healthScore}
                  </div>
                </Tooltip>
              </div>
            );
          })}
          {stats.projectProgressList.length === 0 && (
            <div style={{ textAlign: 'center', color: '#bfbfbf', padding: 24 }}>暂无项目数据</div>
          )}
        </div>
      </Card>

      {/* ===== 第四行：人力负荷热力图 + 最新预警 ===== */}
      <Row gutter={16}>
        <Col xs={24} lg={14}>
          <Card title="👥 人力负荷热力图">
            {workloadHeatmapOption ? (
              <ReactECharts option={workloadHeatmapOption} style={{ height: 300 }} />
            ) : (
              <div style={{ textAlign: 'center', color: '#bfbfbf', padding: 60 }}>暂无人力数据</div>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="🚨 最新预警" extra={<span style={{ fontSize: 12, color: '#8c8c8c' }}>最近 5 条</span>}>
            <List
              dataSource={alerts.slice(0, 5)}
              locale={{ emptyText: '暂无预警' }}
              renderItem={(item) => (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <span>
                        <Tag color={severityColor[item.severity]} style={{ marginRight: 4 }}>
                          {severityLabel[item.severity] ?? item.severity}
                        </Tag>
                        {item.projectName}
                      </span>
                    }
                    description={
                      <span style={{ fontSize: 13 }}>
                        {item.message}
                        <br />
                        <span style={{ color: '#bfbfbf', fontSize: 12 }}>
                          <ClockCircleOutlined style={{ marginRight: 4 }} />
                          {item.createdAt ? item.createdAt.slice(0, 16) : '-'}
                        </span>
                      </span>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
