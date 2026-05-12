import { useState } from 'react';
import { Table, Tag, Button, Space, Modal, Form, Input, Select, InputNumber, message, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { createDataset, updateDataset, deleteDataset } from '../api/datasets';

const STATUS_MAP: Record<string, string> = {
  采集中: '采集中', 清洗中: '清洗中', 标注中: '标注中', 已就绪: '已就绪', 已废弃: '已废弃',
};
const STATUS_COLOR: Record<string, string> = {
  采集中: 'processing', 清洗中: 'warning', 标注中: 'cyan', 已就绪: 'success', 已废弃: 'default',
};

export default function DatasetPanel({ data, projectId, onRefresh }: {
  data: any[]; projectId: string; onRefresh: () => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form] = Form.useForm();

  const handleAdd = () => { setEditing(null); form.resetFields(); setModalOpen(true); };
  const handleEdit = (r: any) => { setEditing(r); form.setFieldsValue(r); setModalOpen(true); };
  const handleDelete = async (r: any) => {
    await deleteDataset(projectId, String(r.id));
    message.success('已删除');
    onRefresh();
  };
  const handleSubmit = async () => {
    const v = await form.validateFields();
    if (editing) { await updateDataset(projectId, String(editing.id), v); message.success('已更新'); }
    else { await createDataset(projectId, v); message.success('已创建'); }
    setModalOpen(false);
    onRefresh();
  };

  const columns = [
    { title: '名称', dataIndex: 'name', key: 'name', ellipsis: true },
    { title: '类型', dataIndex: 'type', key: 'type', width: 100 },
    { title: '格式', dataIndex: 'format', key: 'format', width: 80 },
    { title: '大小', dataIndex: 'size', key: 'size', width: 80 },
    { title: '记录数', dataIndex: 'recordCount', key: 'recordCount', width: 90 },
    { title: '质量分', dataIndex: 'qualityScore', key: 'qualityScore', width: 80 },
    { title: '状态', dataIndex: 'status', key: 'status', width: 90, render: (v: string) => <Tag color={STATUS_COLOR[v] ?? 'default'}>{STATUS_MAP[v] ?? v}</Tag> },
    { title: '更新时间', dataIndex: 'updatedAt', key: 'updatedAt', width: 120, render: (v: string) => v ? v.slice(0, 10) : '-' },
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
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增数据集</Button>
      </div>
      <Table rowKey="id" columns={columns} dataSource={data} pagination={{ pageSize: 10, size: 'small' }} size="small" />
      <Modal title={editing ? '编辑数据集' : '新增数据集'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} width={700} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="description" label="描述"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="type" label="类型"><Select options={[
            { value: 'training', label: '训练集' }, { value: 'validation', label: '验证集' },
            { value: 'test', label: '测试集' }, { value: 'production', label: '生产数据' }, { value: 'other', label: '其他' },
          ]} /></Form.Item>
          <Form.Item name="format" label="格式"><Select options={[
            { value: 'json', label: 'JSON' }, { value: 'csv', label: 'CSV' },
            { value: 'parquet', label: 'Parquet' }, { value: 'database', label: '数据库' }, { value: 'other', label: '其他' },
          ]} /></Form.Item>
          <Form.Item name="size" label="大小"><Input placeholder="如 2.5GB" /></Form.Item>
          <Form.Item name="recordCount" label="记录数"><InputNumber style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="status" label="状态"><Select>{Object.entries(STATUS_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}</Select></Form.Item>
          <Form.Item name="owner" label="负责人"><Input /></Form.Item>
          <Form.Item name="tags" label="标签"><Input placeholder="逗号分隔" /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}