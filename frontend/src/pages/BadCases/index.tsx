import { useState, useEffect, useCallback } from 'react';
import { Table, Tag, Button, Space, Modal, Form, Input, Select, message, Popconfirm, Card, Row, Col, Tabs } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, ReloadOutlined, HeatMapOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { getAllBadcases, createBadcaseAll, updateBadcaseAll, deleteBadcaseAll } from '../../api/badcases_all';
import type { BadcaseItem } from '../../api/badcases_all';
import { getProjects } from '../../api/projects';
import type { Project } from '../../types';
import HeatmapView from './HeatmapView';

const CATEGORY_MAP: Record<string, string> = {
  '准确率': '准确率', '召回率': '召回率', F1: 'F1', '推理延迟': '推理延迟',
  '逻辑错误': '逻辑错误', '格式错误': '格式错误', '安全合规': '安全合规', '其他': '其他',
};
const SEVERITY_MAP: Record<string, string> = { critical: '严重', major: '主要', minor: '次要' };
const SEVERITY_COLOR: Record<string, string> = { critical: 'red', major: 'orange', minor: 'blue' };
const STATUS_MAP: Record<string, string> = {
  '待分析': '待分析', '分析中': '分析中', '已标注': '已标注',
  '已修复': '已修复', '已验证': '已验证', '已忽略': '已忽略',
};
const STATUS_COLOR: Record<string, string> = {
  '待分析': 'orange', '分析中': 'processing', '已标注': 'cyan',
  '已修复': 'success', '已验证': 'blue', '已忽略': 'default',
};

export default function BadCases() {
  const [data, setData] = useState<BadcaseItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BadcaseItem | null>(null);
  const [form] = Form.useForm();
  const [filters, setFilters] = useState<Record<string, string>>({});

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {};
      if (filters.projectId) params.projectId = filters.projectId;
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      if (filters.keyword) params.keyword = filters.keyword;
      const rows = await getAllBadcases(params);
      setData(rows);
    } catch {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { getProjects().then(setProjects).catch(() => {}); }, []);

  const handleAdd = () => { setEditing(null); form.resetFields(); setModalOpen(true); };
  const handleEdit = (r: BadcaseItem) => { setEditing(r); form.setFieldsValue(r); setModalOpen(true); };
  const handleDelete = async (r: BadcaseItem) => {
    await deleteBadcaseAll(String(r.id));
    message.success('已删除');
    fetchData();
  };
  const handleSubmit = async () => {
    const v = await form.validateFields();
    if (editing) { await updateBadcaseAll(String(editing.id), v); message.success('已更新'); }
    else { await createBadcaseAll(v); message.success('已创建'); }
    setModalOpen(false);
    fetchData();
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '项目名', dataIndex: 'projectName', key: 'projectName', width: 120, ellipsis: true },
    { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
    { title: '领域', dataIndex: 'domain', key: 'domain', width: 90 },
    { title: '意图', dataIndex: 'intent', key: 'intent', width: 90 },
    { title: '类型', dataIndex: 'category', key: 'category', width: 80, render: (v: string) => <Tag>{CATEGORY_MAP[v] ?? v}</Tag> },
    { title: '严重程度', dataIndex: 'severity', key: 'severity', width: 80, render: (v: string) => <Tag color={SEVERITY_COLOR[v] ?? 'default'}>{SEVERITY_MAP[v] ?? v}</Tag> },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, render: (v: string) => <Tag color={STATUS_COLOR[v] ?? 'default'}>{STATUS_MAP[v] ?? v}</Tag> },
    { title: '负责人', dataIndex: 'assignee', key: 'assignee', width: 70 },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 110, render: (v: string) => v ? v.slice(0, 10) : '-' },
    {
      title: '操作', key: 'action', width: 90, fixed: 'right' as const,
      render: (_: unknown, r: BadcaseItem) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(r)} />
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const listContent = (
    <div>
      <Row gutter={12} style={{ marginBottom: 16 }}>
        <Col><Input placeholder="搜索标题/描述" prefix={<SearchOutlined />} allowClear style={{ width: 200 }} value={filters.keyword} onChange={(e) => setFilters((f) => ({ ...f, keyword: e.target.value }))} /></Col>
        <Col>
          <Select placeholder="按项目筛选" allowClear style={{ width: 160 }} value={filters.projectId || undefined} onChange={(v) => setFilters((f) => ({ ...f, projectId: v ?? '' }))}>
            {projects.map((p) => (<Select.Option key={p.id} value={String(p.id)}>{p.name}</Select.Option>))}
          </Select>
        </Col>
        <Col>
          <Select placeholder="按状态筛选" allowClear style={{ width: 120 }} value={filters.status || undefined} onChange={(v) => setFilters((f) => ({ ...f, status: v ?? '' }))}>
            {Object.entries(STATUS_MAP).map(([k, v]) => (<Select.Option key={k} value={k}>{v}</Select.Option>))}
          </Select>
        </Col>
        <Col>
          <Select placeholder="按类型筛选" allowClear style={{ width: 120 }} value={filters.category || undefined} onChange={(v) => setFilters((f) => ({ ...f, category: v ?? '' }))}>
            {Object.entries(CATEGORY_MAP).map(([k, v]) => (<Select.Option key={k} value={k}>{v}</Select.Option>))}
          </Select>
        </Col>
        <Col><Button icon={<ReloadOutlined />} onClick={fetchData} /></Col>
      </Row>
      <Space style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增 Badcase</Button>
      </Space>
      <Table rowKey="id" columns={columns} dataSource={data} loading={loading}
        pagination={{ pageSize: 10, size: 'small', showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
        size="small" scroll={{ x: 1200 }} />
    </div>
  );

  return (
    <Card title="Bad Case 管理" size="small">
      <Tabs defaultActiveKey="heatmap" items={[
        { key: 'heatmap', label: <span><HeatMapOutlined /> 多维热力图</span>, children: <HeatmapView /> },
        { key: 'list', label: <span><UnorderedListOutlined /> Badcase 列表</span>, children: listContent },
      ]} />
      <Modal title={editing ? '编辑 Badcase' : '新增 Badcase'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} width={750} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="projectId" label="所属项目" rules={[{ required: true }]}>
            <Select placeholder="请选择项目">{projects.map((p) => (<Select.Option key={p.id} value={p.id}>{p.name}</Select.Option>))}</Select>
          </Form.Item>
          <Form.Item name="title" label="标题" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="domain" label="领域"><Select placeholder="选择领域" allowClear>
            {['日常对话','知识问答','代码编程','文本创作','翻译转换','数学推理','角色扮演','商务办公','学习辅导','娱乐休闲','健康医疗','法律咨询','金融理财','语音助手','图像生成'].map(d => (<Select.Option key={d} value={d}>{d}</Select.Option>))}
          </Select></Form.Item>
          <Form.Item name="intent" label="意图"><Select placeholder="选择意图" allowClear>
            {['信息查询','内容生成','指令执行','对话闲聊','知识推理','创意写作','翻译转换','任务规划','情感支持','代码调试'].map(i => (<Select.Option key={i} value={i}>{i}</Select.Option>))}
          </Select></Form.Item>
          <Form.Item name="category" label="类型" rules={[{ required: true }]}>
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
    </Card>
  );
}
