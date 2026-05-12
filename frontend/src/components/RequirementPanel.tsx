import { useState, useEffect } from 'react';
import { Table, Tag, Button, Space, Modal, Form, Input, Select, DatePicker, message, Popconfirm, Row, Col, Steps, Timeline, Spin } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SwapOutlined, HistoryOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { getRequirements, createRequirement, updateRequirement, deleteRequirement, transitionRequirement, getRequirementLogs, getRequirementTransitions } from '../api/requirements';

const STATUS_MAP: Record<string, string> = {
  '草稿': '草稿', '评审中': '评审中', '已批准': '已批准',
  '已拒绝': '已拒绝', '已实现': '已实现', '已验证': '已验证', '已关闭': '已关闭',
};
const PRIORITY_MAP: Record<string, string> = {
  high: '高', medium: '中', low: '低',
};
const PRIORITY_COLOR: Record<string, string> = {
  high: 'red', medium: 'orange', low: 'green',
};
const STATUS_COLOR: Record<string, string> = {
  '草稿': 'default', '评审中': 'processing', '已批准': 'success',
  '已实现': 'cyan', '已验证': 'blue', '已拒绝': 'error', '已关闭': 'default',
};

// 前端定义一份与后端一致的流转路径
const TRANSITIONS: Record<string, string[]> = {
  '草稿': ['评审中'],
  '评审中': ['已批准', '已拒绝'],
  '已批准': ['已实现'],
  '已拒绝': ['草稿'],
  '已实现': ['已验证'],
  '已验证': ['已关闭'],
};

const FLOW_STEPS = ['草稿', '评审中', '已批准', '已实现', '已验证', '已关闭'];

function getStepIndex(status: string): number {
  const idx = FLOW_STEPS.indexOf(status);
  return idx >= 0 ? idx : 0;
}

export default function RequirementPanel({ data, projectId, onRefresh }: {
  data: any[]; projectId: string; onRefresh: () => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form] = Form.useForm();
  const [transitionOpen, setTransitionOpen] = useState(false);
  const [transitionItem, setTransitionItem] = useState<any>(null);
  const [transitionForm] = Form.useForm();
  const [logsMap, setLogsMap] = useState<Record<string, any[]>>({});
  const [logsLoading, setLogsLoading] = useState<Record<string, boolean>>({});

  const handleAdd = () => { setEditing(null); form.resetFields(); setModalOpen(true); };
  const handleEdit = (r: any) => {
    setEditing(r);
    form.setFieldsValue({ ...r, startDate: r.startDate ? dayjs(r.startDate) : null, dueDate: r.dueDate ? dayjs(r.dueDate) : null });
    setModalOpen(true);
  };
  const handleDelete = async (r: any) => {
    await deleteRequirement(projectId, String(r.id));
    message.success('已删除');
    onRefresh();
  };
  const handleSubmit = async () => {
    const v = await form.validateFields();
    const payload = { ...v, startDate: v.startDate ? dayjs(v.startDate).format('YYYY-MM-DD') : '', dueDate: v.dueDate ? dayjs(v.dueDate).format('YYYY-MM-DD') : '' };
    if (editing) { await updateRequirement(projectId, String(editing.id), payload); message.success('已更新'); }
    else { await createRequirement(projectId, payload); message.success('已创建'); }
    setModalOpen(false);
    onRefresh();
  };

  // 流转弹窗
  const openTransition = (r: any) => {
    const nextTargets = TRANSITIONS[r.status] || [];
    if (nextTargets.length === 0) {
      message.info('当前状态不允许流转');
      return;
    }
    setTransitionItem(r);
    transitionForm.resetFields();
    setTransitionOpen(true);
  };

  const handleTransition = async () => {
    try {
      const v = await transitionForm.validateFields();
      await transitionRequirement(projectId, String(transitionItem.id), {
        toStatus: v.toStatus,
        comment: v.comment || '',
      });
      message.success(`已流转到「${v.toStatus}」`);
      setTransitionOpen(false);
      onRefresh();
    } catch (err: any) {
      if (err?.errorFields) return; // form validation error
      message.error(err?.message || '流转失败');
    }
  };

  // 展开行 - 加载流转历史
  const loadLogs = async (id: string) => {
    if (logsMap[id]) return;
    setLogsLoading(prev => ({ ...prev, [id]: true }));
    try {
      const logs = await getRequirementLogs(projectId, id);
      setLogsMap(prev => ({ ...prev, [id]: logs }));
    } catch { /* ignore */ }
    setLogsLoading(prev => ({ ...prev, [id]: false }));
  };

  const columns = [
    { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
    { title: '优先级', dataIndex: 'priority', key: 'priority', width: 80, render: (v: string) => <Tag color={PRIORITY_COLOR[v] ?? 'default'}>{PRIORITY_MAP[v] ?? v}</Tag> },
    { title: '状态', dataIndex: 'status', key: 'status', width: 90, render: (v: string) => <Tag color={STATUS_COLOR[v] ?? 'default'}>{STATUS_MAP[v] ?? v}</Tag> },
    { title: '类型', dataIndex: 'type', key: 'type', width: 80 },
    { title: '负责人', dataIndex: 'assignee', key: 'assignee', width: 80 },
    { title: '来源', dataIndex: 'source', key: 'source', width: 80 },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 120, render: (v: string) => v ? v.slice(0, 10) : '-' },
    {
      title: '操作', key: 'action', width: 140,
      render: (_: unknown, r: any) => {
        const nextTargets = TRANSITIONS[r.status] || [];
        return (
          <Space size="small">
            {nextTargets.length > 0 && (
              <Button type="link" size="small" icon={<SwapOutlined />} onClick={() => openTransition(r)}>流转</Button>
            )}
            <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(r)} />
            <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r)}>
              <Button type="link" size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  const renderExpandedRow = (record: any) => {
    useEffect(() => { loadLogs(String(record.id)); }, [record.id]);
    const logs = logsMap[String(record.id)] || [];
    const currentStepIdx = getStepIndex(record.status);

    return (
      <div style={{ padding: '8px 0' }}>
        <Row gutter={24}>
          <Col span={12}>
            <div style={{ fontWeight: 600, marginBottom: 12 }}>流转进度</div>
            <Steps
              size="small"
              current={currentStepIdx}
              items={FLOW_STEPS.map(s => ({
                title: s,
                status: getStepIndex(s) < currentStepIdx ? 'finish'
                  : getStepIndex(s) === currentStepIdx ? 'process'
                  : 'wait',
              }))}
            />
          </Col>
          <Col span={12}>
            <div style={{ fontWeight: 600, marginBottom: 12 }}>
              <HistoryOutlined style={{ marginRight: 6 }} />流转记录
            </div>
            {logsLoading[String(record.id)] ? (
              <Spin size="small" />
            ) : logs.length === 0 ? (
              <div style={{ color: '#999' }}>暂无流转记录</div>
            ) : (
              <Timeline
                items={logs.map((log: any) => ({
                  color: 'blue',
                  children: (
                    <div>
                      <div><Tag>{log.fromStatus}</Tag> → <Tag>{log.toStatus}</Tag></div>
                      {log.operator && <div style={{ color: '#666', fontSize: 12 }}>操作人：{log.operator}</div>}
                      {log.comment && <div style={{ color: '#666', fontSize: 12 }}>备注：{log.comment}</div>}
                      <div style={{ color: '#999', fontSize: 12 }}>{log.createdAt}</div>
                    </div>
                  ),
                }))}
              />
            )}
          </Col>
        </Row>
      </div>
    );
  };

  const nextTargets = transitionItem ? (TRANSITIONS[transitionItem.status] || []) : [];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增需求</Button>
      </div>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={data}
        pagination={{ pageSize: 10, size: 'small' }}
        size="small"
        expandable={{
          expandedRowRender: renderExpandedRow,
          rowExpandable: () => true,
        }}
      />
      <Modal title={editing ? '编辑需求' : '新增需求'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} width={750} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col span={16}><Form.Item name="title" label="标题" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="priority" label="优先级" rules={[{ required: true }]}><Select>{Object.entries(PRIORITY_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}</Select></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="status" label="状态"><Select>{Object.entries(STATUS_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}</Select></Form.Item></Col>
            <Col span={8}><Form.Item name="type" label="类型"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="source" label="来源"><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="assignee" label="负责人"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="reviewer" label="评审人"><Input /></Form.Item></Col>
          </Row>
          <Form.Item name="description" label="描述"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="acceptanceCriteria" label="验收标准"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      {/* 状态流转弹窗 */}
      <Modal
        title="状态流转"
        open={transitionOpen}
        onOk={handleTransition}
        onCancel={() => setTransitionOpen(false)}
        width={560}
        destroyOnClose
      >
        {transitionItem && (
          <div style={{ marginTop: 16 }}>
            <div style={{ marginBottom: 16 }}>
              <Steps
                size="small"
                current={getStepIndex(transitionItem.status)}
                items={FLOW_STEPS.map(s => ({
                  title: s,
                  status: getStepIndex(s) < getStepIndex(transitionItem.status) ? 'finish'
                    : getStepIndex(s) === getStepIndex(transitionItem.status) ? 'process'
                    : 'wait',
                }))}
              />
            </div>
            <div style={{ marginBottom: 8, fontWeight: 600 }}>当前状态：<Tag color={STATUS_COLOR[transitionItem.status]}>{transitionItem.status}</Tag></div>
            <Form form={transitionForm} layout="vertical">
              <Form.Item name="toStatus" label="流转到" rules={[{ required: true, message: '请选择目标状态' }]}>
                <Select placeholder="请选择目标状态">
                  {nextTargets.map(t => (
                    <Select.Option key={t} value={t}>{t}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
              <Form.Item name="comment" label="备注">
                <Input.TextArea rows={2} placeholder="可选，填写流转原因或备注信息" />
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>
    </div>
  );
}
