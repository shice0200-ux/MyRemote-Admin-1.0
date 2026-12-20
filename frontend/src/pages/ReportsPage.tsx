import { useMemo, useState } from 'react'
import { Button, Checkbox, Form, Input, Modal, Select, Space, Table, Tag, Typography, type TableColumnsType } from 'antd'
import { FileDoneOutlined, FilePdfOutlined, PlusOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag from '../components/StatusTag'
import { useDemoAction } from '../hooks/useDemoAction'
import { demoReports } from '../mock/governance'
import { demoProjects } from '../mock/projects'
import type { ReportItem } from '../types'

interface ReportFormValues {
  title: string
  projectCode: string
  type: ReportItem['type']
  confirm: boolean
}

const TYPE_LABELS: Record<string, string> = {
  'defense-evaluation': '防御能力评估报告',
  vulnerability: '漏洞分析报告',
  'task-summary': '任务执行摘要',
  'wallet-security': '钱包安全验证报告',
}

const REPORT_SECTIONS = [
  '一、测试范围与授权说明',
  '二、测试任务执行情况（统一状态）',
  '三、防御响应分析（区分 DETECTED 与 BLOCKED）',
  '四、证据索引与完整性校验结果',
  '五、漏洞与修复建议（仅限证据支撑结论）',
  '六、结论、限制与未覆盖范围',
]

export default function ReportsPage() {
  const { notifyDemo } = useDemoAction()
  const [reports, setReports] = useState<ReportItem[]>(demoReports)
  const [keyword, setKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>()
  const [statusFilter, setStatusFilter] = useState<string>()
  const [projectFilter, setProjectFilter] = useState<string>()
  const [page, setPage] = useState(1)
  const [preview, setPreview] = useState<ReportItem | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form] = Form.useForm<ReportFormValues>()

  const filtered = useMemo(
    () =>
      reports.filter((r) => {
        const kw = keyword.trim().toLowerCase()
        const hitKw = !kw || r.title.toLowerCase().includes(kw) || r.reportId.toLowerCase().includes(kw)
        return hitKw && (!typeFilter || r.type === typeFilter) && (!statusFilter || r.status === statusFilter) && (!projectFilter || r.projectCode === projectFilter)
      }),
    [reports, keyword, typeFilter, statusFilter, projectFilter],
  )

  const onCreate = async () => {
    const values = await form.validateFields()
    const nextNo = reports.length + 13
    const created: ReportItem = {
      demo: true,
      id: `local-${Date.now()}`,
      reportId: `RPT-2026-${String(nextNo).padStart(3, '0')}`,
      title: values.title,
      projectCode: values.projectCode,
      type: values.type,
      status: 'draft',
      author: '超级管理员',
      createdAt: '刚刚（演示）',
      pages: 0,
      summary: '演示报告草稿：尚未生成内容，需接入后端报告服务后生成。',
    }
    setReports((prev) => [created, ...prev])
    notifyDemo(`新建报告草稿 ${created.reportId}（报告生成服务未接入后端）`)
    setModalOpen(false)
    form.resetFields()
  }

  const archiveReport = (report: ReportItem) => {
    setReports((prev) => prev.map((r) => (r.id === report.id ? { ...r, status: 'archived' } : r)))
    setPreview((p) => (p && p.id === report.id ? { ...p, status: 'archived' } : p))
    notifyDemo(`归档报告 ${report.reportId}`)
  }

  const columns: TableColumnsType<ReportItem> = [
    { title: '报告编号', dataIndex: 'reportId', width: 120 },
    { title: '报告标题', dataIndex: 'title', render: (v: string, r) => <a onClick={() => setPreview(r)}>{v}</a> },
    { title: '所属项目', dataIndex: 'projectCode', width: 120 },
    { title: '报告类型', dataIndex: 'type', width: 150, render: (v: string) => <Tag color="geekblue">{TYPE_LABELS[v] ?? v}</Tag> },
    { title: '状态', dataIndex: 'status', width: 90, render: (v: string) => <StatusTag status={v} /> },
    { title: '作者', dataIndex: 'author', width: 110 },
    { title: '创建时间', dataIndex: 'createdAt', width: 140 },
    { title: '页数', dataIndex: 'pages', width: 70, align: 'center' as const },
    {
      title: '操作',
      key: 'actions',
      width: 160,
      fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button type="link" size="small" onClick={() => setPreview(r)}>预览</Button>
          <Button type="link" size="small" onClick={() => notifyDemo(`重新生成报告 ${r.reportId}`)}>生成</Button>
        </Space>
      ),
    },
  ]

  return (
    <div className="page-wrap">
      <PageHeader
        title="Reports · 测试报告"
        subtitle="生成、预览和管理安全测试评估报告（当前为演示数据，未接入报告生成服务）"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>生成测试报告</Button>}
      />
      <DemoBanner />
      <div className="demo-banner info">
        <FileDoneOutlined />
        <div>报告必须基于证据生成，明确区分“检测（DETECTED）”与“拦截（BLOCKED）”，不得虚构测试结果或防御成功结论。</div>
      </div>

      <div className="stat-grid">
        <StatCard title="报告总数" value={reports.length} icon={<FileDoneOutlined />} color="#2563eb" foot="演示报告记录" onClick={() => { setStatusFilter(undefined); setPage(1) }} />
        <StatCard title="已完成" value={reports.filter((r) => r.status === 'completed').length} icon={<FileDoneOutlined />} color="#16a34a" foot="可预览与归档" onClick={() => { setStatusFilter('completed'); setPage(1) }} />
        <StatCard title="草稿" value={reports.filter((r) => r.status === 'draft').length} icon={<FileDoneOutlined />} color="#d97706" foot="等待补充内容" onClick={() => { setStatusFilter('draft'); setPage(1) }} />
        <StatCard title="生成中 / 已归档" value={`${reports.filter((r) => r.status === 'generating').length} / ${reports.filter((r) => r.status === 'archived').length}`} icon={<FileDoneOutlined />} color="#7c3aed" foot="生成流程未接入后端" />
      </div>

      <div className="filter-bar">
        <Input.Search placeholder="搜索报告编号 / 标题" allowClear style={{ width: 260 }} value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1) }} />
        <Select placeholder="报告类型" allowClear style={{ width: 170 }} value={typeFilter} onChange={(v) => { setTypeFilter(v); setPage(1) }} options={Object.keys(TYPE_LABELS).map((k) => ({ label: TYPE_LABELS[k], value: k }))} />
        <Select placeholder="报告状态" allowClear style={{ width: 120 }} value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1) }} options={[{ label: '草稿', value: 'draft' }, { label: '生成中', value: 'generating' }, { label: '已完成', value: 'completed' }, { label: '已归档', value: 'archived' }]} />
        <Select placeholder="所属项目" allowClear style={{ width: 150 }} value={projectFilter} onChange={(v) => { setProjectFilter(v); setPage(1) }} options={demoProjects.map((p) => ({ label: p.code, value: p.code }))} />
        <div className="filter-spacer" />
        <span className="muted">共 {filtered.length} 份演示报告</span>
      </div>

      <PanelCard title="报告列表" hint={<DemoBadge />}>
        <Table
          rowKey="id"
          size="middle"
          columns={columns}
          dataSource={filtered}
          scroll={{ x: 1150 }}
          locale={{ emptyText: <div className="empty-hint">没有符合条件的报告</div> }}
          pagination={{ current: page, pageSize: 6, onChange: setPage, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
        />
      </PanelCard>

      <Modal
        title="生成测试报告（演示）"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => void onCreate()}
        okText="创建报告草稿（演示）"
        cancelText="取消"
        width={600}
        destroyOnClose
      >
        <div className="demo-banner" style={{ marginBottom: 14 }}>
          <DemoBadge /> 演示模式：仅创建报告草稿记录，不会生成真实报告文件或 PDF。
        </div>
        <Form form={form} layout="vertical" requiredMark={false} initialValues={{ projectCode: demoProjects[0].code, type: 'defense-evaluation' }}>
          <Form.Item label="报告标题" name="title" rules={[{ required: true, message: '请输入报告标题' }, { min: 4, message: '标题至少 4 个字符' }]}>
            <Input placeholder="例如：授权测试链接防护能力评估报告" />
          </Form.Item>
          <Space style={{ width: '100%' }} size={12} wrap>
            <Form.Item label="所属项目" name="projectCode" rules={[{ required: true, message: '请选择项目' }]}>
              <Select style={{ width: 180 }} options={demoProjects.map((p) => ({ label: p.code, value: p.code }))} />
            </Form.Item>
            <Form.Item label="报告类型" name="type" rules={[{ required: true }]}>
              <Select style={{ width: 240 }} options={Object.keys(TYPE_LABELS).map((k) => ({ label: TYPE_LABELS[k], value: k }))} />
            </Form.Item>
          </Space>
          <Form.Item name="confirm" valuePropName="checked" rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error('请确认报告生成原则'))) }]}>
            <Checkbox>我确认报告仅基于证据生成，明确区分 DETECTED 与 BLOCKED，不虚构测试结果</Checkbox>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={preview ? `报告预览 · ${preview.reportId}` : '报告预览'}
        open={!!preview}
        onCancel={() => setPreview(null)}
        width={700}
        footer={
          preview ? (
            <Space>
              <Button onClick={() => notifyDemo(`导出报告 ${preview.reportId} 为 PDF`)} icon={<FilePdfOutlined />}>导出 PDF（演示）</Button>
              <Button onClick={() => archiveReport(preview)} disabled={preview.status === 'archived'}>归档报告（演示）</Button>
              <Button type="primary" onClick={() => setPreview(null)}>关闭</Button>
            </Space>
          ) : null
        }
      >
        {preview && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="demo-banner" style={{ marginBottom: 0 }}>
              <DemoBadge text="演示预览" /> 以下为演示报告结构预览，内容不代表真实测试结论。
            </div>
            <div style={{ textAlign: 'center', padding: '8px 0', borderBottom: '1px solid #e5e9f0' }}>
              <Typography.Title level={4} style={{ marginBottom: 4 }}>{preview.title}</Typography.Title>
              <Space wrap size={8}>
                <Tag>{preview.reportId}</Tag>
                <Tag>{preview.projectCode}</Tag>
                <Tag color="geekblue">{TYPE_LABELS[preview.type] ?? preview.type}</Tag>
                <StatusTag status={preview.status} />
              </Space>
              <div className="muted" style={{ marginTop: 6 }}>作者：{preview.author} · 创建时间：{preview.createdAt} · 页数：{preview.pages}</div>
            </div>
            <div>
              <Typography.Text strong>报告摘要</Typography.Text>
              <div style={{ marginTop: 4, fontSize: 13 }}>{preview.summary}</div>
            </div>
            <div>
              <Typography.Text strong>报告目录（演示结构）</Typography.Text>
              <ol style={{ marginTop: 6, paddingLeft: 20, fontSize: 13, lineHeight: 2 }}>
                {REPORT_SECTIONS.map((s) => <li key={s}>{s}</li>)}
              </ol>
            </div>
            <div className="muted">
              提示：报告正文需在 Phase 2 接入后端报告服务后生成；当前仅展示结构与演示数据。
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
