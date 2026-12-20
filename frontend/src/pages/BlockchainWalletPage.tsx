import { useMemo, useState } from 'react'
import { Button, Checkbox, Drawer, Form, Input, Modal, Select, Space, Table, Tabs, Tag, Typography, type TableColumnsType } from 'antd'
import { PlusOutlined, WalletOutlined, WarningOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag from '../components/StatusTag'
import KvGrid from '../components/KvGrid'
import { useDemoAction } from '../hooks/useDemoAction'
import { demoWalletAccounts, demoWalletCases, demoWalletChains, type WalletAccount } from '../mock/wallet'
import type { WalletTestCase } from '../types'

interface CaseFormValues {
  name: string
  chain: string
  account: string
  category: 'permit' | 'permit2' | 'tron' | 'clipboard' | 'message'
  detail: string
  confirm: boolean
}

const CATEGORY_LABELS: Record<string, string> = {
  permit: 'EIP-2612 Permit',
  permit2: 'Permit2',
  tron: 'TRON 多签权限',
  clipboard: '剪贴板完整性',
  message: '消息与文件完整性',
}

export default function BlockchainWalletPage() {
  const { notifyDemo } = useDemoAction()
  const [cases, setCases] = useState<WalletTestCase[]>(demoWalletCases)
  const [categoryFilter, setCategoryFilter] = useState<string>()
  const [statusFilter, setStatusFilter] = useState<string>()
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<WalletTestCase | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form] = Form.useForm<CaseFormValues>()

  const filteredCases = useMemo(
    () =>
      cases.filter(
        (c) => (!categoryFilter || c.category === categoryFilter) && (!statusFilter || c.status === statusFilter),
      ),
    [cases, categoryFilter, statusFilter],
  )

  const onToggleAccount = (acc: WalletAccount) => {
    notifyDemo(`${acc.status === 'active' ? '停用' : '启用'}${acc.label}（专用测试钱包）`)
  }

  const onCreateCase = async () => {
    const values = await form.validateFields()
    const nextNo = cases.length + 1
    const created: WalletTestCase = {
      demo: true,
      id: `local-${Date.now()}`,
      caseId: `WC-NEW-${String(nextNo).padStart(3, '0')}`,
      name: values.name,
      chain: values.chain,
      account: values.account,
      category: values.category,
      status: 'planned',
      updatedAt: '刚刚（演示）',
      detail: values.detail,
    }
    setCases((prev) => [created, ...prev])
    notifyDemo(`新建钱包测试用例 ${created.caseId}（仅前端演示，未在测试链执行）`)
    setModalOpen(false)
    form.resetFields()
  }

  const accountColumns: TableColumnsType<WalletAccount> = [
    { title: '钱包标签', dataIndex: 'label', width: 160 },
    { title: '测试地址（虚构）', dataIndex: 'address', width: 300, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
    { title: '所属测试链', dataIndex: 'chain', width: 180 },
    { title: '测试用途', dataIndex: 'purpose' },
    { title: '类型', dataIndex: 'isTest', width: 110, render: () => <Tag color="green">专用测试钱包</Tag> },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (v: string) => (v === 'active' ? <Tag color="green">使用中</Tag> : <Tag>已停用</Tag>),
    },
    {
      title: '操作',
      key: 'actions',
      width: 100,
      render: (_, r) => (
        <Button type="link" size="small" onClick={() => onToggleAccount(r)}>
          {r.status === 'active' ? '停用' : '启用'}
        </Button>
      ),
    },
  ]

  const caseColumns: TableColumnsType<WalletTestCase> = [
    { title: '用例编号', dataIndex: 'caseId', width: 150 },
    { title: '测试用例', dataIndex: 'name', render: (v: string, r) => <a onClick={() => setDetail(r)}>{v}</a> },
    { title: '测试链', dataIndex: 'chain', width: 180 },
    { title: '测试钱包', dataIndex: 'account', width: 130 },
    { title: '类别', dataIndex: 'category', width: 150, render: (v: string) => <Tag color="purple">{CATEGORY_LABELS[v] ?? v}</Tag> },
    { title: '状态', dataIndex: 'status', width: 100, render: (v: string) => <StatusTag status={v} /> },
    { title: '更新时间', dataIndex: 'updatedAt', width: 140 },
    {
      title: '操作',
      key: 'actions',
      width: 140,
      fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button type="link" size="small" onClick={() => setDetail(r)}>详情</Button>
          <Button type="link" size="small" onClick={() => notifyDemo(`执行钱包测试用例 ${r.caseId}`)}>执行</Button>
        </Space>
      ),
    },
  ]

  const accountsTab = (
    <PanelCard title="专用测试钱包" hint={<DemoBadge />}>
      <Table
        rowKey="id"
        size="middle"
        pagination={false}
        columns={accountColumns}
        dataSource={demoWalletAccounts}
        scroll={{ x: 1050 }}
        locale={{ emptyText: <div className="empty-hint">暂无测试钱包（演示数据）</div> }}
      />
    </PanelCard>
  )

  const chainsTab = (
    <PanelCard title="隔离测试链" hint={<DemoBadge />}>
      <div className="card-grid">
        {demoWalletChains.map((c) => (
          <div key={c.id} style={{ border: '1px solid #e5e9f0', borderRadius: 8, padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontWeight: 600 }}>{c.name}</span>
              <StatusTag status={c.status} />
            </div>
            <div className="muted" style={{ margin: '8px 0' }}>{c.type} · Chain ID：<span className="mono">{c.chainId}</span></div>
            <div style={{ fontSize: 13 }}>{c.note}</div>
            <div style={{ marginTop: 10 }}>
              <Button size="small" onClick={() => notifyDemo(`检查隔离测试链 ${c.name} 连通性`)}>连通性检查（演示）</Button>
            </div>
          </div>
        ))}
      </div>
      <div className="muted" style={{ marginTop: 12 }}>
        隔离测试链仅用于本地授权机制验证，使用虚构测试资产，不连接任何主网或真实资产。
      </div>
    </PanelCard>
  )

  const casesTab = (
    <>
      <div className="filter-bar">
        <Select placeholder="测试类别" allowClear style={{ width: 170 }} value={categoryFilter} onChange={(v) => { setCategoryFilter(v); setPage(1) }} options={Object.keys(CATEGORY_LABELS).map((k) => ({ label: CATEGORY_LABELS[k], value: k }))} />
        <Select placeholder="用例状态" allowClear style={{ width: 130 }} value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1) }} options={[{ label: '计划中', value: 'planned' }, { label: '执行中', value: 'running' }, { label: '通过', value: 'passed' }, { label: '失败', value: 'failed' }, { label: '受阻', value: 'blocked' }]} />
        <div className="filter-spacer" />
        <span className="muted">共 {filteredCases.length} 条演示用例</span>
      </div>
      <PanelCard title="钱包测试用例" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          columns={caseColumns}
          dataSource={filteredCases}
          scroll={{ x: 1150 }}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的测试用例</div> }}
          pagination={{ current: page, pageSize: 6, onChange: setPage, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
        />
      </PanelCard>
    </>
  )

  return (
    <div className="page-wrap">
      <PageHeader
        title="Blockchain & Wallet Security · 区块链与钱包安全"
        subtitle="基于隔离测试链与专用测试钱包的授权机制安全验证（当前为演示数据）"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>新建测试用例</Button>}
      />
      <DemoBanner />
      <div className="demo-banner danger">
        <WarningOutlined />
        <div>仅允许使用专用测试钱包、虚构测试资产与隔离测试链；严禁使用真实钱包资产、真实签名或连接主网环境。</div>
      </div>

      <div className="stat-grid">
        <StatCard title="专用测试钱包" value={demoWalletAccounts.length} icon={<WalletOutlined />} color="#7c3aed" foot="全部为虚构测试地址" />
        <StatCard title="隔离测试链" value={demoWalletChains.length} icon={<WalletOutlined />} color="#2563eb" foot="EVM / TRON 隔离测试链" />
        <StatCard title="钱包测试用例" value={cases.length} icon={<WalletOutlined />} color="#16a34a" foot={`${cases.filter((c) => c.status === 'passed').length} 个通过（演示）`} />
        <StatCard title="失败 / 受阻用例" value={cases.filter((c) => c.status === 'failed' || c.status === 'blocked').length} icon={<WarningOutlined />} color="#dc2626" foot="需人工排查与审批跟进" />
      </div>

      <Tabs
        defaultActiveKey="cases"
        items={[
          { key: 'cases', label: '钱包测试用例', children: casesTab },
          { key: 'accounts', label: '测试钱包账户', children: accountsTab },
          { key: 'chains', label: '隔离测试链', children: chainsTab },
        ]}
      />

      <Modal
        title="新建钱包测试用例（演示）"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => void onCreateCase()}
        okText="创建用例（演示）"
        cancelText="取消"
        width={640}
        destroyOnClose
      >
        <div className="demo-banner" style={{ marginBottom: 14 }}>
          <DemoBadge /> 演示模式：用例仅保存在当前页面状态，不会在测试链上执行任何交易或签名。
        </div>
        <Form form={form} layout="vertical" requiredMark={false} initialValues={{ chain: demoWalletChains[0].name, account: demoWalletAccounts[0].label, category: 'permit' }}>
          <Form.Item label="用例名称" name="name" rules={[{ required: true, message: '请输入用例名称' }, { min: 4, message: '名称至少 4 个字符' }]}>
            <Input placeholder="例如：Permit 签名 Deadline 边界校验" />
          </Form.Item>
          <Space style={{ width: '100%' }} size={12} wrap>
            <Form.Item label="隔离测试链" name="chain" rules={[{ required: true, message: '请选择测试链' }]}>
              <Select style={{ width: 220 }} options={demoWalletChains.map((c) => ({ label: c.name, value: c.name }))} />
            </Form.Item>
            <Form.Item label="专用测试钱包" name="account" rules={[{ required: true, message: '请选择测试钱包' }]}>
              <Select style={{ width: 200 }} options={demoWalletAccounts.filter((a) => a.status === 'active').map((a) => ({ label: a.label, value: a.label }))} />
            </Form.Item>
            <Form.Item label="测试类别" name="category" rules={[{ required: true }]}>
              <Select style={{ width: 170 }} options={Object.keys(CATEGORY_LABELS).map((k) => ({ label: CATEGORY_LABELS[k], value: k }))} />
            </Form.Item>
          </Space>
          <Form.Item label="验证内容" name="detail" rules={[{ required: true, message: '请输入验证内容' }]}>
            <Input.TextArea rows={3} placeholder="描述该用例要验证的授权字段、边界条件或完整性检查项（仅测试链）" />
          </Form.Item>
          <Form.Item name="confirm" valuePropName="checked" rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error('请确认仅使用专用测试钱包与隔离测试链'))) }]}>
            <Checkbox>我确认该用例仅使用专用测试钱包、虚构资产与隔离测试链</Checkbox>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer title={detail ? `钱包测试用例 · ${detail.caseId}` : '钱包测试用例'} open={!!detail} onClose={() => setDetail(null)} width={560} extra={<DemoBadge />}>
        {detail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <KvGrid
              items={[
                { label: '用例编号', value: detail.caseId },
                { label: '用例名称', value: detail.name },
                { label: '测试类别', value: <Tag color="purple">{CATEGORY_LABELS[detail.category] ?? detail.category}</Tag> },
                { label: '隔离测试链', value: detail.chain },
                { label: '专用测试钱包', value: detail.account },
                { label: '当前状态', value: <StatusTag status={detail.status} /> },
                { label: '更新时间', value: detail.updatedAt },
              ]}
            />
            <div>
              <Typography.Text strong>验证内容</Typography.Text>
              <div style={{ marginTop: 4, fontSize: 13 }}>{detail.detail}</div>
            </div>
            <div className="demo-banner">
              <WarningOutlined />
              <div>演示模式：执行结果、证据与链上状态均为演示内容，不会产生任何真实签名或交易。</div>
            </div>
            <Space wrap>
              <Button type="primary" onClick={() => notifyDemo(`执行钱包测试用例 ${detail.caseId}`)}>执行用例（演示）</Button>
              <Button onClick={() => notifyDemo(`查看 ${detail.caseId} 的关联证据快照`)}>关联证据（演示）</Button>
            </Space>
          </div>
        )}
      </Drawer>
    </div>
  )
}
