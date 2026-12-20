import { useMemo, useState } from 'react'
import { Button, Checkbox, Drawer, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, Tabs, Tag, Typography, type TableColumnsType } from 'antd'
import { PlusOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag from '../components/StatusTag'
import KvGrid from '../components/KvGrid'
import { useDemoAction } from '../hooks/useDemoAction'
import { demoApprovals, demoPolicies } from '../mock/governance'
import type { ApprovalItem, PolicyRule } from '../types'

interface RuleFormValues {
  name: string
  scope: string
  condition: string
  effect: PolicyRule['effect']
  priority: number
  confirm: boolean
}

const RULE_SCOPES = ['任务创建', '工具调用', '环境访问', '链接模拟', '钱包安全', 'AI 辅助', '证据中心']

const ROLE_MATRIX: { role: string; desc: string; perms: Record<string, 'allow' | 'scoped' | 'deny'> }[] = [
  { role: '超级管理员', desc: '最高权限，负责授权与高风险审批', perms: { 创建项目: 'allow', 创建任务: 'allow', 批准任务: 'allow', 登记工具: 'allow', 启用高风险工具: 'allow', 修改策略: 'allow', 审批高风险请求: 'allow', 查看原始证据: 'allow' } },
  { role: '测试负责人', desc: '在授权范围内组织测试', perms: { 创建项目: 'scoped', 创建任务: 'allow', 批准任务: 'scoped', 登记工具: 'scoped', 启用高风险工具: 'deny', 修改策略: 'deny', 审批高风险请求: 'deny', 查看原始证据: 'allow' } },
  { role: '测试执行员', desc: '执行已批准任务', perms: { 创建项目: 'deny', 创建任务: 'scoped', 批准任务: 'deny', 登记工具: 'deny', 启用高风险工具: 'deny', 修改策略: 'deny', 审批高风险请求: 'deny', 查看原始证据: 'scoped' } },
  { role: '只读审计员', desc: '只读查看与审计', perms: { 创建项目: 'deny', 创建任务: 'deny', 批准任务: 'deny', 登记工具: 'deny', 启用高风险工具: 'deny', 修改策略: 'deny', 审批高风险请求: 'deny', 查看原始证据: 'scoped' } },
]

const PERM_LABELS: Record<string, string> = { allow: '允许', scoped: '仅限授权范围', deny: '禁止' }

export default function PolicyPage() {
  const { notifyDemo } = useDemoAction()
  const [policies, setPolicies] = useState<PolicyRule[]>(demoPolicies)
  const [approvals, setApprovals] = useState<ApprovalItem[]>(demoApprovals)
  const [scopeFilter, setScopeFilter] = useState<string>()
  const [effectFilter, setEffectFilter] = useState<string>()
  const [ruleDetail, setRuleDetail] = useState<PolicyRule | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form] = Form.useForm<RuleFormValues>()

  const filteredPolicies = useMemo(
    () => policies.filter((p) => (!scopeFilter || p.scope === scopeFilter) && (!effectFilter || p.effect === effectFilter)),
    [policies, scopeFilter, effectFilter],
  )

  const toggleRule = (rule: PolicyRule, enabled: boolean) => {
    setPolicies((prev) => prev.map((p) => (p.id === rule.id ? { ...p, enabled } : p)))
    notifyDemo(`${enabled ? '启用' : '停用'}策略规则 ${rule.ruleId}「${rule.name}」`)
  }

  const decide = (item: ApprovalItem, status: 'approved' | 'rejected') => {
    setApprovals((prev) => prev.map((a) => (a.id === item.id ? { ...a, status } : a)))
    notifyDemo(`${status === 'approved' ? '批准' : '拒绝'}审批请求 ${item.requestId}（演示审批）`)
  }

  const onSaveRule = async () => {
    const values = await form.validateFields()
    const nextId = `POL-${String(policies.length + 1).padStart(3, '0')}`
    const created: PolicyRule = {
      demo: true,
      id: `local-${Date.now()}`,
      ruleId: nextId,
      name: values.name,
      scope: values.scope,
      condition: values.condition,
      effect: values.effect,
      priority: values.priority,
      enabled: false,
      updatedAt: '刚刚（演示）',
    }
    setPolicies((prev) => [created, ...prev])
    notifyDemo(`新建策略规则 ${nextId}（默认停用，需在 Policy Engine 中审核启用）`)
    setModalOpen(false)
    form.resetFields()
  }

  const ruleColumns: TableColumnsType<PolicyRule> = [
    { title: '规则编号', dataIndex: 'ruleId', width: 90 },
    { title: '规则名称', dataIndex: 'name', render: (v: string, r) => <a onClick={() => setRuleDetail(r)}>{v}</a> },
    { title: '作用范围', dataIndex: 'scope', width: 100, render: (v: string) => <Tag>{v}</Tag> },
    { title: '触发条件', dataIndex: 'condition', render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
    { title: '执行效果', dataIndex: 'effect', width: 110, render: (v: string) => <StatusTag status={v} /> },
    { title: '优先级', dataIndex: 'priority', width: 80, align: 'center' as const },
    { title: '启用', dataIndex: 'enabled', width: 80, render: (v: boolean, r) => <Switch size="small" checked={v} onChange={(checked) => toggleRule(r, checked)} /> },
    { title: '更新时间', dataIndex: 'updatedAt', width: 140 },
    { title: '操作', key: 'actions', width: 80, render: (_, r) => <Button type="link" size="small" onClick={() => setRuleDetail(r)}>详情</Button> },
  ]

  const approvalColumns: TableColumnsType<ApprovalItem> = [
    { title: '请求编号', dataIndex: 'requestId', width: 130 },
    { title: '请求类型', dataIndex: 'type', width: 120, render: (v: string) => <Tag color="purple">{v}</Tag> },
    { title: '申请人', dataIndex: 'requester', width: 110 },
    { title: '目标对象', dataIndex: 'target', width: 200 },
    { title: '风险等级', dataIndex: 'risk', width: 90, render: (v: string) => <StatusTag status={v} /> },
    { title: '申请理由', dataIndex: 'reason' },
    { title: '申请时间', dataIndex: 'createdAt', width: 140 },
    { title: '状态', dataIndex: 'status', width: 90, render: (v: string) => <StatusTag status={v} /> },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      fixed: 'right',
      render: (_, r) =>
        r.status === 'pending' ? (
          <Space size={4}>
            <Popconfirm title={`批准请求 ${r.requestId}？（演示）`} onConfirm={() => decide(r, 'approved')} okText="批准" cancelText="取消">
              <Button type="link" size="small">批准</Button>
            </Popconfirm>
            <Popconfirm title={`拒绝请求 ${r.requestId}？（演示）`} onConfirm={() => decide(r, 'rejected')} okText="拒绝" cancelText="取消">
              <Button type="link" size="small" danger>拒绝</Button>
            </Popconfirm>
          </Space>
        ) : (
          <span className="muted">已处理</span>
        ),
    },
  ]

  const permKeys = Object.keys(ROLE_MATRIX[0].perms)
  const matrixColumns: TableColumnsType<(typeof ROLE_MATRIX)[number]> = [
    {
      title: '角色',
      dataIndex: 'role',
      width: 160,
      fixed: 'left',
      render: (v: string, r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{v}</div>
          <div className="muted">{r.desc}</div>
        </div>
      ),
    },
    ...permKeys.map((key) => ({
      title: key,
      key,
      width: 110,
      align: 'center' as const,
      render: (_: unknown, r: (typeof ROLE_MATRIX)[number]) => {
        const level = r.perms[key]
        return <Tag color={level === 'allow' ? 'green' : level === 'scoped' ? 'blue' : 'default'}>{PERM_LABELS[level]}</Tag>
      },
    })),
  ]

  const rulesTab = (
    <>
      <div className="filter-bar">
        <Select placeholder="作用范围" allowClear style={{ width: 130 }} value={scopeFilter} onChange={setScopeFilter} options={RULE_SCOPES.map((s) => ({ label: s, value: s }))} />
        <Select placeholder="执行效果" allowClear style={{ width: 130 }} value={effectFilter} onChange={setEffectFilter} options={[{ label: '允许', value: 'allow' }, { label: '拒绝', value: 'deny' }, { label: '需人工审批', value: 'require-approval' }]} />
        <div className="filter-spacer" />
        <span className="muted">共 {filteredPolicies.length} 条演示策略规则</span>
      </div>
      <PanelCard title="Policy Engine 策略规则" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          columns={ruleColumns}
          dataSource={filteredPolicies}
          pagination={false}
          scroll={{ x: 1200 }}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的策略规则</div> }}
        />
      </PanelCard>
    </>
  )

  const matrixTab = (
    <PanelCard title="角色权限矩阵（演示定义）" hint={<DemoBadge />}>
      <Table
        rowKey="role"
        size="middle"
        pagination={false}
        columns={matrixColumns}
        dataSource={ROLE_MATRIX}
        scroll={{ x: 1100 }}
      />
      <div className="muted" style={{ marginTop: 10 }}>
        说明：权限矩阵为演示定义，未接入后端 RBAC；高风险操作必须由超级管理员审批，AI 引擎不具备任何角色权限。
      </div>
    </PanelCard>
  )

  const approvalsTab = (
    <PanelCard title="高风险审批队列" hint={<DemoBadge />}>
      <Table
        rowKey="id"
        size="middle"
        columns={approvalColumns}
        dataSource={approvals}
        pagination={false}
        scroll={{ x: 1350 }}
        locale={{ emptyText: <div className="empty-hint">暂无审批请求</div> }}
      />
    </PanelCard>
  )

  return (
    <div className="page-wrap">
      <PageHeader
        title="Policy & Permissions · 策略与权限"
        subtitle="Policy Engine 规则、角色权限矩阵与高风险审批队列（当前为演示数据）"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>新建策略规则</Button>}
      />
      <DemoBanner />
      <div className="demo-banner info">
        <SafetyCertificateOutlined />
        <div>所有高风险操作必须经过 Policy Engine 策略检查与人工审批；AI 引擎不得直接执行工具调用或绕过策略。</div>
      </div>

      <div className="stat-grid">
        <StatCard title="策略规则" value={policies.length} icon={<SafetyCertificateOutlined />} color="#2563eb" foot="演示策略规则" />
        <StatCard title="已启用规则" value={policies.filter((p) => p.enabled).length} icon={<SafetyCertificateOutlined />} color="#16a34a" foot="启用后参与策略检查" />
        <StatCard title="拒绝规则（deny）" value={policies.filter((p) => p.effect === 'deny').length} icon={<SafetyCertificateOutlined />} color="#dc2626" foot="最高优先级拦截" onClick={() => setEffectFilter('deny')} />
        <StatCard title="待审批请求" value={approvals.filter((a) => a.status === 'pending').length} icon={<SafetyCertificateOutlined />} color="#d97706" foot="需超级管理员人工处理" />
      </div>

      <Tabs
        defaultActiveKey="rules"
        items={[
          { key: 'rules', label: '策略规则', children: rulesTab },
          { key: 'matrix', label: '角色权限矩阵', children: matrixTab },
          { key: 'approvals', label: '高风险审批队列', children: approvalsTab },
        ]}
      />

      <Modal
        title="新建策略规则（演示）"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => void onSaveRule()}
        okText="创建规则（演示）"
        cancelText="取消"
        width={620}
        destroyOnClose
      >
        <div className="demo-banner" style={{ marginBottom: 14 }}>
          <DemoBadge /> 演示模式：规则仅保存在当前页面状态，不会写入 Policy Engine，也不影响任何实际授权判断。
        </div>
        <Form form={form} layout="vertical" requiredMark={false} initialValues={{ effect: 'require-approval', priority: 3 }}>
          <Form.Item label="规则名称" name="name" rules={[{ required: true, message: '请输入规则名称' }, { min: 4, message: '名称至少 4 个字符' }]}>
            <Input placeholder="例如：链接模拟任务需人工审批" />
          </Form.Item>
          <Space style={{ width: '100%' }} size={12} wrap>
            <Form.Item label="作用范围" name="scope" rules={[{ required: true, message: '请选择作用范围' }]}>
              <Select style={{ width: 170 }} options={RULE_SCOPES.map((s) => ({ label: s, value: s }))} />
            </Form.Item>
            <Form.Item label="执行效果" name="effect" rules={[{ required: true }]}>
              <Select style={{ width: 170 }} options={[{ label: '允许（allow）', value: 'allow' }, { label: '拒绝（deny）', value: 'deny' }, { label: '需人工审批（require-approval）', value: 'require-approval' }]} />
            </Form.Item>
            <Form.Item label="优先级（1 最高）" name="priority" rules={[{ required: true, message: '请输入优先级' }]}>
              <InputNumber min={1} max={9} style={{ width: 140 }} />
            </Form.Item>
          </Space>
          <Form.Item label="触发条件" name="condition" rules={[{ required: true, message: '请输入触发条件' }]}>
            <Input.TextArea rows={3} placeholder="例如：task.type = link_simulation 且 task.approvalStatus != approved" />
          </Form.Item>
          <Form.Item name="confirm" valuePropName="checked" rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error('请确认规则符合安全授权原则'))) }]}>
            <Checkbox>我确认该规则不会放宽现有授权限制或绕过人工审批</Checkbox>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer title={ruleDetail ? `策略规则 · ${ruleDetail.ruleId}` : '策略规则'} open={!!ruleDetail} onClose={() => setRuleDetail(null)} width={540} extra={<DemoBadge />}>
        {ruleDetail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <KvGrid
              items={[
                { label: '规则编号', value: ruleDetail.ruleId },
                { label: '规则名称', value: ruleDetail.name },
                { label: '作用范围', value: <Tag>{ruleDetail.scope}</Tag> },
                { label: '执行效果', value: <StatusTag status={ruleDetail.effect} /> },
                { label: '优先级', value: ruleDetail.priority },
                { label: '启用状态', value: ruleDetail.enabled ? <Tag color="green">已启用</Tag> : <Tag>已停用</Tag> },
                { label: '最近更新', value: ruleDetail.updatedAt },
              ]}
            />
            <div>
              <Typography.Text strong>触发条件</Typography.Text>
              <div className="mono" style={{ marginTop: 6, background: '#f8fafc', padding: 10, borderRadius: 6, fontSize: 12 }}>{ruleDetail.condition}</div>
            </div>
            <div>
              <Typography.Text strong>效果说明</Typography.Text>
              <div style={{ marginTop: 4, fontSize: 13 }}>
                {ruleDetail.effect === 'deny' && '满足条件时直接拒绝操作，需超级管理员调整策略后才可继续。'}
                {ruleDetail.effect === 'require-approval' && '满足条件时必须进入人工审批队列，由超级管理员批准后才能继续。'}
                {ruleDetail.effect === 'allow' && '满足条件时允许执行，但仍受更高优先级 deny 规则约束。'}
              </div>
            </div>
            <div className="demo-banner">
              <SafetyCertificateOutlined />
              <div>演示模式：规则不会在 Policy Engine 中生效，操作结果均为前端演示。</div>
            </div>
            <Space wrap>
              <Button type="primary" onClick={() => toggleRule(ruleDetail, !ruleDetail.enabled)}>
                {ruleDetail.enabled ? '停用规则（演示）' : '启用规则（演示）'}
              </Button>
              <Button onClick={() => notifyDemo(`模拟策略检查：${ruleDetail.ruleId}`)}>模拟策略检查（演示）</Button>
            </Space>
          </div>
        )}
      </Drawer>
    </div>
  )
}
