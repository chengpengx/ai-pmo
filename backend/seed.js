/**
 * AI-PMO 种子数据脚本
 * 用途：初始化演示数据，包含5个示例项目及其关联的 phases/tasks/risks/resources/metrics/activities
 * 运行：node seed.js
 */

const db = require('./db');

console.log('🌱 Seeding database...');

// ──────────────────────────────────────────────
// 1. 清空所有表（按外键依赖顺序）
// ──────────────────────────────────────────────
const tables = ['activities', 'metrics', 'resources', 'risks', 'tasks', 'phases', 'projects'];
tables.forEach(t => {
  db.prepare(`DELETE FROM ${t}`).run();
  console.log(`  Cleared: ${t}`);
});

// ──────────────────────────────────────────────
// 2. 插入项目
// ──────────────────────────────────────────────
const projectsData = [
  { name: '智能客服系统 v2.0', description: '基于大语言模型的智能客服系统升级，支持多轮对话和知识检索', status: 'active', priority: 'high', department: '数据部', startDate: '2025-09-01', endDate: '2026-06-30', progress: 45, healthScore: 72, budget: 500000, spent: 280000, aiType: 'generation' },
  { name: '商品推荐引擎优化', description: '基于强化学习的推荐算法优化，提升CTR和GMV', status: 'active', priority: 'medium', department: '算法团队', startDate: '2025-10-15', endDate: '2026-05-31', progress: 30, healthScore: 65, budget: 300000, spent: 150000, aiType: 'agent' },
  { name: '文档OCR自动处理', description: '多模态文档理解系统，支持发票、合同等多种文档类型自动识别', status: 'paused', priority: 'low', department: '技术部', startDate: '2025-08-01', endDate: '2026-04-30', progress: 55, healthScore: 40, budget: 200000, spent: 120000, aiType: 'multimodal' },
  { name: '内部知识库 RAG', description: '基于RAG的企业内部知识库，支持文档检索和智能问答', status: 'completed', priority: 'high', department: '数据部', startDate: '2025-03-01', endDate: '2025-12-31', progress: 100, healthScore: 92, budget: 150000, spent: 145000, aiType: 'generation' },
  { name: 'AI质检视觉系统', description: '基于计算机视觉的产品质量检测系统', status: 'draft', priority: 'high', department: '制造部', startDate: '2026-05-01', endDate: '2027-02-28', progress: 0, healthScore: 95, budget: 400000, spent: 30000, aiType: 'classification' }
];

const insertProject = db.prepare(`
  INSERT INTO projects (name, description, status, priority, department, startDate, endDate, progress, healthScore, budget, spent, aiType)
  VALUES (@name, @description, @status, @priority, @department, @startDate, @endDate, @progress, @healthScore, @budget, @spent, @aiType)
`);

const projectIds = {};
projectsData.forEach(p => {
  const result = insertProject.run(p);
  projectIds[p.name] = result.lastInsertRowid;
});
console.log(`  Inserted ${projectsData.length} projects`);

// ──────────────────────────────────────────────
// 3. 插入 Phases
// ──────────────────────────────────────────────
const insertPhase = db.prepare(`
  INSERT INTO phases (projectId, name, \`order\`, status, type)
  VALUES (@projectId, @name, @order, @status, @type)
`);

const phasesData = {
  '智能客服系统 v2.0': [
    { name: '需求调研', order: 1, status: 'completed', type: 'research' },
    { name: '数据准备', order: 2, status: 'completed', type: 'data_prep' },
    { name: '模型开发', order: 3, status: 'in_progress', type: 'model_dev' },
    { name: '系统测试', order: 4, status: 'not_started', type: 'evaluation' },
    { name: '部署上线', order: 5, status: 'not_started', type: 'deployment' },
  ],
  '商品推荐引擎优化': [
    { name: '数据收集', order: 1, status: 'completed', type: 'data_prep' },
    { name: '特征工程', order: 2, status: 'in_progress', type: 'model_dev' },
    { name: '模型训练', order: 3, status: 'not_started', type: 'training' },
    { name: 'A/B测试', order: 4, status: 'not_started', type: 'evaluation' },
  ],
  '文档OCR自动处理': [
    { name: '数据采集', order: 1, status: 'completed', type: 'data_prep' },
    { name: '模型训练', order: 2, status: 'in_progress', type: 'training' },
    { name: '系统开发', order: 3, status: 'blocked', type: 'model_dev' },
    { name: '评估验收', order: 4, status: 'not_started', type: 'evaluation' },
  ],
  '内部知识库 RAG': [
    { name: '需求分析', order: 1, status: 'completed', type: 'research' },
    { name: '文档解析与向量化', order: 2, status: 'completed', type: 'data_prep' },
    { name: 'RAG管道搭建', order: 3, status: 'completed', type: 'model_dev' },
    { name: '系统集成测试', order: 4, status: 'completed', type: 'evaluation' },
    { name: '上线与运维', order: 5, status: 'completed', type: 'deployment' },
  ],
  'AI质检视觉系统': [
    { name: '需求与方案设计', order: 1, status: 'not_started', type: 'research' },
    { name: '数据采集与标注', order: 2, status: 'not_started', type: 'data_prep' },
    { name: '模型开发与训练', order: 3, status: 'not_started', type: 'training' },
    { name: '产线部署', order: 4, status: 'not_started', type: 'deployment' },
  ],
};

const phaseIds = {};
Object.entries(phasesData).forEach(([projName, phases]) => {
  const pid = projectIds[projName];
  phaseIds[projName] = [];
  phases.forEach(ph => {
    const result = insertPhase.run({ projectId: pid, name: ph.name, order: ph.order, status: ph.status, type: ph.type });
    phaseIds[projName].push({ id: result.lastInsertRowid, ...ph });
  });
});

const totalPhases = Object.values(phasesData).reduce((s, v) => s + v.length, 0);
console.log(`  Inserted ${totalPhases} phases`);

// ──────────────────────────────────────────────
// 4. 插入 Tasks
// ──────────────────────────────────────────────
const insertTask = db.prepare(`
  INSERT INTO tasks (phaseId, projectId, name, description, status, assignee, priority, startDate, dueDate, estimatedHours, actualHours, taskType, aiMetrics)
  VALUES (@phaseId, @projectId, @name, @description, @status, @assignee, @priority, @startDate, @dueDate, @estimatedHours, @actualHours, @taskType, @aiMetrics)
`);

function makeTask(phaseId, projectId, name, status, assignee, priority, startDate, dueDate, estH, actH, taskType, aiMetrics = '[]') {
  return { phaseId, projectId, name, description: '', status, assignee, priority, startDate, dueDate, estimatedHours: estH, actualHours: actH, taskType, aiMetrics };
}

const tasksData = [];

// 智能客服系统 v2.0 (active) — 10 tasks
const csPid = projectIds['智能客服系统 v2.0'];
const csPhases = phaseIds['智能客服系统 v2.0'];
tasksData.push(
  makeTask(csPhases[0].id, csPid, '用户意图识别需求分析', 'done', '张明', 'high', '2025-09-01', '2025-09-20', 40, 38, 'data_collection'),
  makeTask(csPhases[0].id, csPid, '竞品功能对比报告', 'done', '李婷', 'medium', '2025-09-10', '2025-09-25', 30, 28, 'documentation'),
  makeTask(csPhases[1].id, csPid, '历史客服对话数据清洗', 'done', '王磊', 'high', '2025-10-01', '2025-11-15', 120, 115, 'data_cleaning'),
  makeTask(csPhases[1].id, csPid, 'FAQ知识库构建', 'done', '赵雪', 'medium', '2025-10-15', '2025-12-01', 80, 82, 'data_collection'),
  makeTask(csPhases[2].id, csPid, 'LLM微调方案设计', 'in_progress', '张明', 'high', '2025-12-01', '2026-01-15', 60, 35, 'model_design'),
  makeTask(csPhases[2].id, csPid, 'Prompt Engineering优化', 'in_progress', '李婷', 'high', '2025-12-10', '2026-02-01', 50, 20, 'model_design'),
  makeTask(csPhases[2].id, csPid, 'RAG检索链路搭建', 'in_progress', '王磊', 'medium', '2026-01-01', '2026-03-01', 80, 25, 'model_design'),
  makeTask(csPhases[2].id, csPid, '多轮对话管理模块开发', 'in_progress', '赵雪', 'high', '2026-01-15', '2026-03-15', 100, 30, 'training'),
  makeTask(csPhases[3].id, csPid, '系统集成测试', 'todo', '陈刚', 'medium', '2026-03-15', '2026-04-15', 60, 0, 'testing'),
  makeTask(csPhases[3].id, csPid, '压力测试与性能调优', 'todo', '陈刚', 'high', '2026-04-01', '2026-05-01', 40, 0, 'testing'),
);

// 商品推荐引擎优化 (active) — 10 tasks
const recPid = projectIds['商品推荐引擎优化'];
const recPhases = phaseIds['商品推荐引擎优化'];
tasksData.push(
  makeTask(recPhases[0].id, recPid, '用户行为日志采集', 'done', '刘洋', 'high', '2025-10-15', '2025-11-30', 60, 58, 'data_collection'),
  makeTask(recPhases[0].id, recPid, '商品元数据整理', 'done', '周芳', 'medium', '2025-10-20', '2025-12-10', 45, 42, 'data_cleaning'),
  makeTask(recPhases[0].id, recPid, '数据质量评估报告', 'review', '刘洋', 'medium', '2025-12-01', '2025-12-15', 20, 18, 'evaluation'),
  makeTask(recPhases[1].id, recPid, '用户特征挖掘', 'in_progress', '周芳', 'high', '2025-12-01', '2026-01-30', 80, 45, 'feature_engineering'),
  makeTask(recPhases[1].id, recPid, '实时特征管道搭建', 'in_progress', '孙鹏', 'high', '2025-12-15', '2026-02-15', 70, 30, 'feature_engineering'),
  makeTask(recPhases[1].id, recPid, '特征交叉与选择', 'todo', '周芳', 'medium', '2026-01-15', '2026-02-28', 40, 0, 'feature_engineering'),
  makeTask(recPhases[2].id, recPid, '强化学习模型选型', 'todo', '孙鹏', 'high', '2026-02-01', '2026-03-15', 50, 0, 'model_design'),
  makeTask(recPhases[2].id, recPid, '模型训练与超参调优', 'todo', '刘洋', 'high', '2026-03-01', '2026-04-15', 100, 0, 'training'),
  makeTask(recPhases[3].id, recPid, 'A/B测试方案设计', 'todo', '周芳', 'medium', '2026-04-01', '2026-04-15', 25, 0, 'evaluation'),
  makeTask(recPhases[3].id, recPid, '线上流量灰度实验', 'blocked', '刘洋', 'high', '2026-04-15', '2026-05-31', 40, 0, 'deployment'),
);

// 文档OCR自动处理 (paused) — 10 tasks
const ocrPid = projectIds['文档OCR自动处理'];
const ocrPhases = phaseIds['文档OCR自动处理'];
tasksData.push(
  makeTask(ocrPhases[0].id, ocrPid, '发票样本采集(5000+)', 'done', '吴强', 'high', '2025-08-01', '2025-09-30', 80, 75, 'data_collection'),
  makeTask(ocrPhases[0].id, ocrPid, '合同文档样本采集', 'done', '郑丽', 'medium', '2025-08-15', '2025-10-15', 60, 55, 'data_collection'),
  makeTask(ocrPhases[0].id, ocrPid, '数据标注与质检', 'done', '郑丽', 'high', '2025-09-01', '2025-11-30', 100, 98, 'data_cleaning'),
  makeTask(ocrPhases[1].id, ocrPid, 'OCR模型预训练', 'in_progress', '吴强', 'high', '2025-11-01', '2026-01-15', 120, 80, 'training'),
  makeTask(ocrPhases[1].id, ocrPid, '多模态融合模块开发', 'in_progress', '吴强', 'high', '2025-12-01', '2026-02-28', 90, 40, 'model_design'),
  makeTask(ocrPhases[2].id, ocrPid, 'API服务开发', 'blocked', '黄涛', 'medium', '2026-01-01', '2026-03-15', 60, 0, 'deployment'),
  makeTask(ocrPhases[2].id, ocrPid, '前端对接集成', 'blocked', '黄涛', 'medium', '2026-02-01', '2026-03-31', 50, 0, 'deployment'),
  makeTask(ocrPhases[2].id, ocrPid, '批量处理队列开发', 'todo', '黄涛', 'low', '2026-02-15', '2026-04-15', 40, 0, 'deployment'),
  makeTask(ocrPhases[3].id, ocrPid, '准确率验收测试', 'todo', '郑丽', 'high', '2026-03-15', '2026-04-15', 35, 0, 'evaluation'),
  makeTask(ocrPhases[3].id, ocrPid, '业务方UAT', 'todo', '吴强', 'medium', '2026-04-01', '2026-04-30', 25, 0, 'evaluation'),
);

// 内部知识库 RAG (completed) — 10 tasks, all done
const ragPid = projectIds['内部知识库 RAG'];
const ragPhases = phaseIds['内部知识库 RAG'];
tasksData.push(
  makeTask(ragPhases[0].id, ragPid, '业务部门需求调研', 'done', '陈刚', 'high', '2025-03-01', '2025-03-31', 40, 38, 'data_collection'),
  makeTask(ragPhases[0].id, ragPid, '技术选型评估报告', 'done', '马琳', 'medium', '2025-03-15', '2025-04-10', 25, 24, 'documentation'),
  makeTask(ragPhases[1].id, ragPid, '内部文档收集与分类', 'done', '陈刚', 'high', '2025-04-01', '2025-05-31', 60, 58, 'data_collection'),
  makeTask(ragPhases[1].id, ragPid, '文档向量化(Embedding)', 'done', '马琳', 'high', '2025-05-01', '2025-07-15', 80, 78, 'feature_engineering'),
  makeTask(ragPhases[1].id, ragPid, '向量数据库搭建(Milvus)', 'done', '马琳', 'medium', '2025-06-01', '2025-07-31', 50, 48, 'deployment'),
  makeTask(ragPhases[2].id, ragPid, '检索-生成管道开发', 'done', '陈刚', 'high', '2025-07-01', '2025-09-30', 100, 95, 'model_design'),
  makeTask(ragPhases[2].id, ragPid, '上下文窗口优化', 'done', '马琳', 'medium', '2025-08-01', '2025-09-15', 40, 42, 'model_design'),
  makeTask(ragPhases[3].id, ragPid, '检索准确率测试', 'done', '陈刚', 'high', '2025-09-15', '2025-10-15', 30, 28, 'evaluation'),
  makeTask(ragPhases[3].id, ragPid, '性能与并发测试', 'done', '马琳', 'medium', '2025-10-01', '2025-10-31', 25, 24, 'testing'),
  makeTask(ragPhases[4].id, ragPid, '生产环境部署', 'done', '陈刚', 'high', '2025-11-01', '2025-11-30', 40, 38, 'deployment'),
);

// AI质检视觉系统 (draft) — 8 tasks, all todo
const cvPid = projectIds['AI质检视觉系统'];
const cvPhases = phaseIds['AI质检视觉系统'];
tasksData.push(
  makeTask(cvPhases[0].id, cvPid, '产线质检需求分析', 'todo', '待定', 'high', '2026-05-01', '2026-05-31', 40, 0, 'data_collection'),
  makeTask(cvPhases[0].id, cvPid, '技术方案评审', 'todo', '待定', 'high', '2026-05-15', '2026-06-15', 30, 0, 'documentation'),
  makeTask(cvPhases[0].id, cvPid, '设备选型与采购', 'todo', '待定', 'medium', '2026-06-01', '2026-07-15', 20, 0, 'general'),
  makeTask(cvPhases[1].id, cvPid, '产线图像采集方案', 'todo', '待定', 'high', '2026-06-15', '2026-08-31', 60, 0, 'data_collection'),
  makeTask(cvPhases[1].id, cvPid, '缺陷样本标注', 'todo', '待定', 'high', '2026-07-01', '2026-09-30', 100, 0, 'data_cleaning'),
  makeTask(cvPhases[2].id, cvPid, '检测模型训练(YOLO)', 'todo', '待定', 'high', '2026-09-01', '2026-11-30', 120, 0, 'training'),
  makeTask(cvPhases[2].id, cvPid, '模型精度优化与验证', 'todo', '待定', 'high', '2026-10-15', '2026-12-31', 80, 0, 'evaluation'),
  makeTask(cvPhases[3].id, cvPid, '产线边缘部署', 'todo', '待定', 'high', '2026-12-01', '2027-02-28', 90, 0, 'deployment'),
);

tasksData.forEach(t => insertTask.run(t));
console.log(`  Inserted ${tasksData.length} tasks`);

// ──────────────────────────────────────────────
// 5. 插入 Risks
// ──────────────────────────────────────────────
const insertRisk = db.prepare(`
  INSERT INTO risks (projectId, title, description, probability, impact, status, riskCategory, mitigation, owner, dueDate)
  VALUES (@projectId, @title, @description, @probability, @impact, @status, @riskCategory, @mitigation, @owner, @dueDate)
`);

const risksData = [
  // 智能客服
  { projectId: csPid, title: '大模型API成本超预算', description: '每日对话量增长可能导致API调用费用超出预算', probability: 'high', impact: 'high', status: 'mitigating', riskCategory: 'compliance', mitigation: '建立对话缓存机制，设置每日调用上限，评估开源模型替代方案', owner: '张明', dueDate: '2026-03-01' },
  { projectId: csPid, title: '多轮对话上下文丢失', description: '长对话场景下模型可能丢失早期上下文信息', probability: 'medium', impact: 'medium', status: 'identified', riskCategory: 'model_performance', mitigation: '引入上下文压缩算法，设计对话摘要机制', owner: '李婷', dueDate: '2026-02-15' },
  { projectId: csPid, title: '训练数据隐私合规风险', description: '客服对话数据含用户敏感信息，需确保脱敏合规', probability: 'medium', impact: 'high', status: 'mitigating', riskCategory: 'compliance', mitigation: '建立数据脱敏流程，通过法务审查', owner: '赵雪', dueDate: '2026-01-31' },
  // 推荐引擎
  { projectId: recPid, title: 'GPU算力不足影响训练', description: '模型训练阶段需要大量GPU资源，当前集群可能不够', probability: 'medium', impact: 'high', status: 'identified', riskCategory: 'compute_resource', mitigation: '申请云GPU扩容，优化训练并行策略', owner: '孙鹏', dueDate: '2026-02-28' },
  { projectId: recPid, title: 'A/B测试流量不足', description: '灰度实验可能因流量分配不足导致统计显著性不够', probability: 'medium', impact: 'medium', status: 'identified', riskCategory: 'data_quality', mitigation: '提前协调运营团队保证实验流量', owner: '刘洋', dueDate: '2026-04-01' },
  // OCR系统
  { projectId: ocrPid, title: '特殊版式文档识别率低', description: '非标版式的合同和手写发票可能导致识别精度下降', probability: 'high', impact: 'medium', status: 'escalated', riskCategory: 'model_performance', mitigation: '扩充训练集覆盖更多版式，引入LayoutLM进行版面分析', owner: '吴强', dueDate: '2026-03-15' },
  { projectId: ocrPid, title: '项目暂停期间人员流失', description: '项目暂停可能导致核心算法人员被调离', probability: 'high', impact: 'high', status: 'escalated', riskCategory: 'talent', mitigation: '与部门负责人沟通保留核心成员，做好交接文档', owner: '吴强', dueDate: '2026-05-01' },
  // 知识库RAG
  { projectId: ragPid, title: '文档更新后检索滞后', description: '新增文档需要重新向量化，可能导致检索结果滞后', probability: 'low', impact: 'medium', status: 'resolved', riskCategory: 'data_quality', mitigation: '实现增量索引更新机制，新文档5分钟内可检索', owner: '马琳', dueDate: '2025-10-31' },
  { projectId: ragPid, title: '知识库文档格式不统一', description: '各部门文档格式差异大影响解析质量', probability: 'medium', impact: 'medium', status: 'resolved', riskCategory: 'data_quality', mitigation: '制定统一的文档模板规范，开发多格式解析器', owner: '陈刚', dueDate: '2025-06-30' },
  // 质检视觉
  { projectId: cvPid, title: '产线光照条件不稳定', description: '工厂光照变化可能影响图像质量和检测准确率', probability: 'medium', impact: 'high', status: 'identified', riskCategory: 'data_quality', mitigation: '配置专用照明系统，训练时加入光照增强数据增强', owner: '待定', dueDate: '2026-08-31' },
  { projectId: cvPid, title: '缺陷样本类别不均衡', description: '部分缺陷类型出现频率极低，训练数据不足', probability: 'high', impact: 'medium', status: 'identified', riskCategory: 'data_quality', mitigation: '使用数据增强和少样本学习技术', owner: '待定', dueDate: '2026-09-30' },
  { projectId: cvPid, title: '边缘设备算力限制', description: '产线边缘设备推理能力有限，需平衡精度与速度', probability: 'medium', impact: 'medium', status: 'identified', riskCategory: 'compute_resource', mitigation: '模型量化与剪枝，评估不同硬件方案', owner: '待定', dueDate: '2026-11-30' },
];

risksData.forEach(r => insertRisk.run(r));
console.log(`  Inserted ${risksData.length} risks`);

// ──────────────────────────────────────────────
// 6. 插入 Resources
// ──────────────────────────────────────────────
const insertResource = db.prepare(`
  INSERT INTO resources (projectId, name, type, allocated, used, unit, assignee, status)
  VALUES (@projectId, @name, @type, @allocated, @used, @unit, @assignee, @status)
`);

const resourcesData = [
  // 智能客服
  { projectId: csPid, name: 'A100 GPU集群', type: 'gpu', allocated: 8, used: 5, unit: '卡', assignee: '数据部', status: 'in_use' },
  { projectId: csPid, name: '算法工程师', type: 'human', allocated: 4, used: 4, unit: '人', assignee: '张明/李婷/王磊/赵雪', status: 'in_use' },
  { projectId: csPid, name: '向量数据库存储', type: 'storage', allocated: 500, used: 320, unit: 'GB', assignee: '王磊', status: 'in_use' },
  { projectId: csPid, name: 'LLM API额度', type: 'api_quota', allocated: 1000000, used: 680000, unit: '次/月', assignee: '数据部', status: 'in_use' },
  // 推荐引擎
  { projectId: recPid, name: 'A100 GPU集群', type: 'gpu', allocated: 4, used: 2, unit: '卡', assignee: '算法团队', status: 'in_use' },
  { projectId: recPid, name: '算法工程师', type: 'human', allocated: 3, used: 3, unit: '人', assignee: '刘洋/周芳/孙鹏', status: 'in_use' },
  { projectId: recPid, name: '训练数据存储', type: 'storage', allocated: 2000, used: 800, unit: 'GB', assignee: '周芳', status: 'in_use' },
  // OCR系统
  { projectId: ocrPid, name: 'A100 GPU集群', type: 'gpu', allocated: 2, used: 1, unit: '卡', assignee: '技术部', status: 'available' },
  { projectId: ocrPid, name: '算法工程师', type: 'human', allocated: 2, used: 1, unit: '人', assignee: '吴强/郑丽', status: 'in_use' },
  { projectId: ocrPid, name: '标注团队', type: 'human', allocated: 5, used: 0, unit: '人', assignee: '外包', status: 'available' },
  // 知识库RAG
  { projectId: ragPid, name: 'A100 GPU集群', type: 'gpu', allocated: 2, used: 1, unit: '卡', assignee: '数据部', status: 'in_use' },
  { projectId: ragPid, name: '算法工程师', type: 'human', allocated: 2, used: 2, unit: '人', assignee: '陈刚/马琳', status: 'in_use' },
  { projectId: ragPid, name: 'Milvus向量库', type: 'storage', allocated: 300, used: 250, unit: 'GB', assignee: '马琳', status: 'in_use' },
  // 质检视觉
  { projectId: cvPid, name: 'GPU服务器预算', type: 'budget', allocated: 150000, used: 0, unit: '元', assignee: '制造部', status: 'available' },
  { projectId: cvPid, name: '算法工程师', type: 'human', allocated: 2, used: 0, unit: '人', assignee: '待招聘', status: 'available' },
  { projectId: cvPid, name: '边缘推理设备', type: 'gpu', allocated: 4, used: 0, unit: '台', assignee: '制造部', status: 'available' },
  { projectId: cvPid, name: '训练数据预算', type: 'budget', allocated: 50000, used: 30000, unit: '元', assignee: '制造部', status: 'available' },
];

resourcesData.forEach(r => insertResource.run(r));
console.log(`  Inserted ${resourcesData.length} resources`);

// ──────────────────────────────────────────────
// 7. 插入 Metrics (含时间序列历史记录)
// ──────────────────────────────────────────────
const insertMetric = db.prepare(`
  INSERT INTO metrics (projectId, name, value, target, unit, trend, category, recordDate)
  VALUES (@projectId, @name, @value, @target, @unit, @trend, @category, @recordDate)
`);

function generateDates(count, intervalDays, endDateStr) {
  const dates = [];
  const end = new Date(endDateStr);
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i * intervalDays);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

const metricsData = [];

// 智能客服 — metrics with time series
const csDates = generateDates(8, 7, '2026-05-08');
[
  { name: '意图识别准确率', values: [0.82, 0.84, 0.85, 0.87, 0.88, 0.89, 0.90, 0.91], target: 95, unit: '%', trend: 'up', category: 'accuracy' },
  { name: '平均推理延迟', values: [850, 800, 780, 720, 700, 680, 660, 640], target: 500, unit: 'ms', trend: 'down', category: 'latency' },
  { name: '日均API调用成本', values: [1200, 1350, 1400, 1500, 1550, 1600, 1650, 1700], target: 2000, unit: '元', trend: 'up', category: 'cost' },
  { name: '用户满意度评分', values: [3.8, 3.9, 4.0, 4.0, 4.1, 4.1, 4.2, 4.2], target: 4.5, unit: '分', trend: 'up', category: 'user_satisfaction' },
].forEach(metric => {
  metric.values.forEach((val, idx) => {
    metricsData.push({
      projectId: csPid,
      name: metric.name,
      value: val,
      target: metric.target,
      unit: metric.unit,
      trend: metric.trend,
      category: metric.category,
      recordDate: csDates[idx],
    });
  });
});

// 推荐引擎 — metrics
const recDates = generateDates(7, 8, '2026-05-06');
[
  { name: '推荐CTR', values: [3.2, 3.5, 3.6, 3.8, 3.9, 4.0, 4.1], target: 5.0, unit: '%', trend: 'up', category: 'accuracy' },
  { name: '推荐响应延迟(P99)', values: [120, 115, 110, 105, 100, 98, 95], target: 80, unit: 'ms', trend: 'down', category: 'latency' },
  { name: '训练GPU小时数', values: [200, 250, 300, 320, 340, 350, 360], target: 600, unit: '小时', trend: 'up', category: 'cost' },
].forEach(metric => {
  metric.values.forEach((val, idx) => {
    metricsData.push({
      projectId: recPid,
      name: metric.name,
      value: val,
      target: metric.target,
      unit: metric.unit,
      trend: metric.trend,
      category: metric.category,
      recordDate: recDates[idx],
    });
  });
});

// OCR系统 — metrics
const ocrDates = generateDates(6, 10, '2026-04-25');
[
  { name: '发票识别准确率', values: [88, 90, 91, 92, 93, 93.5], target: 98, unit: '%', trend: 'up', category: 'accuracy' },
  { name: '合同识别准确率', values: [82, 83, 85, 86, 87, 88], target: 96, unit: '%', trend: 'up', category: 'accuracy' },
  { name: '单张推理耗时', values: [2.5, 2.3, 2.2, 2.1, 2.0, 1.9], target: 1.5, unit: '秒', trend: 'down', category: 'latency' },
  { name: '标注数据量', values: [8000, 10000, 12000, 14000, 15500, 16000], target: 30000, unit: '张', trend: 'up', category: 'data_quality' },
].forEach(metric => {
  metric.values.forEach((val, idx) => {
    metricsData.push({
      projectId: ocrPid,
      name: metric.name,
      value: val,
      target: metric.target,
      unit: metric.unit,
      trend: metric.trend,
      category: metric.category,
      recordDate: ocrDates[idx],
    });
  });
});

// 知识库RAG — metrics
const ragDates = generateDates(6, 15, '2026-01-15');
[
  { name: '检索召回率(Top-5)', values: [72, 75, 78, 80, 82, 85], target: 90, unit: '%', trend: 'up', category: 'accuracy' },
  { name: '答案准确率', values: [80, 82, 85, 87, 88, 90], target: 95, unit: '%', trend: 'up', category: 'accuracy' },
  { name: '平均响应时间', values: [1.8, 1.5, 1.3, 1.2, 1.1, 1.0], target: 1.0, unit: '秒', trend: 'down', category: 'latency' },
  { name: '日活用户数', values: [50, 80, 120, 150, 180, 220], target: 300, unit: '人', trend: 'up', category: 'user_satisfaction' },
].forEach(metric => {
  metric.values.forEach((val, idx) => {
    metricsData.push({
      projectId: ragPid,
      name: metric.name,
      value: val,
      target: metric.target,
      unit: metric.unit,
      trend: metric.trend,
      category: metric.category,
      recordDate: ragDates[idx],
    });
  });
});

// 质检视觉 — metrics (limited, project just started)
[
  { name: '检测准确率(基线)', value: 0, target: 99.5, unit: '%', trend: 'stable', category: 'accuracy', recordDate: '2026-05-08' },
  { name: '推理延迟(目标)', value: 0, target: 50, unit: 'ms', trend: 'stable', category: 'latency', recordDate: '2026-05-08' },
].forEach(m => {
  metricsData.push({ projectId: cvPid, ...m });
});

metricsData.forEach(m => insertMetric.run(m));
console.log(`  Inserted ${metricsData.length} metric records`);

// ──────────────────────────────────────────────
// 8. 插入 Activities
// ──────────────────────────────────────────────
const insertActivity = db.prepare(`
  INSERT INTO activities (projectId, type, description, user, createdAt)
  VALUES (@projectId, @type, @description, @user, @createdAt)
`);

const activitiesData = [
  // 智能客服
  { projectId: csPid, type: 'milestone', description: '完成数据准备阶段，清洗对话数据50万条', user: '王磊', createdAt: '2025-12-15 14:30:00' },
  { projectId: csPid, type: 'risk', description: '标记风险：API成本增长较快，需关注预算', user: '张明', createdAt: '2026-01-10 09:15:00' },
  { projectId: csPid, type: 'update', description: 'RAG检索链路初步搭建完成，Prelim测试召回率达78%', user: '王磊', createdAt: '2026-02-20 16:45:00' },
  { projectId: csPid, type: 'task', description: 'Prompt Engineering进入第二轮优化，已产出30+模板', user: '李婷', createdAt: '2026-03-05 11:20:00' },
  // 推荐引擎
  { projectId: recPid, type: 'milestone', description: '用户行为日志采集完成，累计数据1.2TB', user: '刘洋', createdAt: '2025-12-01 10:00:00' },
  { projectId: recPid, type: 'update', description: '特征工程进展顺利，已产出200+特征', user: '周芳', createdAt: '2026-02-10 15:30:00' },
  { projectId: recPid, type: 'risk', description: 'GPU资源紧张，已申请扩容', user: '孙鹏', createdAt: '2026-03-01 09:00:00' },
  // OCR系统
  { projectId: ocrPid, type: 'status', description: '项目因资源调配暂停，预计Q2恢复', user: '吴强', createdAt: '2026-01-15 14:00:00' },
  { projectId: ocrPid, type: 'risk', description: '特殊版式文档识别率不达标，风险升级', user: '吴强', createdAt: '2026-02-28 10:30:00' },
  { projectId: ocrPid, type: 'update', description: '已完成发票和合同各5000张样本采集', user: '郑丽', createdAt: '2025-11-30 16:00:00' },
  // 知识库RAG
  { projectId: ragPid, type: 'milestone', description: '系统正式上线，日活用户达220人', user: '陈刚', createdAt: '2025-12-15 09:00:00' },
  { projectId: ragPid, type: 'milestone', description: '项目验收通过，获得业务方好评', user: '马琳', createdAt: '2026-01-10 14:00:00' },
  { projectId: ragPid, type: 'update', description: '增量索引功能上线，新文档5分钟内可检索', user: '马琳', createdAt: '2026-01-08 11:00:00' },
  // 质检视觉
  { projectId: cvPid, type: 'create', description: '项目立项，完成初始需求分析', user: '系统', createdAt: '2026-04-20 10:00:00' },
  { projectId: cvPid, type: 'budget', description: '预算审批通过，总预算40万元', user: '制造部', createdAt: '2026-04-22 15:00:00' },
  { projectId: cvPid, type: 'update', description: '边缘推理设备采购订单已提交', user: '制造部', createdAt: '2026-05-01 09:30:00' },
];

activitiesData.forEach(a => insertActivity.run(a));
console.log(`  Inserted ${activitiesData.length} activities`);

// ──────────────────────────────────────────────
// 9. 打印统计信息
// ──────────────────────────────────────────────
console.log('\n✅ Seed data inserted successfully!\n');
console.log('📊 Summary:');
console.log(`   Projects:   ${projectsData.length}`);
console.log(`   Phases:     ${totalPhases}`);
console.log(`   Tasks:      ${tasksData.length}`);
console.log(`   Risks:      ${risksData.length}`);
console.log(`   Resources:  ${resourcesData.length}`);
console.log(`   Metrics:    ${metricsData.length} records`);
console.log(`   Activities: ${activitiesData.length}`);

// Quick stats
const taskStats = {};
tasksData.forEach(t => { taskStats[t.status] = (taskStats[t.status] || 0) + 1; });
console.log('\n📋 Task Status Distribution:');
Object.entries(taskStats).sort().forEach(([k, v]) => console.log(`   ${k}: ${v}`));
