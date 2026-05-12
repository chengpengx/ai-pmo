import { useState, useEffect } from 'react';
import { Card, Table, Tag, Input, Select, Row, Col, Statistic, Space, Spin, DatePicker } from 'antd';
import {
  SearchOutlined,
  FileTextOutlined,
  ThunderboltOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import { getActivities, getActivityStats, type Activity, type ActivityStats } from '../../api/activities';
import type { Project } from '../../types';

const { Search } = Input;

/** 活动类型中文映射 */
const ACTIVITY_TYPE_MAP: Record<string, string> = {
  project_created: '创建项目',
  status_changed: '状态变更',
  phase_created: '新增阶段',
  phase_updated: '更新阶段',
  phase_deleted: '删除阶段',
  task_created: '新增任务',
  task_updated: '更新任务',
  task_deleted: '删除任务',
  risk_created: '新增风险',
  risk_updated: '更新风险',
  risk_deleted: '删除风险',
  resource_created: '新增资源',
  resource_updated: '更新资源',
  health_recalc: '健康度重算',
};

/** 活动类型颜色 */
const ACTIVITY_TYPE_COLOR: Record<string, string> = {
  project_created: 'blue',
  status_changed: 'orange',
  phase_created: 'green',
  phase_updated: 'cyan',
  phase_deleted: 'red',
  task_created: 'green',
  task_updated: 'cyan',
  task_deleted: 'red',
  risk_created: 'volcano',
  risk_updated: 'orange',
  risk_deleted: 'red',
  resource_created: 'purple',
  resource_updated: 'geekblue',
  health_recalc: 'gold',
};

export default function Activities() {
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined);
  const [stats, setStats] = useState<ActivityStats | null>(null);

  const fetchData = async (p: number, ps: number) => {
    try {
      setLoading(true);
      const params: Record<string, unknown> = { page: p, pageSize: ps };
      if (keyword) params.keyword = keyword;
      if (typeFilter) params.type = typeFilter;
      const data = await getActivities(params as any);
      setActivities(data.list);
      setTotal(data.total);
      setPage(data.page);
      setPageSize(data.pageSize);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const data = await getActivityStats();
      setStats(data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchData(1, 20);
    fetchStats();
  }, []);

  useEffect(() => {
    fetchData(1, pageSize);
  }, [keyword, typeFilter]);

  const columns = [
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 170,
      render: (val: string) => (val ? val.slice(0, 19) : '-'),
    },
    {
      title: '项目',
      dataIndex: 'projectName',
      key: 'projectName',
      width: 160,
      render: (val: string) => <a>{val || '-'}</a>,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (val: string) => (
        <Tag color={ACTIVITY_TYPE_COLOR[val] || 'default'}>
          {ACTIVITY_TYPE_MAP[val] || val}
        </Tag>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '操作人',
      dataIndex: 'user',
      key: 'user',
      width: 90,
      render: (val: string) => <Tag>{val || 'system'}</Tag>,
    },
  ];

  // 获取所有活动类型（从当前数据中提取去重）
  const allTypes = Array.from(new Set(activities.map(a => a.type))).sort();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 统计卡片 */}
      <Row gutter={16}>
        <Col span={8}>
          <Card>
            <Statistic
              title="今日活动"
              value={stats?.today ?? 0}
              prefix={<ThunderboltOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="本周活动"
              value={stats?.thisWeek ?? 0}
              prefix={<CalendarOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="活动总数"
              value={total}
              prefix={<FileTextOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* 搜索和筛选 */}
      <Card>
        <Space wrap>
          <Search
            placeholder="搜索描述或项目名..."
            allowClear
            style={{ width: 260 }}
            onSearch={(val) => setKeyword(val)}
          />
          <Select
            placeholder="活动类型"
            allowClear
            style={{ width: 160 }}
            value={typeFilter}
            onChange={(val) => setTypeFilter(val)}
            options={allTypes.map(t => ({
              value: t,
              label: ACTIVITY_TYPE_MAP[t] || t,
            }))}
          />
        </Space>
      </Card>

      {/* 活动表格 */}
      <Card title="活动日志">
        <Table
          rowKey="id"
          columns={columns}
          dataSource={activities}
          loading={loading}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => fetchData(p, ps),
          }}
          size="middle"
        />
      </Card>
    </div>
  );
}
