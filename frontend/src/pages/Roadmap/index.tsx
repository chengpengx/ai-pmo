import { useState, useEffect, useCallback } from 'react';
import { Card, Spin, Tag, Collapse, Typography, Space, Empty } from 'antd';
import {
  CheckCircleOutlined,
  SyncOutlined,
  ClockCircleOutlined,
  BlockOutlined,
} from '@ant-design/icons';
import { getProjects } from '../../api/projects';
import { getProject } from '../../api/projects';
import { getTasks } from '../../api/tasks';
import type { Project, Phase, Task } from '../../types';
import { PHASE_STATUS_MAP } from '../../types';

const { Text, Title } = Typography;

interface PhaseWithTasks extends Phase {
  tasks: Task[];
}

interface ProjectWithPhases extends Project {
  phases: PhaseWithTasks[];
}

const PHASE_STATUS_COLOR: Record<string, string> = {
  completed: '#52c41a',
  in_progress: '#1890ff',
  not_started: '#d9d9d9',
  blocked: '#ff4d4f',
};

const PHASE_STATUS_BG: Record<string, string> = {
  completed: '#f6ffed',
  in_progress: '#e6f7ff',
  not_started: '#fafafa',
  blocked: '#fff2f0',
};

const PHASE_STATUS_BORDER: Record<string, string> = {
  completed: '#b7eb8f',
  in_progress: '#91d5ff',
  not_started: '#d9d9d9',
  blocked: '#ffccc7',
};

function PhaseStatusIcon({ status }: { status: string }) {
  switch (status) {
    case 'completed':
      return <CheckCircleOutlined style={{ color: PHASE_STATUS_COLOR.completed, fontSize: 16 }} />;
    case 'in_progress':
      return <SyncOutlined spin style={{ color: PHASE_STATUS_COLOR.in_progress, fontSize: 16 }} />;
    case 'blocked':
      return <BlockOutlined style={{ color: PHASE_STATUS_COLOR.blocked, fontSize: 16 }} />;
    default:
      return <ClockCircleOutlined style={{ color: '#999', fontSize: 16 }} />;
  }
}

function PhaseNode({ phase }: { phase: PhaseWithTasks }) {
  const statusKey = phase.status || 'not_started';
  const borderColor = PHASE_STATUS_BORDER[statusKey] || PHASE_STATUS_BORDER.not_started;
  const bgColor = PHASE_STATUS_BG[statusKey] || PHASE_STATUS_BG.not_started;
  const textColor = PHASE_STATUS_COLOR[statusKey] || PHASE_STATUS_COLOR.not_started;

  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        minWidth: 100,
        padding: '8px 12px',
      }}
    >
      <div
        style={{
          border: `2px solid ${borderColor}`,
          borderRadius: 8,
          background: bgColor,
          padding: '8px 14px',
          textAlign: 'center',
          minWidth: 90,
        }}
      >
        <PhaseStatusIcon status={statusKey} />
        <div style={{ marginTop: 4, fontWeight: 500, fontSize: 13, color: textColor }}>
          {phase.name}
        </div>
        <div style={{ fontSize: 11, color: '#999' }}>
          {PHASE_STATUS_MAP[statusKey as keyof typeof PHASE_STATUS_MAP] ?? statusKey}
        </div>
      </div>
    </div>
  );
}

function ConnectorLine({ color }: { color: string }) {
  return (
    <div
      style={{
        width: 32,
        height: 2,
        background: color,
        alignSelf: 'center',
        flexShrink: 0,
      }}
    />
  );
}

function ProjectRoadmapRow({ project }: { project: ProjectWithPhases }) {
  const phases = [...project.phases].sort((a, b) => a.order - b.order);
  const lastCompletedIdx = phases.reduce(
    (acc, p, i) => (p.status === 'completed' ? i : acc),
    -1,
  );

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'stretch',
        padding: '16px 0',
        borderBottom: '1px solid #f0f0f0',
      }}
    >
      <div
        style={{
          width: 180,
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          paddingRight: 16,
          borderRight: '2px solid #e8e8e8',
        }}
      >
        <Text strong style={{ fontSize: 14 }}>{project.name}</Text>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {project.status}
        </Text>
      </div>
      <div style={{ flex: 1, overflowX: 'auto', paddingLeft: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', minHeight: 72 }}>
          {phases.map((phase, idx) => {
            const lineColor =
              idx <= lastCompletedIdx
                ? PHASE_STATUS_COLOR.completed
                : '#d9d9d9';
            return (
              <div key={phase.id} style={{ display: 'flex', alignItems: 'center' }}>
                {idx > 0 && <ConnectorLine color={lineColor} />}
                <PhaseNode phase={phase} />
              </div>
            );
          })}
          {phases.length === 0 && (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无阶段" />
          )}
        </div>
        {phases.length > 0 && (
          <Collapse
            ghost
            size="small"
            style={{ marginTop: 4 }}
            items={phases
              .filter((p) => p.tasks.length > 0)
              .map((phase) => ({
                key: phase.id,
                label: (
                  <Space>
                    <PhaseStatusIcon status={phase.status} />
                    <Text style={{ fontSize: 12 }}>
                      {phase.name} 的任务 ({phase.tasks.length})
                    </Text>
                  </Space>
                ),
                children: (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {phase.tasks.map((task) => (
                      <Tag
                        key={task.id}
                        color={
                          task.status === 'done'
                            ? 'success'
                            : task.status === 'in_progress'
                              ? 'processing'
                              : task.status === 'blocked'
                                ? 'error'
                                : 'default'
                        }
                      >
                        {task.name}
                      </Tag>
                    ))}
                  </div>
                ),
              }))}
          />
        )}
      </div>
    </div>
  );
}

export default function Roadmap() {
  const [projects, setProjects] = useState<ProjectWithPhases[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const projectList = await getProjects();
      const enriched: ProjectWithPhases[] = await Promise.all(
        projectList.map(async (proj) => {
          try {
            const detail = await getProject(String(proj.id));
            const phases = (detail.phases || []) as Phase[];
            let tasks: Task[] = [];
            try {
              tasks = await getTasks(String(proj.id));
            } catch {
              /* no tasks */
            }
            const phasesWithTasks: PhaseWithTasks[] = phases.map((phase) => ({
              ...phase,
              tasks: tasks.filter(
                (t) => t.phaseId === phase.id,
              ),
            }));
            return { ...proj, phases: phasesWithTasks };
          } catch {
            return { ...proj, phases: [] };
          }
        }),
      );
      setProjects(enriched);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 120 }}>
        <Spin size="large" tip="加载路线图数据..." />
      </div>
    );
  }

  return (
    <Card
      title={
        <Space>
          <Title level={4} style={{ margin: 0 }}>
            项目路线图
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            展示所有项目的阶段进展
          </Text>
        </Space>
      }
      size="small"
    >
      <div
        style={{
          display: 'flex',
          gap: 16,
          marginBottom: 16,
          padding: '8px 0',
        }}
      >
        <Space>
          <CheckCircleOutlined style={{ color: PHASE_STATUS_COLOR.completed }} />
          <Text type="secondary" style={{ fontSize: 12 }}>已完成</Text>
        </Space>
        <Space>
          <SyncOutlined style={{ color: PHASE_STATUS_COLOR.in_progress }} />
          <Text type="secondary" style={{ fontSize: 12 }}>进行中</Text>
        </Space>
        <Space>
          <ClockCircleOutlined style={{ color: '#999' }} />
          <Text type="secondary" style={{ fontSize: 12 }}>未开始</Text>
        </Space>
        <Space>
          <BlockOutlined style={{ color: PHASE_STATUS_COLOR.blocked }} />
          <Text type="secondary" style={{ fontSize: 12 }}>阻塞</Text>
        </Space>
      </div>
      {projects.map((proj) => (
        <ProjectRoadmapRow key={proj.id} project={proj} />
      ))}
      {projects.length === 0 && (
        <Empty description="暂无项目数据" style={{ padding: 60 }} />
      )}
    </Card>
  );
}
