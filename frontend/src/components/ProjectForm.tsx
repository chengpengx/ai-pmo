import { useEffect } from 'react';
import { Modal, Form, Input, Select, DatePicker, InputNumber } from 'antd';
import dayjs from 'dayjs';
import type { Project } from '../types';
import { DEPARTMENTS, AI_TYPE_MAP, PRIORITY_MAP } from '../types';

interface ProjectFormProps {
  open: boolean;
  editingProject: Project | null;
  onCancel: () => void;
  onSubmit: (values: Record<string, unknown>) => void;
}

const aiTypeOptions = Object.entries(AI_TYPE_MAP).map(([value, label]) => ({
  value,
  label,
}));

const priorityOptions = Object.entries(PRIORITY_MAP).map(([value, label]) => ({
  value,
  label,
}));

const departmentOptions = DEPARTMENTS.map((d) => ({ value: d, label: d }));

export default function ProjectForm({
  open,
  editingProject,
  onCancel,
  onSubmit,
}: ProjectFormProps) {
  const [form] = Form.useForm();
  const isEdit = !!editingProject;

  useEffect(() => {
    if (open && editingProject) {
      form.setFieldsValue({
        ...editingProject,
        startDate: editingProject.startDate ? dayjs(editingProject.startDate) : undefined,
        endDate: editingProject.endDate ? dayjs(editingProject.endDate) : undefined,
      });
    } else if (open) {
      form.resetFields();
    }
  }, [open, editingProject, form]);

  const handleOk = async () => {
    const values = await form.validateFields();
    const submitData = {
      ...values,
      startDate: values.startDate?.format('YYYY-MM-DD'),
      endDate: values.endDate?.format('YYYY-MM-DD'),
    };
    onSubmit(submitData);
  };

  return (
    <Modal
      title={isEdit ? '编辑项目' : '新建项目'}
      open={open}
      onOk={handleOk}
      onCancel={onCancel}
      width={640}
      destroyOnClose
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item name="name" label="项目名称" rules={[{ required: true, message: '请输入项目名称' }]}>
          <Input placeholder="请输入项目名称" />
        </Form.Item>
        <Form.Item name="description" label="项目描述">
          <Input.TextArea rows={3} placeholder="请输入项目描述" />
        </Form.Item>
        <Form.Item name="department" label="所属部门" rules={[{ required: true, message: '请选择部门' }]}>
          <Select options={departmentOptions} placeholder="请选择部门" />
        </Form.Item>
        <Form.Item name="aiType" label="AI类型" rules={[{ required: true, message: '请选择AI类型' }]}>
          <Select options={aiTypeOptions} placeholder="请选择AI类型" />
        </Form.Item>
        <Form.Item name="priority" label="优先级" rules={[{ required: true, message: '请选择优先级' }]}>
          <Select options={priorityOptions} placeholder="请选择优先级" />
        </Form.Item>
        <Form.Item name="status" label="状态">
          <Select
            options={[
              { value: 'draft', label: '未启动' },
              { value: 'active', label: '进行中' },
              { value: 'paused', label: '已暂停' },
              { value: 'completed', label: '已完成' },
            ]}
            placeholder="请选择状态"
          />
        </Form.Item>
        <Form.Item name="budget" label="预算(元)">
          <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入预算" />
        </Form.Item>
        <Form.Item name="startDate" label="开始日期">
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="endDate" label="结束日期">
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
