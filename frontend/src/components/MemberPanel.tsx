import { useState } from 'react';
import {
  Table, Tag, Button, Space, Modal, Form, Input, Select, DatePicker, message, Popconfirm,
  Row, Col, Card, Statistic, Avatar, Segmented, Tooltip,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined, TeamOutlined,
  AppstoreOutlined, UnorderedListOutlined, ManOutlined, WomanOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { createMember, updateMember, deleteMember } from '../api/members';
import { MEMBER_ROLE_MAP, MEMBER_ROLE_COLOR, type MemberRole } from '../types';

const ROLE_MAP: Record<string, string> = MEMBER_ROLE_MAP as any;
const ROLE_COLOR: Record<string, string> = MEMBER_ROLE_COLOR as any;
const STATUS_MAP: Record<string, string> = { active: '在职', inactive: '离职' };
const STATUS_COLOR: Record<string, string> = { active: 'success', inactive: 'default' };

const AVATAR_COLORS = ['#1890ff', '#52c41a', '#faad14', '#ff4d4f', '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16'];

export default function MemberPanel({ data, projectId, onRefresh }: {
  data: any[]; projectId: string; onRefresh: () => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form] = Form.useForm();
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');

  const activeCount = data.filter(d => d.status === 'active').length;
  const inactiveCount = data.filter(d => d.status === 'inactive').length;

  // 角色分布统计
  const roleStats: Record<string, number> = {};
  data.forEach(d => { roleStats[d.role] = (roleStats[d.role] || 0) + 1; });

  const handleAdd = () => { setEditing(null); form.resetFields(); setModalOpen(true); };
  const handleEdit = (r: any) => {
    setEditing(r);
    form.setFieldsValue({
      ...r,
      joinDate: r.joinDate ? dayjs(r.joinDate) : null,
      leaveDate: r.leaveDate ? dayjs(r.leaveDate) : null,
    });
    setModalOpen(true);
  };
  const handleDelete = async (r: any) => {
    try { await deleteMember(projectId, String(r.id)); message.success('已删除'); onRefresh(); }
    catch { message.error('删除失败'); }
  };
  const handleSubmit = async () => {
    try {
      const v = await form.validateFields();
      const payload = {
        ...v,
        joinDate: v.joinDate ? dayjs(v.joinDate).format('YYYY-MM-DD') : '',
        leaveDate: v.leaveDate ? dayjs(v.leaveDate).format('YYYY-MM-DD') : '',
      };
      if (editing) { await updateMember(projectId, String(editing.id), payload); message.success('已更新'); }
      else { await createMember(projectId, payload); message.success('已创建'); }
      setModalOpen(false); onRefresh();
    } catch { message.error('操作失败'); }
  };

  const getAvatarColor = (name: string) => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  };

  const columns = [
    { title: '姓名', dataIndex: 'name', key: 'name',
      render: (v: string, r: any) => (
        <Space>
          <Avatar size="small" style={{ background: r.avatar ? undefined : getAvatarColor(v) }} src={r.avatar || undefined}>
            {v?.charAt(0)}
          </Avatar>
          <span>{v}</span>
        </Space>
      ),
    },
    { title: '角色', dataIndex: 'role', key: 'role', width: 110,
      render: (v: string) => <Tag color={ROLE_COLOR[v] ?? 'default'}>{ROLE_MAP[v] ?? v}</Tag> },
    { title: '部门', dataIndex: 'department', key: 'department', width: 100 },
    { title: '邮箱', dataIndex: 'email', key: 'email', ellipsis: true },
    { title: '电话', dataIndex: 'phone', key: 'phone', width: 130 },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80,
      render: (v: string) => <Tag color={STATUS_COLOR[v] ?? 'default'}>{STATUS_MAP[v] ?? v}</Tag> },
    { title: '职责', dataIndex: 'responsibility', key: 'responsibility', ellipsis: true },
    { title: '加入时间', dataIndex: 'joinDate', key: 'joinDate', width: 110, render: (v: string) => v || '-' },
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
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card size="small">
            <Statistic title="总人数" value={data.length} prefix={<TeamOutlined />} valueStyle={{ color: '#1890ff' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic title="在职" value={activeCount} prefix={<ManOutlined />} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic title="离职" value={inactiveCount} prefix={<WomanOutlined />} valueStyle={{ color: '#8c8c8c' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small" styles={{ body: { padding: '12px 16px' } }}>
            <div style={{ fontSize: 13, color: '#8c8c8c', marginBottom: 4 }}>角色分布</div>
            <Space size={[4, 4]} wrap>
              {Object.entries(roleStats).map(([role, count]) => (
                <Tag key={role} color={ROLE_COLOR[role as MemberRole]}>{ROLE_MAP[role as MemberRole]}: {count}</Tag>
              ))}
            </Space>
          </Card>
        </Col>
      </Row>

      {/* 操作栏 */}
      <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增成员</Button>
        <Segmented
          value={viewMode}
          onChange={v => setViewMode(v as 'card' | 'table')}
          options={[
            { label: <><AppstoreOutlined /> 卡片</>, value: 'card' },
            { label: <><UnorderedListOutlined /> 列表</>, value: 'table' },
          ]}
        />
      </div>

      {/* 卡片视图 */}
      {viewMode === 'card' && (
        <Row gutter={[16, 16]}>
          {data.map(m => (
            <Col key={m.id} xs={24} sm={12} md={8} lg={6}>
              <Card hoverable size="small" style={{ height: '100%' }}
                actions={[
                  <Tooltip title="编辑"><EditOutlined key="edit" onClick={() => handleEdit(m)} /></Tooltip>,
                  <Tooltip title="删除"><DeleteOutlined key="del" onClick={() => handleDelete(m)} /></Tooltip>,
                ]}>
                <Card.Meta
                  avatar={
                    <Avatar size={48} style={{ background: m.avatar ? undefined : getAvatarColor(m.name) }}
                      src={m.avatar || undefined}>
                      {m.name?.charAt(0)}
                    </Avatar>
                  }
                  title={
                    <Space>
                      <span>{m.name}</span>
                      <Tag color={STATUS_COLOR[m.status]}>{STATUS_MAP[m.status] ?? m.status}</Tag>
                    </Space>
                  }
                  description={
                    <div>
                      <Tag color={ROLE_COLOR[m.role]}>{ROLE_MAP[m.role] ?? m.role}</Tag>
                      {m.department && <div style={{ color: '#666', fontSize: 12, marginTop: 4 }}>🏢 {m.department}</div>}
                      {m.responsibility && <div style={{ color: '#999', fontSize: 12, marginTop: 2, lineHeight: 1.4 }}>{m.responsibility}</div>}
                      {m.email && <div style={{ color: '#999', fontSize: 12, marginTop: 2 }}>📧 {m.email}</div>}
                    </div>
                  }
                />
              </Card>
            </Col>
          ))}
          {data.length === 0 && (
            <Col span={24}><div style={{ textAlign: 'center', color: '#999', padding: 60 }}>暂无成员数据</div></Col>
          )}
        </Row>
      )}

      {/* 列表视图 */}
      {viewMode === 'table' && (
        <Table rowKey="id" columns={columns} dataSource={data}
          pagination={{ pageSize: 10, size: 'small' }} size="small" />
      )}

      {/* 创建/编辑 Modal */}
      <Modal title={editing ? '编辑成员' : '新增成员'} open={modalOpen}
        onOk={handleSubmit} onCancel={() => setModalOpen(false)} width={680} destroyOnClose>
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="name" label="姓名" rules={[{ required: true, message: '请输入姓名' }]}><Input /></Form.Item></Col>
            <Col span={12}>
              <Form.Item name="role" label="角色" rules={[{ required: true, message: '请选择角色' }]}>
                <Select>{Object.entries(ROLE_MAP).map(([k, v]) => <Select.Option key={k} value={k}>{v}</Select.Option>)}</Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="department" label="部门"><Input /></Form.Item></Col>
            <Col span={12}>
              <Form.Item name="status" label="状态">
                <Select options={Object.entries(STATUS_MAP).map(([k, v]) => ({ value: k, label: v }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="email" label="邮箱"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="phone" label="电话"><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="joinDate" label="加入日期"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="leaveDate" label="离开日期"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="responsibility" label="职责描述"><Input.TextArea rows={2} placeholder="描述该成员在项目中的职责" /></Form.Item>
          <Form.Item name="avatar" label="头像URL"><Input placeholder="头像图片URL（可选）" /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
