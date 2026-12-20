import { useMemo, useState } from 'react'
import { Button, Checkbox, Drawer, Form, Input, Modal, Select, Space, Table, Tabs, Tag, Timeline, Typography, type TableColumnsType } from 'antd'
import { CheckCircleOutlined, PlusOutlined, UnorderedListOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag, { statusLabel } from '../components/StatusTag'
import KvGrid from '../components/KvGrid'
import { useDemoAction } from '../hooks/useDemoAction'
import { demoEvents, demoTasks } from '../mock/tasks'
import { demoProjects } from '../mock/projects'
import { demoTools } from '../mock/tools'
import type { TaskItem, UnifiedEvent } from '../types'

interface TaskFormValues {
  name: string
  projectCode: string
  scenario: string
  platform: TaskItem['platform']
  tool: string
  node: string
  priority: TaskItem['priority']
  scheduledAt: string
  confirm: boolean
}

const TASK_STATUSES = ['PLANNED', 'APPROVED', 'ATTEMPTED', 'EXECUTED', 'DETECTED', 'BLOCKED', 'RECEIVED', 'FAILED', 'UNKNOWN', 'PAUSED']
const EVENT_CATEGORY_LABELS: Record<string, string> = {
  attack_simulation: '攻击模拟',
  defense_response: '防御响应',
  evidence: '证据',
  wallet_security: '钱包安全',
  link_simulation: '链接模拟',
}

export default function TasksPage() {
  const { notifyDemo } = useDemoAction()
  const [tasks, setTasks] = useState<TaskItem[]>(demoTasks)
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>()
  const [projectFilter, setProjectFilter] = useState<string>()
  const [priorityFilter, setPriorityFilter] = useState<string>()
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<TaskItem | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [eventCategory, setEventCategory] = useState<string>()
  const [eventStatus, setEventStatus] = useState<string>()
  const [form] = Form.useForm<TaskFormValues>()

  const filtered = useMemo(
    () =>
      tasks.filter((t) => {
        const kw = keyword.trim().toLowerCase()
        const hitKw = !kw || t.name.toLowerCase().includes(kw) || t.taskId.toLowerCase().includes(kw) || t.scenario.toLowerCase().includes(kw)
        return hitKw && (!statusFilter || t.status === statusFilter) && (!projectFilter || t.projectCode === projectFilter) && (!priorityFilter || t.priority === priorityFilter)
      }),
    [tasks, keyword, statusFilter, projectFilter, priorityFilter],
  )

  const filteredEvents = useMemo(
    () => demoEvents.filter((e) => (!eventCategory || e.event_category === eventCategory) && (!eventStatus || e.status === eventStatus)),
    [eventCategory, eventStatus],
  )

  const updateTask = (task: TaskItem, patch: Partial<TaskItem>, action: string) => {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, ...patch } : t)))
    setDetail((d) => (d && d.id === task.id ? { ...d, ...patch } : d))
    notifyDemo(action)
  }

  const onCreate = async () => {
    const values = await form.validateFields()
    const nextNo = tasks.length + 101
    const created: TaskItem = {
      demo: true,
      id: `local-${Date.now()}`,
      taskId: `TASK-2026-0${nextNo}`,
      name: values.name,
      projectCode: values.projectCode,
      scenario: values.scenario,
      platform: values.platform,
      tool: values.tool,
      node: values.node,
      status: 'PLANNED',
      priority: values.priority,
      authorized: false,
      createdAt: '刚刚（演示）',
      scheduledAt: values.scheduledAt,
      evidenceCount: 0,
    }
    setTasks((prev) => [created, ...prev])
    notifyDemo(`新建测试任务 ${created.taskId}，状态为已计划（PLANNED），等待授权审批`)
    setModalOpen(false)
    form.resetFields()
  }

  const taskColumns: TableColumnsType<TaskItem> = [
    { title: '任务编号', dataIndex: 'taskId', width: 140 },
    { title: '任务名称', dataIndex: 'name', render: (v: string, r) => <a onClick={() => setDetail(r)}>{v}</a> },
    { title: '所属项目', dataIndex: 'projectCode', width: 120 },
    { title: '测试场景', dataIndex: 'scenario', width: 170 },
    { title: '平台', dataIndex: 'platform', width: 90, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '使用工具', dataIndex: 'tool', width: 160 },
    { title: '优先级', dataIndex: 'priority', width: 80, render: (v: string) => <StatusTag status={v} /> },
    { title: '授权', dataIndex: 'authorized', width: 80, render: (v: boolean) => (v ? <Tag color="green">已授权</Tag> : <Tag color="gold">待审批</Tag>) },
    { title: '状态', dataIndex: 'status', width: 100, render: (v: string) => <StatusTag status={v} /> },
    { title: '证据数', dataIndex: 'evidenceCount', width: 80, align: 'center' as const },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button type="link" size="small" onClick={() => setDetail(r)}>详情</Button>
          {r.status === 'PLANNED' && (
            <Button type="link" size="small" onClick={() => updateTask(r, { status: 'APPROVED', authorized: true }, `批准测试任务 ${r.taskId}（演示审批）`)}>批准</Button>
          )}
          {(r.status === 'APPROVED' || r.status === 'PAUSED') && (
            <Button type="link" size="small" onClick={() => updateTask(r, { status: r.status === 'PAUSED' ? 'APPROVED' : 'PAUSED' }, `${r.status === 'PAUSED' ? '恢复' : '暂停'}测试任务 ${r.taskId}`)}>
              {r.status === 'PAUSED' ? '恢复' : '暂停'}
            </Button>
          )}
        </Space>
      ),
    },
  ]

  const eventColumns: TableColumnsType<UnifiedEvent> = [
    { title: '事件编号', dataIndex: 'event_id', width: 110 },
    { title: '项目', dataIndex: 'campaign_id', width: 120 },
    { title: '关联任务', dataIndex: 'task_id', width: 140 },
    { title: '设备', dataIndex: 'device_id', width: 130 },
    { title: '事件类别', dataIndex: 'event_category', width: 120, render: (v: string) => <Tag>{EVENT_CATEGORY_LABELS[v] ?? v}</Tag> },
    { title: '事件类型', dataIndex: 'event_type', width: 160, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
    { title: '来源', dataIndex: 'source', width: 150 },
    { title: '动作', dataIndex: 'action', width: 90 },
    { title: '状态', dataIndex: 'status', width: 100, render: (v: string) => <StatusTag status={v} /> },
    { title: '时间', dataIndex: 'timestamp', width: 150 },
    { title: '关联证据', dataIndex: 'evidence_ids', width: 170, render: (ids: string[]) => ids.map((id) => <Tag key={id} color="cyan">{id}</Tag>) },
  ]

  const tasksTab = (
    <>
      <div className="filter-bar">
        <Input.Search placeholder="搜索任务编号 / 名称 / 场景" allowClear style={{ width: 260 }} value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1) }} />
        <Select placeholder="任务状态" allowClear style={{ width: 140 }} value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1) }} options={TASK_STATUSES.map((s) => ({ label: `${statusLabel(s)}（${s}）`, value: s }))} />
        <Select placeholder="所属项目" allowClear style={{ width: 150 }} value={projectFilter} onChange={(v) => { setProjectFilter(v); setPage(1) }} options={demoProjects.map((p) => ({ label: p.code, value: p.code }))} />
        <Select placeholder="优先级" allowClear style={{ width: 100 }} value={priorityFilter} onChange={(v) => { setPriorityFilter(v); setPage(1) }} options={['P0', 'P1', 'P2', 'P3'].map((p) => ({ label: p, value: p }))} />
        <div className="filter-spacer" />
        <span className="muted">共 {filtered.length} 个演示任务</span>
      </div>
      <PanelCard title="测试任务列表" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          columns={taskColumns}
          dataSource={filtered}
          scroll={{ x: 1400 }}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的测试任务</div> }}
          pagination={{ current: page, pageSize: 6, onChange: setPage, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
        />
      </PanelCard>
    </>
  )

  const eventsTab = (
    <>
      <div className="filter-bar">
        <Select placeholder="事件类别" allowClear style={{ width: 140 }} value={eventCategory} onChange={setEventCategory} options={Object.keys(EVENT_CATEGORY_LABELS).map((k) => ({ label: EVENT_CATEGORY_LABELS[k], value: k }))} />
        <Select placeholder="事件状态" allowClear style={{ width: 140 }} value={eventStatus} onChange={setEventStatus} options={TASK_STATUSES.map((s) => ({ label: `${statusLabel(s)}（${s}）`, value: s }))} />
        <div className="filter-spacer" />
        <span className="muted">共 {filteredEvents.length} 条演示事件</span>
      </div>
      <PanelCard title="统一事件记录" hint={<DemoBadge />}>
        <Table
          rowKey="event_id"
          size="middle"
          columns={eventColumns}
          dataSource={filteredEvents}
          scroll={{ x: 1400 }}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的事件记录</div> }}
          pagination={false}
        />
      </PanelCard>
    </>
  )

  return (
    <div className="page-wrap">
      <PageHeader
        title="Task Management · 测试任务管理"
        subtitle="测试任务生命周期、审批、执行状态与统一事件记录（当前为演示数据）"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>新建测试任务</Button>}
      />
      <DemoBanner />
      <div className="demo-banner danger">
        <CheckCircleOutlined />
        <div>任务必须绑定授权范围并经审批；DETECTED（已检测）不等于 BLOCKED（已拦截），FAILED（执行失败）不等于防御成功。</div>
      </div>

      <div className="stat-grid">
        <StatCard title="测试任务" value={tasks.length} icon={<UnorderedListOutlined />} color="#2563eb" foot="演示任务记录" onClick={() => { setStatusFilter(undefined); setPage(1) }} />
        <StatCard title="已检测（DETECTED）" value={tasks.filter((t) => t.status === 'DETECTED').length} icon={<UnorderedListOutlined />} color="#d97706" foot="仅表示被检测，不代表被拦截" onClick={() => { setStatusFilter('DETECTED'); setPage(1) }} />
        <StatCard title="已拦截（BLOCKED）" value={tasks.filter((t) => t.status === 'BLOCKED').length} icon={<UnorderedListOutlined />} color="#dc2626" foot="表示防御动作实际拦截" onClick={() => { setStatusFilter('BLOCKED'); setPage(1) }} />
        <StatCard title="执行失败（FAILED）" value={tasks.filter((t) => t.status === 'FAILED').length} icon={<UnorderedListOutlined />} color="#64748b" foot="失败 ≠ 防御成功" onClick={() => { setStatusFilter('FAILED'); setPage(1) }} />
      </div>

      <Tabs
        defaultActiveKey="tasks"
        items={[
          { key: 'tasks', label: '测试任务', children: tasksTab },
          { key: 'events', label: '统一事件记录', children: eventsTab },
        ]}
      />

      <PanelCard title="统一状态说明（PROJECT_ARCHITECTURE 第九章）" hint={<DemoBadge text="状态图例" />}>
        <Space wrap size={[8, 8]}>
          {TASK_STATUSES.map((s) => (
            <StatusTag key={s} status={s} text={`${statusLabel(s)} · ${s}`} />
          ))}
        </Space>
        <div className="muted" style={{ marginTop: 10 }}>
          已检测（DETECTED）与已拦截（BLOCKED）严格区分；结果未知（UNKNOWN）不得推断为失败或成功。
        </div>
      </PanelCard>

      <Modal
        title="新建测试任务（演示）"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => void onCreate()}
        okText="创建任务（演示）"
        cancelText="取消"
        width={660}
        destroyOnClose
      >
        <div className="demo-banner" style={{ marginBottom: 14 }}>
          <DemoBadge /> 演示模式：任务仅保存在当前页面状态，状态为 PLANNED，不会调度任何真实测试。
        </div>
        <Form form={form} layout="vertical" requiredMark={false} initialValues={{ projectCode: demoProjects[0].code, platform: 'Web', priority: 'P2', tool: demoTools[0].name, node: 'node-local-01' }}>
          <Form.Item label="任务名称" name="name" rules={[{ required: true, message: '请输入任务名称' }, { min: 4, message: '名称至少 4 个字符' }]}>
            <Input placeholder="例如：授权测试页面登录流程验证" />
          </Form.Item>
          <Space style={{ width: '100%' }} size={12} wrap>
            <Form.Item label="所属项目" name="projectCode" rules={[{ required: true, message: '请选择项目' }]}>
              <Select style={{ width: 170 }} options={demoProjects.filter((p) => p.authorization === 'authorized').map((p) => ({ label: p.code, value: p.code }))} />
            </Form.Item>
            <Form.Item label="平台" name="platform" rules={[{ required: true }]}>
              <Select style={{ width: 120 }} options={['Android', 'iOS', 'Windows', 'Web', 'Linux'].map((p) => ({ label: p, value: p }))} />
            </Form.Item>
            <Form.Item label="优先级" name="priority" rules={[{ required: true }]}>
              <Select style={{ width: 100 }} options={['P0', 'P1', 'P2', 'P3'].map((p) => ({ label: p, value: p }))} />
            </Form.Item>
          </Space>
          <Form.Item label="测试场景" name="scenario" rules={[{ required: true, message: '请输入测试场景' }]}>
            <Input placeholder="例如：授权链接重定向验证" />
          </Form.Item>
          <Space style={{ width: '100%' }} size={12} wrap>
            <Form.Item label="使用工具" name="tool" rules={[{ required: true, message: '请选择工具' }]}>
              <Select style={{ width: 230 }} options={demoTools.filter((t) => t.enabled).map((t) => ({ label: `${t.toolId} ${t.name}`, value: t.name }))} />
            </Form.Item>
            <Form.Item label="执行节点" name="node" rules={[{ required: true }]}>
              <Select style={{ width: 170 }} options={['node-local-01', 'node-local-02', 'node-android-01', 'node-win-01'].map((n) => ({ label: n, value: n }))} />
            </Form.Item>
          </Space>
          <Form.Item label="计划执行时间" name="scheduledAt" rules={[{ required: true, message: '请输入计划执行时间' }]}>
            <Input placeholder="2026-12-21 09:00" />
          </Form.Item>
          <Form.Item name="confirm" valuePropName="checked" rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error('请确认任务在授权范围内'))) }]}>
            <Checkbox>我确认该任务在项目授权范围内，且创建后需经审批才能执行</Checkbox>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer title={detail ? `测试任务 · ${detail.taskId}` : '测试任务'} open={!!detail} onClose={() => setDetail(null)} width={600} extra={<DemoBadge />}>
        {detail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <KvGrid
              items={[
                { label: '任务编号', value: detail.taskId },
                { label: '任务名称', value: detail.name },
                { label: '所属项目', value: detail.projectCode },
                { label: '测试场景', value: detail.scenario },
                { label: '平台', value: <Tag color="blue">{detail.platform}</Tag> },
                { label: '使用工具', value: detail.tool },
                { label: '执行节点', value: detail.node },
                { label: '优先级', value: <StatusTag status={detail.priority} /> },
                { label: '授权状态', value: detail.authorized ? <Tag color="green">已授权</Tag> : <Tag color="gold">待审批</Tag> },
                { label: '当前状态', value: <StatusTag status={detail.status} /> },
                { label: '计划执行时间', value: detail.scheduledAt },
                { label: '关联证据数', value: `${detail.evidenceCount} 条（演示）` },
              ]}
            />
            <div>
              <Typography.Text strong>任务生命周期（演示）</Typography.Text>
              <Timeline
                className="timeline-compact"
                style={{ marginTop: 10 }}
                items={[
                  { color: 'blue', children: `创建：${detail.createdAt}，状态 PLANNED（已计划）` },
                  { color: detail.authorized ? 'green' : 'gray', children: detail.authorized ? '审批：已批准（APPROVED）' : '审批：等待授权审批' },
                  { color: 'gray', children: '执行与防御响应：DETECTED / BLOCKED / FAILED / UNKNOWN 分别记录，不相互推断' },
                ]}
              />
            </div>
            <div className="demo-banner">
              <CheckCircleOutlined />
              <div>演示模式：任务状态流转仅在前端模拟，不会调用后端调度器或测试工具。</div>
            </div>
            <Space wrap>
              {detail.status === 'PLANNED' && (
                <Button type="primary" onClick={() => updateTask(detail, { status: 'APPROVED', authorized: true }, `批准测试任务 ${detail.taskId}（演示审批）`)}>批准任务（演示）</Button>
              )}
              {(detail.status === 'APPROVED' || detail.status === 'PAUSED') && (
                <Button type="primary" onClick={() => updateTask(detail, { status: detail.status === 'PAUSED' ? 'APPROVED' : 'PAUSED' }, `${detail.status === 'PAUSED' ? '恢复' : '暂停'}测试任务 ${detail.taskId}`)}>
                  {detail.status === 'PAUSED' ? '恢复任务（演示）' : '暂停任务（演示）'}
                </Button>
              )}
              <Button onClick={() => notifyDemo(`查看任务 ${detail.taskId} 的关联证据`)}>查看证据（演示）</Button>
            </Space>
          </div>
        )}
      </Drawer>
    </div>
  )
}
