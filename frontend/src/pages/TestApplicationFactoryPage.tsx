import { useMemo, useState } from 'react'
import { Button, Checkbox, Drawer, Form, Input, Modal, Popconfirm, Select, Space, Table, Tag, Typography, type TableColumnsType } from 'antd'
import { AppstoreAddOutlined, BuildOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag from '../components/StatusTag'
import KvGrid from '../components/KvGrid'
import { useDemoAction } from '../hooks/useDemoAction'
import { demoAppTemplates, demoApps, type AppTemplate } from '../mock/apps'
import type { AppBuild } from '../types'

interface AppFormValues {
  name: string
  platform: 'Android' | 'iOS' | 'Windows'
  template: string
  version: string
  confirm: boolean
}

export default function TestApplicationFactoryPage() {
  const { notifyDemo } = useDemoAction()
  const [apps, setApps] = useState<AppBuild[]>(demoApps)
  const [keyword, setKeyword] = useState('')
  const [platformFilter, setPlatformFilter] = useState<string>()
  const [statusFilter, setStatusFilter] = useState<string>()
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [detail, setDetail] = useState<AppBuild | null>(null)
  const [form] = Form.useForm<AppFormValues>()

  const filtered = useMemo(
    () =>
      apps.filter((a) => {
        const kw = keyword.trim().toLowerCase()
        const hitKw = !kw || a.name.toLowerCase().includes(kw) || a.appId.toLowerCase().includes(kw) || a.template.toLowerCase().includes(kw)
        return hitKw && (!platformFilter || a.platform === platformFilter) && (!statusFilter || a.status === statusFilter)
      }),
    [apps, keyword, platformFilter, statusFilter],
  )

  const openCreate = (tpl?: AppTemplate) => {
    form.resetFields()
    if (tpl) {
      form.setFieldsValue({ platform: tpl.platform, template: tpl.name, version: tpl.version })
    }
    setModalOpen(true)
  }

  const onCreate = async () => {
    const values = await form.validateFields()
    const nextId = `APP-2026-${String(apps.length + 1).padStart(3, '0')}`
    const created: AppBuild = {
      demo: true,
      id: `local-${Date.now()}`,
      appId: nextId,
      name: values.name,
      platform: values.platform,
      version: values.version,
      template: values.template,
      status: 'draft',
      signed: false,
      updatedAt: '刚刚（演示）',
      logs: ['[演示] 草稿已创建（仅前端模拟，未执行真实构建）'],
    }
    setApps((prev) => [created, ...prev])
    notifyDemo(`新建测试应用 ${nextId}，等待构建`)
    setModalOpen(false)
  }

  const buildApp = (app: AppBuild) => {
    notifyDemo(`构建测试应用 ${app.appId}（${app.platform} ${app.version}）`)
  }

  const uninstallApp = (app: AppBuild) => {
    setApps((prev) => prev.map((a) => (a.id === app.id ? { ...a, status: 'uninstalled', updatedAt: '刚刚（演示）' } : a)))
    notifyDemo(`卸载测试应用 ${app.appId}`)
  }

  const columns: TableColumnsType<AppBuild> = [
    { title: '应用编号', dataIndex: 'appId', width: 120 },
    { title: '应用名称', dataIndex: 'name', render: (v: string, r) => <a onClick={() => setDetail(r)}>{v}</a> },
    { title: '平台', dataIndex: 'platform', width: 90, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '版本', dataIndex: 'version', width: 90 },
    { title: '测试模板', dataIndex: 'template', width: 210 },
    { title: '状态', dataIndex: 'status', width: 90, render: (v: string) => <StatusTag status={v} /> },
    { title: '签名', dataIndex: 'signed', width: 80, render: (v: boolean) => (v ? <Tag color="green">已签名</Tag> : <Tag>未签名</Tag>) },
    { title: '更新时间', dataIndex: 'updatedAt', width: 140 },
    {
      title: '操作',
      key: 'actions',
      width: 190,
      fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button type="link" size="small" onClick={() => setDetail(r)}>详情</Button>
          <Button type="link" size="small" icon={<BuildOutlined />} onClick={() => buildApp(r)}>构建</Button>
          <Popconfirm title={`从测试设备卸载 ${r.appId}？（演示）`} onConfirm={() => uninstallApp(r)} okText="卸载" cancelText="取消">
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>卸载</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div className="page-wrap">
      <PageHeader
        title="Test Application Factory · 测试应用工厂"
        subtitle="创建、管理和维护专门用于安全验证的测试程序（当前为演示数据与前端模拟交互）"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate()}>新建测试应用</Button>}
      />
      <DemoBanner />
      <div className="demo-banner info">
        <AppstoreAddOutlined />
        <div>所有测试程序必须带有可识别的测试身份标识，并严格限制在超级管理员批准的测试范围内；不生成任何面向真实用户的应用。</div>
      </div>

      <PanelCard title="测试应用模板" hint={<DemoBadge text="演示模板" />}>
        <div className="card-grid">
          {demoAppTemplates.map((tpl) => (
            <div key={tpl.id} style={{ border: '1px solid #e5e9f0', borderRadius: 8, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontWeight: 600 }}>{tpl.name}</span>
                <Tag color="blue">{tpl.platform}</Tag>
              </div>
              <div className="muted" style={{ margin: '8px 0' }}>{tpl.description}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="muted">模板版本 {tpl.version}</span>
                <Button size="small" icon={<PlusOutlined />} onClick={() => openCreate(tpl)}>使用模板</Button>
              </div>
            </div>
          ))}
        </div>
      </PanelCard>

      <div className="filter-bar">
        <Input.Search
          placeholder="搜索应用编号 / 名称 / 模板"
          allowClear
          style={{ width: 260 }}
          value={keyword}
          onChange={(e) => { setKeyword(e.target.value); setPage(1) }}
        />
        <Select
          placeholder="平台"
          allowClear
          style={{ width: 130 }}
          value={platformFilter}
          onChange={(v) => { setPlatformFilter(v); setPage(1) }}
          options={['Android', 'iOS', 'Windows'].map((p) => ({ label: p, value: p }))}
        />
        <Select
          placeholder="构建状态"
          allowClear
          style={{ width: 140 }}
          value={statusFilter}
          onChange={(v) => { setStatusFilter(v); setPage(1) }}
          options={[
            { label: '草稿', value: 'draft' },
            { label: '已构建', value: 'built' },
            { label: '运行中', value: 'running' },
            { label: '已卸载', value: 'uninstalled' },
          ]}
        />
        <div className="filter-spacer" />
        <span className="muted">共 {filtered.length} 个演示应用</span>
      </div>

      <PanelCard title="测试应用列表" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          columns={columns}
          dataSource={filtered}
          scroll={{ x: 1150 }}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的测试应用</div> }}
          pagination={{ current: page, pageSize: 6, onChange: setPage, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
        />
      </PanelCard>

      <Modal
        title="新建测试应用（演示）"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => void onCreate()}
        okText="创建草稿（演示）"
        cancelText="取消"
        destroyOnClose
      >
        <div className="demo-banner" style={{ marginBottom: 14 }}>
          <DemoBadge /> 演示模式：仅在前端创建草稿记录，不会执行真实构建或打包。
        </div>
        <Form form={form} layout="vertical" requiredMark={false} initialValues={{ platform: 'Android' }}>
          <Form.Item label="应用名称" name="name" rules={[{ required: true, message: '请输入应用名称' }, { min: 4, message: '名称至少 4 个字符' }]}>
            <Input placeholder="例如：Android 权限申请测试应用" />
          </Form.Item>
          <Form.Item label="目标平台" name="platform" rules={[{ required: true, message: '请选择平台' }]}>
            <Select options={['Android', 'iOS', 'Windows'].map((p) => ({ label: p, value: p }))} />
          </Form.Item>
          <Form.Item label="测试模板" name="template" rules={[{ required: true, message: '请选择测试模板' }]}>
            <Select options={demoAppTemplates.map((t) => ({ label: `${t.name}（v${t.version}）`, value: t.name }))} />
          </Form.Item>
          <Form.Item label="版本号" name="version" rules={[{ required: true, message: '请输入版本号' }, { pattern: /^\d+\.\d+\.\d+$/, message: '版本号格式：主版本.次版本.修订号（如 1.0.0）' }]}>
            <Input placeholder="1.0.0" />
          </Form.Item>
          <Form.Item
            name="confirm"
            valuePropName="checked"
            rules={[{ validator: (_, value) => (value ? Promise.resolve() : Promise.reject(new Error('必须确认测试身份标识与使用范围'))) }]}
          >
            <Checkbox>我确认该测试应用带有测试身份标识，仅用于批准的测试范围</Checkbox>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title={detail ? `测试应用详情 · ${detail.appId}` : '测试应用详情'}
        open={!!detail}
        onClose={() => setDetail(null)}
        width={600}
        extra={<DemoBadge />}
      >
        {detail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <KvGrid
              items={[
                { label: '应用编号', value: detail.appId },
                { label: '应用名称', value: detail.name },
                { label: '平台', value: <Tag color="blue">{detail.platform}</Tag> },
                { label: '版本', value: detail.version },
                { label: '测试模板', value: detail.template },
                { label: '状态', value: <StatusTag status={detail.status} /> },
                { label: '签名状态', value: detail.signed ? '已签名（演示）' : '未签名' },
                { label: '最近更新', value: detail.updatedAt },
              ]}
            />
            <div>
              <Typography.Text strong>构建 / 运行日志（演示）</Typography.Text>
              <pre
                className="mono"
                style={{ marginTop: 8, background: '#0b1324', color: '#cbd5e1', padding: 12, borderRadius: 8, maxHeight: 200, overflow: 'auto' }}
              >
                {detail.logs.join('\n')}
              </pre>
            </div>
            <div className="demo-banner">
              <BuildOutlined />
              <div>演示模式：构建、打包、运行状态与日志均为前端演示内容，不代表真实构建结果。</div>
            </div>
            <Space wrap>
              <Button type="primary" icon={<BuildOutlined />} onClick={() => buildApp(detail)}>构建 / 打包（演示）</Button>
              <Button onClick={() => notifyDemo(`查看 ${detail.appId} 的运行状态日志`)}>刷新运行日志（演示）</Button>
              <Popconfirm title={`从测试设备卸载 ${detail.appId}？（演示）`} onConfirm={() => { uninstallApp(detail); setDetail(null) }} okText="卸载" cancelText="取消">
                <Button danger icon={<DeleteOutlined />}>卸载测试应用</Button>
              </Popconfirm>
            </Space>
          </div>
        )}
      </Drawer>
    </div>
  )
}
