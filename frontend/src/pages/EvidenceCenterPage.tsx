import { useMemo, useState } from 'react'
import { Button, Drawer, Input, Select, Space, Table, Tabs, Tag, type TableColumnsType } from 'antd'
import { CheckCircleOutlined, FolderOpenOutlined, SafetyCertificateOutlined, WarningOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag from '../components/StatusTag'
import KvGrid from '../components/KvGrid'
import { useDemoAction } from '../hooks/useDemoAction'
import { demoEvidence } from '../mock/evidence'
import type { EvidenceItem } from '../types'

const EVIDENCE_TYPES = ['执行日志', '防御响应', '应用运行日志', '截图', '网络测试记录', '文件证据', '剪贴板事件', '消息完整性记录', '钱包状态快照', '漏洞验证结果', '测试计划']

export default function EvidenceCenterPage() {
  const { notifyDemo } = useDemoAction()
  const [keyword, setKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>()
  const [integrityFilter, setIntegrityFilter] = useState<string>()
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<EvidenceItem | null>(null)

  const filtered = useMemo(
    () =>
      demoEvidence.filter((e) => {
        const kw = keyword.trim().toLowerCase()
        const hitKw = !kw || e.evidenceId.toLowerCase().includes(kw) || e.taskId.toLowerCase().includes(kw) || e.summary.toLowerCase().includes(kw)
        return hitKw && (!typeFilter || e.type === typeFilter) && (!integrityFilter || e.integrity === integrityFilter)
      }),
    [keyword, typeFilter, integrityFilter],
  )

  const columns: TableColumnsType<EvidenceItem> = [
    { title: '证据编号', dataIndex: 'evidenceId', width: 130 },
    { title: '证据类型', dataIndex: 'type', width: 130, render: (v: string) => <Tag>{v}</Tag> },
    { title: '所属任务', dataIndex: 'taskId', width: 140 },
    { title: '所属项目', dataIndex: 'projectCode', width: 120 },
    { title: '来源', dataIndex: 'source', width: 150 },
    { title: '产生时间', dataIndex: 'capturedAt', width: 150 },
    { title: '大小', dataIndex: 'size', width: 80 },
    { title: 'SHA-256（前 16 位）', dataIndex: 'sha256', width: 170, render: (v: string) => <span className="mono">{v.slice(0, 16)}…</span> },
    { title: '完整性', dataIndex: 'integrity', width: 100, render: (v: string) => <StatusTag status={v} /> },
    {
      title: '操作',
      key: 'actions',
      width: 140,
      fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button type="link" size="small" onClick={() => setDetail(r)}>详情</Button>
          <Button type="link" size="small" onClick={() => notifyDemo(`校验证据 ${r.evidenceId} 的 SHA-256 完整性`)}>校验</Button>
        </Space>
      ),
    },
  ]

  const networkEvidence = demoEvidence.filter((e) => e.type === '网络测试记录')
  const integrityRecords = demoEvidence.slice(0, 8).map((e) => ({
    id: `chk-${e.id}`,
    evidenceId: e.evidenceId,
    checkedAt: e.storedAt,
    originalHash: e.originalSha256,
    currentHash: e.sha256,
    result: e.integrity,
  }))

  const evidenceTab = (
    <>
      <div className="filter-bar">
        <Input.Search placeholder="搜索证据编号 / 任务 / 摘要" allowClear style={{ width: 260 }} value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1) }} />
        <Select placeholder="证据类型" allowClear style={{ width: 160 }} value={typeFilter} onChange={(v) => { setTypeFilter(v); setPage(1) }} options={EVIDENCE_TYPES.map((t) => ({ label: t, value: t }))} />
        <Select placeholder="完整性状态" allowClear style={{ width: 150 }} value={integrityFilter} onChange={(v) => { setIntegrityFilter(v); setPage(1) }} options={[{ label: '校验通过', value: 'verified' }, { label: '待校验', value: 'pending' }, { label: '哈希不一致', value: 'mismatch' }]} />
        <div className="filter-spacer" />
        <span className="muted">共 {filtered.length} 条演示证据</span>
      </div>
      <PanelCard title="原始证据列表" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          columns={columns}
          dataSource={filtered}
          scroll={{ x: 1400 }}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的证据记录</div> }}
          pagination={{ current: page, pageSize: 6, onChange: setPage, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
        />
      </PanelCard>
    </>
  )

  const networkTab = (
    <PanelCard title="网络测试证据" hint={<DemoBadge />}>
      <Table
        rowKey="id"
        size="middle"
        pagination={false}
        dataSource={networkEvidence}
        locale={{ emptyText: <div className="empty-hint">暂无网络测试证据（演示数据）</div> }}
        columns={[
          { title: '证据编号', dataIndex: 'evidenceId', width: 130 },
          { title: '关联任务', dataIndex: 'taskId', width: 140 },
          { title: '来源', dataIndex: 'source', width: 150 },
          { title: '产生时间', dataIndex: 'capturedAt', width: 150 },
          { title: '数据摘要', dataIndex: 'summary' },
          { title: '完整性', dataIndex: 'integrity', width: 100, render: (v: string) => <StatusTag status={v} /> },
        ]}
      />
      <div className="muted" style={{ marginTop: 10 }}>
        说明：网络证据原始字段（request_method / request_url / response_status_code / hash_match 等）待后端网络证据 API 接入后展示。
      </div>
    </PanelCard>
  )

  const integrityTab = (
    <PanelCard title="完整性校验记录" hint={<DemoBadge />}>
      <Table
        rowKey="id"
        size="middle"
        pagination={{ pageSize: 6, showSizeChanger: false }}
        dataSource={integrityRecords}
        columns={[
          { title: '证据编号', dataIndex: 'evidenceId', width: 130 },
          { title: '校验时间', dataIndex: 'checkedAt', width: 150 },
          { title: '采集时原始哈希', dataIndex: 'originalHash', ellipsis: true, render: (v: string) => <span className="mono">{v.slice(0, 24)}…</span> },
          { title: '当前存储哈希', dataIndex: 'currentHash', ellipsis: true, render: (v: string) => <span className="mono">{v.slice(0, 24)}…</span> },
          { title: '校验结果', dataIndex: 'result', width: 110, render: (v: string) => <StatusTag status={v} /> },
        ]}
      />
    </PanelCard>
  )

  return (
    <div className="page-wrap">
      <PageHeader
        title="Evidence Center · 测试证据中心"
        subtitle="保存测试证据、SHA-256 哈希与完整性验证状态（当前为演示数据）"
        extra={
          <Space>
            <Button icon={<CheckCircleOutlined />} onClick={() => notifyDemo('校验全部证据的 SHA-256 完整性')}>校验全部完整性（演示）</Button>
            <Button onClick={() => notifyDemo('导出证据清单')}>导出清单（演示）</Button>
          </Space>
        }
      />
      <DemoBanner />
      <div className="demo-banner info">
        <SafetyCertificateOutlined />
        <div>原始证据独立存储并保留审计记录；AI 不得覆盖、删除或修改原始证据；分析结果与原始证据必须分开保存。</div>
      </div>

      <div className="stat-grid">
        <StatCard title="证据总数" value={demoEvidence.length} icon={<FolderOpenOutlined />} color="#2563eb" foot="演示证据记录" />
        <StatCard title="校验通过" value={demoEvidence.filter((e) => e.integrity === 'verified').length} icon={<CheckCircleOutlined />} color="#16a34a" foot="SHA-256 一致（演示）" onClick={() => { setIntegrityFilter('verified'); setPage(1) }} />
        <StatCard title="待校验" value={demoEvidence.filter((e) => e.integrity === 'pending').length} icon={<FolderOpenOutlined />} color="#d97706" foot="需执行完整性校验" onClick={() => { setIntegrityFilter('pending'); setPage(1) }} />
        <StatCard title="哈希不一致" value={demoEvidence.filter((e) => e.integrity === 'mismatch').length} icon={<WarningOutlined />} color="#dc2626" foot="需人工复核" onClick={() => { setIntegrityFilter('mismatch'); setPage(1) }} />
      </div>

      <Tabs
        defaultActiveKey="evidence"
        items={[
          { key: 'evidence', label: '原始证据', children: evidenceTab },
          { key: 'network', label: '网络证据', children: networkTab },
          { key: 'integrity', label: '完整性校验记录', children: integrityTab },
        ]}
      />

      <Drawer
        title={detail ? `证据详情 · ${detail.evidenceId}` : '证据详情'}
        open={!!detail}
        onClose={() => setDetail(null)}
        width={620}
        extra={<DemoBadge />}
      >
        {detail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <KvGrid
              items={[
                { label: '证据编号', value: detail.evidenceId },
                { label: '证据类型', value: <Tag>{detail.type}</Tag> },
                { label: '所属项目', value: detail.projectCode },
                { label: '所属测试任务', value: detail.taskId },
                { label: '证据来源', value: detail.source },
                { label: '产生时间', value: detail.capturedAt },
                { label: '保存时间', value: detail.storedAt },
                { label: '文件大小', value: detail.size },
                { label: '完整性验证状态', value: <StatusTag status={detail.integrity} /> },
                { label: '存储位置', value: <span className="mono">{detail.storageLocation}</span> },
                { label: '数据摘要', value: detail.summary },
              ]}
            />
            <div>
              <div className="muted" style={{ marginBottom: 4 }}>SHA-256 哈希（当前存储）</div>
              <div className="mono" style={{ wordBreak: 'break-all', background: '#f8fafc', padding: 10, borderRadius: 6 }}>{detail.sha256}</div>
              <div className="muted" style={{ margin: '10px 0 4px' }}>采集时原始哈希</div>
              <div className="mono" style={{ wordBreak: 'break-all', background: '#f8fafc', padding: 10, borderRadius: 6 }}>{detail.originalSha256}</div>
            </div>
            {detail.integrity === 'mismatch' && (
              <div className="demo-banner danger">
                <WarningOutlined />
                <div>该演示证据的当前哈希与采集时原始哈希不一致，需人工复核；系统不会自动修改原始证据。</div>
              </div>
            )}
            <div className="demo-banner">
              <SafetyCertificateOutlined />
              <div>演示模式：证据文件与哈希均为虚构演示值，未采集任何真实证据；校验操作不会产生真实校验结果。</div>
            </div>
            <Space wrap>
              <Button type="primary" icon={<CheckCircleOutlined />} onClick={() => notifyDemo(`校验证据 ${detail.evidenceId} 的 SHA-256 完整性`)}>验证完整性（演示）</Button>
              <Button onClick={() => notifyDemo(`查看证据 ${detail.evidenceId} 的关联审计记录`)}>查看审计记录（演示）</Button>
            </Space>
          </div>
        )}
      </Drawer>
    </div>
  )
}
