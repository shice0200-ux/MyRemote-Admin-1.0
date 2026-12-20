import { useMemo, useState } from 'react'
import { Button, Progress, Select, Space, Table, Tabs, Tag, type TableColumnsType } from 'antd'
import { CheckCircleOutlined, ExperimentOutlined, RiseOutlined, SyncOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag from '../components/StatusTag'
import { useDemoAction } from '../hooks/useDemoAction'
import { demoCoverage, demoRegressions, demoSuggestions, type RegressionItem, type Suggestion } from '../mock/optimization'

export default function OptimizationCenterPage() {
  const { notifyDemo } = useDemoAction()
  const [suggestions, setSuggestions] = useState<Suggestion[]>(demoSuggestions)
  const [priorityFilter, setPriorityFilter] = useState<string>()
  const [regressionFilter, setRegressionFilter] = useState<string>()

  const totalCovered = demoCoverage.reduce((s, c) => s + c.covered, 0)
  const totalCases = demoCoverage.reduce((s, c) => s + c.total, 0)
  const avgRate = Math.round((totalCovered / totalCases) * 100)
  const adoptedCount = suggestions.filter((s) => s.adopted).length

  const filteredSuggestions = useMemo(
    () => suggestions.filter((s) => !priorityFilter || s.priority === priorityFilter),
    [suggestions, priorityFilter],
  )

  const filteredRegressions = useMemo(
    () => demoRegressions.filter((r) => !regressionFilter || r.lastResult === regressionFilter),
    [regressionFilter],
  )

  const toggleAdopt = (item: Suggestion) => {
    setSuggestions((prev) => prev.map((s) => (s.id === item.id ? { ...s, adopted: !s.adopted } : s)))
    notifyDemo(`${item.adopted ? '取消采纳' : '采纳'}优化建议「${item.title}」（不会自动修改测试场景）`)
  }

  const suggestionColumns: TableColumnsType<Suggestion> = [
    { title: '优先级', dataIndex: 'priority', width: 80, render: (v: string) => <StatusTag status={v} /> },
    { title: '优化建议', dataIndex: 'title', width: 240 },
    { title: '建议来源', dataIndex: 'source', width: 170 },
    { title: '关联项目', dataIndex: 'target', width: 120 },
    { title: '建议原因', dataIndex: 'reason' },
    {
      title: '采纳状态',
      dataIndex: 'adopted',
      width: 100,
      render: (v: boolean) => (v ? <Tag color="green">已采纳</Tag> : <Tag>未采纳</Tag>),
    },
    {
      title: '操作',
      key: 'actions',
      width: 110,
      fixed: 'right',
      render: (_, r) => (
        <Button type="link" size="small" onClick={() => toggleAdopt(r)}>
          {r.adopted ? '取消采纳' : '采纳建议'}
        </Button>
      ),
    },
  ]

  const regressionColumns: TableColumnsType<RegressionItem> = [
    { title: '回归用例', dataIndex: 'name' },
    { title: '防御版本', dataIndex: 'defenseVersion', width: 120 },
    { title: '最近结果', dataIndex: 'lastResult', width: 100, render: (v: string) => <StatusTag status={v} /> },
    { title: '最近执行', dataIndex: 'lastRunAt', width: 150 },
    { title: '关联任务', dataIndex: 'linkedTask', width: 140 },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      render: (_, r) => (
        <Button type="link" size="small" icon={<SyncOutlined />} onClick={() => notifyDemo(`执行回归用例「${r.name}」`)}>
          执行回归
        </Button>
      ),
    },
  ]

  const coverageTab = (
    <PanelCard title="场景覆盖率分析" hint={<DemoBadge />}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {demoCoverage.map((c) => {
          const rate = Math.round((c.covered / c.total) * 100)
          return (
            <div key={c.category}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontWeight: 500 }}>{c.category}</span>
                <span className="muted">{c.covered} / {c.total} 个场景 · {rate}%</span>
              </div>
              <Progress
                percent={rate}
                strokeColor={rate >= 70 ? '#16a34a' : rate >= 40 ? '#d97706' : '#dc2626'}
                trailColor="#eef2f7"
                showInfo={false}
              />
            </div>
          )
        })}
      </div>
      <div className="muted" style={{ marginTop: 14 }}>
        说明：覆盖率仅统计已登记场景（演示数据），不代表真实测试覆盖率；优化建议由系统提出后需人工采纳。
      </div>
    </PanelCard>
  )

  const suggestionTab = (
    <>
      <div className="filter-bar">
        <Select
          placeholder="优先级"
          allowClear
          style={{ width: 130 }}
          value={priorityFilter}
          onChange={setPriorityFilter}
          options={[{ label: 'P0', value: 'P0' }, { label: 'P1', value: 'P1' }, { label: 'P2', value: 'P2' }]}
        />
        <div className="filter-spacer" />
        <span className="muted">共 {filteredSuggestions.length} 条演示建议，已采纳 {adoptedCount} 条</span>
      </div>
      <PanelCard title="优化建议列表" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          columns={suggestionColumns}
          dataSource={filteredSuggestions}
          pagination={false}
          scroll={{ x: 1000 }}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的优化建议</div> }}
        />
      </PanelCard>
    </>
  )

  const regressionTab = (
    <>
      <div className="filter-bar">
        <Select
          placeholder="最近结果"
          allowClear
          style={{ width: 140 }}
          value={regressionFilter}
          onChange={setRegressionFilter}
          options={[
            { label: '通过', value: 'passed' },
            { label: '失败', value: 'failed' },
            { label: '计划中', value: 'planned' },
          ]}
        />
        <div className="filter-spacer" />
        <Button icon={<SyncOutlined />} onClick={() => notifyDemo('执行全部计划中的回归用例')}>执行计划回归（演示）</Button>
      </div>
      <PanelCard title="回归测试用例" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          columns={regressionColumns}
          dataSource={filteredRegressions}
          pagination={false}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的回归用例</div> }}
        />
      </PanelCard>
      <PanelCard title="防御版本效果对比（演示数据）" hint={<DemoBadge text="演示对比" />}>
        <div className="stat-grid" style={{ marginBottom: 0 }}>
          {[
            { version: '3.2.1', detection: 62, block: 48, falsePositive: 14 },
            { version: '3.3.0-rc1', detection: 71, block: 52, falsePositive: 19 },
          ].map((v) => (
            <div key={v.version} className="stat-card">
              <div style={{ fontWeight: 600, marginBottom: 10 }}>防御版本 {v.version}</div>
              <div className="muted">检测率（演示）</div>
              <Progress percent={v.detection} size="small" strokeColor="#2563eb" />
              <div className="muted">拦截率（演示）</div>
              <Progress percent={v.block} size="small" strokeColor="#dc2626" />
              <div className="muted">误报率（演示）</div>
              <Progress percent={v.falsePositive} size="small" strokeColor="#d97706" />
            </div>
          ))}
          <div className="stat-card">
            <div style={{ fontWeight: 600, marginBottom: 10 }}>对比结论（演示）</div>
            <div style={{ fontSize: 13, lineHeight: 1.8 }}>
              3.3.0-rc1 检测率提升 9 个百分点，拦截率提升 4 个百分点，误报率上升 5 个百分点；<br />
              版本效果需结合回归用例结果综合评估，不得仅凭单一指标判定版本更优。
            </div>
          </div>
        </div>
      </PanelCard>
    </>
  )

  return (
    <div className="page-wrap">
      <PageHeader
        title="Optimization Center · 测试优化中心"
        subtitle="覆盖率分析、优化建议、回归测试与版本效果对比（当前为演示数据）"
        extra={<Button icon={<ExperimentOutlined />} onClick={() => notifyDemo('重新分析场景覆盖率与优化建议')}>重新分析（演示）</Button>}
      />
      <DemoBanner />
      <div className="demo-banner info">
        <RiseOutlined />
        <div>优化建议必须由测试人员人工采纳；AI 不得自动修改测试场景、测试目标或授权范围。</div>
      </div>

      <div className="stat-grid">
        <StatCard title="平均场景覆盖率（演示）" value={`${avgRate}%`} icon={<RiseOutlined />} color="#2563eb" foot={`${totalCovered} / ${totalCases} 个已登记场景`} />
        <StatCard title="优化建议" value={suggestions.length} icon={<ExperimentOutlined />} color="#7c3aed" foot="需人工采纳" />
        <StatCard title="已采纳建议" value={adoptedCount} icon={<CheckCircleOutlined />} color="#16a34a" foot="仅前端演示状态" />
        <StatCard title="回归用例" value={demoRegressions.length} icon={<SyncOutlined />} color="#d97706" foot={`${demoRegressions.filter((r) => r.lastResult === 'failed').length} 个最近失败（演示）`} />
      </div>

      <Tabs
        defaultActiveKey="coverage"
        items={[
          { key: 'coverage', label: '覆盖率分析', children: coverageTab },
          { key: 'suggestions', label: '优化建议', children: suggestionTab },
          { key: 'regression', label: '回归测试与版本对比', children: regressionTab },
        ]}
      />
    </div>
  )
}
