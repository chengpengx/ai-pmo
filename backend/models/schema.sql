CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','paused','completed')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('high','medium','low')),
  department TEXT DEFAULT '',
  startDate TEXT,
  endDate TEXT,
  progress INTEGER NOT NULL DEFAULT 0 CHECK(progress >= 0 AND progress <= 100),
  healthScore INTEGER NOT NULL DEFAULT 100 CHECK(healthScore >= 0 AND healthScore <= 100),
  budget REAL DEFAULT 0,
  spent REAL DEFAULT 0,
  aiType TEXT DEFAULT 'other' CHECK(aiType IN ('classification','generation','embedding','agent','multimodal','other')),
  createdAt TEXT DEFAULT (datetime('now','localtime')),
  updatedAt TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS phases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  projectId INTEGER NOT NULL,
  name TEXT NOT NULL,
  `order` INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK(status IN ('not_started','in_progress','completed','blocked')),
  type TEXT NOT NULL DEFAULT 'general' CHECK(type IN ('research','data_prep','model_dev','training','evaluation','deployment','monitoring','general')),
  startDate TEXT,
  endDate TEXT,
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phaseId INTEGER,
  projectId INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'todo' CHECK(status IN ('todo','in_progress','review','done','blocked')),
  assignee TEXT DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('high','medium','low')),
  startDate TEXT,
  dueDate TEXT,
  estimatedHours REAL DEFAULT 0,
  actualHours DEFAULT 0,
  taskType TEXT DEFAULT 'general' CHECK(taskType IN ('general','data_collection','data_cleaning','feature_engineering','model_design','training','evaluation','deployment','testing','documentation')),
  aiMetrics TEXT DEFAULT '[]',
  FOREIGN KEY (phaseId) REFERENCES phases(id) ON DELETE SET NULL,
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS risks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  projectId INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  probability TEXT NOT NULL DEFAULT 'medium' CHECK(probability IN ('low','medium','high')),
  impact TEXT NOT NULL DEFAULT 'medium' CHECK(impact IN ('low','medium','high')),
  status TEXT NOT NULL DEFAULT 'identified' CHECK(status IN ('identified','mitigating','escalated','resolved','closed')),
  riskCategory TEXT DEFAULT 'other' CHECK(riskCategory IN ('data_quality','model_performance','compute_resource','timeline','compliance','talent','requirement','other')),
  mitigation TEXT DEFAULT '',
  owner TEXT DEFAULT '',
  dueDate TEXT,
  createdAt TEXT DEFAULT (datetime('now','localtime')),
  updatedAt TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  projectId INTEGER NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'human' CHECK(type IN ('gpu','cpu','storage','human','api_quota','data','budget')),
  allocated REAL DEFAULT 0,
  used REAL DEFAULT 0,
  unit TEXT DEFAULT '',
  assignee TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'available' CHECK(status IN ('available','in_use','overloaded')),
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  projectId INTEGER NOT NULL,
  name TEXT NOT NULL,
  value REAL DEFAULT 0,
  target REAL DEFAULT 0,
  unit TEXT DEFAULT '',
  trend TEXT DEFAULT 'stable' CHECK(trend IN ('up','down','stable')),
  category TEXT DEFAULT 'other' CHECK(category IN ('accuracy','latency','cost','data_quality','user_satisfaction','other')),
  recordDate TEXT DEFAULT (date('now','localtime')),
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  projectId INTEGER,
  type TEXT NOT NULL,
  description TEXT NOT NULL,
  user TEXT DEFAULT 'system',
  createdAt TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer' CHECK(role IN ('admin','editor','viewer')),
  createdAt TEXT DEFAULT (datetime('now','localtime'))
);

-- ============ 风险表扩展字段 ============
ALTER TABLE risks ADD COLUMN rootCause TEXT DEFAULT '';
ALTER TABLE risks ADD COLUMN impactDescription TEXT DEFAULT '';
ALTER TABLE risks ADD COLUMN contingencyPlan TEXT DEFAULT '';
ALTER TABLE risks ADD COLUMN reviewFrequency TEXT DEFAULT 'medium' CHECK(reviewFrequency IN ('low','medium','high'));
ALTER TABLE risks ADD COLUMN lastReviewedAt TEXT;
ALTER TABLE risks ADD COLUMN relatedMilestoneId INTEGER;

-- ============ 里程碑表 ============
CREATE TABLE IF NOT EXISTS milestones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  projectId INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  type TEXT NOT NULL DEFAULT 'other' CHECK(type IN ('requirement_review','design_review','code_freeze','data_ready','model_acceptance','integration_test','uat','launch','other')),
  status TEXT NOT NULL DEFAULT 'not_started' CHECK(status IN ('not_started','in_progress','completed','delayed','cancelled')),
  plannedDate TEXT,
  actualDate TEXT,
  deliverables TEXT DEFAULT '',
  owner TEXT DEFAULT '',
  progress INTEGER NOT NULL DEFAULT 0 CHECK(progress >= 0 AND progress <= 100),
  dependencies TEXT DEFAULT '',
  createdAt TEXT DEFAULT (datetime('now','localtime')),
  updatedAt TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

-- ============ 项目成员表 ============
CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  projectId INTEGER NOT NULL,
  userId TEXT DEFAULT '',
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'other' CHECK(role IN ('project_manager','tech_lead','algorithm_engineer','data_engineer','frontend_dev','backend_dev','tester','ops','product_manager','stakeholder','other')),
  department TEXT DEFAULT '',
  email TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  joinDate TEXT,
  leaveDate TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive')),
  responsibility TEXT DEFAULT '',
  avatar TEXT DEFAULT '',
  createdAt TEXT DEFAULT (datetime('now','localtime')),
  updatedAt TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);
-- 需求流转历史
CREATE TABLE IF NOT EXISTS requirement_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  requirementId INTEGER NOT NULL,
  fromStatus TEXT NOT NULL,
  toStatus TEXT NOT NULL,
  operator TEXT DEFAULT '',
  comment TEXT DEFAULT '',
  createdAt TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (requirementId) REFERENCES requirements(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS requirements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  projectId INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  type TEXT NOT NULL DEFAULT '功能需求' CHECK(type IN ('功能需求','非功能需求','数据需求','AI指标需求')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('high','medium','low')),
  status TEXT NOT NULL DEFAULT '草稿' CHECK(status IN ('草稿','评审中','已批准','已拒绝','已实现','已验证')),
  source TEXT DEFAULT '',
  acceptanceCriteria TEXT DEFAULT '',
  assignee TEXT DEFAULT '',
  reviewer TEXT DEFAULT '',
  startDate TEXT,
  dueDate TEXT,
  complexity TEXT NOT NULL DEFAULT 'low' CHECK(complexity IN ('low','medium','high')),
  tags TEXT DEFAULT '',
  relatedTaskId INTEGER,
  createdAt TEXT DEFAULT (datetime('now','localtime')),
  updatedAt TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

-- 缺陷流转历史
CREATE TABLE IF NOT EXISTS defect_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  defectId INTEGER NOT NULL,
  fromStatus TEXT NOT NULL,
  toStatus TEXT NOT NULL,
  operator TEXT DEFAULT '',
  comment TEXT DEFAULT '',
  createdAt TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (defectId) REFERENCES defects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS defects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  projectId INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  severity TEXT NOT NULL DEFAULT 'major' CHECK(severity IN ('critical','major','minor','trivial')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('high','medium','low')),
  status TEXT NOT NULL DEFAULT '新建' CHECK(status IN ('新建','已确认','修复中','已修复','已验证','已关闭','已拒绝')),
  reproducibility TEXT NOT NULL DEFAULT '偶发' CHECK(reproducibility IN ('必现','偶发','难现')),
  environment TEXT DEFAULT '',
  stepsToReproduce TEXT DEFAULT '',
  expectedBehavior TEXT DEFAULT '',
  actualBehavior TEXT DEFAULT '',
  assignee TEXT DEFAULT '',
  reporter TEXT DEFAULT '',
  rootCause TEXT DEFAULT '',
  resolution TEXT DEFAULT '',
  relatedRequirementId INTEGER,
  relatedBadcaseId INTEGER,
  createdAt TEXT DEFAULT (datetime('now','localtime')),
  updatedAt TEXT DEFAULT (datetime('now','localtime')),
  resolvedAt TEXT,
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

-- badcases 多维可视化字段
ALTER TABLE badcases ADD COLUMN domain TEXT DEFAULT '';
ALTER TABLE badcases ADD COLUMN intent TEXT DEFAULT '';

CREATE TABLE IF NOT EXISTS badcases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  projectId INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT '其他' CHECK(category IN ('准确率','召回率','F1','推理延迟','逻辑错误','格式错误','安全合规','其他')),
  severity TEXT NOT NULL DEFAULT 'minor' CHECK(severity IN ('critical','major','minor')),
  status TEXT NOT NULL DEFAULT '待分析' CHECK(status IN ('待分析','分析中','已标注','已修复','已验证','已忽略')),
  input TEXT DEFAULT '',
  expectedOutput TEXT DEFAULT '',
  actualOutput TEXT DEFAULT '',
  modelVersion TEXT DEFAULT '',
  frequency TEXT NOT NULL DEFAULT '偶发' CHECK(frequency IN ('偶发','频繁','必现')),
  assignee TEXT DEFAULT '',
  analysis TEXT DEFAULT '',
  resolution TEXT DEFAULT '',
  relatedDefectId INTEGER,
  datasetId INTEGER,
  createdAt TEXT DEFAULT (datetime('now','localtime')),
  updatedAt TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS datasets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  projectId INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  type TEXT NOT NULL DEFAULT '训练集' CHECK(type IN ('训练集','验证集','测试集','生产数据','标注数据')),
  format TEXT NOT NULL DEFAULT 'csv' CHECK(format IN ('csv','json','parquet','image','text','other')),
  size REAL DEFAULT 0,
  recordCount INTEGER DEFAULT 0,
  storagePath TEXT DEFAULT '',
  version TEXT DEFAULT '1.0',
  status TEXT NOT NULL DEFAULT '采集中' CHECK(status IN ('采集中','清洗中','标注中','已就绪','已废弃')),
  qualityScore INTEGER DEFAULT 0 CHECK(qualityScore >= 0 AND qualityScore <= 100),
  tags TEXT DEFAULT '',
  owner TEXT DEFAULT '',
  createdAt TEXT DEFAULT (datetime('now','localtime')),
  updatedAt TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);