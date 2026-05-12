import { useState, useEffect } from 'react';
import {
  Card, Row, Col, Statistic, Table, Tag, Button, Space, Modal, Form, Input,
  Select, DatePicker, message, Popconfirm, Tooltip,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, ExclamationCircleOutlined,
  CheckCircleOutlined, ArrowUpOutlined, SyncOutlined, EyeOutlined,
  WarningOutlined, SafetyOutlined, RocketOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import type { Risk, RiskStats as ProjectRiskStats } from '../types';
import {
  RISK_STATUS_MAP, RISK_PROBABILITY_MAP, RISK_IMPACT_MAP,
} from '../types';
import { getRisks, getRiskStats, createRisk, updateRisk, deleteRisk, reviewRisk } from '../api/risks';
import RiskMatrix from './RiskMatrix';

const CATEGORY_MAP: Record<string, string> = {
  data_quality: '数据质量', model_performance: '模型性能', compute_resource: '算力资源',
  timeline: '进度', compliance: '合规', talent: '人才', requirement: '需求', other: '其他',
};
const CATEGORY_COLOR: Record<string, string> = {
  data_quality: 'red', model_performance: 'orange', compute_resource: 'purple',
  timeline: 'blue', compliance: 'volcano', talent: 'magenta', requirement: 'cyan', other: 'default',
};
const REVIEW_FREQ_MAP: Record<string, string> = { low: '低', medium: '中', high: '高' };
const PROBABILITY_COLOR: Record<string, string> = { high: 'red', medium: 'orange', low: 'green' };
const STATUS_ICON: Record<string, React.ReactNode> = {
  identified: <ExclamationCircleOutlined />, mitigating: <SyncOutlined spin />,
  escalated: <ArrowUpOutlined />, resolved: <CheckCircleOutlined />, closed: <CheckCircleOutlined />,
};

interface Props {
  data: Risk[];
  projectId: string;
  onRefresh: () => void;
}

/** 4个Kanban列定义 */
const KANBAN_COLS: { key: string; label: string; color: string }[] = [
  { key: 'identified', label: '已识别', color: '#1890ff' },
  { key: 'mitigating', label: '缓解中', color: '#faad14' },
  { key: 'escalated', label: '已升级', color: '#ff4d4f' },
  { key: 'resolved', label: '已解决', color: '#52c41a' },
];

export default function RiskPanel({ data, projectId, onRefresh }: Props) {
  const [stats, setStats] = useState<ProjectRiskStats | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Risk | null>(null);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [form] = Form.useForm();

  useEffect(() => {
    getRiskStats(projectId).then(setStats).catch(() => {});
  }, [projectId]);

  const openRisks = stats?.byStatus ? (stats.byStatus.identified || 0) + (stats.byStatus.mitigating || 0) + (stats.byStatus.escalated || 0) : data.filter(r => !['resolved', 'closed'].includes(r.status)).length;
  const highProb = stats?.byProbability?.high ?? data.filter(r => r.probability === 'high').length;
  const highImpact = stats?.byImpact?.high ?? data.filter(r => r.impact === 'high').length;
  const recentNew = stats?.recentNew ?? 0;

  const handleAdd = () => { setEditing(null); form.resetFields(); setModalOpen(true); };
  const handleEdit = (r: Risk) => {
    setEditing(r);
    form.setFieldsValue({
      ...r,
      dueDate: r.dueDate ? dayjs(r.dueDate) : null,
      lastReviewedAt: undefined,
    });
    setModalOpen(true);
  };
  const handleDelete = async (r: Risk) => {
    try { await deleteRisk(projectId, String(r.id)); message.success('已删除'); onRefresh(); } catch { message.error('删除失败'); }
  };
  const handleReview = async (r: Risk) => {
    try { await reviewRisk(projectId, String(r.id)); message.success('已标记复查'); onRefresh(); } catch { message.error('操作失败'); }
  };
  const handleSubmit = async () => {
    const values = await form.validateFields();
    const payload = {
      ...values,
      dueDate: values.dueDate ? dayjs(values.dueDate).format('YYYY-MM-DD') : null,
    };
    try {
      if (editing) { await updateRisk(projectId, String(editing.id), payload); message.success('已更新'); }
      else { await createRisk(projectId, payload); message.success('已创建'); }
      setModalOpen(false); onRefresh();
    } catch { message.error('操作失败'); }
  };

  /** Kanban: 按status分组 */
  const kanbanData = KANBAN_COLS.map(col => ({
    ...col,
    items: (filterStatus ? (filterStatus === col.key ? data : []) : data).filter(r => r.status === col.key),
  }));

  const filteredData = filterStatus ? data.filter(r => r.status === filterStatus) : data;

  const tableColumns = [
    { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true, width: 180 },
    { title: '类别', dataIndex: 'riskCategory', key: 'riskCategory', width: 90,
      render: (v: string) => <Tag color={CATEGORY_COLOR[v]}>{CATEGORY_MAP[v] ?? v}</Tag> },
    { title: '概率', dataIndex: 'probability', key: 'probability', width: 70,
      render: (v: string) => <Tag color={PROBABILITY_COLOR[v]}>{RISK_PROBABILITY_MAP[v as keyof typeof RISK_PROBABILITY_MAP]}</Tag> },
    { title: '影响', dataIndex: 'impact', key: 'impact', width: 70,
      render: (v: string) => <Tag color={PROBABILITY_COLOR[v]}>{RISK_IMPACT_MAP[v as keyof typeof RISK_IMPACT_MAP]}</Tag> },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80,
      render: (v: string) => <Tag icon={STATUS_ICON[v]}>{RISK_STATUS_MAP[v as keyof typeof RISK_STATUS_MAP] ?? v}</Tag> },
    { title: '负责人', dataIndex: 'owner', key: 'owner', width: 80 },
    { title: '缓解措施', dataIndex: 'mitigation', key: 'mitigation', ellipsis: true },
    {
      title: '复查', key: 'review', width: 50,
      render: (_: unknown, r: Risk) => (
        <Tooltip title="标记复查">
          <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => handleReview(r)} />
        </Tooltip>
      ),
    },
    {
      title: '操作', key: 'action', width: 90,
      render: (_: unknown, r: Risk) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(r)} />
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card size="small">
            <Statistic title="开放风险" value={openRisks} prefix={<WarningOutlined />}
              valueStyle={{ color: openRisks > 3 ? '#ff4d4f' : openRisks > 0 ? '#faad14' : '#52c41a' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic title="高概率" value={highProb} prefix={<ExclamationCircleOutlined />}
              valueStyle={{ color: highProb > 0 ? '#ff4d4f' : '#52c41a' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic title="高影响" value={highImpact} prefix={<SafetyOutlined />}
              valueStyle={{ color: highImpact > 0 ? '#ff4d4f' : '#52c41a' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic title="近30天新增" value={recentNew} prefix={<RocketOutlined />}
              valueStyle={{ color: '#1890ff' }} />
          </Card>
        </Col>
      </Row>

      {/* 风险矩阵 + 操作栏 */}
      <Card title="风险矩阵" size="small" style={{ marginBottom: 16 }}>
        <RiskMatrix risks={data} />
      </Card>

      {/* 操作栏 */}
      <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增风险</Button>
          <Select
            allowClear placeholder="按状态筛选" style={{ width: 130 }}
            value={filterStatus || undefined}
            onChange={v => setFilterStatus(v || '')}
            options={[
              { value: 'identified', label: '已识别' },
              { value: 'mitigating', label: '缓解中' },
              { value: 'escalated', label: '已升级' },
              { value: 'resolved', label: '已解决' },
              { value: 'closed', label: '已关闭' },
            ]}
          />
        </Space>
        <Space>
          <Button type={viewMode === 'kanban' ? 'primary' : 'default'} size="small"
            onClick={() => setViewMode('kanban')}>看板</Button>
          <Button type={viewMode === 'table' ? 'primary' : 'default'} size="small"
            onClick={() => setViewMode('table')}>列表</Button>
        </Space>
      </div>

      {/* 看板视图 */}
      {viewMode === 'kanban' && (
        <Row gutter={12}>
          {kanbanData.map(col => (
            <Col key={col.key} span={6}>
              <Card size="small" title={<span style={{ color: col.color }}>{col.label}</span>}
                extra={<Tag>{col.items.length}</Tag>}
                style={{ minHeight: 200, background: '#fafafa' }}
                styles={{ body: { padding: '8px' } }}>
                {col.items.map(r => (
                  <Card key={r.id} size="small" style={{ marginBottom: 8 }} hoverable
                    actions={[
                      <Tooltip title="编辑"><EditOutlined key="edit" onClick={() => handleEdit(r)} /></Tooltip>,
                      <Tooltip title="复查"><EyeOutlined key="review" onClick={() => handleReview(r)} /></Tooltip>,
                    ]}>
                    <Space direction="vertical" size={2} style={{ width: '100%' }}>
                      <span style={{ fontWeight: 500, fontSize: 13 }}>{r.title}</span>
                      <Space size={4}>
                        <Tag color={PROBABILITY_COLOR[r.probability]} style={{ fontSize: 11 }}>
                          概率{RISK_PROBABILITY_MAP[r.probability as keyof typeof RISK_PROBABILITY_MAP]}
                        </Tag>
                        <Tag color={PROBABILITY_COLOR[r.impact]} style={{ fontSize: 11 }}>
                          影响{RISK_IMPACT_MAP[r.impact as keyof typeof RISK_IMPACT_MAP]}
                        </Tag>
                      </Space>
                      {r.owner && <span style={{ fontSize: 11, color: '#8c8c8c' }}>👤 {r.owner}</span>}
                    </Space>
                  </Card>
                ))}
              </Card>
            </Col>
          ))}
        </Row>
      )}

      {/* 表格视图 */}
      {viewMode === 'table' && (
        <Table rowKey="id" columns={tableColumns} dataSource={filteredData}
          pagination={{ pageSize: 10, size: 'small' }} size="small" />
      )}

      {/* 创建/编辑 Modal */}
      <Modal title={editing ? '编辑风险' : '新增风险'} open={modalOpen}
        onOk={handleSubmit} onCancel={() => setModalOpen(false)} width={720} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="title" label="风险标题" rules={[{ required: true, message: '请输入标题' }]}>
            <Input placeholder="描述风险事件" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="probability" label="概率" rules={[{ required: true }]}>
                <Select>
                  <Select.Option value="low">低</Select.Option>
                  <Select.Option value="medium">中</Select.Option>
                  <Select.Option value="high">高</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="impact" label="影响" rules={[{ required: true }]}>
                <Select>
                  <Select.Option value="low">低</Select.Option>
                  <Select.Option value="medium">中</Select.Option>
                  <Select.Option value="high">高</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="status" label="状态" rules={[{ required: true }]}>
                <Select>
                  {Object.entries(RISK_STATUS_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="riskCategory" label="风险类别">
                <Select options={Object.entries(CATEGORY_MAP).map(([k, v]) => ({ value: k, label: v }))} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="owner" label="负责人">
                <Input placeholder="负责人" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="dueDate" label="截止日期">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="reviewFrequency" label="复查频率">
                <Select>
                  <Select.Option value="low">低</Select.Option>
                  <Select.Option value="medium">中</Select.Option>
                  <Select.Option value="high">高</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="relatedMilestoneId" label="关联里程碑ID">
                <Input type="number" placeholder="里程碑ID" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="rootCause" label="根因分析">
            <Input.TextArea rows={2} placeholder="分析风险的根本原因" />
          </Form.Item>
          <Form.Item name="impactDescription" label="影响描述">
            <Input.TextArea rows={2} placeholder="描述风险可能造成的影响" />
          </Form.Item>
          <Form.Item name="mitigation" label="缓解措施">
            <Input.TextArea rows={2} placeholder="降低风险的措施" />
          </Form.Item>
          <Form.Item name="contingencyPlan" label="应急预案">
            <Input.TextArea rows={2} placeholder="风险发生时的应对方案" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
