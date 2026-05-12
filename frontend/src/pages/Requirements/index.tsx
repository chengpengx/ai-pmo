import { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Select, Row, Col, Space, Button, Drawer, Typography, Popconfirm, message } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined, EyeOutlined } from '@ant-design/icons';
import { getAllRequirements, getRequirementById, getRequirementLogs } from '../../api/requirements_all';
import { getProjects } from '../../api/projects';
import type { Project } from '../../types';
import {
  REQUIREMENT_STATUS_MAP,
  REQUIREMENT_TYPE_MAP,
  PRIORITY_MAP,
  type RequirementStatus,
  type RequirementType,
  type Priority,
} from '../../types';

const { Title, Text, Paragraph } = Typography;

const statusColors: Record<string, string> = {
  '草稿': 'default', '评审中': 'processing', '已批准': 'success',
  '已拒绝': 'error', '已实现': 'blue', '已验证': 'green',
};

const priorityColors: Record<string, string> = {
  high: 'red', medium: 'orange', low: 'green',
};

interface RequirementRow {
  id: number;
  projectId: number;
  projectName: string;
  projectDepartment: string;
  title: string;
  description: string;
  type: RequirementType;
  priority: Priority;
  status: RequirementStatus;
  source: string;
  acceptanceCriteria: string;
  assignee: string;
  reviewer: string;
  startDate: string;
  dueDate: string;
  complexity: string;
  tags: string;
  createdAt: string;
  updatedAt: string;
}

export default function Requirements() {
  const [data, setData] = useState<RequirementRow[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState<RequirementRow | null>(null);
  const [logs, setLogs] = useState<any[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [rows, projects] = await Promise.all([
        getAllRequirements(filters),
        getProjects(),
      ]);
      setData(rows as RequirementRow[]);
      setProjects(projects);
    } catch (err: any) {
      message.error(err.message || '查询失败');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleView = async (id: number) => {
    try {
      const row = await getRequirementById(String(id));
      const logData = await getRequirementLogs(String(id));
      setDetailData(row as RequirementRow);
      setLogs(logData);
      setDetailOpen(true);
    } catch (err: any) {
      message.error(err.message || '查询详情失败');
    }
  };

  const columns = [
    {
      title: '所属项目',
      dataIndex: 'projectName',
      width: 140,
      render: (name: string, record: RequirementRow) => (
        <span>{name} <Text type="secondary">({record.projectDepartment})</Text></span>
      ),
    },
    { title: '需求标题', dataIndex: 'title', ellipsis: true },
    {
      title: '类型',
      dataIndex: 'type',
      width: 100,
      render: (v: string) => <Tag>{REQUIREMENT_TYPE_MAP[v as RequirementType] || v}</Tag>,
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      width: 80,
      render: (v: string) => <Tag color={priorityColors[v]}>{PRIORITY_MAP[v as Priority] || v}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (v: string) => <Tag color={statusColors[v] || 'default'}>{REQUIREMENT_STATUS_MAP[v as RequirementStatus] || v}</Tag>,
    },
    { title: '负责人', dataIndex: 'assignee', width: 90 },
    { title: '创建时间', dataIndex: 'createdAt', width: 160 },
    {
      title: '操作',
      width: 120,
      render: (_: any, record: RequirementRow) => (
        <Space>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleView(record.id)}>查看</Button>
          <Popconfirm title="确定删除此需求？" onConfirm={() => message.info('请通过项目详情页管理')}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col>
            <Select
              placeholder="选择项目"
              allowClear
              style={{ width: 200 }}
              onChange={(v) => setFilters((f) => ({ ...f, projectId: v || '' }))}
            >
              {projects.map((p) => (
                <Select.Option key={p.id} value={String(p.id)}>{p.name}</Select.Option>
              ))}
            </Select>
          </Col>
          <Col>
            <Select
              placeholder="状态"
              allowClear
              style={{ width: 130 }}
              onChange={(v) => setFilters((f) => ({ ...f, status: v || '' }))}
            >
              {Object.entries(REQUIREMENT_STATUS_MAP).map(([k, v]) => (
                <Select.Option key={k} value={k}>{v}</Select.Option>
              ))}
            </Select>
          </Col>
          <Col>
            <Select
              placeholder="类型"
              allowClear
              style={{ width: 130 }}
              onChange={(v) => setFilters((f) => ({ ...f, type: v || '' }))}
            >
              {Object.entries(REQUIREMENT_TYPE_MAP).map(([k, v]) => (
                <Select.Option key={k} value={k}>{v}</Select.Option>
              ))}
            </Select>
          </Col>
          <Col>
            <Select
              placeholder="优先级"
              allowClear
              style={{ width: 110 }}
              onChange={(v) => setFilters((f) => ({ ...f, priority: v || '' }))}
            >
              {Object.entries(PRIORITY_MAP).map(([k, v]) => (
                <Select.Option key={k} value={k}>{v}</Select.Option>
              ))}
            </Select>
          </Col>
        </Row>
      </Card>

      <Card title={<Space><EditOutlined />需求管理</Space>}>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={loading}
          pagination={{ pageSize: 15, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
          scroll={{ x: 1000 }}
        />
      </Card>

      <Drawer
        title="需求详情"
        width={640}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
      >
        {detailData && (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <div>
              <Text strong>标题：</Text><Text>{detailData.title}</Text>
            </div>
            <Row gutter={16}>
              <Col><Text strong>项目：</Text>{detailData.projectName}</Col>
              <Col><Text strong>状态：</Text><Tag color={statusColors[detailData.status]}>{REQUIREMENT_STATUS_MAP[detailData.status]}</Tag></Col>
              <Col><Text strong>优先级：</Text><Tag color={priorityColors[detailData.priority]}>{PRIORITY_MAP[detailData.priority]}</Tag></Col>
              <Col><Text strong>类型：</Text>{REQUIREMENT_TYPE_MAP[detailData.type]}</Col>
            </Row>
            {detailData.description && (
              <div>
                <Text strong>描述：</Text><Paragraph>{detailData.description}</Paragraph>
              </div>
            )}
            <Row gutter={16}>
              <Col><Text strong>负责人：</Text>{detailData.assignee || '-'}</Col>
              <Col><Text strong>评审人：</Text>{detailData.reviewer || '-'}</Col>
              <Col><Text strong>来源：</Text>{detailData.source || '-'}</Col>
            </Row>
            <Row gutter={16}>
              <Col><Text strong>开始日期：</Text>{detailData.startDate || '-'}</Col>
              <Col><Text strong>截止日期：</Text>{detailData.dueDate || '-'}</Col>
              <Col><Text strong>复杂度：</Text>{detailData.complexity}</Col>
            </Row>
            {detailData.acceptanceCriteria && (
              <div>
                <Text strong>验收标准：</Text><Paragraph>{detailData.acceptanceCriteria}</Paragraph>
              </div>
            )}
            {detailData.tags && (
              <div>
                <Text strong>标签：</Text>
                {detailData.tags.split(',').filter(Boolean).map((t, i) => <Tag key={i}>{t.trim()}</Tag>)}
              </div>
            )}
            {logs.length > 0 && (
              <div>
                <Text strong style={{ display: 'block', marginBottom: 8 }}>流转历史：</Text>
                {logs.map((log: any, i: number) => (
                  <Card key={i} size="small" style={{ marginBottom: 8 }}>
                    <Text type="secondary">{log.timestamp}</Text>
                    <Text style={{ marginLeft: 8 }}>{log.action}</Text>
                    <br />
                    <Text>{log.detail}</Text>
                  </Card>
                ))}
              </div>
            )}
          </Space>
        )}
      </Drawer>
    </div>
  );
}
