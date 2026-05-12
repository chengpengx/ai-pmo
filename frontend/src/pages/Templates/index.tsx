import { useState, useEffect } from 'react';
import { Card, Table, Button, Modal, Form, Input, message, Space, Tag, Popconfirm, Empty } from 'antd';
import { CopyOutlined, PlusCircleOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import { getTemplates, createFromProject, applyTemplate, deleteTemplate, type Template, type TemplateDetail } from '../../api/templates';
import { getProjects } from '../../api/projects';
import type { Project } from '../../types';
import { AI_TYPE_MAP } from '../../types';

export default function Templates() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState<TemplateDetail | null>(null);
  const [selectedProject, setSelectedProject] = useState<number | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<number | null>(null);
  const [createForm] = Form.useForm();
  const [applyForm] = Form.useForm();

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tplData, projData] = await Promise.all([getTemplates(), getProjects()]);
      setTemplates(Array.isArray(tplData) ? tplData : []);
      setProjects(Array.isArray(projData) ? projData : []);
    } catch { /* ignore */ } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreate = async (values: Record<string, unknown>) => {
    if (!selectedProject) return;
    try {
      await createFromProject(selectedProject, { name: values.name as string, description: values.description as string });
      message.success('模板创建成功');
      setCreateOpen(false);
      createForm.resetFields();
      setSelectedProject(null);
      fetchData();
    } catch { message.error('创建失败'); }
  };

  const handleApply = async (values: Record<string, unknown>) => {
    if (!selectedTemplate) return;
    try {
      await applyTemplate(selectedTemplate, values as any);
      message.success('项目创建成功');
      setApplyOpen(false);
      applyForm.resetFields();
      setSelectedTemplate(null);
    } catch { message.error('创建失败'); }
  };

  const handleDelete = async (id: number) => {
    try { await deleteTemplate(id); message.success('已删除'); fetchData(); }
    catch { message.error('删除失败'); }
  };

  const handleViewDetail = async (id: number) => {
    try {
      const client = (await import('../../api/client')).default;
      const data = await client.get<TemplateDetail>(`/templates/${id}`);
      setDetailData(data as unknown as TemplateDetail);
      setDetailOpen(true);
    } catch { message.error('加载失败'); }
  };

  const columns = [
    { title: '模板名称', dataIndex: 'name', key: 'name' },
    { title: 'AI类型', dataIndex: 'aiType', key: 'aiType', width: 100, render: (v: string) => <Tag>{AI_TYPE_MAP[v as keyof typeof AI_TYPE_MAP] || v}</Tag> },
    { title: '阶段数', dataIndex: 'phaseCount', key: 'phaseCount', width: 80 },
    { title: '任务数', dataIndex: 'taskCount', key: 'taskCount', width: 80 },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 160, render: (v: string) => v?.slice(0, 16) },
    {
      title: '操作', key: 'actions', width: 200,
      render: (_: unknown, record: Template) => (
        <Space>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleViewDetail(record.id)}>详情</Button>
          <Button type="link" size="small" icon={<PlusCircleOutlined />} onClick={() => { setSelectedTemplate(record.id); applyForm.setFieldsValue({ name: record.name + ' - 新项目' }); setApplyOpen(true); }}>应用</Button>
          <Popconfirm title="确定删除此模板？" onConfirm={() => handleDelete(record.id)} okText="确定" cancelText="取消">
            <Button type="link" danger size="small" icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Card title="项目模板" extra={
        <Button type="primary" icon={<CopyOutlined />} onClick={() => setCreateOpen(true)}>
          从项目创建模板
        </Button>
      }>
        {templates.length === 0 ? (
          <Empty description="暂无模板，可从现有项目创建" />
        ) : (
          <Table rowKey="id" columns={columns} dataSource={templates} loading={loading} pagination={false} />
        )}
      </Card>

      {/* 创建模板弹窗 */}
      <Modal title="从项目创建模板" open={createOpen} onCancel={() => { setCreateOpen(false); setSelectedProject(null); }} onOk={() => createForm.submit()}>
        <Form form={createForm} layout="vertical" onFinish={handleCreate}>
          <Form.Item label="来源项目" name="projectId" rules={[{ required: true, message: '请选择项目' }]}>
            <select style={{ width: '100%', padding: 8 }} onChange={e => setSelectedProject(Number(e.target.value))}>
              <option value="">请选择项目</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Form.Item>
          <Form.Item label="模板名称" name="name"><Input placeholder="留空则自动命名" /></Form.Item>
          <Form.Item label="描述" name="description"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      {/* 应用模板弹窗 */}
      <Modal title="从模板创建项目" open={applyOpen} onCancel={() => { setApplyOpen(false); setSelectedTemplate(null); }} onOk={() => applyForm.submit()}>
        <Form form={applyForm} layout="vertical" onFinish={handleApply}>
          <Form.Item label="项目名称" name="name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="描述" name="description"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item label="开始日期" name="startDate"><Input type="date" /></Form.Item>
          <Form.Item label="结束日期" name="endDate"><Input type="date" /></Form.Item>
          <Form.Item label="预算(元)" name="budget"><Input type="number" /></Form.Item>
        </Form>
      </Modal>

      {/* 模板详情弹窗 */}
      <Modal title={detailData?.name || '模板详情'} open={detailOpen} onCancel={() => setDetailOpen(false)} footer={null} width={640}>
        {detailData?.phases.map((ph, i) => (
          <Card key={ph.id} size="small" title={`${i + 1}. ${ph.name}`} style={{ marginBottom: 8 }}>
            {ph.tasks.length > 0 ? (
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {ph.tasks.map(t => (
                  <li key={t.id}>{t.name}{t.description ? ` — ${t.description}` : ''}</li>
                ))}
              </ul>
            ) : <span style={{ color: '#999' }}>无任务模板</span>}
          </Card>
        ))}
      </Modal>
    </div>
  );
}
