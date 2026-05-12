/* AI-PMO 平台类型定义 — 匹配后端实际数据格式 */

/** API 统一返回格式 */
export interface ApiResponse<T> {
  code: number;
  data: T;
  message: string;
}

// ============ 枚举类型 ============

export type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed';
export type Priority = 'high' | 'medium' | 'low';
export type AIType = 'classification' | 'generation' | 'embedding' | 'agent' | 'multimodal' | 'other';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done' | 'blocked';
export type TaskType = 'general' | 'data_collection' | 'data_cleaning' | 'feature_engineering' | 'model_design' | 'training' | 'evaluation' | 'deployment' | 'testing' | 'documentation';
export type PhaseStatus = 'not_started' | 'in_progress' | 'completed' | 'blocked';
export type RiskProbability = 'low' | 'medium' | 'high';
export type RiskImpact = 'low' | 'medium' | 'high';
export type RiskStatus = 'identified' | 'mitigating' | 'escalated' | 'resolved' | 'closed';
export type ResourceType = 'gpu' | 'cpu' | 'storage' | 'human' | 'api_quota' | 'data' | 'budget';
export type MetricTrend = 'up' | 'down' | 'stable';
export type RequirementType = '功能需求' | '非功能需求' | '数据需求' | 'AI指标需求';
export type RequirementStatus = '草稿' | '评审中' | '已批准' | '已拒绝' | '已实现' | '已验证';
export type DefectSeverity = 'critical' | 'major' | 'minor' | 'trivial';
export type DefectStatus = '新建' | '已确认' | '修复中' | '已修复' | '已验证' | '已关闭' | '已拒绝';
export type Reproducibility = '必现' | '偶发' | '难现';
export type BadcaseCategory = '准确率' | '召回率' | 'F1' | '推理延迟' | '逻辑错误' | '格式错误' | '安全合规' | '其他';
export type BadcaseSeverity = 'critical' | 'major' | 'minor';
export type BadcaseStatus = '待分析' | '分析中' | '已标注' | '已修复' | '已验证' | '已忽略';
export type Frequency = '偶发' | '频繁' | '必现';
export type DatasetType = '训练集' | '验证集' | '测试集' | '生产数据' | '标注数据';
export type DatasetFormat = 'csv' | 'json' | 'parquet' | 'image' | 'text' | 'other';
export type DatasetStatus = '采集中' | '清洗中' | '标注中' | '已就绪' | '已废弃';

// ============ 中文映射 ============

export const PROJECT_STATUS_MAP: Record<ProjectStatus, string> = {
  draft: '未启动',
  active: '进行中',
  paused: '已暂停',
  completed: '已完成',
};

export const PRIORITY_MAP: Record<Priority, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

export const AI_TYPE_MAP: Record<AIType, string> = {
  classification: '分类',
  generation: '生成式',
  embedding: '嵌入',
  agent: 'Agent',
  multimodal: '多模态',
  other: '其他',
};

export const TASK_STATUS_MAP: Record<TaskStatus, string> = {
  todo: '待办',
  in_progress: '进行中',
  review: '审核',
  done: '完成',
  blocked: '阻塞',
};

export const TASK_TYPE_MAP: Record<TaskType, string> = {
  general: '通用',
  data_collection: '数据采集',
  data_cleaning: '数据清洗',
  feature_engineering: '特征工程',
  model_design: '模型设计',
  training: '训练',
  evaluation: '评估',
  deployment: '部署',
  testing: '测试',
  documentation: '文档',
};

export const PHASE_STATUS_MAP: Record<PhaseStatus, string> = {
  not_started: '未开始',
  in_progress: '进行中',
  completed: '已完成',
  blocked: '阻塞',
};

export const RISK_PROBABILITY_MAP: Record<RiskProbability, string> = {
  low: '低',
  medium: '中',
  high: '高',
};

export const RISK_IMPACT_MAP: Record<RiskImpact, string> = {
  low: '低',
  medium: '中',
  high: '高',
};

export const RISK_STATUS_MAP: Record<RiskStatus, string> = {
  identified: '已识别',
  mitigating: '缓解中',
  escalated: '已升级',
  resolved: '已解决',
  closed: '已关闭',
};

export const RESOURCE_TYPE_MAP: Record<ResourceType, string> = {
  gpu: 'GPU算力',
  cpu: 'CPU算力',
  storage: '存储',
  human: '人力',
  api_quota: 'API配额',
  data: '数据',
  budget: '资金',
};

export const METRIC_TREND_MAP: Record<MetricTrend, string> = {
  up: '上升',
  down: '下降',
  stable: '稳定',
};

export const REQUIREMENT_TYPE_MAP: Record<RequirementType, string> = {
  '功能需求': '功能需求',
  '非功能需求': '非功能需求',
  '数据需求': '数据需求',
  'AI指标需求': 'AI指标需求',
};

export const REQUIREMENT_STATUS_MAP: Record<RequirementStatus, string> = {
  '草稿': '草稿',
  '评审中': '评审中',
  '已批准': '已批准',
  '已拒绝': '已拒绝',
  '已实现': '已实现',
  '已验证': '已验证',
};

export const DEFECT_SEVERITY_MAP: Record<DefectSeverity, string> = {
  critical: '严重',
  major: '主要',
  minor: '次要',
  trivial: '轻微',
};

export const DEFECT_STATUS_MAP: Record<DefectStatus, string> = {
  '新建': '新建',
  '已确认': '已确认',
  '修复中': '修复中',
  '已修复': '已修复',
  '已验证': '已验证',
  '已关闭': '已关闭',
  '已拒绝': '已拒绝',
};

export const REPRODUCIBILITY_MAP: Record<Reproducibility, string> = {
  '必现': '必现',
  '偶发': '偶发',
  '难现': '难现',
};

export const BADCASE_CATEGORY_MAP: Record<BadcaseCategory, string> = {
  '准确率': '准确率',
  '召回率': '召回率',
  'F1': 'F1',
  '推理延迟': '推理延迟',
  '逻辑错误': '逻辑错误',
  '格式错误': '格式错误',
  '安全合规': '安全合规',
  '其他': '其他',
};

export const BADCASE_STATUS_MAP: Record<BadcaseStatus, string> = {
  '待分析': '待分析',
  '分析中': '分析中',
  '已标注': '已标注',
  '已修复': '已修复',
  '已验证': '已验证',
  '已忽略': '已忽略',
};

export const FREQUENCY_MAP: Record<Frequency, string> = {
  '偶发': '偶发',
  '频繁': '频繁',
  '必现': '必现',
};

export const DATASET_TYPE_MAP: Record<DatasetType, string> = {
  '训练集': '训练集',
  '验证集': '验证集',
  '测试集': '测试集',
  '生产数据': '生产数据',
  '标注数据': '标注数据',
};

export const DATASET_FORMAT_MAP: Record<DatasetFormat, string> = {
  csv: 'CSV',
  json: 'JSON',
  parquet: 'Parquet',
  image: 'Image',
  text: 'Text',
  other: 'Other',
};

export const DATASET_STATUS_MAP: Record<DatasetStatus, string> = {
  '采集中': '采集中',
  '清洗中': '清洗中',
  '标注中': '标注中',
  '已就绪': '已就绪',
  '已废弃': '已废弃',
};

/** 部门选项 */
export const DEPARTMENTS = ['数据部', '算法团队', '技术部', '产品部', '制造部', '运营部'] as const;
export type Department = typeof DEPARTMENTS[number];

// ============ 实体接口 ============

/** 项目 */
export interface Project {
  id: number;
  name: string;
  description: string;
  status: ProjectStatus;
  priority: Priority;
  department: string;
  startDate: string;
  endDate: string;
  progress: number;
  healthScore: number;
  budget: number;
  spent: number;
  aiType: AIType;
  createdAt: string;
  updatedAt: string;
}

/** 项目阶段 */
export interface Phase {
  id: number;
  projectId: number;
  name: string;
  order: number;
  status: PhaseStatus;
  type: string;
}

/** AI指标项（任务内嵌） */
export interface AiMetricItem {
  metricName: string;
  value: number;
  target: number;
}

/** 任务 */
export interface Task {
  id: number;
  phaseId: number | null;
  projectId: number;
  name: string;
  description: string;
  status: TaskStatus;
  assignee: string;
  priority: Priority;
  startDate: string;
  dueDate: string;
  estimatedHours: number;
  actualHours: number;
  taskType: TaskType;
  aiMetrics: string; // JSON string: AiMetricItem[]
}

/** 风险 */
export interface Risk {
  id: number;
  projectId: number;
  title: string;
  description: string;
  probability: RiskProbability;
  impact: RiskImpact;
  status: RiskStatus;
  riskCategory: string;
  mitigation: string;
  owner: string;
  dueDate: string;
}

/** 资源 */
export interface Resource {
  id: number;
  projectId: number;
  name: string;
  type: ResourceType;
  allocated: number;
  used: number;
  unit: string;
  assignee: string;
  status: string;
}

/** 指标 */
export interface Metric {
  id: number;
  projectId: number;
  name: string;
  value: number;
  target: number;
  unit: string;
  trend: MetricTrend;
  category: string;
  recordDate: string;
}

// ============ 仪表盘相关 ============

export interface HealthDistribution {
  healthy: number;   // >80
  warning: number;   // 60-80
  danger: number;    // <60
}

/** 仪表盘风险统计（简版） */
export interface DashboardRiskStats {
  open: number;
  high: number;
  medium: number;
  low: number;
}

/** 风险统计（项目详情页用） */
export interface RiskStats {
  byStatus: Record<string, number>;
  byProbability: Record<string, number>;
  byImpact: Record<string, number>;
  byCategory: Record<string, number>;
  recentNew: number;
  total: number;
}

/** 风险矩阵（概率 x 影响） */
export interface RiskMatrix {
  [probability: string]: {
    [impact: string]: number;
  };
}

/** 高风险项目条目 */
export interface TopRiskProject {
  id: number;
  name: string;
  riskCount: number;
}

export interface ProjectProgressItem {
  id: number;
  name: string;
  status: string;
  progress: number;
  healthScore: number;
  budget: number;
  spent: number;
  endDate: string;
}

/** 项目健康度条目 */
export interface ProjectHealthItem {
  name: string;
  healthScore: number;
}

export interface WorkloadMatrixData {
  projects: string[];
  members: string[];
  matrix: number[][];
  utilizationMatrix: number[][];
}

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  highRiskProjects: number;
  averageHealthScore: number;
  healthDistribution: HealthDistribution;
  totalBudget: number;
  totalSpent: number;
  budgetUsageRate: number;
  averageWorkload: number;
  riskStats: DashboardRiskStats;
  riskMatrix: RiskMatrix;
  topRiskProjects: TopRiskProject[];
  projectProgressList: ProjectProgressItem[];
  projectHealthList: ProjectHealthItem[];
}

/** 预警 */
export interface Alert {
  id: number;
  projectId: number;
  projectName: string;
  type: string;
  severity: 'high' | 'medium' | 'low';
  message: string;
  createdAt: string;
}

/** 预警 */
export interface Alert {
  id: number;
  projectId: number;
  projectName: string;
  type: string;
  severity: 'high' | 'medium' | 'low';
  message: string;
  createdAt: string;
}

/** 甘特图阶段 */
export interface GanttPhase {
  id: number;
  projectId: number;
  name: string;
  order: number;
  status: string;
  startDate: string;
  endDate: string;
}

/** 甘特图项目 */
export interface GanttData {
  id: number;
  name: string;
  status: string;
  progress: number;
  healthScore: number;
  startDate: string;
  endDate: string;
  phases: GanttPhase[];
}

/** 项目对比 */
export interface ProjectComparison {
  id: number;
  name: string;
  status: string;
  aiType: string;
  progress: number;
  healthScore: number;
  taskCompletion: number;
  openRisks: number;
  resourceUtilization: number;
  budgetUsage: number;
}

/** 时间线事件 */
export interface TimelineEvent {
  id: number;
  projectId: number;
  projectName: string;
  action: string;
  detail: string;
  timestamp: string;
}

// ============ 报表相关 ============

export interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  summary: string;
  riskChanges: Array<{
    projectName: string;
    change: string;
  }>;
  resourceUsage: Array<{
    type: string;
    usage: number;
    total: number;
  }>;
  projectUpdates: Array<{
    projectName: string;
    progress: number;
    highlights: string;
  }>;
}

/** 需求 */
export interface Requirement {
  id: number;
  projectId: number;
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
  complexity: 'low' | 'medium' | 'high';
  tags: string;
  relatedTaskId: number | null;
  createdAt: string;
  updatedAt: string;
}

/** 缺陷 */
export interface Defect {
  id: number;
  projectId: number;
  title: string;
  description: string;
  severity: DefectSeverity;
  priority: Priority;
  status: DefectStatus;
  reproducibility: Reproducibility;
  environment: string;
  stepsToReproduce: string;
  expectedBehavior: string;
  actualBehavior: string;
  assignee: string;
  reporter: string;
  rootCause: string;
  resolution: string;
  relatedRequirementId: number | null;
  relatedBadcaseId: number | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

/** 缺陷统计 */
export interface DefectStats {
  bySeverity: Array<{ severity: string; count: number }>;
  byStatus: Array<{ status: string; count: number }>;
  total: number;
}

/** Badcase */
export interface Badcase {
  id: number;
  projectId: number;
  title: string;
  description: string;
  category: BadcaseCategory;
  severity: BadcaseSeverity;
  status: BadcaseStatus;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  modelVersion: string;
  frequency: Frequency;
  assignee: string;
  analysis: string;
  resolution: string;
  relatedDefectId: number | null;
  datasetId: number | null;
  domain: string;
  intent: string;
  createdAt: string;
  updatedAt: string;
}

/** Badcase统计 */
export interface BadcaseStats {
  byCategory: Array<{ category: string; count: number }>;
  byStatus: Array<{ status: string; count: number }>;
  bySeverity: Array<{ severity: string; count: number }>;
  total: number;
}

/** 数据集 */
export interface Dataset {
  id: number;
  projectId: number;
  name: string;
  description: string;
  type: DatasetType;
  format: DatasetFormat;
  size: number;
  recordCount: number;
  storagePath: string;
  version: string;
  status: DatasetStatus;
  qualityScore: number;
  tags: string;
  owner: string;
  createdAt: string;
  updatedAt: string;
}

/** 数据集统计 */
export interface DatasetStats {
  byType: Array<{ type: string; count: number }>;
  byStatus: Array<{ status: string; count: number }>;
  total: number;
  totalSize: number;
  totalRecords: number;
  avgQuality: number;
}

/** 项目统计（详情页用） */
export interface ProjectStats {
  totalTasks: number;
  completedTasks: number;
  totalRisks: number;
  resourceUtilization: number;
}

/** 里程碑类型 */
export type MilestoneType = '需求评审' | '设计评审' | '代码冻结' | '数据就绪' | '模型验收' | '集成测试' | 'UAT' | '上线发布' | '其他';
export type MilestoneStatus = '待开始' | '进行中' | '已完成' | '已延期' | '已取消';

export interface Milestone {
  id: number;
  projectId: number;
  name: string;
  description: string;
  type: MilestoneType;
  status: MilestoneStatus;
  plannedDate: string | null;
  actualDate: string | null;
  deliverables: string;
  owner: string;
  progress: number;
  dependencies: string;
  createdAt: string;
  updatedAt: string;
}

export const MILESTONE_TYPE_MAP: Record<MilestoneType, string> = {
  '需求评审': '需求评审', '设计评审': '设计评审', '代码冻结': '代码冻结',
  '数据就绪': '数据就绪', '模型验收': '模型验收', '集成测试': '集成测试',
  'UAT': 'UAT', '上线发布': '上线发布', '其他': '其他',
};

export const MILESTONE_STATUS_MAP: Record<MilestoneStatus, string> = {
  '待开始': '待开始', '进行中': '进行中', '已完成': '已完成', '已延期': '已延期', '已取消': '已取消',
};

export const MILESTONE_STATUS_COLOR: Record<MilestoneStatus, string> = {
  '待开始': 'default', '进行中': 'processing', '已完成': 'success', '已延期': 'error', '已取消': 'warning',
};

/** 成员角色 */
export type MemberRole = 'project_manager' | 'tech_lead' | 'algorithm_engineer' | 'data_engineer' | 'frontend_dev' | 'backend_dev' | 'tester' | 'ops' | 'product_manager' | 'stakeholder' | 'other';
export type MemberStatus = 'active' | 'inactive';

export interface Member {
  id: number;
  projectId: number;
  userId: string;
  name: string;
  role: MemberRole;
  department: string;
  email: string;
  phone: string;
  joinDate: string | null;
  leaveDate: string | null;
  status: MemberStatus;
  responsibility: string;
  avatar: string;
  createdAt: string;
  updatedAt: string;
}

export const MEMBER_ROLE_MAP: Record<MemberRole, string> = {
  project_manager: '项目经理', tech_lead: '技术负责人', algorithm_engineer: '算法工程师',
  data_engineer: '数据工程师', frontend_dev: '前端开发', backend_dev: '后端开发',
  tester: '测试工程师', ops: '运维工程师', product_manager: '产品经理',
  stakeholder: '干系人', other: '其他',
};

export const MEMBER_ROLE_COLOR: Record<MemberRole, string> = {
  project_manager: 'red', tech_lead: 'volcano', algorithm_engineer: 'purple',
  data_engineer: 'cyan', frontend_dev: 'blue', backend_dev: 'geekblue',
  tester: 'green', ops: 'orange', product_manager: 'magenta', stakeholder: 'gold', other: 'default',
};

/** 风险统计（项目详情页用） */
export interface ProjectRiskStats {
  byStatus: Record<string, number>;
  byProbability: Record<string, number>;
  byImpact: Record<string, number>;
  byCategory: Record<string, number>;
  recentNew: number;
  total: number;
}
