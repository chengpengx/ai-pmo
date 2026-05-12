import { useState, useEffect, useCallback } from 'react';
import { Table, Input, Select, Button, Tag, Space, Popconfirm, message, Progress } from 'antd';
import { PlusOutlined, SearchOutlined, DeleteOutlined, DownloadOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { Project, ProjectStatus } from '../../types';
import {
  PROJECT_STATUS_MAP,
  AI_TYPE_MAP,
  DEPARTMENTS,
} from '../../types';
import { getProjects, createProject, updateProject, deleteProject } from '../../api/projects';
import { getStatusColor, getAITypeColor, getPriorityColor, formatMoney } from '../../utils';
import { downloadExport } from '../../api/export';
import HealthScore from '../../components/HealthScore';
import ProjectForm from '../../components/ProjectForm';

export default function ProjectList() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState<string | undefined>(undefined);
  const [filterStatus, setFilterStatus] = useState<ProjectStatus | undefined>(undefined);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getProjects();
      setProjects(Array.isArray(data) ? data : []);
    } catch {
      message.error('加载项目列表失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const filtered = projects.filter((p) => {
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterDept && p.department !== filterDept) return false;
    if (filterStatus && p.status !== filterStatus) return false;
    return true;
  });

  const handleCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const handleEdit = (record: Project) => {
    setEditing(record);
    setFormOpen(true);
  };

  const handleSubmit = async (values: Record<string, unknown>) => {
    try {
      if (editing) {
        await updateProject(String(editing.id), values as Partial<Project>);
        message.success('项目更新成功');
      } else {
        await createProject(values as Partial<Project>);
        message.success('项目创建成功');
      }
      setFormOpen(false);
      fetchProjects();
    } catch {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteProject(String(id));
      message.success('项目已删除');
      fetchProjects();
    } catch {
      message.error('删除失败');
    }
  };

  const columns = [
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: Project) => (
        <Link to={`/projects/${record.id}`} style={{ fontWeight: 500 }}>
          {text}
        </Link>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (val: ProjectStatus) => (
        <Tag color={getStatusColor(val)}>{PROJECT_STATUS_MAP[val]}</Tag>
      ),
    },
    {
      title: 'AI类型',
      dataIndex: 'aiType',
      key: 'aiType',
      width: 100,
      render: (val: string) => (
        <Tag color={getAITypeColor(val as Project['aiType'])}>
          {AI_TYPE_MAP[val as Project['aiType']] ?? val}
        </Tag>
      ),
    },
    {
      title: '部门',
      dataIndex: 'department',
      key: 'department',
      width: 100,
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: 80,
      render: (val: string) => (
        <Tag color={getPriorityColor(val as Project['priority'])}>{val === 'high' ? '高' : val === 'medium' ? '中' : '低'}</Tag>
      ),
    },
    {
      title: '进度',
      dataIndex: 'progress',
      key: 'progress',
      width: 140,
      render: (val: number) => <Progress percent={val} size="small" />,
    },
    {
      title: '健康度',
      dataIndex: 'healthScore',
      key: 'healthScore',
      width: 100,
      render: (val: number) => <HealthScore score={val} size={60} />,
    },
    {
      title: '预算/支出',
      key: 'budget',
      width: 150,
      render: (_: unknown, record: Project) => (
        <span style={{ fontSize: 12 }}>
          {formatMoney(record.spent)} / {formatMoney(record.budget)}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 140,
      render: (_: unknown, record: Project) => (
        <Space>
          <Link to={`/projects/${record.id}`}>查看</Link>
          <a onClick={() => handleEdit(record)}>编辑</a>
          <Popconfirm
            title="确定删除该项目吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger size="small" icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Space>
          <Input
            placeholder="搜索项目名称"
            prefix={<SearchOutlined />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 220 }}
            allowClear
          />
          <Select
            placeholder="部门"
            value={filterDept}
            onChange={setFilterDept}
            style={{ width: 120 }}
            allowClear
            options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
          />
          <Select
            placeholder="状态"
            value={filterStatus}
            onChange={setFilterStatus}
            style={{ width: 120 }}
            allowClear
            options={Object.entries(PROJECT_STATUS_MAP).map(([value, label]) => ({ value, label }))}
          />
        </Space>
        <Space>
          <Button icon={<DownloadOutlined />} onClick={() => downloadExport('projects')}>
            导出项目
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
            新建项目
          </Button>
        </Space>
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={filtered}
        loading={loading}
        pagination={{ pageSize: 10, showTotal: (total) => `共 ${total} 个项目` }}
      />

      <ProjectForm
        open={formOpen}
        editingProject={editing}
        onCancel={() => setFormOpen(false)}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
