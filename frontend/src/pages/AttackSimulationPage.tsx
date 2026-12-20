import { useMemo, useState } from 'react'
import {
  Button,
  Drawer,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  type TableColumnsType,
} from 'antd'
import { DeleteOutlined, EditOutlined, PlayCircleOutlined, PlusOutlined, ThunderboltOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag from '../components/StatusTag'
import KvGrid from '../components/KvGrid'
import { useDemoAction } from '../hooks/useDemoAction'
import { demoScenarios } from '../mock/scenarios'
import { demoEnvironments } from '../mock/projects'
import type { Scenario } from '../types'

interface ScenarioFormValues {
  name: string
  category: string
  target: string
  environment: string
  steps: string
  expectedResult: string
}

const CATEGORIES = [
  '链接安全测试', 'Web 应用安全测试', '应用程序安全测试', '身份认证和权限验证', '网络安全测试',
  '剪贴板安全测试', '消息完整性测试', '钱包授权安全测试', '区块链权限安全测试', '防御规则有效性测试',
]

const TEMPLATES = [
  { key: 'tpl-link', name: '链接重定向验证模板', category: '链接安全测试', description: '检查授权测试链接的 HTTPS 配置与重定向策略', target: 'link-test.internal' },
  { key: 'tpl-web', name: 'Web 应用基础验证模板', category: 'Web 应用安全测试', description: '对自建 Web 测试靶场执行基础受控请求验证', target: 'web-target.internal' },
  { key: 'tpl-app', name: '应用权限申请验证模板', category: '应用程序安全测试', description: '验证测试应用的安装授权与权限申请监控', target: '测试应用工厂模板' },
  { key: 'tpl-wallet', name: '钱包授权参数验证模板', category: '钱包授权安全测试', description: '在隔离测试链验证授权参数与签名域（需超级管理员批准）', target: '隔离测试链 Permit 测试合约' },
]

export default function AttackSimulationPage() {
  const { notifyDemo } = useDemoAction()
  const [scenarios, setScenarios] = useState<Scenario[]>(demoScenarios)
  const [keyword, setKeyword] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>()
  const [statusFilter, setStatusFilter] = useState<string>()
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Scenario | null>(null)
  const [detail, setDetail] = useState<Scenario | null>(null)
  const [form] = Form.useForm<ScenarioFormValues>()

  const filtered = useMemo(
    () =>
      scenarios.filter((s) => {
        const kw = keyword.trim().toLowerCase()
        const hitKw = !kw || s.name.toLowerCase().includes(kw) || s.scenarioId.toLowerCase().includes(kw) || s.target.toLowerCase().includes(kw)
        return hitKw && (!categoryFilter || s.category === categoryFilter) && (!statusFilter || s.status === statusFilter)
      }),
    [scenarios, keyword, categoryFilter, statusFilter],
  )

  const openCreate = (tpl?: (typeof TEMPLATES)[number]) => {
    setEditing(null)
    form.resetFields()
    if (tpl) {
      form.setFieldsValue({
        name: tpl.name,
        category: tpl.category,
        target: tpl.target,
        environment: demoEnvironments[0].name,
        steps: '确认授权测试范围\n执行受控测试步骤\n采集防御响应与证据\n记录测试结果',
        expectedResult: '记录测试行为是否被检测、拦截以及是否产生日志',
      })
    }
    setModalOpen(true)
  }

  const openEdit = (record: Scenario) => {
    setEditing(record)
    form.setFieldsValue({
      name: record.name,
      category: record.category,
      target: record.target,
      environment: record.environment,
      steps: record.steps.join('\n'),
      expectedResult: record.expectedResult,
    })
    setModalOpen(true)
  }

  const onSubmit = async () => {
    const values = await form.validateFields()
    const steps = values.steps.split('\n').map((s) => s.trim()).filter(Boolean)
    if (editing) {
      setScenarios((prev) => prev.map((s) => (s.id === editing.id ? { ...s, ...values, steps, updatedAt: '刚刚（演示）' } : s)))
      notifyDemo(`编辑测试场景 ${editing.scenarioId}`)
    } else {
      const nextId = `SC-${String(scenarios.length + 1).padStart(3, '0')}`
      const created: Scenario = {
        demo: true,
        id: `local-${Date.now()}`,
        scenarioId: nextId,
        name: values.name,
        category: values.category,
        target: values.target,
        environment: values.environment,
        authorization: 'pending',
        status: 'draft',
        steps,
        expectedResult: values.expectedResult,
        updatedAt: '刚刚（演示）',
      }
      setScenarios((prev) => [created, ...prev])
      notifyDemo(`新建测试场景 ${nextId}`)
    }
    setModalOpen(false)
  }

  const removeScenario = (record: Scenario) => {
    setScenarios((prev) => prev.filter((s) => s.id !== record.id))
    notifyDemo(`删除测试场景 ${record.scenarioId}`)
  }

  const columns: TableColumnsType<Scenario> = [
    { title: '场景编号', dataIndex: 'scenarioId', width: 100 },
    {
      title: '场景名称',
      dataIndex: 'name',
      render: (text: string, record) => (
        <a onClick={() => setDetail(record)}>{text}</a>
      ),
    },
    { title: '类别', dataIndex: 'category', width: 170, render: (v: string) => <Tag>{v}</Tag> },
    { title: '测试目标', dataIndex: 'target', ellipsis: true },
    { title: '测试环境', dataIndex: 'environment', width: 150 },
    { title: '授权', dataIndex: 'authorization', width: 90, render: (v: string) => <StatusTag status={v} /> },
    { title: '状态', dataIndex: 'status', width: 90, render: (v: string) => <StatusTag status={v} /> },
    { title: '更新时间', dataIndex: 'updatedAt', width: 140 },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button size="small" type="link" onClick={() => setDetail(record)}>详情</Button>
          <Button size="small" type="link" icon={<EditOutlined />} onClick={() => openEdit(record)}>编辑</Button>
          <Popconfirm title={`删除场景 ${record.scenarioId}？（演示）`} onConfirm={() => removeScenario(record)} okText="删除" cancelText="取消">
            <Button size="small" type="link" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div className="page-wrap">
      <PageHeader
        title="Attack Simulation · 攻击模拟中心"
        subtitle="在明确授权的测试环境中组织和管理安全测试场景（当前为演示数据与前端模拟交互）"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate()}>新建测试场景</Button>}
      />
      <DemoBanner />
      <div className="demo-banner danger">
        <ThunderboltOutlined />
        <div>所有模拟场景必须限定在自建、专用或明确授权的环境内；本页面不执行任何真实攻击或真实目标测试。</div>
      </div>

      <PanelCard title="测试场景模板" hint={<DemoBadge text="演示模板" />}>
        <div className="card-grid">
          {TEMPLATES.map((tpl) => (
            <div key={tpl.key} style={{ border: '1px solid #e5e9f0', borderRadius: 8, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontWeight: 600 }}>{tpl.name}</span>
                <Tag>{tpl.category}</Tag>
              </div>
              <div className="muted" style={{ margin: '8px 0 12px', lineHeight: 1.6 }}>{tpl.description}</div>
              <Button size="small" icon={<PlusOutlined />} onClick={() => openCreate(tpl)}>使用模板</Button>
            </div>
          ))}
        </div>
      </PanelCard>

      <div className="filter-bar">
        <Input.Search
          placeholder="搜索场景编号 / 名称 / 目标"
          allowClear
          style={{ width: 260 }}
          value={keyword}
          onChange={(e) => { setKeyword(e.target.value); setPage(1) }}
        />
        <Select
          placeholder="场景类别"
          allowClear
          style={{ width: 190 }}
          value={categoryFilter}
          onChange={(v) => { setCategoryFilter(v); setPage(1) }}
          options={CATEGORIES.map((c) => ({ label: c, value: c }))}
        />
        <Select
          placeholder="场景状态"
          allowClear
          style={{ width: 140 }}
          value={statusFilter}
          onChange={(v) => { setStatusFilter(v); setPage(1) }}
          options={['draft', 'ready', 'running', 'completed', 'archived'].map((s) => ({
            label: { draft: '草稿', ready: '就绪', running: '执行中', completed: '已完成', archived: '已归档' }[s],
            value: s,
          }))}
        />
        <div className="filter-spacer" />
        <span className="muted">共 {filtered.length} 个演示场景</span>
      </div>

      <PanelCard title="测试场景列表" hint={<span className="muted">数据来源：演示数据（未连接后端）</span>}>
        <Table
          rowKey="id"
          size="middle"
          columns={columns}
          dataSource={filtered}
          scroll={{ x: 1150 }}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的测试场景</div> }}
          pagination={{ current: page, pageSize: 6, onChange: setPage, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
        />
      </PanelCard>

      <Modal
        title={editing ? `编辑测试场景 ${editing.scenarioId}` : '新建测试场景'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => void onSubmit()}
        okText={editing ? '保存修改（演示）' : '创建场景（演示）'}
        cancelText="取消"
        width={620}
        destroyOnClose
      >
        <div className="demo-banner" style={{ marginBottom: 14 }}>
          <DemoBadge /> 演示模式：保存操作仅在前端模拟，不会提交到后端 API。
        </div>
        <Form form={form} layout="vertical" requiredMark={false}>
          <Form.Item label="场景名称" name="name" rules={[{ required: true, message: '请输入场景名称' }, { min: 4, message: '名称至少 4 个字符' }]}>
            <Input placeholder="例如：授权链接重定向验证" />
          </Form.Item>
          <Form.Item label="场景类别" name="category" rules={[{ required: true, message: '请选择场景类别' }]}>
            <Select placeholder="请选择类别" options={CATEGORIES.map((c) => ({ label: c, value: c }))} />
          </Form.Item>
          <Form.Item label="测试目标" name="target" rules={[{ required: true, message: '请输入授权范围内的测试目标' }]}>
            <Input placeholder="仅填写明确授权的测试目标" />
          </Form.Item>
          <Form.Item label="测试环境" name="environment" rules={[{ required: true, message: '请选择测试环境' }]}>
            <Select placeholder="请选择隔离测试环境" options={demoEnvironments.map((e) => ({ label: e.name, value: e.name }))} />
          </Form.Item>
          <Form.Item label="测试步骤（每行一个步骤）" name="steps" rules={[{ required: true, message: '请填写测试步骤' }]}>
            <Input.TextArea rows={4} placeholder={'确认授权范围\n执行受控测试\n采集防御响应与证据'} />
          </Form.Item>
          <Form.Item label="预期结果" name="expectedResult" rules={[{ required: true, message: '请输入预期结果' }]}>
            <Input.TextArea rows={2} placeholder="描述预期验证的检测 / 拦截 / 记录结果" />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title={detail ? `场景详情 · ${detail.scenarioId}` : '场景详情'}
        open={!!detail}
        onClose={() => setDetail(null)}
        width={560}
        extra={<DemoBadge />}
      >
        {detail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <KvGrid
              items={[
                { label: '场景名称', value: detail.name },
                { label: '类别', value: <Tag>{detail.category}</Tag> },
                { label: '测试目标', value: detail.target },
                { label: '测试环境', value: detail.environment },
                { label: '授权状态', value: <StatusTag status={detail.authorization} /> },
                { label: '场景状态', value: <StatusTag status={detail.status} /> },
              ]}
            />
            <div>
              <Typography.Text strong>测试步骤</Typography.Text>
              <ol style={{ marginTop: 8, paddingLeft: 20, lineHeight: 2, fontSize: 13 }}>
                {detail.steps.map((step, idx) => <li key={idx}>{step}</li>)}
              </ol>
            </div>
            <div>
              <Typography.Text strong>预期结果</Typography.Text>
              <div style={{ marginTop: 6, fontSize: 13 }}>{detail.expectedResult}</div>
            </div>
            <div className="demo-banner">
              <PlayCircleOutlined />
              <div>演示模式：点击下方按钮仅在前端模拟“启动模拟”，不会执行任何真实测试行为。</div>
            </div>
            <Space>
              <Button type="primary" icon={<PlayCircleOutlined />} onClick={() => notifyDemo(`启动场景 ${detail.scenarioId} 模拟`)}>
                启动模拟（演示）
              </Button>
              <Button icon={<EditOutlined />} onClick={() => { setDetail(null); openEdit(detail) }}>编辑场景</Button>
            </Space>
          </div>
        )}
      </Drawer>
    </div>
  )
}
