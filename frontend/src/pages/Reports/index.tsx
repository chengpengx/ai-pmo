import { useState, useEffect } from 'react';
import { Card, Descriptions, Table, Progress, Spin, message, Button, Space } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { getWeeklyReport } from '../../api/reports';
import { downloadExport } from '../../api/export';
import type { WeeklyReport } from '../../types';
import { formatPercent } from '../../utils';

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<WeeklyReport | null>(null);

  useEffect(() => {
    async function fetch() {
      try {
        setLoading(true);
        const data = await getWeeklyReport();
        setReport(data as WeeklyReport);
      } catch {
        message.error('加载周报数据失败');
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 120 }}>
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  if (!report) {
    return <div style={{ textAlign: 'center', padding: 120, color: '#8c8c8c' }}>暂无周报数据</div>;
  }

  const projectUpdateColumns = [
    { title: '项目名称', dataIndex: 'projectName', key: 'projectName' },
    {
      title: '当前进度',
      dataIndex: 'progress',
      key: 'progress',
      width: 200,
      render: (val: number) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Progress percent={val} size="small" style={{ width: 120 }} />
          <span>{val}%</span>
        </div>
      ),
    },
    { title: '本周亮点', dataIndex: 'highlights', key: 'highlights', ellipsis: true },
  ];

  const riskChangeColumns = [
    { title: '项目名称', dataIndex: 'projectName', key: 'projectName' },
    { title: '变化说明', dataIndex: 'change', key: 'change' },
  ];

  const RESOURCE_TYPE_LABEL: Record<string, string> = {
    gpu: 'GPU算力',
    cpu: 'CPU算力',
    storage: '存储',
    human: '人力',
    api_quota: 'API配额',
    data: '数据',
    budget: '资金',
  };

  const resourceColumns = [
    {
      title: '资源类型',
      dataIndex: 'type',
      key: 'type',
      render: (val: string) => RESOURCE_TYPE_LABEL[val] || val,
    },
    {
      title: '使用量',
      dataIndex: 'usage',
      key: 'usage',
      width: 100,
    },
    {
      title: '总量',
      dataIndex: 'total',
      key: 'total',
      width: 100,
    },
    {
      title: '使用率',
      key: 'utilization',
      width: 200,
      render: (_: unknown, record: { usage: number; total: number }) => {
        const pct = record.total > 0 ? Math.round((record.usage / record.total) * 100) : 0;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Progress
              percent={pct}
              size="small"
              style={{ width: 120 }}
              status={pct > 90 ? 'exception' : 'active'}
            />
            <span>{pct}%</span>
          </div>
        );
      },
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Card title="周报汇总" extra={
        <Space>
          <Button icon={<DownloadOutlined />} onClick={() => downloadExport('projects')}>导出项目</Button>
          <Button icon={<DownloadOutlined />} onClick={() => downloadExport('risks')}>导出风险</Button>
        </Space>
      }>
        <Descriptions bordered column={2}>
          <Descriptions.Item label="统计周期">{report.weekStart} ~ {report.weekEnd}</Descriptions.Item>
          <Descriptions.Item label="概要">{report.summary}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="项目进展">
        <Table
          rowKey="projectName"
          columns={projectUpdateColumns}
          dataSource={report.projectUpdates}
          pagination={false}
        />
      </Card>

      <Card title="风险变化">
        <Table
          rowKey="projectName"
          columns={riskChangeColumns}
          dataSource={report.riskChanges}
          pagination={false}
        />
      </Card>

      <Card title="资源使用">
        <Table
          rowKey="type"
          columns={resourceColumns}
          dataSource={report.resourceUsage}
          pagination={false}
        />
      </Card>
    </div>
  );
}
