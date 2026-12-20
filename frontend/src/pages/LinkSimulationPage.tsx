import { useMemo, useState } from 'react'
import { Button, Checkbox, Drawer, Form, Input, Modal, Select, Space, Table, Tabs, Tag, type TableColumnsType } from 'antd'
import { LinkOutlined, PlusOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag from '../components/StatusTag'
import KvGrid from '../components/KvGrid'
import { useDemoAction } from '../hooks/useDemoAction'
import { demoDomains, demoLinks, type LinkItem } from '../mock/links'
import { demoAccessLogs, demoTestPages } from '../mock/linkPages'

interface LinkFormValues {
  url: string
  domain: string
  purpose: string
  confirm: boolean
}

const httpsTag = (v: string) =>
  v === 'valid' ? <Tag color="green">HTTPS 有效</Tag> : v === 'invalid' ? <Tag color="red">HTTPS 无效</Tag> : <Tag>未知</Tag>

const redirectTag = (v: string) => (v === 'checked' ? <Tag color="green">已检查</Tag> : <Tag color="gold">待检查</Tag>)

const cspLabel: Record<string, string> = { configured: '已配置', missing: '缺失', unknown: '未知' }
const redirectPolicyLabel: Record<string, string> = { strict: '严格', loose: '宽松', unknown: '未知' }
const accessResultTag = (v: string) =>
  v === 'allowed' ? <Tag color="green">允许访问</Tag> : v === 'redirected' ? <Tag color="blue">发生重定向</Tag> : v === 'blocked' ? <Tag color="red">已拦截</Tag> : <Tag>结果未知</Tag>

export default function LinkSimulationPage() {
  const { notifyDemo } = useDemoAction()
  const [links, setLinks] = useState<LinkItem[]>(demoLinks)
  const [keyword, setKeyword] = useState('')
  const [approvalFilter, setApprovalFilter] = useState<string>()
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [detail, setDetail] = useState<LinkItem | null>(null)
  const [logResult, setLogResult] = useState<string>()
  const [form] = Form.useForm<LinkFormValues>()

  const filteredLinks = useMemo(
    () =>
      links.filter((l) => {
        const kw = keyword.trim().toLowerCase()
        const hitKw = !kw || l.url.toLowerCase().includes(kw) || l.linkId.toLowerCase().includes(kw) || l.purpose.toLowerCase().includes(kw)
        return hitKw && (!approvalFilter || l.approval === approvalFilter)
      }),
    [links, keyword, approvalFilter],
  )

  const filteredLogs = useMemo(
    () => demoAccessLogs.filter((l) => !logResult || l.result === logResult),
    [logResult],
  )

  const onCreate = async () => {
    const values = await form.validateFields()
    const nextId = `LINK-${String(links.length + 1).padStart(3, '0')}`
    const created: LinkItem = {
      demo: true,
      id: `local-${Date.now()}`,
      linkId: nextId,
      url: values.url,
      domain: values.domain,
      purpose: values.purpose,
      approval: 'pending',
      https: 'unknown',
      redirect: 'pending',
      status: 'draft',
      updatedAt: '刚刚（演示）',
    }
    setLinks((prev) => [created, ...prev])
    notifyDemo(`新建测试链接 ${nextId}，需超级管理员批准后才可用于测试`)
    setModalOpen(false)
    form.resetFields()
  }

  const linkColumns: TableColumnsType<LinkItem> = [
    { title: '链接编号', dataIndex: 'linkId', width: 100 },
    { title: '测试链接', dataIndex: 'url', ellipsis: true, render: (v: string, r) => <a onClick={() => setDetail(r)}>{v}</a> },
    { title: '测试域名', dataIndex: 'domain', width: 170 },
    { title: '测试用途', dataIndex: 'purpose', width: 180 },
    { title: '超级管理员审批', dataIndex: 'approval', width: 120, render: (v: string) => <StatusTag status={v} /> },
    { title: 'HTTPS 配置', dataIndex: 'https', width: 110, render: httpsTag },
    { title: '重定向检查', dataIndex: 'redirect', width: 100, render: redirectTag },
    { title: '状态', dataIndex: 'status', width: 90, render: (v: string) => <StatusTag status={v} /> },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button type="link" size="small" onClick={() => setDetail(r)}>详情</Button>
          <Button type="link" size="small" onClick={() => notifyDemo(`为 ${r.linkId} 提交超级管理员审批`)}>申请审批</Button>
        </Space>
      ),
    },
  ]

  const linksTab = (
    <>
      <div className="filter-bar">
        <Input.Search
          placeholder="搜索链接编号 / URL / 用途"
          allowClear
          style={{ width: 260 }}
          value={keyword}
          onChange={(e) => { setKeyword(e.target.value); setPage(1) }}
        />
        <Select
          placeholder="审批状态"
          allowClear
          style={{ width: 150 }}
          value={approvalFilter}
          onChange={(v) => { setApprovalFilter(v); setPage(1) }}
          options={[
            { label: '已批准', value: 'approved' },
            { label: '待审批', value: 'pending' },
            { label: '已拒绝', value: 'rejected' },
          ]}
        />
        <div className="filter-spacer" />
        <span className="muted">共 {filteredLinks.length} 个演示链接</span>
      </div>
      <PanelCard title="授权测试链接列表" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          columns={linkColumns}
          dataSource={filteredLinks}
          scroll={{ x: 1250 }}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的测试链接</div> }}
          pagination={{ current: page, pageSize: 6, onChange: setPage, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
        />
      </PanelCard>
    </>
  )

  const domainsTab = (
    <PanelCard title="测试域名管理" hint={<DemoBadge />}>
      <Table
        rowKey="id"
        size="middle"
        pagination={false}
        dataSource={demoDomains}
        scroll={{ x: 900 }}
        columns={[
          { title: '测试域名', dataIndex: 'domain', render: (v: string) => <span className="mono">{v}</span> },
          { title: '负责人', dataIndex: 'owner', width: 130 },
          { title: '用途', dataIndex: 'purpose' },
          { title: 'TLS 状态', dataIndex: 'tls', width: 110, render: (v: string) => (v === 'valid' ? <Tag color="green">有效</Tag> : v === 'expiring' ? <Tag color="gold">即将到期</Tag> : <Tag>未知</Tag>) },
          { title: '解析方式', dataIndex: 'resolution', width: 110, render: (v: string) => (v === 'internal' ? <Tag color="blue">内部解析</Tag> : <Tag color="red">未解析</Tag>) },
          { title: '状态', dataIndex: 'status', width: 90, render: (v: string) => <StatusTag status={v} /> },
          {
            title: '操作',
            key: 'actions',
            width: 110,
            render: (_, r) => (
              <Button type="link" size="small" onClick={() => notifyDemo(`检查测试域名 ${r.domain} 的解析与 TLS 配置`)}>
                检查配置
              </Button>
            ),
          },
        ]}
      />
    </PanelCard>
  )

  const pagesTab = (
    <PanelCard title="授权测试页面管理" hint={<DemoBadge />}>
      <div className="muted" style={{ marginBottom: 10 }}>
        所有测试页面只能由超级管理员明确同意并标记测试用途后才允许执行；凭据收集或隐蔽信息窃取类测试功能绝对不允许诱导真实客户访问。
      </div>
      <Table
        rowKey="id"
        size="middle"
        pagination={false}
        dataSource={demoTestPages}
        scroll={{ x: 1050 }}
        columns={[
          { title: '页面编号', dataIndex: 'pageId', width: 100 },
          { title: '页面名称', dataIndex: 'name', width: 150 },
          { title: 'URL', dataIndex: 'url', ellipsis: true },
          { title: 'HTTPS', dataIndex: 'https', width: 80, render: (v: boolean) => (v ? <Tag color="green">已启用</Tag> : <Tag color="red">未启用</Tag>) },
          { title: 'CSP 配置', dataIndex: 'csp', width: 100, render: (v: string) => <Tag>{cspLabel[v]}</Tag> },
          { title: '重定向策略', dataIndex: 'redirectPolicy', width: 100, render: (v: string) => <Tag>{redirectPolicyLabel[v]}</Tag> },
          { title: '超级管理员审批', dataIndex: 'approval', width: 120, render: (v: string) => <StatusTag status={v} /> },
          { title: '用途', dataIndex: 'purpose', width: 200 },
          {
            title: '操作',
            key: 'actions',
            width: 130,
            render: (_, r) => (
              <Button type="link" size="small" onClick={() => notifyDemo(`为测试页面 ${r.pageId} 提交超级管理员批准`)}>
                申请批准
              </Button>
            ),
          },
        ]}
      />
    </PanelCard>
  )

  const logsTab = (
    <>
      <div className="filter-bar">
        <Select
          placeholder="访问结果"
          allowClear
          style={{ width: 160 }}
          value={logResult}
          onChange={setLogResult}
          options={[
            { label: '允许访问', value: 'allowed' },
            { label: '发生重定向', value: 'redirected' },
            { label: '已拦截', value: 'blocked' },
            { label: '结果未知', value: 'unknown' },
          ]}
        />
        <div className="filter-spacer" />
        <span className="muted">共 {filteredLogs.length} 条演示访问记录</span>
      </div>
      <PanelCard title="链接访问记录" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          pagination={{ pageSize: 6, showSizeChanger: false }}
          dataSource={filteredLogs}
          scroll={{ x: 850 }}
          columns={[
            { title: '时间', dataIndex: 'time', width: 155 },
            { title: '链接编号', dataIndex: 'linkId', width: 100 },
            { title: '访问来源', dataIndex: 'source', width: 190 },
            { title: '访问结果', dataIndex: 'result', width: 110, render: accessResultTag },
            { title: '防御响应', dataIndex: 'defenseResponse' },
          ]}
        />
      </PanelCard>
    </>
  )

  return (
    <div className="page-wrap">
      <PageHeader
        title="Link Simulation · 链接安全模拟"
        subtitle="创建和管理授权测试链接，验证链接本身及访问过程中的安全防护能力（演示数据）"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>新建测试链接</Button>}
      />
      <DemoBanner />
      <div className="demo-banner danger">
        <SafetyCertificateOutlined />
        <div>所有测试页面只能由超级管理员明确同意并标记测试用途；凭据收集或隐蔽信息窃取类测试功能绝对不允许诱导真实客户访问。</div>
      </div>

      <Tabs
        defaultActiveKey="links"
        items={[
          { key: 'links', label: '测试链接', children: linksTab },
          { key: 'domains', label: '测试域名', children: domainsTab },
          { key: 'pages', label: '测试页面', children: pagesTab },
          { key: 'logs', label: '访问记录', children: logsTab },
        ]}
      />

      <Modal
        title="新建测试链接（演示）"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => void onCreate()}
        okText="创建并申请审批（演示）"
        cancelText="取消"
        destroyOnClose
      >
        <div className="demo-banner" style={{ marginBottom: 14 }}>
          <DemoBadge /> 演示模式：链接仅保存在当前页面状态，不会提交后端，也不会执行任何访问。
        </div>
        <Form form={form} layout="vertical" requiredMark={false}>
          <Form.Item
            label="测试链接 URL"
            name="url"
            rules={[
              { required: true, message: '请输入测试链接 URL' },
              { pattern: /^https?:\/\/[^\s]+$/i, message: '请输入 http(s):// 开头的合法 URL' },
            ]}
          >
            <Input prefix={<LinkOutlined />} placeholder="https://link-test.internal/example" />
          </Form.Item>
          <Form.Item label="测试域名" name="domain" rules={[{ required: true, message: '请选择已登记的测试域名' }]}>
            <Select placeholder="请选择测试域名" options={demoDomains.map((d) => ({ label: d.domain, value: d.domain }))} />
          </Form.Item>
          <Form.Item label="测试用途" name="purpose" rules={[{ required: true, message: '请说明测试用途' }, { min: 4, message: '请填写更明确的测试用途' }]}>
            <Input.TextArea rows={2} placeholder="仅用于授权测试环境内的安全验证" />
          </Form.Item>
          <Form.Item
            name="confirm"
            valuePropName="checked"
            rules={[{ validator: (_, value) => (value ? Promise.resolve() : Promise.reject(new Error('必须确认测试用途与授权要求'))) }]}
          >
            <Checkbox>我确认该链接仅用于授权测试环境，不诱导真实客户访问，并同意提交超级管理员审批</Checkbox>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title={detail ? `测试链接详情 · ${detail.linkId}` : '测试链接详情'}
        open={!!detail}
        onClose={() => setDetail(null)}
        width={560}
        extra={<DemoBadge />}
      >
        {detail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <KvGrid
              items={[
                { label: '链接编号', value: detail.linkId },
                { label: '测试链接', value: <span className="mono">{detail.url}</span> },
                { label: '测试域名', value: detail.domain },
                { label: '测试用途', value: detail.purpose },
                { label: '超级管理员审批', value: <StatusTag status={detail.approval} /> },
                { label: '状态', value: <StatusTag status={detail.status} /> },
                { label: 'HTTPS 配置', value: httpsTag(detail.https) },
                { label: '重定向检查', value: redirectTag(detail.redirect) },
                { label: '最近更新', value: detail.updatedAt },
              ]}
            />
            <div className="demo-banner info">
              <SafetyCertificateOutlined />
              <div>演示模式：该链接的 HTTPS 配置、重定向与访问记录均为演示数据，未执行任何真实访问。</div>
            </div>
            <Space>
              <Button type="primary" onClick={() => notifyDemo(`为 ${detail.linkId} 提交超级管理员审批`)}>提交超级管理员审批（演示）</Button>
              <Button onClick={() => notifyDemo(`执行 ${detail.linkId} 的 HTTPS 与重定向检查`)}>执行检查（演示）</Button>
            </Space>
          </div>
        )}
      </Drawer>
    </div>
  )
}
