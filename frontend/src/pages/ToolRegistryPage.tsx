import { useMemo, useState } from 'react'
import { Button, Checkbox, Drawer, Form, Input, Modal, Select, Space, Switch, Table, Tag, Typography, type TableColumnsType } from 'antd'
import { PlusOutlined, SafetyCertificateOutlined, ToolOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag from '../components/StatusTag'
import KvGrid from '../components/KvGrid'
import { useDemoAction } from '../hooks/useDemoAction'
import { demoTools } from '../mock/tools'
import type { ToolItem } from '../types'

interface ToolFormValues {
  name: string
  category: string
  version: string
  source: 'builtin' | 'external' | 'custom' | 'mcp'
  runtime: string
  os: string[]
  permissions: string
  allowedResources: string
  risk: 'low' | 'medium' | 'high'
  authRequirement: 'none' | 'task-approval' | 'super-admin'
  confirm: boolean
}

const TOOL_CATEGORIES = ['网络测试工具', '链接安全工具', '完整性校验工具', '终端安全工具', '应用测试工具', '区块链测试工具', '浏览器测试工具']

export default function ToolRegistryPage() {
  const { notifyDemo } = useDemoAction()
  const [tools, setTools] = useState<ToolItem[]>(demoTools)
  const [keyword, setKeyword] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>()
  const [riskFilter, setRiskFilter] = useState<string>()
  const [sourceFilter, setSourceFilter] = useState<string>()
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [detail, setDetail] = useState<ToolItem | null>(null)
  const [form] = Form.useForm<ToolFormValues>()

  const filtered = useMemo(
    () =>
      tools.filter((t) => {
        const kw = keyword.trim().toLowerCase()
        const hitKw = !kw || t.name.toLowerCase().includes(kw) || t.toolId.toLowerCase().includes(kw) || t.category.toLowerCase().includes(kw)
        return hitKw && (!categoryFilter || t.category === categoryFilter) && (!riskFilter || t.risk === riskFilter) && (!sourceFilter || t.source === sourceFilter)
      }),
    [tools, keyword, categoryFilter, riskFilter, sourceFilter],
  )

  const toggleTool = (tool: ToolItem, enabled: boolean) => {
    setTools((prev) => prev.map((t) => (t.id === tool.id ? { ...t, enabled } : t)))
    notifyDemo(`${enabled ? '启用' : '停用'}工具 ${tool.toolId} ${tool.name}`)
  }

  const onRegister = async () => {
    const values = await form.validateFields()
    const nextId = `TOOL-${String(tools.length + 1).padStart(3, '0')}`
    const created: ToolItem = {
      demo: true,
      id: `local-${Date.now()}`,
      toolId: nextId,
      name: values.name,
      category: values.category,
      version: values.version,
      source: values.source,
      runtime: values.runtime,
      os: values.os,
      permissions: values.permissions.split('\n').map((s) => s.trim()).filter(Boolean),
      allowedResources: values.allowedResources,
      risk: values.risk,
      authRequirement: values.authRequirement,
      enabled: false,
      usageCount: 0,
      lastUsedAt: '—',
    }
    setTools((prev) => [created, ...prev])
    notifyDemo(`登记测试工具 ${nextId}（登记后需策略检查方可启用）`)
    setModalOpen(false)
    form.resetFields()
  }

  const columns: TableColumnsType<ToolItem> = [
    { title: '工具编号', dataIndex: 'toolId', width: 100 },
    { title: '工具名称', dataIndex: 'name', render: (v: string, r) => <a onClick={() => setDetail(r)}>{v}</a> },
    { title: '类别', dataIndex: 'category', width: 140, render: (v: string) => <Tag>{v}</Tag> },
    { title: '版本', dataIndex: 'version', width: 80 },
    { title: '来源', dataIndex: 'source', width: 90, render: (v: string) => <StatusTag status={v} /> },
    { title: '运行环境', dataIndex: 'runtime', width: 150 },
    { title: '风险等级', dataIndex: 'risk', width: 90, render: (v: string) => <StatusTag status={v} /> },
    { title: '授权要求', dataIndex: 'authRequirement', width: 140, render: (v: string) => <StatusTag status={v} /> },
    { title: '使用次数', dataIndex: 'usageCount', width: 90, align: 'center' as const },
    {
      title: '启用',
      dataIndex: 'enabled',
      width: 90,
      render: (v: boolean, r) => (
        <Switch
          size="small"
          checked={v}
          onChange={(checked) => toggleTool(r, checked)}
          checkedChildren="启用"
          unCheckedChildren="停用"
        />
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 80,
      fixed: 'right',
      render: (_, r) => <Button type="link" size="small" onClick={() => setDetail(r)}>详情</Button>,
    },
  ]

  return (
    <div className="page-wrap">
      <PageHeader
        title="Tool Registry · 安全测试工具中心"
        subtitle="统一管理项目可以使用的安全测试工具、权限要求与使用记录（当前为演示数据）"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>登记测试工具</Button>}
      />
      <DemoBanner />
      <div className="demo-banner danger">
        <SafetyCertificateOutlined />
        <div>工具必须经过登记和策略检查后才能被任务调用；禁止模型直接获得不受限制的系统终端、文件系统和网络访问权限。</div>
      </div>

      <div className="stat-grid">
        <StatCard title="已登记工具" value={tools.length} icon={<ToolOutlined />} color="#2563eb" foot="内置 / 外部 / 自定义 / MCP" />
        <StatCard title="已启用工具" value={tools.filter((t) => t.enabled).length} icon={<ToolOutlined />} color="#16a34a" foot="启用前需通过策略检查" />
        <StatCard title="高风险工具" value={tools.filter((t) => t.risk === 'high').length} icon={<SafetyCertificateOutlined />} color="#dc2626" foot="需超级管理员独立审批" />
        <StatCard title="工具调用记录" value={tools.reduce((sum, t) => sum + t.usageCount, 0)} icon={<ToolOutlined />} color="#7c3aed" foot="演示累计次数" />
      </div>

      <div className="filter-bar">
        <Input.Search placeholder="搜索工具编号 / 名称 / 类别" allowClear style={{ width: 260 }} value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1) }} />
        <Select placeholder="工具类别" allowClear style={{ width: 160 }} value={categoryFilter} onChange={(v) => { setCategoryFilter(v); setPage(1) }} options={TOOL_CATEGORIES.map((c) => ({ label: c, value: c }))} />
        <Select placeholder="风险等级" allowClear style={{ width: 120 }} value={riskFilter} onChange={(v) => { setRiskFilter(v); setPage(1) }} options={[{ label: '低风险', value: 'low' }, { label: '中风险', value: 'medium' }, { label: '高风险', value: 'high' }]} />
        <Select placeholder="工具来源" allowClear style={{ width: 120 }} value={sourceFilter} onChange={(v) => { setSourceFilter(v); setPage(1) }} options={[{ label: '内置', value: 'builtin' }, { label: '外部', value: 'external' }, { label: '自定义', value: 'custom' }, { label: 'MCP', value: 'mcp' }]} />
        <div className="filter-spacer" />
        <span className="muted">共 {filtered.length} 个演示工具</span>
      </div>

      <PanelCard title="测试工具清单" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          columns={columns}
          dataSource={filtered}
          scroll={{ x: 1300 }}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的测试工具</div> }}
          pagination={{ current: page, pageSize: 6, onChange: setPage, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
        />
      </PanelCard>

      <Modal
        title="登记测试工具（演示）"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => void onRegister()}
        okText="登记工具（演示）"
        cancelText="取消"
        width={660}
        destroyOnClose
      >
        <div className="demo-banner" style={{ marginBottom: 14 }}>
          <DemoBadge /> 演示模式：登记记录仅保存在当前页面状态，不会提交后端，也不会调用任何真实工具。
        </div>
        <Form form={form} layout="vertical" requiredMark={false} initialValues={{ source: 'custom', risk: 'low', authRequirement: 'task-approval', os: ['Linux'] }}>
          <Form.Item label="工具名称" name="name" rules={[{ required: true, message: '请输入工具名称' }, { min: 3, message: '名称至少 3 个字符' }]}>
            <Input placeholder="例如：测试链接检查器" />
          </Form.Item>
          <Space style={{ width: '100%' }} size={12} wrap>
            <Form.Item label="工具类别" name="category" rules={[{ required: true, message: '请选择类别' }]}>
              <Select style={{ width: 200 }} options={TOOL_CATEGORIES.map((c) => ({ label: c, value: c }))} />
            </Form.Item>
            <Form.Item label="版本" name="version" rules={[{ required: true, message: '请输入版本' }]}>
              <Input style={{ width: 120 }} placeholder="1.0.0" />
            </Form.Item>
            <Form.Item label="来源" name="source" rules={[{ required: true }]}>
              <Select style={{ width: 120 }} options={[{ label: '内置', value: 'builtin' }, { label: '外部', value: 'external' }, { label: '自定义', value: 'custom' }, { label: 'MCP', value: 'mcp' }]} />
            </Form.Item>
          </Space>
          <Space style={{ width: '100%' }} size={12} wrap>
            <Form.Item label="运行环境" name="runtime" rules={[{ required: true, message: '请输入运行环境' }]}>
              <Input style={{ width: 200 }} placeholder="例如：Python 3.11" />
            </Form.Item>
            <Form.Item label="支持系统" name="os" rules={[{ required: true, message: '请选择支持系统' }]}>
              <Select mode="multiple" style={{ width: 240 }} options={['Linux', 'Windows', 'macOS', 'Android', 'iOS'].map((o) => ({ label: o, value: o }))} />
            </Form.Item>
          </Space>
          <Form.Item label="所需权限（每行一项）" name="permissions" rules={[{ required: true, message: '请填写所需权限' }]}>
            <Input.TextArea rows={3} placeholder={'网络访问（仅测试网段）\n读取测试目录'} />
          </Form.Item>
          <Form.Item label="允许访问的资源" name="allowedResources" rules={[{ required: true, message: '请输入允许访问的资源范围' }]}>
            <Input placeholder="例如：10.20.0.0/24 隔离测试网段" />
          </Form.Item>
          <Space size={12} wrap>
            <Form.Item label="风险等级" name="risk" rules={[{ required: true }]}>
              <Select style={{ width: 140 }} options={[{ label: '低风险', value: 'low' }, { label: '中风险', value: 'medium' }, { label: '高风险', value: 'high' }]} />
            </Form.Item>
            <Form.Item label="授权要求" name="authRequirement" rules={[{ required: true }]}>
              <Select style={{ width: 200 }} options={[{ label: '无需额外审批', value: 'none' }, { label: '任务级审批', value: 'task-approval' }, { label: '超级管理员审批', value: 'super-admin' }]} />
            </Form.Item>
          </Space>
          <Form.Item name="confirm" valuePropName="checked" rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error('请确认工具权限与授权要求'))) }]}>
            <Checkbox>我确认已登记工具的权限范围与授权要求，工具调用必须经过 Policy Engine 检查</Checkbox>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer title={detail ? `工具详情 · ${detail.toolId}` : '工具详情'} open={!!detail} onClose={() => setDetail(null)} width={580} extra={<DemoBadge />}>
        {detail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <KvGrid
              items={[
                { label: '工具编号', value: detail.toolId },
                { label: '工具名称', value: detail.name },
                { label: '类别 / 版本', value: `${detail.category} / ${detail.version}` },
                { label: '来源', value: <StatusTag status={detail.source} /> },
                { label: '运行环境', value: detail.runtime },
                { label: '支持系统', value: detail.os.join('、') },
                { label: '风险等级', value: <StatusTag status={detail.risk} /> },
                { label: '授权要求', value: <StatusTag status={detail.authRequirement} /> },
                { label: '启用状态', value: detail.enabled ? <Tag color="green">已启用</Tag> : <Tag>未启用</Tag> },
                { label: '使用次数 / 最近使用', value: `${detail.usageCount} 次 / ${detail.lastUsedAt}` },
              ]}
            />
            <div>
              <Typography.Text strong>所需权限</Typography.Text>
              <div style={{ marginTop: 6 }}>
                {detail.permissions.map((p) => <Tag key={p} color="orange">{p}</Tag>)}
              </div>
            </div>
            <div>
              <Typography.Text strong>允许访问的资源</Typography.Text>
              <div style={{ marginTop: 4, fontSize: 13 }}>{detail.allowedResources}</div>
            </div>
            <div className="demo-banner info">
              <SafetyCertificateOutlined />
              <div>演示模式：工具调用记录与策略检查状态为演示内容，未真实调用任何工具。</div>
            </div>
            <Space wrap>
              <Button type="primary" onClick={() => toggleTool(detail, !detail.enabled)}>
                {detail.enabled ? '停用工具（演示）' : '启用工具（演示）'}
              </Button>
              <Button onClick={() => notifyDemo(`为 ${detail.toolId} 执行 Policy Engine 检查`)}>策略检查（演示）</Button>
            </Space>
          </div>
        )}
      </Drawer>
    </div>
  )
}
