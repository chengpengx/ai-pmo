/**
 * AI-PMO BadCase 热力图 Mock 数据生成脚本
 * 按豆包用户场景造数据
 * 用法: cd backend && node seed-heatmap.js
 */
const db = require('./db');

// 豆包常见领域
const DOMAINS = [
  '日常对话', '知识问答', '代码编程', '文本创作', '翻译转换',
  '数学推理', '角色扮演', '商务办公', '学习辅导', '娱乐休闲',
  '健康医疗', '法律咨询', '金融理财', '语音助手', '图像生成'
];

// 豆包常见意图
const INTENTS = [
  '信息查询', '内容生成', '指令执行', '对话闲聊', '知识推理',
  '创意写作', '翻译转换', '任务规划', '情感支持', '代码调试'
];

const SEVERITIES = ['critical', 'major', 'minor'];
const STATUSES = ['待分析', '分析中', '已标注', '已修复', '已验证', '已忽略'];
const CATEGORIES = ['准确率', '召回率', 'F1', '推理延迟', '逻辑错误', '格式错误', '安全合规', '其他'];

// 权重矩阵：domain x intent 的重要性（模拟真实流量分布）
const TRAFFIC_WEIGHT = {
  '日常对话': { '信息查询': 5, '内容生成': 3, '指令执行': 2, '对话闲聊': 9, '知识推理': 1, '创意写作': 2, '翻译转换': 1, '任务规划': 1, '情感支持': 7, '代码调试': 0 },
  '知识问答': { '信息查询': 9, '内容生成': 4, '指令执行': 1, '对话闲聊': 3, '知识推理': 8, '创意写作': 2, '翻译转换': 1, '任务规划': 2, '情感支持': 2, '代码调试': 0 },
  '代码编程': { '信息查询': 3, '内容生成': 2, '指令执行': 7, '对话闲聊': 1, '知识推理': 4, '创意写作': 0, '翻译转换': 0, '任务规划': 3, '情感支持': 0, '代码调试': 9 },
  '文本创作': { '信息查询': 2, '内容生成': 9, '指令执行': 3, '对话闲聊': 2, '知识推理': 1, '创意写作': 9, '翻译转换': 3, '任务规划': 2, '情感支持': 3, '代码调试': 0 },
  '翻译转换': { '信息查询': 2, '内容生成': 5, '指令执行': 2, '对话闲聊': 1, '知识推理': 1, '创意写作': 3, '翻译转换': 10, '任务规划': 1, '情感支持': 0, '代码调试': 0 },
  '数学推理': { '信息查询': 4, '内容生成': 2, '指令执行': 5, '对话闲聊': 0, '知识推理': 9, '创意写作': 0, '翻译转换': 0, '任务规划': 2, '情感支持': 0, '代码调试': 3 },
  '角色扮演': { '信息查询': 1, '内容生成': 7, '指令执行': 2, '对话闲聊': 9, '知识推理': 1, '创意写作': 8, '翻译转换': 1, '任务规划': 0, '情感支持': 6, '代码调试': 0 },
  '商务办公': { '信息查询': 6, '内容生成': 8, '指令执行': 7, '对话闲聊': 1, '知识推理': 3, '创意写作': 3, '翻译转换': 4, '任务规划': 8, '情感支持': 1, '代码调试': 0 },
  '学习辅导': { '信息查询': 8, '内容生成': 5, '指令执行': 3, '对话闲聊': 4, '知识推理': 8, '创意写作': 1, '翻译转换': 1, '任务规划': 3, '情感支持': 3, '代码调试': 1 },
  '娱乐休闲': { '信息查询': 5, '内容生成': 7, '指令执行': 1, '对话闲聊': 8, '知识推理': 2, '创意写作': 6, '翻译转换': 1, '任务规划': 0, '情感支持': 4, '代码调试': 0 },
  '健康医疗': { '信息查询': 9, '内容生成': 3, '指令执行': 1, '对话闲聊': 3, '知识推理': 6, '创意写作': 0, '翻译转换': 0, '任务规划': 1, '情感支持': 5, '代码调试': 0 },
  '法律咨询': { '信息查询': 8, '内容生成': 5, '指令执行': 2, '对话闲聊': 2, '知识推理': 7, '创意写作': 1, '翻译转换': 2, '任务规划': 3, '情感支持': 2, '代码调试': 0 },
  '金融理财': { '信息查询': 8, '内容生成': 4, '指令执行': 3, '对话闲聊': 2, '知识推理': 7, '创意写作': 0, '翻译转换': 0, '任务规划': 5, '情感支持': 1, '代码调试': 0 },
  '语音助手': { '信息查询': 7, '内容生成': 2, '指令执行': 9, '对话闲聊': 6, '知识推理': 2, '创意写作': 1, '翻译转换': 1, '任务规划': 4, '情感支持': 2, '代码调试': 0 },
  '图像生成': { '信息查询': 2, '内容生成': 9, '指令执行': 8, '对话闲聊': 1, '知识推理': 1, '创意写作': 7, '翻译转换': 0, '任务规划': 1, '情感支持': 1, '代码调试': 0 },
};

// badcase 率权重：某些 domain x intent 组合 badcase 更高
const BADCASE_RATE_BOOST = {
  '知识问答__知识推理': 3, '代码编程__代码调试': 3, '数学推理__知识推理': 2.5,
  '健康医疗__信息查询': 2.5, '法律咨询__知识推理': 2.5, '金融理财__知识推理': 2.5,
  '商务办公__内容生成': 2, '文本创作__内容生成': 1.8, '翻译转换__翻译转换': 2,
  '角色扮演__对话闲聊': 1.5, '图像生成__内容生成': 2, '代码编程__指令执行': 2,
};

// 高流量但大部分标记为"已忽略"的组合（健康区）
const HEALTHY_IGNORE_DOMAINS = {
  '学习辅导__信息查询': 0.85,
  '日常对话__情感支持': 0.9,
  '娱乐休闲__对话闲聊': 0.8,
  '日常对话__对话闲聊': 0.85,
};

// 为健康区组合额外加大流量
const TRAFFIC_BOOST = {
  '学习辅导__信息查询': 4,
  '日常对话__情感支持': 5,
  '娱乐休闲__对话闲聊': 4.5,
  '日常对话__对话闲聊': 4,
};

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function generateDate(startStr, endStr) {
  const start = new Date(startStr).getTime();
  const end = new Date(endStr).getTime();
  const d = new Date(start + Math.random() * (end - start));
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

function main() {
  console.log('🌱 开始生成 BadCase Mock 数据...');

  // 获取所有项目 ID
  const projects = db.prepare('SELECT id FROM projects').all();
  if (projects.length === 0) {
    console.log('❌ 没有找到项目，请先创建项目');
    return;
  }

  // 清理旧的 badcase 数据（保留表结构）
  const delCount = db.prepare('DELETE FROM badcases').run().changes;
  console.log(`🗑️  已清理 ${delCount} 条旧数据`);

  const stmt = db.prepare(`
    INSERT INTO badcases (projectId, title, description, category, severity, status,
      input, expectedOutput, actualOutput, modelVersion, frequency, assignee,
      analysis, resolution, domain, intent)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const MODEL_VERSIONS = ['doubao-pro-4k', 'doubao-pro-32k', 'doubao-lite-4k', 'doubao-lite-32k', 'doubao-vision'];
  const ASSIGNEES = ['张明', '李华', '王芳', '赵强', '刘洋', '陈静', '周磊', '吴婷'];

  let total = 0;
  const startDate = '2025-11-01';
  const endDate = '2026-05-11';

  for (const domain of DOMAINS) {
    for (const intent of INTENTS) {
      const trafficWeight = TRAFFIC_WEIGHT[domain]?.[intent] || 0;
      if (trafficWeight === 0) continue; // 无流量的组合跳过

      const badcaseBoost = BADCASE_RATE_BOOST[`${domain}__${intent}`] || 1;

      // 基础 query 量 = 权重 * 随机系数 * 时间跨度天数
      const days = 162; // Nov 1 2025 to May 11 2026
      const boostKey = `${domain}__${intent}`;
      const trafficBoost = TRAFFIC_BOOST[boostKey] || 1;
      const baseQueries = Math.round(trafficWeight * trafficBoost * (8 + Math.random() * 15) * days / 30);

      // badcase 数量 = query 量 * badcase 率 * boost
      let badcaseRate = (0.02 + Math.random() * 0.08) * badcaseBoost;
      const healthyKey = `${domain}__${intent}`;
      const ignoreRate = HEALTHY_IGNORE_DOMAINS[healthyKey];
      let badcaseCount = Math.max(1, Math.round(baseQueries * badcaseRate));

      for (let i = 0; i < badcaseCount; i++) {
        const project = pick(projects);
        const severity = pick(SEVERITIES);
        const status = ignoreRate && Math.random() < ignoreRate ? '已忽略' : pick(STATUSES);
        const category = pick(CATEGORIES);
        const model = pick(MODEL_VERSIONS);
        const assignee = pick(ASSIGNEES);
        const date = generateDate(startDate, endDate);

        const titleSamples = {
          '信息查询': ['查询结果不准确', '返回信息过时', '遗漏关键信息', '答非所问'],
          '内容生成': ['生成内容质量差', '格式不符合要求', '内容重复啰嗦', '存在事实错误'],
          '指令执行': ['指令理解错误', '执行步骤遗漏', '工具调用失败', '权限校验错误'],
          '对话闲聊': ['回复不连贯', '上下文丢失', '人设崩塌', '重复回复'],
          '知识推理': ['推理逻辑错误', '计算结果错误', '因果关系混乱', '结论不严谨'],
          '创意写作': ['创意不足', '风格不统一', '内容空洞', '文不对题'],
          '翻译转换': ['翻译不准确', '漏译关键内容', '语序不通顺', '术语翻译错误'],
          '任务规划': ['计划不合理', '步骤缺失', '时间估算错误', '优先级错误'],
          '情感支持': ['回复冷漠', '建议不当', '过度热情', '误解用户情绪'],
          '代码调试': ['代码逻辑错误', '语法错误未检出', '调试建议无效', '运行时错误遗漏'],
        };

        const title = `[${domain}/${intent}] ${pick(titleSamples[intent] || titleSamples['信息查询'])}`;

        stmt.run(
          project.id, title, `Badcase in ${domain}/${intent}`, category, severity, status,
          `用户输入示例 for ${domain}`, `预期输出`, `实际输出（错误）`,
          model, pick(['偶发', '频繁', '必现']),
          assignee, `分析: ${domain}领域${intent}意图的badcase`, '',
          domain, intent
        );
        total++;
      }

      console.log(`  ✅ ${domain} × ${intent}: query~${baseQueries}, badcase=${badcaseCount}`);
    }
  }

  console.log(`\n🎉 完成！共生成 ${total} 条 BadCase 数据`);
  console.log(`   领域: ${DOMAINS.length} 个, 意图: ${INTENTS.length} 个`);
}

try {
  main();
} catch (e) {
  console.error('❌ 生成失败:', e.message);
  console.error(e.stack);
}
