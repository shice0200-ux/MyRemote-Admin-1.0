import { useMemo, useState } from 'react'
import { Alert, Button, Drawer, Input, Select, Space, Table, Tag, type TableColumnsType } from 'antd'
import { ApiOutlined, ReloadOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag from '../components/StatusTag'
import KvGrid from '../components/KvGrid'
import { useDemoAction } from '../hooks/useDemoAction'
import { useBackend } from '../contexts/BackendContext'
import {
  defenseCapabilityKeys,
  demoDefenseProducts,
  demoDefenseResponses,
  demoVersionCompare,
  type DefenseResponse,
} from '../mock/defense'

const RESPONSE_TYPES = ['检测事件', '拦截事件', '风险告警', '设备异常', '权限异常', '安全日志', '版本变化', '策略变化']

export default function DefenseIntelligencePage() {
  const { notifyDemo } = useDemoAction()
  const { state: backend } = useBackend()
  const [keyword, setKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>()
  const [productFilter, setProductFilter] = useState<string>()
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<DefenseResponse | null>(null)
  const [compareA, setCompareA] = useState('3.2.1')
  const [compareB, setCompareB] = useState('3.3.0-rc1')

  const filtered = useMemo(
    () =>
      demoDefenseResponses.filter((r) => {
        const kw = keyword.trim().toLowerCase()
        const hitKw = !kw || r.summary.toLowerCase().includes(kw) || r.device.toLowerCase().includes(kw) || r.taskId.toLowerCase().includes(kw)
        return hitKw && (!typeFilter || r.type === typeFilter) && (!productFilter || r.version === productFilter)
      }),
    [keyword, typeFilter, productFilter],
  )

  const responseColumns: TableColumnsType<DefenseResponse> = [
    { title: '时间', dataIndex: 'time', width: 155 },
    { title: '响应类型', dataIndex: 'type', width: 110, render: (v: string) => <Tag>{v}</Tag> },
    { title: '防御产品 / 版本', key: 'product', width: 190, render: (_, r) => `${r.product} ${r.version}` },
    { title: '设备', dataIndex: 'device', width: 130 },
    { title: '关联任务', dataIndex: 'taskId', width: 150 },
    { title: '状态', dataIndex: 'status', width: 100, render: (v: string) => <StatusTag status={v} /> },
    { title: '摘要', dataIndex: 'summary', ellipsis: true },
    { title: '操作', key: 'action', width: 80, render: (_, r) => <Button type="link" size="small" onClick={() => setDetail(r)}>详情</Button> },
  ]

  const matrixColumns = [
    { title: '防御产品 / 版本', key: 'name', fixed: 'left' as const, width: 230, render: (_: unknown, p: (typeof demoDefenseProducts)[number]) => `${p.name} ${p.version}` },
    { title: '状态', key: 'status', width: 90, render: (_: unknown, p: (typeof demoDefenseProducts)[number]) => <StatusTag status={p.status} /> },
    ...defenseCapabilityKeys.map((cap) => ({
      title: cap.label,
      key: cap.key,
      width: 100,
      render: (_: unknown, p: (typeof demoDefenseProducts)[number]) => <StatusTag status={p.capabilities[cap.key]} />,
    })),
  ]

  return (
    <div className="page-wrap">
      <PageHeader
        title="Defense Intelligence · 防御情报中心"
        subtitle="通过经过认证的只读 API 获取 UDA-Manager 允许共享的防御信息（当前未配置只读连接，展示演示数据）"
        extra={<Button icon={<ReloadOutlined />} onClick={() => notifyDemo('通过只读 API 同步防御情报')}>同步防御情报（演示）</Button>}
      />
      <DemoBanner />
      <Alert
        type="info"
        showIcon
        icon={<ApiOutlined />}
        message="UDA-Manager 保持独立"
        description="AI Red Team 与 UDA-Manager 拥有独立数据库、权限体系、管理后台与审计记录；不得直接控制或修改防御方数据库，仅允许通过经过认证的只读 API 获取授权共享信息。"
      />

      <div className="card-grid">
        {demoDefenseProducts.map((product) => (
          <PanelCard key={product.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{product.name}</div>
                <div className="muted" style={{ marginTop: 4 }}>版本 {product.version} · 最近更新 {product.updatedAt}</div>
              </div>
              <StatusTag status={product.status} />
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
              <Tag color="blue">已部署设备 {product.devices}（演示）</Tag>
              <Tag color="purple">能力项 {Object.keys(product.capabilities).length}</Tag>
              <Tag color="default">只读数据源</Tag>
            </div>
          </PanelCard>
        ))}
      </div>

      <PanelCard title="防御能力分析矩阵" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          className="matrix-table"
          columns={matrixColumns}
          dataSource={demoDefenseProducts}
          pagination={false}
          scroll={{ x: 1150 }}
        />
      </PanelCard>

      <div className="two-col">
        <PanelCard title="防御响应记录" hint={<DemoBadge />}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <Input.Search
              placeholder="搜索设备 / 任务 / 摘要"
              allowClear
              style={{ width: 220 }}
              value={keyword}
              onChange={(e) => { setKeyword(e.target.value); setPage(1) }}
            />
            <Select placeholder="响应类型" allowClear style={{ width: 140 }} value={typeFilter} onChange={(v) => { setTypeFilter(v); setPage(1) }} options={RESPONSE_TYPES.map((t) => ({ label: t, value: t }))} />
            <Select placeholder="防御版本" allowClear style={{ width: 130 }} value={productFilter} onChange={(v) => { setProductFilter(v); setPage(1) }} options={['3.2.1', '3.2.0', '3.3.0-rc1'].map((v) => ({ label: v, value: v }))} />
          </div>
          <Table
            rowKey="id"
            size="middle"
            columns={responseColumns}
            dataSource={filtered}
            scroll={{ x: 1050 }}
            locale={{ emptyText: <div className="empty-hint">没有符合条件的防御响应记录</div> }}
            pagination={{ current: page, pageSize: 6, onChange: setPage, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
          />
        </PanelCard>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <PanelCard title="防御效果对比" hint={<DemoBadge text="演示对比" />}>
            <Space style={{ marginBottom: 12 }} wrap>
              <Select value={compareA} style={{ width: 130 }} onChange={setCompareA} options={['3.2.1', '3.2.0'].map((v) => ({ label: v, value: v }))} />
              <span className="muted">对比</span>
              <Select value={compareB} style={{ width: 130 }} onChange={setCompareB} options={['3.3.0-rc1', '3.2.1'].map((v) => ({ label: v, value: v }))} />
            </Space>
            <Table
              rowKey="metric"
              size="small"
              pagination={false}
              dataSource={demoVersionCompare}
              columns={[
                { title: '指标', dataIndex: 'metric' },
                { title: compareA, dataIndex: 'v321', width: 90, align: 'center' as const },
                { title: compareB, dataIndex: 'v330', width: 90, align: 'center' as const },
              ]}
            />
            <div className="muted" style={{ marginTop: 8 }}>
              说明：仅对比已确认结果；检测与拦截分开统计，未完成验证项单独列出（演示数据）。
            </div>
          </PanelCard>

          <PanelCard title="只读 API 连接状态">
            <KvGrid
              items={[
                { label: '连接状态', value: backend.connected ? <Tag color="success">已连接本平台后端</Tag> : <Tag color="warning">未配置只读 API</Tag> },
                { label: 'UDA-Manager 地址', value: <span className="mono">未配置（独立项目地址需负责人提供）</span> },
                { label: '认证方式', value: '仅允许经过认证的只读 API（待接入）' },
                { label: '数据权限', value: '仅获取允许共享的防御信息，不写入、不控制' },
              ]}
            />
            <Button block style={{ marginTop: 12 }} icon={<SafetyCertificateOutlined />} onClick={() => notifyDemo('测试 UDA-Manager 只读 API 连接')}>
              测试只读连接（演示）
            </Button>
          </PanelCard>
        </div>
      </div>

      <Drawer title={detail ? `防御响应详情 · ${detail.id}` : '防御响应详情'} open={!!detail} onClose={() => setDetail(null)} width={520} extra={<DemoBadge />}>
        {detail && (
          <KvGrid
            items={[
              { label: '时间', value: detail.time },
              { label: '响应类型', value: <Tag>{detail.type}</Tag> },
              { label: '防御产品', value: `${detail.product} ${detail.version}` },
              { label: '设备', value: detail.device },
              { label: '关联任务', value: detail.taskId },
              { label: '状态', value: <StatusTag status={detail.status} /> },
              { label: '摘要', value: detail.summary },
              { label: '数据性质', value: <DemoBadge text="演示数据，非真实防御检测结果" /> },
            ]}
          />
        )}
      </Drawer>
    </div>
  )
}
