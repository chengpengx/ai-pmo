import { useState, useEffect } from 'react';
import { Table, Tag, Button, Space, Modal, Form, Input, Select, message, Popconfirm, Row, Col, Steps, Timeline, Spin } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SwapOutlined, HistoryOutlined } from '@ant-design/icons';
import { createDefect, updateDefect, deleteDefect, transitionDefect, getDefectLogs } from '../api/defects';

const STATUS_MAP: Record<string, string> = {
  新建: '新建', 已确认: '已确认', 修复中: '修复中', 已修复: '已修复',
  已验证: '已验证', 已关闭: '已关闭', 已拒绝: '已拒绝',
};
const SEVERITY_MAP: Record<string, string> = { critical: '严重', major: '主要', minor: '次要' };
const SEVERITY_COLOR: Record<string, string> = { critical: 'red', major: 'orange', minor: 'blue' };
const STATUS_COLOR: Record<string, string> = {
  新建: 'blue', 已确认: 'orange', 修复中: 'processing', 已修复: 'cyan', 已验证: 'success', 已关闭: 'default', 已拒绝: 'error',
};
const PRIORITY_MAP: Record<string, string> = { high: '高', medium: '中', low: '低' };
const PRIORITY_COLOR: Record<string, string> = { high: 'red', medium: 'orange', low: 'green' };
const REPRO_MAP: Record<string, string> = { 必现: '必现', 偶发: '偶发', 难现: '难现' };

// 前端定义一份与后端一致的流转路径
const TRANSITIONS: Record<string, string[]> = {
  '新建': ['已确认', '已拒绝'],
  '已确认': ['修复中'],
  '修复中': ['已修复'],
  '已修复': ['已验证', '修复中'],
  '已验证': ['已关闭'],
  '已关闭': [],
  '已拒绝': ['新建'],
};

const FLOW_STEPS = ['新建', '已确认', '修复中', '已修复', '已验证', '已关闭'];

function getStepIndex(status: string): number {
  const idx = FLOW_STEPS.indexOf(status);
  return idx >= 0 ? idx : 0;
}

export default function DefectPanel({ data, projectId, onRefresh }: {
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
  const handleEdit = (r: any) => { setEditing(r); form.setFieldsValue(r); setModalOpen(true); };
  const handleDelete = async (r: any) => {
    await deleteDefect(projectId, String(r.id));
    message.success('已删除');
    onRefresh();
  };
  const handleSubmit = async () => {
    const v = await form.validateFields();
    if (editing) { await updateDefect(projectId, String(editing.id), v); message.success('已更新'); }
    else { await createDefect(projectId, v); message.success('已创建'); }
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
      await transitionDefect(projectId, String(transitionItem.id), {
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
      const logs = await getDefectLogs(projectId, id);
      setLogsMap(prev => ({ ...prev, [id]: logs }));
    } catch { /* ignore */ }
    setLogsLoading(prev => ({ ...prev, [id]: false }));
  };

  const columns = [
    { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
    { title: '严重程度', dataIndex: 'severity', key: 'severity', width: 90, render: (v: string) => <Tag color={SEVERITY_COLOR[v] ?? 'default'}>{SEVERITY_MAP[v] ?? v}</Tag> },
    { title: '优先级', dataIndex: 'priority', key: 'priority', width: 80, render: (v: string) => <Tag color={PRIORITY_COLOR[v] ?? 'default'}>{PRIORITY_MAP[v] ?? v}</Tag> },
    { title: '状态', dataIndex: 'status', key: 'status', width: 90, render: (v: string) => <Tag color={STATUS_COLOR[v] ?? 'default'}>{STATUS_MAP[v] ?? v}</Tag> },
    { title: '负责人', dataIndex: 'assignee', key: 'assignee', width: 80 },
    { title: '环境', dataIndex: 'environment', key: 'environment', width: 80 },
    { title: '复现性', dataIndex: 'reproducibility', key: 'reproducibility', width: 80, render: (v: string) => REPRO_MAP[v] ?? v },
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
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增缺陷</Button>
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
      <Modal title={editing ? '编辑缺陷' : '新增缺陷'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} width={780} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col span={16}><Form.Item name="title" label="标题" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={8}>
              <Form.Item name="severity" label="严重程度" rules={[{ required: true }]}>
                <Select>{Object.entries(SEVERITY_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}</Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="status" label="状态"><Select>{Object.entries(STATUS_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}</Select></Form.Item></Col>
            <Col span={8}><Form.Item name="priority" label="优先级"><Select>{Object.entries(PRIORITY_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}</Select></Form.Item></Col>
            <Col span={8}><Form.Item name="reproducibility" label="复现性"><Select>{Object.entries(REPRO_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}</Select></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="assignee" label="负责人"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="reporter" label="报告人"><Input /></Form.Item></Col>
          </Row>
          <Form.Item name="environment" label="环境"><Input /></Form.Item>
          <Form.Item name="description" label="描述"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="stepsToReproduce" label="复现步骤"><Input.TextArea rows={2} /></Form.Item>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="expectedBehavior" label="预期行为"><Input.TextArea rows={1} /></Form.Item></Col>
            <Col span={12}><Form.Item name="actualBehavior" label="实际行为"><Input.TextArea rows={1} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>

      {/* 状态流转弹窗 */}
      <Modal
        title="缺陷状态流转"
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
                    <Select.Option key={t} value={t}>
                      {t === '修复中' && transitionItem.status === '已修复' ? '重新打开（回到修复中）' : t}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
              <Form.Item name="comment" label={transitionForm.getFieldValue('toStatus') === '已验证' ? '验证结果' : '备注'}>
                <Input.TextArea
                  rows={2}
                  placeholder={transitionForm.getFieldValue('toStatus') === '已验证' ? '请填写验证结果' : '可选，填写流转原因或备注信息'}
                />
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>
    </div>
  );
}
