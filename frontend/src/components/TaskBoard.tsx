import { useState, useCallback } from 'react';
import { Card, Tag, Typography } from 'antd';
import {
  CalendarOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { Task, TaskStatus } from '../types';
import { TASK_STATUS_MAP, PRIORITY_MAP } from '../types';
import { getPriorityColor, formatDate } from '../utils';

const { Text } = Typography;

const columns: TaskStatus[] = ['todo', 'in_progress', 'review', 'done'];

interface TaskBoardProps {
  tasks: Task[];
  onTaskUpdate: (id: number, newStatus: TaskStatus) => void;
}

export default function TaskBoard({ tasks, onTaskUpdate }: TaskBoardProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);

  const handleDragStart = useCallback((e: React.DragEvent, taskId: number) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, newStatus: TaskStatus) => {
      e.preventDefault();
      if (draggedTaskId !== null) {
        onTaskUpdate(draggedTaskId, newStatus);
        setDraggedTaskId(null);
      }
    },
    [draggedTaskId, onTaskUpdate],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  return (
    <div style={{ display: 'flex', gap: 16, overflowX: 'auto', minHeight: 400 }}>
      {columns.map((status) => {
        const columnTasks = tasks.filter((t) => t.status === status);
        return (
          <div
            key={status}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, status)}
            style={{
              flex: '1 1 0%',
              minWidth: 240,
              background: '#fafafa',
              borderRadius: 8,
              padding: 12,
            }}
          >
            <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>
              {TASK_STATUS_MAP[status]}
              <Text type="secondary" style={{ marginLeft: 8, fontWeight: 400 }}>
                ({columnTasks.length})
              </Text>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {columnTasks.map((task) => (
                <Card
                  key={task.id}
                  size="small"
                  draggable
                  onDragStart={(e) => handleDragStart(e, task.id)}
                  style={{ cursor: 'grab', fontSize: 13 }}
                  bodyStyle={{ padding: '8px 12px' }}
                >
                  <div style={{ fontWeight: 500, marginBottom: 4 }}>{task.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <Tag color={getPriorityColor(task.priority)} style={{ margin: 0 }}>
                      {PRIORITY_MAP[task.priority]}
                    </Tag>
                    {task.assignee && (
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        <UserOutlined /> {task.assignee}
                      </Text>
                    )}
                    {task.dueDate && (
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        <CalendarOutlined /> {formatDate(task.dueDate)}
                      </Text>
                    )}
                  </div>
                </Card>
              ))}
              {columnTasks.length === 0 && (
                <div
                  style={{
                    textAlign: 'center',
                    color: '#bfbfbf',
                    padding: 24,
                    fontSize: 13,
                  }}
                >
                  暂无任务
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
