import { useState } from 'react';
import { Table, Tag, Button, Space, Modal, Form, Input, Select, message, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { createBadcase, updateBadcase, deleteBadcase } from '../api/badcases';

const CATEGORY_MAP: Record<string, string> = {
  准确率: '准确率', 召回率: '召回率', F1: 'F1', 推理延迟: '推理延迟',
  逻辑错误: '逻辑错误', 格式错误: '格式错误', 安全合规: '安全合规', 其他: '其他',
};
const SEVERITY_MAP: Record<string, string> = { critical: '严重', major: '主要', minor: '次要' };
const SEVERITY_COLOR: Record<string, string> = { critical: 'red', major: 'orange', minor: 'blue' };
const STATUS_MAP: Record<string, string> = {
  待分析: '待分析', 分析中: '分析中', 已标注: '已标注',
  已修复: '已修复', 已验证: '已验证', 已忽略: '已忽略',
};
const STATUS_COLOR: Record<string, string> = {
  待分析: 'orange', 分析中: 'processing', 已标注: 'cyan',
  已修复: 'success', 已验证: 'blue', 已忽略: 'default',
};

export default function BadcasePanel({ data, projectId, onRefresh }: {
  data: any[]; projectId: string; onRefresh: () => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form] = Form.useForm();

  const handleAdd = () => { setEditing(null); form.resetFields(); setModalOpen(true); };
  const handleEdit = (r: any) => { setEditing(r); form.setFieldsValue(r); setModalOpen(true); };
  const handleDelete = async (r: any) => {
    await deleteBadcase(projectId, String(r.id));
    message.success('已删除');
    onRefresh();
  };
  const handleSubmit = async () => {
    const v = await form.validateFields();
    if (editing) { await updateBadcase(projectId, String(editing.id), v); message.success('已更新'); }
    else { await createBadcase(projectId, v); message.success('已创建'); }
    setModalOpen(false);
    onRefresh();
  };

  const columns = [
    { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
    { title: '类别', dataIndex: 'category', key: 'category', width: 90, render: (v: string) => <Tag>{CATEGORY_MAP[v] ?? v}</Tag> },
    { title: '严重程度', dataIndex: 'severity', key: 'severity', width: 90, render: (v: string) => <Tag color={SEVERITY_COLOR[v] ?? 'default'}>{SEVERITY_MAP[v] ?? v}</Tag> },
    { title: '状态', dataIndex: 'status', key: 'status', width: 90, render: (v: string) => <Tag color={STATUS_COLOR[v] ?? 'default'}>{STATUS_MAP[v] ?? v}</Tag> },
    { title: '负责人', dataIndex: 'assignee', key: 'assignee', width: 80 },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 120, render: (v: string) => v ? v.slice(0, 10) : '-' },
    {
      title: '操作', key: 'action', width: 100,
      render: (_: unknown, r: any) => (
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
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增Badcase</Button>
      </div>
      <Table rowKey="id" columns={columns} dataSource={data} pagination={{ pageSize: 10, size: 'small' }} size="small" />
      <Modal title={editing ? '编辑Badcase' : '新增Badcase'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} width={750} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="title" label="标题" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="category" label="类别" rules={[{ required: true }]}>
            <Select>{Object.entries(CATEGORY_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}</Select>
          </Form.Item>
          <Form.Item name="severity" label="严重程度" rules={[{ required: true }]}>
            <Select>{Object.entries(SEVERITY_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}</Select>
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select>{Object.entries(STATUS_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}</Select>
          </Form.Item>
          <Form.Item name="assignee" label="负责人"><Input /></Form.Item>
          <Form.Item name="description" label="描述"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="input" label="输入"><Input.TextArea rows={1} /></Form.Item>
          <Form.Item name="expectedOutput" label="预期输出"><Input.TextArea rows={1} /></Form.Item>
          <Form.Item name="actualOutput" label="实际输出"><Input.TextArea rows={1} /></Form.Item>
          <Form.Item name="analysis" label="分析"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}