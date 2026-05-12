import { useState, useEffect, useMemo } from 'react';
import { Card, DatePicker, Row, Col, Statistic, Tag, Tooltip, Spin, Space, Select } from 'antd';
import { HeatMapOutlined, FireOutlined, SafetyOutlined, SearchOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import dayjs, { type Dayjs } from 'dayjs';
import { getBadcaseHeatmap, type HeatmapData } from '../../api/badcases_all';

const { RangePicker } = DatePicker;

// 快捷时间范围
const PRESETS = [
  { label: '最近7天', days: 7 },
  { label: '最近30天', days: 30 },
  { label: '最近90天', days: 90 },
  { label: '本月', value: 'this-month' },
  { label: '上月', value: 'last-month' },
];

export default function HeatmapView() {
  const [data, setData] = useState<HeatmapData | null>(null);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [presetKey, setPresetKey] = useState<string>('');

  const fetchHeatmap = async (start?: string, end?: string) => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (start) params.startDate = start;
      if (end) params.endDate = end;
      const result = await getBadcaseHeatmap(params);
      setData(result);
    } catch (e) {
      console.error('加载热力图失败', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHeatmap();
  }, []);

  const handlePreset = (key: string) => {
    setPresetKey(key);
    let start: Dayjs, end: Dayjs;
    const now = dayjs();
    switch (key) {
      case 'this-month':
        start = now.startOf('month'); end = now; break;
      case 'last-month':
        start = now.subtract(1, 'month').startOf('month');
        end = now.subtract(1, 'month').endOf('month'); break;
      default: {
        const p = PRESETS.find(x => x.label === key);
        if (p?.days) { start = now.subtract(p.days, 'day'); end = now; }
        else return;
      }
    }
    setDateRange([start, end]);
    fetchHeatmap(start.format('YYYY-MM-DD'), end.format('YYYY-MM-DD'));
  };

  const handleDateChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    setPresetKey('');
    if (dates && dates[0] && dates[1]) {
      setDateRange([dates[0], dates[1]]);
      fetchHeatmap(dates[0].format('YYYY-MM-DD'), dates[1].format('YYYY-MM-DD'));
    } else {
      setDateRange(null);
      fetchHeatmap();
    }
  };

  // 统计
  const stats = useMemo(() => {
    if (!data) return { totalQuery: 0, totalBadcase: 0, avgScore: 0, redCells: 0, greenCells: 0, totalCells: 0 };
    let totalQuery = 0, totalBadcase = 0, scoreSum = 0, redCells = 0, greenCells = 0, nonZero = 0;
    for (const row of data.matrix) {
      for (const cell of row) {
        totalQuery += cell.queryCount;
        totalBadcase += cell.badcaseCount;
        if (cell.queryCount > 0) { scoreSum += cell.adversarialScore; nonZero++; }
        if (cell.colorLevel === 2) redCells++;
        if (cell.colorLevel === -1) greenCells++;
      }
    }
    return { totalQuery, totalBadcase, avgScore: nonZero ? Math.round(scoreSum / nonZero * 100) : 0, redCells, greenCells, totalCells: data.domains.length * data.intents.length };
  }, [data]);

  // ECharts 配置
  const chartOption = useMemo(() => {
    if (!data) return {};

    const { domains, intents, matrix } = data;
    const xData = domains;
    const yData = intents;

    // 构造热力图数据 [xIndex, yIndex, value, colorLevel]
    const heatData: number[][] = [];
    const maxQuery = Math.max(...matrix.flat().map(c => c.queryCount), 1);

    for (let yi = 0; yi < yData.length; yi++) {
      for (let xi = 0; xi < xData.length; xi++) {
        const cell = matrix[yi][xi];
        if (cell.queryCount > 0) {
          heatData.push([xi, yi, cell.queryCount, cell.colorLevel]);
        }
      }
    }

    return {
      tooltip: {
        position: 'top',
        formatter: (params: any) => {
          const [xi, yi] = params.data;
          const cell = matrix[yi][xi];
          if (!cell || cell.queryCount === 0) return '';
          const domain = xData[xi];
          const intent = yData[yi];
          const scoreColor = cell.adversarialScore >= 0.7 ? '#ff4d4f' : cell.adversarialScore >= 0.5 ? '#faad14' : '#52c41a';
          return `
            <div style="font-weight:600;margin-bottom:6px;font-size:13px">📊 ${domain} × ${intent}</div>
            <div style="margin-bottom:4px">🔍 Query量: <b>${cell.queryCount.toLocaleString()}</b></div>
            <div style="margin-bottom:4px">🐛 Badcase数: <b>${cell.badcaseCount.toLocaleString()}</b></div>
            <div style="margin-bottom:4px">⚔️ 对抗分: <b style="color:${scoreColor}">${cell.adversarialScore}</b></div>
            <div style="font-size:11px;color:#999">Badcase率: ${cell.queryCount > 0 ? (cell.badcaseCount / cell.queryCount * 100).toFixed(1) : 0}%</div>
          `;
        },
        backgroundColor: 'rgba(255,255,255,0.96)',
        borderColor: '#e8e8e8',
        textStyle: { fontSize: 12 },
        extraCssText: 'border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.15);max-width:280px',
      },
      grid: {
        top: 40, bottom: 120, left: 110, right: 80,
        containLabel: false,
      },
      xAxis: {
        type: 'category',
        data: xData,
        position: 'top',
        splitArea: { show: true },
        axisLabel: {
          rotate: 35,
          fontSize: 11,
          color: '#555',
          interval: 0,
        },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'category',
        data: yData,
        splitArea: { show: true },
        axisLabel: { fontSize: 11, color: '#555' },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      visualMap: {
        min: 0,
        max: maxQuery,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: 10,
        itemWidth: 14,
        itemHeight: 120,
        text: ['高', '低'],
        textStyle: { fontSize: 11 },
        inRange: {
          color: ['#f0f5ff', '#bae0ff', '#69b1ff', '#ffec3d', '#ffa940', '#ff7a45', '#ff4d4f'],
        },
      },
      series: [
        {
          name: 'Badcase热力图',
          type: 'heatmap',
          data: heatData.map(([xi, yi, val, cl]) => [xi, yi, val]),
          label: {
            show: false,
            fontSize: 10,
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(0, 0, 0, 0.3)',
            },
          },
          itemStyle: {
            borderColor: '#fff',
            borderWidth: 2,
            borderRadius: 3,
          },
        },
        // 叠加一层 scatter 显示红/绿色标记
        {
          name: '红区标记',
          type: 'scatter',
          symbol: 'rect',
          symbolSize: 18,
          data: heatData.filter(d => d[3] === 2).map(([xi, yi]) => [xi, yi]),
          itemStyle: { color: 'transparent', borderColor: '#ff4d4f', borderWidth: 3, borderType: 'solid' },
          tooltip: { show: false },
          z: 10,
          silent: true,
        },
        {
          name: '绿区标记',
          type: 'scatter',
          symbol: 'rect',
          symbolSize: 18,
          data: heatData.filter(d => d[3] === -1).map(([xi, yi]) => [xi, yi]),
          itemStyle: { color: 'transparent', borderColor: '#52c41a', borderWidth: 3, borderType: 'solid' },
          tooltip: { show: false },
          z: 10,
          silent: true,
        },
      ],
    };
  }, [data]);

  // 构造 Top/Bottom 榜单数据
  const rankings = useMemo(() => {
    if (!data) return { topQuery: [], topBadcase: [], bottomBadcase: [] };
    const cells: { domain: string; intent: string; queryCount: number; badcaseCount: number; adversarialScore: number }[] = [];
    for (let yi = 0; yi < data.intents.length; yi++) {
      for (let xi = 0; xi < data.domains.length; xi++) {
        const c = data.matrix[yi][xi];
        if (c.queryCount > 0) {
          cells.push({ domain: data.domains[xi], intent: data.intents[yi], ...c });
        }
      }
    }
    const byQuery = [...cells].sort((a, b) => b.queryCount - a.queryCount);
    const byBadcase = [...cells].sort((a, b) => b.badcaseCount - a.badcaseCount);
    return {
      topQuery: byQuery.slice(0, 10),
      topBadcase: byBadcase.slice(0, 10),
      bottomBadcase: byBadcase.slice(-10).reverse(),
    };
  }, [data]);

  return (
    <div>
      {/* 时间筛选 */}
      <Card size="small" style={{ marginBottom: 12 }}>
        <Row align="middle" gutter={12}>
          <Col>
            <Space>
              {PRESETS.map(p => (
                <Tag
                  key={p.label}
                  color={presetKey === p.label ? 'blue' : 'default'}
                  style={{ cursor: 'pointer', padding: '2px 10px' }}
                  onClick={() => handlePreset(p.label)}
                >
                  {p.label}
                </Tag>
              ))}
            </Space>
          </Col>
          <Col>
            <RangePicker
              value={dateRange}
              onChange={handleDateChange}
              placeholder={['开始日期', '结束日期']}
              allowClear
              style={{ width: 260 }}
              size="small"
            />
          </Col>
          {dateRange && (
            <Col>
              <Tag icon={<SearchOutlined />} color="processing">
                {dateRange[0].format('YYYY-MM-DD')} ~ {dateRange[1].format('YYYY-MM-DD')}
              </Tag>
            </Col>
          )}
        </Row>
      </Card>

      {/* 统计概览 */}
      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col span={4}>
          <Card size="small"><Statistic title="总 Query" value={stats.totalQuery} prefix={<SearchOutlined />} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="总 Badcase" value={stats.totalBadcase} prefix={<HeatMapOutlined />} valueStyle={{ color: '#ff4d4f' }} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="平均对抗分" value={stats.avgScore} suffix="%" prefix={<FireOutlined />} valueStyle={{ color: stats.avgScore > 60 ? '#ff4d4f' : '#52c41a' }} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="🔴 高风险格" value={stats.redCells} suffix={`/ ${stats.totalCells}`} valueStyle={{ color: '#ff4d4f' }} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="🟢 健康格" value={stats.greenCells} suffix={`/ ${stats.totalCells}`} valueStyle={{ color: '#52c41a' }} /></Card>
        </Col>
        <Col span={4}>
          <Card size="small"><Statistic title="Badcase率" value={stats.totalQuery > 0 ? (stats.totalBadcase / stats.totalQuery * 100).toFixed(1) : 0} suffix="%" prefix={<SafetyOutlined />} /></Card>
        </Col>
      </Row>

      {/* 图例说明 */}
      <Card size="small" style={{ marginBottom: 12 }}>
        <Space size="large">
          <span style={{ fontSize: 12, color: '#666' }}>图例说明：</span>
          <Tag color="red" style={{ borderColor: '#ff4d4f', borderWidth: 2 }}>🔴 红框 = 流量 Top10 中 Badcase 率最高的 5 个（高风险区）</Tag>
          <Tag color="green" style={{ borderColor: '#52c41a', borderWidth: 2 }}>🟢 绿框 = 流量 Top10 中 Badcase 率最低的 5 个（健康区）</Tag>
          <span style={{ fontSize: 12, color: '#999' }}>颜色深浅 = Query 总量大小</span>
        </Space>
      </Card>

      {/* 热力图 */}
      <Card title="领域 × 意图 热力图" size="small" style={{ marginBottom: 12 }}>
        {loading || !data ? (
          <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>
        ) : (
          <ReactECharts
            option={chartOption}
            style={{ height: Math.max(500, data.intents.length * 45 + 100) }}
            notMerge
            lazyUpdate
          />
        )}
      </Card>

      {/* 排行榜 */}
      <Row gutter={12}>
        <Col span={8}>
          <Card title="🔥 Query Top 10" size="small">
            {rankings.topQuery.map((item, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f5f5f5', fontSize: 12 }}>
                <span><Tag color={i < 3 ? 'red' : 'default'} style={{ marginRight: 6 }}>{i + 1}</Tag>{item.domain} × {item.intent}</span>
                <b style={{ color: '#1890ff' }}>{item.queryCount.toLocaleString()}</b>
              </div>
            ))}
          </Card>
        </Col>
        <Col span={8}>
          <Card title="🐛 Badcase Top 10" size="small">
            {rankings.topBadcase.map((item, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f5f5f5', fontSize: 12 }}>
                <span><Tag color={i < 3 ? 'red' : 'orange'} style={{ marginRight: 6 }}>{i + 1}</Tag>{item.domain} × {item.intent}</span>
                <b style={{ color: '#ff4d4f' }}>{item.badcaseCount.toLocaleString()}</b>
              </div>
            ))}
          </Card>
        </Col>
        <Col span={8}>
          <Card title="🟢 Badcase 最少 (Query Top 范围内)" size="small">
            {rankings.bottomBadcase.map((item, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f5f5f5', fontSize: 12 }}>
                <span><Tag color={i >= 7 ? 'green' : 'default'} style={{ marginRight: 6 }}>#{i + 1}</Tag>{item.domain} × {item.intent}</span>
                <b style={{ color: '#52c41a' }}>{item.badcaseCount}</b>
              </div>
            ))}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
