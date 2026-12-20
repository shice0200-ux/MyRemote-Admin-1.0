import { useMemo, useState } from 'react'
import { Button, Checkbox, Drawer, Form, Input, Modal, Select, Space, Table, Tag, Typography, type TableColumnsType } from 'antd'
import { CloudServerOutlined, PlusOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag from '../components/StatusTag'
import KvGrid from '../components/KvGrid'
import { useDemoAction } from '../hooks/useDemoAction'
import { demoEnvironments } from '../mock/projects'
import type { TestEnvironment } from '../types'

interface EnvFormValues {
  name: string
  type: TestEnvironment['type']
  isolation: TestEnvironment['isolation']
  network: string
  defenseVersion: string
  description: string
  confirm: boolean
}

const TYPE_LABELS: Record<string, string> = {
  'isolated-network': '隔离测试网络',
  container: '容器沙箱',
  vm: '测试虚拟机',
  'device-lab': '测试设备组',
}

export default function EnvironmentsPage() {
  const { notifyDemo } = useDemoAction()
  const [envs, setEnvs] = useState<TestEnvironment[]>(demoEnvironments)
  const [keyword, setKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>()
  const [statusFilter, setStatusFilter] = useState<string>()
  const [isolationFilter, setIsolationFilter] = useState<string>()
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<TestEnvironment | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form] = Form.useForm<EnvFormValues>()

  const filtered = useMemo(
    () =>
      envs.filter((e) => {
        const kw = keyword.trim().toLowerCase()
        const hitKw = !kw || e.name.toLowerCase().includes(kw) || e.network.toLowerCase().includes(kw)
        return hitKw && (!typeFilter || e.type === typeFilter) && (!statusFilter || e.status === statusFilter) && (!isolationFilter || e.isolation === isolationFilter)
      }),
    [envs, keyword, typeFilter, statusFilter, isolationFilter],
  )

  const setStatus = (env: TestEnvironment, status: TestEnvironment['status']) => {
    setEnvs((prev) => prev.map((e) => (e.id === env.id ? { ...e, status } : e)))
    setDetail((d) => (d && d.id === env.id ? { ...d, status } : d))
    notifyDemo(`${status === 'maintenance' ? '将环境切换为维护中' : '将环境恢复为在线'}：${env.name}`)
  }

  const onCreate = async () => {
    const values = await form.validateFields()
    const created: TestEnvironment = {
      demo: true,
      id: `local-${Date.now()}`,
      name: values.name,
      type: values.type,
      status: 'maintenance',
      isolation: values.isolation,
      network: values.network,
      defenseVersion: values.defenseVersion,
      devices: 0,
      linkedTasks: 0,
      lastCheckAt: '尚未巡检（演示）',
      description: values.description,
    }
    setEnvs((prev) => [created, ...prev])
    notifyDemo(`登记测试环境「${values.name}」，初始为维护中，待隔离检查通过后启用`)
    setModalOpen(false)
    form.resetFields()
  }

  const columns: TableColumnsType<TestEnvironment> = [
    { title: '环境名称', dataIndex: 'name', render: (v: string, r) => <a onClick={() => setDetail(r)}>{v}</a> },
    { title: '环境类型', dataIndex: 'type', width: 120, render: (v: string) => <Tag color="geekblue">{TYPE_LABELS[v] ?? v}</Tag> },
    { title: '测试网段', dataIndex: 'network', width: 130, render: (v: string) => <span className="mono">{v}</span> },
    { title: '隔离级别', dataIndex: 'isolation', width: 100, render: (v: string) => <StatusTag status={v} /> },
    { title: '防御版本', dataIndex: 'defenseVersion', width: 110 },
    { title: '设备数', dataIndex: 'devices', width: 80, align: 'center' as const },
    { title: '关联任务', dataIndex: 'linkedTasks', width: 90, align: 'center' as const },
    { title: '状态', dataIndex: 'status', width: 90, render: (v: string) => <StatusTag status={v} /> },
    { title: '最近巡检', dataIndex: 'lastCheckAt', width: 140 },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button type="link" size="small" onClick={() => setDetail(r)}>详情</Button>
          <Button type="link" size="small" onClick={() => notifyDemo(`对测试环境「${r.name}」发起隔离巡检`)}>巡检</Button>
          <Button type="link" size="small" onClick={() => setStatus(r, r.status === 'maintenance' ? 'online' : 'maintenance')}>
            {r.status === 'maintenance' ? '恢复在线' : '维护'}
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div className="page-wrap">
      <PageHeader
        title="Test Environments · 测试环境管理"
        subtitle="管理隔离测试网络、容器沙箱、测试虚拟机与测试设备组（当前为演示数据）"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>登记测试环境</Button>}
      />
      <DemoBanner />
      <div className="demo-banner danger">
        <SafetyCertificateOutlined />
        <div>测试环境必须与生产网络完全隔离；禁止接入真实生产网络段、真实用户设备或真实业务系统。</div>
      </div>

      <div className="stat-grid">
        <StatCard title="测试环境" value={envs.length} icon={<CloudServerOutlined />} color="#2563eb" foot="演示环境记录" />
        <StatCard title="在线环境" value={envs.filter((e) => e.status === 'online').length} icon={<CloudServerOutlined />} color="#16a34a" foot="可接收已批准任务" onClick={() => { setStatusFilter('online'); setPage(1) }} />
        <StatCard title="严格隔离环境" value={envs.filter((e) => e.isolation === 'strict').length} icon={<SafetyCertificateOutlined />} color="#7c3aed" foot="与生产网络完全隔离" onClick={() => { setIsolationFilter('strict'); setPage(1) }} />
        <StatCard title="维护中环境" value={envs.filter((e) => e.status === 'maintenance').length} icon={<CloudServerOutlined />} color="#d97706" foot="不接收新任务" onClick={() => { setStatusFilter('maintenance'); setPage(1) }} />
      </div>

      <div className="filter-bar">
        <Input.Search placeholder="搜索环境名称 / 网段" allowClear style={{ width: 240 }} value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1) }} />
        <Select placeholder="环境类型" allowClear style={{ width: 150 }} value={typeFilter} onChange={(v) => { setTypeFilter(v); setPage(1) }} options={Object.keys(TYPE_LABELS).map((k) => ({ label: TYPE_LABELS[k], value: k }))} />
        <Select placeholder="运行状态" allowClear style={{ width: 120 }} value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1) }} options={[{ label: '在线', value: 'online' }, { label: '离线', value: 'offline' }, { label: '维护中', value: 'maintenance' }]} />
        <Select placeholder="隔离级别" allowClear style={{ width: 130 }} value={isolationFilter} onChange={(v) => { setIsolationFilter(v); setPage(1) }} options={[{ label: '严格隔离', value: 'strict' }, { label: '标准隔离', value: 'standard' }]} />
        <div className="filter-spacer" />
        <span className="muted">共 {filtered.length} 个演示环境</span>
      </div>

      <PanelCard title="测试环境列表" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          columns={columns}
          dataSource={filtered}
          scroll={{ x: 1250 }}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的测试环境</div> }}
          pagination={{ current: page, pageSize: 6, onChange: setPage, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
        />
      </PanelCard>

      <Modal
        title="登记测试环境（演示）"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => void onCreate()}
        okText="登记环境（演示）"
        cancelText="取消"
        width={600}
        destroyOnClose
      >
        <div className="demo-banner" style={{ marginBottom: 14 }}>
          <DemoBadge /> 演示模式：登记记录仅保存在当前页面状态，不会创建任何真实网络、容器或设备。
        </div>
        <Form form={form} layout="vertical" requiredMark={false} initialValues={{ type: 'container', isolation: 'strict' }}>
          <Form.Item label="环境名称" name="name" rules={[{ required: true, message: '请输入环境名称' }, { min: 4, message: '名称至少 4 个字符' }]}>
            <Input placeholder="例如：隔离测试网络 B" />
          </Form.Item>
          <Space style={{ width: '100%' }} size={12} wrap>
            <Form.Item label="环境类型" name="type" rules={[{ required: true }]}>
              <Select style={{ width: 170 }} options={Object.keys(TYPE_LABELS).map((k) => ({ label: TYPE_LABELS[k], value: k }))} />
            </Form.Item>
            <Form.Item label="隔离级别" name="isolation" rules={[{ required: true }]}>
              <Select style={{ width: 150 }} options={[{ label: '严格隔离', value: 'strict' }, { label: '标准隔离', value: 'standard' }]} />
            </Form.Item>
            <Form.Item label="防御版本" name="defenseVersion">
              <Input style={{ width: 130 }} placeholder="例如：3.2.1" />
            </Form.Item>
          </Space>
          <Form.Item
            label="测试网段（RFC1918 私有网段）"
            name="network"
            rules={[
              { required: true, message: '请输入测试网段' },
              { pattern: /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)\d{1,3}\.\d{1,3}\/\d{1,2}$/, message: '仅允许 10.x / 172.16-31.x / 192.168.x 私有网段' },
            ]}
          >
            <Input placeholder="10.20.40.0/24" />
          </Form.Item>
          <Form.Item label="环境说明" name="description" rules={[{ required: true, message: '请输入环境说明' }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="confirm" valuePropName="checked" rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error('请确认环境与生产网络隔离'))) }]}>
            <Checkbox>我确认该测试环境与生产网络完全隔离，且仅用于授权测试任务</Checkbox>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer title={detail ? `测试环境 · ${detail.name}` : '测试环境'} open={!!detail} onClose={() => setDetail(null)} width={580} extra={<DemoBadge />}>
        {detail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <KvGrid
              items={[
                { label: '环境类型', value: <Tag color="geekblue">{TYPE_LABELS[detail.type] ?? detail.type}</Tag> },
                { label: '运行状态', value: <StatusTag status={detail.status} /> },
                { label: '隔离级别', value: <StatusTag status={detail.isolation} /> },
                { label: '测试网段', value: <span className="mono">{detail.network}</span> },
                { label: '防御版本', value: detail.defenseVersion },
                { label: '设备数量', value: `${detail.devices} 台` },
                { label: '关联任务数', value: `${detail.linkedTasks} 个` },
                { label: '最近巡检时间', value: detail.lastCheckAt },
              ]}
            />
            <div>
              <Typography.Text strong>环境说明</Typography.Text>
              <div style={{ marginTop: 4, fontSize: 13 }}>{detail.description}</div>
            </div>
            <div className="demo-banner">
              <CloudServerOutlined />
              <div>演示模式：巡检结果与设备状态为演示内容，未执行真实网络检查。</div>
            </div>
            <Space wrap>
              <Button type="primary" onClick={() => notifyDemo(`对测试环境「${detail.name}」发起隔离巡检`)}>隔离巡检（演示）</Button>
              <Button onClick={() => setStatus(detail, detail.status === 'maintenance' ? 'online' : 'maintenance')}>
                {detail.status === 'maintenance' ? '恢复在线（演示）' : '切换维护中（演示）'}
              </Button>
              <Button onClick={() => notifyDemo(`查看环境「${detail.name}」的关联任务`)}>关联任务（演示）</Button>
            </Space>
          </div>
        )}
      </Drawer>
    </div>
  )
}
