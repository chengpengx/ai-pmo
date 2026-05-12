import { useState } from 'react';
import {
  Table, Tag, Button, Space, Modal, Form, Input, Select, DatePicker, Progress,
  Row, Col, Statistic, Card, message, Popconfirm, Timeline, Slider, Segmented,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, TrophyOutlined, ClockCircleOutlined,
  CheckCircleOutlined, ExclamationCircleOutlined, StopOutlined, AppstoreOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import type { Milestone } from '../api/milestones';
import { createMilestone, updateMilestone, deleteMilestone } from '../api/milestones';

const TYPE_MAP: Record<string, string> = {
  requirement_review: '需求评审', design_review: '设计评审', code_freeze: '代码冻结',
  data_ready: '数据就绪', model_acceptance: '模型验收', integration_test: '集成测试',
  uat: 'UAT', launch: '上线发布', other: '其他',
  phase: '阶段交付', deliverable: '交付物', review: '评审点',
  release: '发布', approval: '审批',
};
const STATUS_MAP: Record<string, string> = {
  not_started: '未开始', in_progress: '进行中', completed: '已完成',
  delayed: '已延期', cancelled: '已取消',
};
const STATUS_COLOR: Record<string, string> = {
  not_started: 'default', in_progress: 'processing', completed: 'success',
  delayed: 'error', cancelled: 'warning',
};
const TIMELINE_DOT_COLOR: Record<string, string> = {
  not_started: 'gray', in_progress: 'blue', completed: 'green', delayed: 'red', cancelled: 'orange',
};

interface Props {
  data: Milestone[];
  projectId: string;
  onRefresh: () => void;
}

export default function MilestonePanel({ data, projectId, onRefresh }: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Milestone | null>(null);
  const [form] = Form.useForm();
  const [viewMode, setViewMode] = useState<'timeline' | 'table'>('timeline');

  const notStarted = data.filter(d => d.status === 'not_started').length;
  const inProgress = data.filter(d => d.status === 'in_progress').length;
  const completed = data.filter(d => d.status === 'completed').length;
  const delayed = data.filter(d => d.status === 'delayed').length;

  const handleAdd = () => { setEditing(null); form.resetFields(); setModalOpen(true); };
  const handleEdit = (record: Milestone) => {
    setEditing(record);
    form.setFieldsValue({
      ...record,
      plannedDate: record.plannedDate ? dayjs(record.plannedDate) : null,
      actualDate: record.actualDate ? dayjs(record.actualDate) : null,
    });
    setModalOpen(true);
  };
  const handleDelete = async (record: Milestone) => {
    try { await deleteMilestone(projectId, String(record.id)); message.success('已删除'); onRefresh(); }
    catch { message.error('删除失败'); }
  };
  const handleSubmit = async () => {
    const values = await form.validateFields();
    const payload = {
      ...values,
      plannedDate: values.plannedDate ? dayjs(values.plannedDate).format('YYYY-MM-DD') : '',
      actualDate: values.actualDate ? dayjs(values.actualDate).format('YYYY-MM-DD') : '',
    };
    try {
      if (editing) { await updateMilestone(projectId, String(editing.id), payload); message.success('已更新'); }
      else { await createMilestone(projectId, payload); message.success('已创建'); }
      setModalOpen(false); onRefresh();
    } catch { message.error('操作失败'); }
  };

  // 按计划日期排序（有日期的排前面）
  const sorted = [...data].sort((a, b) => {
    if (a.plannedDate && b.plannedDate) return a.plannedDate.localeCompare(b.plannedDate);
    if (a.plannedDate) return -1;
    if (b.plannedDate) return 1;
    return b.id - a.id;
  });

  const columns = [
    {
      title: '名称', dataIndex: 'name', key: 'name', ellipsis: true,
      render: (t: string, r: Milestone) => (
        <Space>
          <TrophyOutlined style={{ color: r.status === 'completed' ? '#52c41a' : '#8c8c8c' }} />
          <span style={{ fontWeight: 500 }}>{t}</span>
        </Space>
      ),
    },
    { title: '类型', dataIndex: 'type', key: 'type', width: 100,
      render: (v: string) => <Tag>{TYPE_MAP[v] ?? v}</Tag> },
    { title: '计划日期', dataIndex: 'plannedDate', key: 'plannedDate', width: 120,
      render: (v: string) => v || '-' },
    { title: '实际日期', dataIndex: 'actualDate', key: 'actualDate', width: 120,
      render: (v: string) => v ? <span style={{ color: '#52c41a' }}>{v}</span> : '-' },
    { title: '负责人', dataIndex: 'owner', key: 'owner', width: 90 },
    { title: '进度', dataIndex: 'progress', key: 'progress', width: 140,
      render: (v: number) => <Progress percent={v || 0} size="small" /> },
    { title: '状态', dataIndex: 'status', key: 'status', width: 90,
      render: (v: string) => <Tag color={STATUS_COLOR[v] ?? 'default'}>{STATUS_MAP[v] ?? v}</Tag> },
    {
      title: '操作', key: 'action', width: 100,
      render: (_: unknown, record: Milestone) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record)}>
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
        <Col span={6}><Card size="small"><Statistic title="未开始" value={notStarted} prefix={<ClockCircleOutlined />} valueStyle={{ color: '#8c8c8c' }} /></Card></Col>
        <Col span={6}><Card size="small"><Statistic title="进行中" value={inProgress} prefix={<ExclamationCircleOutlined />} valueStyle={{ color: '#1890ff' }} /></Card></Col>
        <Col span={6}><Card size="small"><Statistic title="已完成" value={completed} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} /></Card></Col>
        <Col span={6}><Card size="small"><Statistic title="已延期" value={delayed} prefix={<StopOutlined />} valueStyle={{ color: '#ff4d4f' }} /></Card></Col>
      </Row>

      {/* 操作栏 */}
      <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增里程碑</Button>
        <Segmented
          value={viewMode}
          onChange={v => setViewMode(v as 'timeline' | 'table')}
          options={[
            { label: <><AppstoreOutlined /> 时间线</>, value: 'timeline' },
            { label: <><UnorderedListOutlined /> 列表</>, value: 'table' },
          ]}
        />
      </div>

      {/* 时间线视图 */}
      {viewMode === 'timeline' && (
        <Card size="small">
          {sorted.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#999', padding: 40 }}>暂无里程碑数据</div>
          ) : (
            <Timeline
              items={sorted.map(m => ({
                color: TIMELINE_DOT_COLOR[m.status] ?? 'gray',
                children: (
                  <Card size="small" style={{ marginBottom: 4 }}
                    actions={[
                      <Button type="link" size="small" icon={<EditOutlined />} key="edit" onClick={() => handleEdit(m)} />,
                    ]}>
                    <Row gutter={12} align="middle">
                      <Col flex="auto">
                        <Space>
                          <span style={{ fontWeight: 600, fontSize: 14 }}>{m.name}</span>
                          <Tag color={TYPE_MAP[m.type] ? 'blue' : 'default'}>{TYPE_MAP[m.type] ?? m.type}</Tag>
                          <Tag color={STATUS_COLOR[m.status]}>{STATUS_MAP[m.status] ?? m.status}</Tag>
                        </Space>
                        {m.description && <div style={{ color: '#666', fontSize: 12, marginTop: 4 }}>{m.description}</div>}
                        {m.deliverables && <div style={{ color: '#999', fontSize: 12, marginTop: 2 }}>📦 {m.deliverables}</div>}
                      </Col>
                      <Col>
                        <div style={{ textAlign: 'right', minWidth: 140 }}>
                          <div style={{ fontSize: 12, color: '#8c8c8c' }}>计划: {m.plannedDate || '-'}</div>
                          {m.actualDate && <div style={{ fontSize: 12, color: '#52c41a' }}>实际: {m.actualDate}</div>}
                          {m.owner && <div style={{ fontSize: 12, color: '#666' }}>👤 {m.owner}</div>}
                        </div>
                      </Col>
                    </Row>
                    <div style={{ marginTop: 8 }}>
                      <Progress percent={m.progress || 0} size="small" style={{ maxWidth: 400 }} />
                    </div>
                  </Card>
                ),
              }))}
            />
          )}
        </Card>
      )}

      {/* 列表视图 */}
      {viewMode === 'table' && (
        <Table rowKey="id" columns={columns} dataSource={data}
          pagination={{ pageSize: 10, size: 'small' }} size="small" />
      )}

      {/* 创建/编辑 Modal */}
      <Modal title={editing ? '编辑里程碑' : '新增里程碑'} open={modalOpen}
        onOk={handleSubmit} onCancel={() => setModalOpen(false)} width={680} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="如：M1 - 模型V1上线" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="type" label="类型" rules={[{ required: true }]}>
                <Select>
                  {Object.entries(TYPE_MAP).filter(([k]) => !['phase','deliverable','review','release','approval'].includes(k)).map(([k, v]) =>
                    <Select.Option key={k} value={k}>{v}</Select.Option>
                  )}
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="status" label="状态" rules={[{ required: true }]}>
                <Select>
                  {Object.entries(STATUS_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="owner" label="负责人">
                <Input placeholder="负责人姓名" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="plannedDate" label="计划日期">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="actualDate" label="实际日期">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="progress" label="进度">
                <Slider min={0} max={100} marks={{ 0: '0%', 50: '50%', 100: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="deliverables" label="交付物">
            <Input.TextArea rows={2} placeholder="可交付成果描述" />
          </Form.Item>
          <Form.Item name="dependencies" label="依赖里程碑">
            <Input placeholder="如：1, 2（里程碑ID逗号分隔）" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
