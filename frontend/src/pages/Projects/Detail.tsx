import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Card, Descriptions, Tabs, Statistic, Row, Col, Table, Tag, Progress,
  Breadcrumb, Spin, message, Button, Space,
} from 'antd';
import {
  HomeOutlined,
  ProjectOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import type { Project, Phase, Task, Risk, Resource, Metric, TaskStatus, ProjectStats } from '../../types';
import {
  PROJECT_STATUS_MAP,
  PHASE_STATUS_MAP,
  PRIORITY_MAP,
  RISK_STATUS_MAP,
  RESOURCE_TYPE_MAP,
} from '../../types';
import { getProject, getPhases } from '../../api/projects';
import { getTasks, updateTask } from '../../api/tasks';
import { getRisks } from '../../api/risks';
import { getResources } from '../../api/resources';
import { getMetrics } from '../../api/metrics';
import { getStatusColor, getPriorityColor, getHealthColor, formatMoney, formatDate, getUtilization, getResourceTypeColor } from '../../utils';
import HealthScore from '../../components/HealthScore';
import TaskBoard from '../../components/TaskBoard';
import RiskMatrix from '../../components/RiskMatrix';
import MetricChart from '../../components/MetricChart';
import BurndownChart from '../../components/BurndownChart';
import TrendChart from '../../components/TrendChart';
import MilestonePanel from '../../components/MilestonePanel';
import RequirementPanel from '../../components/RequirementPanel';
import DefectPanel from '../../components/DefectPanel';
import BadcasePanel from '../../components/BadcasePanel';
import DatasetPanel from '../../components/DatasetPanel';
import MemberPanel from '../../components/MemberPanel';
import { getBurndownData, type BurndownData } from '../../api/burndown';
import { getTrendData, type TrendData } from '../../api/trends';
import { getMilestones } from '../../api/milestones';
import type { Milestone } from '../../api/milestones';
import { getRequirements } from '../../api/requirements';
import { getDefects } from '../../api/defects';
import { getBadcases } from '../../api/badcases';
import { getDatasets } from '../../api/datasets';
import { getMembers } from '../../api/members';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<(Project & { phases: Phase[]; stats: ProjectStats }) | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [burndownData, setBurndownData] = useState<BurndownData | null>(null);
  const [trendData, setTrendData] = useState<TrendData | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [requirements, setRequirements] = useState<any[]>([]);
  const [defects, setDefects] = useState<any[]>([]);
  const [badcases, setBadcases] = useState<any[]>([]);
  const [datasets, setDatasets] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);

  const fetchAll = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [proj, t, r, res, m, bd, tr, ms, reqs, defs, bcs, dss, mems] = await Promise.all([
        getProject(id),
        getTasks(id),
        getRisks(id),
        getResources(id),
        getMetrics(id),
        getBurndownData(Number(id)).catch(() => null),
        getTrendData(Number(id)).catch(() => null),
        getMilestones(id).then(res => res.list || []).catch(() => []),
        getRequirements(id).catch(() => []),
        getDefects(id).catch(() => []),
        getBadcases(id).catch(() => []),
        getDatasets(id).catch(() => []),
        getMembers(id).catch(() => []),
      ]);
      setProject(proj as Project & { phases: Phase[]; stats: ProjectStats });
      setTasks(Array.isArray(t) ? t : []);
      setRisks(Array.isArray(r) ? r : []);
      setResources(Array.isArray(res) ? res : []);
      setMetrics(Array.isArray(m) ? m : []);
      if (bd && typeof bd === 'object' && 'totalHours' in bd) setBurndownData(bd);
      if (tr && typeof tr === 'object' && 'metricsSeries' in tr) setTrendData(tr);
      setMilestones(Array.isArray(ms) ? ms : []);
      setRequirements(Array.isArray(reqs) ? reqs : []);
      setDefects(Array.isArray(defs) ? defs : []);
      setBadcases(Array.isArray(bcs) ? bcs : []);
      setDatasets(Array.isArray(dss) ? dss : []);
      setMembers(Array.isArray(mems) ? mems : []);
    } catch {
      message.error('加载项目详情失败');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleTaskUpdate = async (taskId: number, newStatus: TaskStatus) => {
    if (!id) return;
    try {
      await updateTask(id, String(taskId), { status: newStatus });
      message.success('任务状态已更新');
      fetchAll();
    } catch {
      message.error('更新失败');
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 120 }}>
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  if (!project) {
    return <div style={{ textAlign: 'center', padding: 120 }}>项目不存在</div>;
  }

  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const openRisks = risks.filter((r) => r.status === 'identified' || r.status === 'mitigating' || r.status === 'escalated').length;
  const avgResourceUtil = resources.length > 0
    ? Math.round(resources.reduce((sum, r) => sum + getUtilization(r.used, r.allocated), 0) / resources.length)
    : 0;

  // Phase columns
  const phaseColumns = [
    { title: '阶段', dataIndex: 'name', key: 'name' },
    { title: '顺序', dataIndex: 'order', key: 'order', width: 80 },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (val: string) => <Tag color={val === 'completed' ? 'success' : val === 'in_progress' ? 'processing' : val === 'blocked' ? 'error' : 'default'}>{PHASE_STATUS_MAP[val as keyof typeof PHASE_STATUS_MAP] ?? val}</Tag>,
    },
    {
      title: '进度',
      key: 'progress',
      width: 120,
      render: () => <Progress percent={Math.round(Math.random() * 100)} size="small" />,
    },
  ];

  // Risk columns
  const riskColumns = [
    { title: '风险描述', dataIndex: 'title', key: 'title' },
    { title: '类别', dataIndex: 'riskCategory', key: 'riskCategory', width: 100 },
    {
      title: '概率',
      dataIndex: 'probability',
      key: 'probability',
      width: 80,
      render: (val: string) => <Tag color={val === 'high' ? 'red' : val === 'medium' ? 'orange' : 'green'}>{val === 'high' ? '高' : val === 'medium' ? '中' : '低'}</Tag>,
    },
    {
      title: '影响',
      dataIndex: 'impact',
      key: 'impact',
      width: 80,
      render: (val: string) => <Tag color={val === 'high' ? 'red' : val === 'medium' ? 'orange' : 'green'}>{val === 'high' ? '高' : val === 'medium' ? '中' : '低'}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (val: string) => <Tag>{RISK_STATUS_MAP[val as keyof typeof RISK_STATUS_MAP] ?? val}</Tag>,
    },
    { title: '负责人', dataIndex: 'owner', key: 'owner', width: 80 },
    { title: '缓解措施', dataIndex: 'mitigation', key: 'mitigation', ellipsis: true },
  ];

  // Resource columns
  const resourceColumns = [
    { title: '名称', dataIndex: 'name', key: 'name' },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (val: string) => <Tag color={getResourceTypeColor(val as Resource['type'])}>{RESOURCE_TYPE_MAP[val as keyof typeof RESOURCE_TYPE_MAP] ?? val}</Tag>,
    },
    { title: '负责人', dataIndex: 'assignee', key: 'assignee', width: 100 },
    {
      title: '使用率',
      key: 'utilization',
      width: 200,
      render: (_: unknown, record: Resource) => (
        <div>
          <Progress
            percent={getUtilization(record.used, record.allocated)}
            size="small"
            status={getUtilization(record.used, record.allocated) > 90 ? 'exception' : 'active'}
          />
          <span style={{ fontSize: 12, color: '#8c8c8c' }}>
            {record.used} / {record.allocated} {record.unit}
          </span>
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (val: string) => (
        <Tag color={val === 'available' ? 'success' : val === 'overloaded' ? 'error' : 'processing'}>
          {val === 'available' ? '可用' : val === 'overloaded' ? '过载' : '使用中'}
        </Tag>
      ),
    },
  ];

  const tabItems = [
    {
      key: 'overview',
      label: '概览',
      children: (
        <div>
          <Row gutter={16} style={{ marginBottom: 24 }}>
            <Col span={6}>
              <Card>
                <Statistic title="任务总数" value={tasks.length} prefix={<ProjectOutlined />} />
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic
                  title="已完成任务"
                  value={completedTasks}
                  prefix={<CheckCircleOutlined />}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic
                  title="开放风险"
                  value={openRisks}
                  prefix={<WarningOutlined />}
                  valueStyle={{ color: openRisks > 0 ? '#ff4d4f' : '#52c41a' }}
                />
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic
                  title="资源利用率"
                  value={avgResourceUtil}
                  suffix="%"
                  prefix={<ThunderboltOutlined />}
                  valueStyle={{ color: avgResourceUtil > 85 ? '#ff4d4f' : '#1890ff' }}
                />
              </Card>
            </Col>
          </Row>
          <Card title="项目阶段">
            <Table
              rowKey="id"
              columns={phaseColumns}
              dataSource={project.phases || []}
              pagination={false}
              size="small"
            />
          </Card>
        </div>
      ),
    },
    {
      key: 'tasks',
      label: '任务',
      children: <TaskBoard tasks={tasks} onTaskUpdate={handleTaskUpdate} />,
    },
    {
      key: 'risks',
      label: '风险',
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card title="风险矩阵">
            <RiskMatrix risks={risks} />
          </Card>
          <Card title="风险列表">
            <Table
              rowKey="id"
              columns={riskColumns}
              dataSource={risks}
              pagination={false}
              size="small"
            />
          </Card>
        </div>
      ),
    },
    {
      key: 'resources',
      label: '资源',
      children: (
        <Card>
          <Table
            rowKey="id"
            columns={resourceColumns}
            dataSource={resources}
            pagination={false}
            size="small"
          />
        </Card>
      ),
    },
    {
      key: 'metrics',
      label: '指标',
      children: (
        <Card>
          <MetricChart metrics={metrics} />
        </Card>
      ),
    },
    {
      key: 'milestones',
      label: '里程碑',
      children: <MilestonePanel data={milestones} projectId={id!} onRefresh={fetchAll} />,
    },
    {
      key: 'requirements',
      label: '需求',
      children: <RequirementPanel data={requirements} projectId={id!} onRefresh={fetchAll} />,
    },
    {
      key: 'defects',
      label: '缺陷',
      children: <DefectPanel data={defects} projectId={id!} onRefresh={fetchAll} />,
    },
    {
      key: 'badcases',
      label: 'Badcase',
      children: <BadcasePanel data={badcases} projectId={id!} onRefresh={fetchAll} />,
    },
    {
      key: 'datasets',
      label: '数据',
      children: <DatasetPanel data={datasets} projectId={id!} onRefresh={fetchAll} />,
    },
    {
      key: 'members',
      label: '团队',
      children: <MemberPanel data={members} projectId={id!} onRefresh={fetchAll} />,
    },
    {
      key: 'burndown',
      label: '燃尽图',
      children: burndownData ? (
        <BurndownChart data={burndownData} />
      ) : (
        <Card><div style={{ textAlign: 'center', color: '#999', padding: 60 }}>暂无燃尽数据</div></Card>
      ),
    },
    {
      key: 'trends',
      label: '趋势',
      children: trendData ? (
        <TrendChart data={trendData} />
      ) : (
        <Card><div style={{ textAlign: 'center', color: '#999', padding: 60 }}>暂无趋势数据</div></Card>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Breadcrumb
        items={[
          { title: <Link to="/"><HomeOutlined /> 首页</Link> },
          { title: <Link to="/projects"><ProjectOutlined /> 项目管理</Link> },
          { title: project.name },
        ]}
      />

      <Card>
        <Row gutter={[24, 16]} align="middle">
          <Col flex="none">
            <HealthScore score={project.healthScore} size={100} />
          </Col>
          <Col flex="auto">
            <h2 style={{ margin: 0 }}>{project.name}</h2>
            <p style={{ color: '#8c8c8c', margin: '4px 0 12px' }}>{project.description}</p>
            <Descriptions size="small" column={3}>
              <Descriptions.Item label="状态">
                <Tag color={getStatusColor(project.status)}>{PROJECT_STATUS_MAP[project.status]}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="优先级">
                <Tag color={getPriorityColor(project.priority)}>{PRIORITY_MAP[project.priority]}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="部门">{project.department}</Descriptions.Item>
              <Descriptions.Item label="预算">{formatMoney(project.budget)}</Descriptions.Item>
              <Descriptions.Item label="已支出">{formatMoney(project.spent)}</Descriptions.Item>
              <Descriptions.Item label="进度">
                <Progress percent={project.progress} size="small" style={{ width: 120 }} />
              </Descriptions.Item>
              <Descriptions.Item label="开始日期">{formatDate(project.startDate)}</Descriptions.Item>
              <Descriptions.Item label="结束日期">{formatDate(project.endDate)}</Descriptions.Item>
              <Descriptions.Item label="负责人">
                <Space>
                  <Tag>{project.priority === 'high' ? '高优先级' : ''}</Tag>
                  <Tag color="blue">{project.aiType}</Tag>
                </Space>
              </Descriptions.Item>
            </Descriptions>
          </Col>
        </Row>
      </Card>

      <Card>
        <Tabs items={tabItems} defaultActiveKey="overview" />
      </Card>
    </div>
  );
}
