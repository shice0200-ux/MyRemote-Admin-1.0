import { useNavigate } from 'react-router-dom'
import { Button, Progress, Space, Tag, Timeline, Tooltip } from 'antd'
import {
  AlertOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DisconnectOutlined,
  ExperimentOutlined,
  FileSearchOutlined,
  FolderOpenOutlined,
  PlusOutlined,
  ProjectOutlined,
  SafetyOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import StatusTag from '../components/StatusTag'
import { useBackend } from '../contexts/BackendContext'
import { useDemoAction } from '../hooks/useDemoAction'
import { demoProjects } from '../mock/projects'
import { demoEvents, demoTasks } from '../mock/tasks'
import { demoEvidence } from '../mock/evidence'
import { demoApprovals } from '../mock/governance'
import { demoDefenseResponses } from '../mock/defense'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { state: backend } = useBackend()
  const { notifyDemo } = useDemoAction()

  const currentProject = demoProjects[0]
  const activeProjects = demoProjects.filter((p) => p.status === 'active').length
  const runningTasks = demoTasks.filter((t) => ['APPROVED', 'ATTEMPTED', 'PAUSED'].includes(t.status)).length
  const pendingApprovals = demoApprovals.filter((a) => a.status === 'pending').length

  const taskSummary = [
    { label: '待执行', count: demoTasks.filter((t) => t.status === 'PLANNED').length, color: '#64748b' },
    { label: '已批准', count: demoTasks.filter((t) => t.status === 'APPROVED').length, color: '#2563eb' },
    { label: '执行中 / 已暂停', count: runningTasks, color: '#0891b2' },
    { label: '已完成 / 已执行', count: demoTasks.filter((t) => ['EXECUTED', 'COMPLETED', 'RECEIVED'].includes(t.status)).length, color: '#16a34a' },
    { label: '执行失败', count: demoTasks.filter((t) => t.status === 'FAILED').length, color: '#dc2626' },
    { label: '结果未知', count: demoTasks.filter((t) => t.status === 'UNKNOWN').length, color: '#d97706' },
  ]

  const defenseSummary = [
    { label: '已检测（DETECTED）', count: demoDefenseResponses.filter((d) => d.status === 'DETECTED').length, color: 'gold' },
    { label: '已拦截（BLOCKED）', count: demoDefenseResponses.filter((d) => d.status === 'BLOCKED').length, color: 'red' },
    { label: '已接收记录（RECEIVED）', count: demoDefenseResponses.filter((d) => d.status === 'RECEIVED').length, color: 'purple' },
    { label: '结果未知（UNKNOWN）', count: demoDefenseResponses.filter((d) => d.status === 'UNKNOWN').length, color: 'default' },
  ]

  const systemRows = [
    { name: '前端管理界面', status: '运行中', ok: true, detail: 'Phase 1 UI · 演示交互可用' },
    { name: '后端 API 服务', status: backend.connected ? '已连接' : '未连接', ok: backend.connected, detail: backend.message },
    { name: '数据库（SQLite）', status: '未接入后端', ok: false, detail: '前端不直接访问数据库；当前展示演示数据' },
    { name: '测试执行节点', status: '未接入后端', ok: false, detail: 'node-local-01 / node-local-02（演示登记）' },
    { name: 'UDA-Manager 只读接口', status: '未配置', ok: false, detail: '防御方为独立项目，仅允许通过认证只读 API 对接' },
    { name: 'AI 引擎（可选，非启动依赖）', status: '未启用', ok: false, detail: 'llama.cpp / OpenHands / Gemini CLI 均未配置，不影响核心功能' },
  ]

  return (
    <div className="page-wrap">
      <PageHeader
        title="Dashboard · 项目总览"
        subtitle="当前测试项目、任务执行、防御情况与系统运行状态一览"
        extra={
          <Space>
            <Button icon={<PlusOutlined />} type="primary" onClick={() => navigate('/projects')}>
              新建测试项目
            </Button>
            <Button icon={<FileSearchOutlined />} onClick={() => notifyDemo('刷新总览数据')}>
              刷新数据
            </Button>
          </Space>
        }
      />
      <DemoBanner />

      <div className="stat-grid">
        <StatCard title="进行中的测试项目" value={activeProjects} icon={<ProjectOutlined />} color="#2563eb" foot={`共 ${demoProjects.length} 个测试项目（演示）`} onClick={() => navigate('/projects')} />
        <StatCard title="测试任务" value={demoTasks.length} icon={<ThunderboltOutlined />} color="#0891b2" foot={`执行中/暂停 ${runningTasks} 个（演示）`} onClick={() => navigate('/tasks')} />
        <StatCard title="测试证据" value={demoEvidence.length} icon={<FolderOpenOutlined />} color="#7c3aed" foot={`待校验 ${demoEvidence.filter((e) => e.integrity === 'pending').length} 条，哈希不一致 ${demoEvidence.filter((e) => e.integrity === 'mismatch').length} 条`} onClick={() => navigate('/evidence')} />
        <StatCard title="待审批事项" value={pendingApprovals} icon={<ClockCircleOutlined />} color="#d97706" foot="高风险操作需超级管理员独立审批" onClick={() => navigate('/policy')} />
      </div>

      <div className="two-col">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <PanelCard
            title="当前测试项目"
            hint={<DemoBadge />}
            extra={<Button type="link" size="small" onClick={() => navigate('/projects')}>查看全部项目</Button>}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 600 }}>{currentProject.name}</div>
                <div className="muted" style={{ marginTop: 4 }}>
                  项目编号：{currentProject.code} · 负责人：{currentProject.owner}
                </div>
              </div>
              <Space>
                <StatusTag status={currentProject.status} />
                <StatusTag status={currentProject.authorization} />
              </Space>
            </div>
            <div className="kv-grid" style={{ marginTop: 14 }}>
              <div className="kv-item"><div className="kv-label">测试环境</div><div className="kv-value">{currentProject.environment}</div></div>
              <div className="kv-item"><div className="kv-label">创建时间</div><div className="kv-value">{currentProject.createdAt}</div></div>
              <div className="kv-item"><div className="kv-label">最近执行时间</div><div className="kv-value">{currentProject.lastRunAt}</div></div>
              <div className="kv-item"><div className="kv-label">授权状态</div><div className="kv-value"><StatusTag status={currentProject.authorization} /></div></div>
            </div>
            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span>测试进度（演示）</span>
                <span>{currentProject.progress}%</span>
              </div>
              <Progress percent={currentProject.progress} showInfo={false} strokeColor="#2563eb" />
              <div className="muted" style={{ marginTop: 8 }}>授权范围：{currentProject.scope.join('；')}</div>
            </div>
          </PanelCard>

          <PanelCard
            title="最近测试活动"
            hint={<DemoBadge text="演示事件" />}
            extra={<Button type="link" size="small" onClick={() => navigate('/tasks')}>查看任务与事件</Button>}
          >
            <Timeline
              className="timeline-compact"
              items={demoEvents.map((ev) => ({
                color: ev.status === 'FAILED' || ev.status === 'BLOCKED' ? 'red' : ev.status === 'DETECTED' ? 'gold' : 'blue',
                children: (
                  <div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 500 }}>{ev.event_type}</span>
                      <StatusTag status={ev.status} />
                      <span className="muted">{ev.timestamp}</span>
                    </div>
                    <div className="muted" style={{ marginTop: 2 }}>
                      任务 {ev.task_id} · 来源 {ev.source} · 证据 {ev.evidence_ids.join(', ')}
                    </div>
                  </div>
                ),
              }))}
            />
          </PanelCard>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <PanelCard title="测试任务概览" hint={<DemoBadge />}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              {taskSummary.map((item) => (
                <div key={item.label} style={{ border: '1px solid #eef2f7', borderRadius: 6, padding: '10px 12px' }}>
                  <div className="muted">{item.label}</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: item.color }}>{item.count}</div>
                </div>
              ))}
            </div>
          </PanelCard>

          <PanelCard title="防御情况概览" hint={<DemoBadge text="演示检测结果" />}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {defenseSummary.map((item) => (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Tag color={item.color} style={{ marginInlineEnd: 0 }}>{item.label}</Tag>
                  <span style={{ fontWeight: 600 }}>{item.count}</span>
                </div>
              ))}
            </div>
            <div className="demo-banner info" style={{ marginTop: 12 }}>
              <AlertOutlined />
              <div>
                必须区分检测与拦截：<b>DETECTED ≠ BLOCKED</b>；执行失败不等于防御成功；未发现告警也不能证明未被检测。
              </div>
            </div>
            <Button block style={{ marginTop: 12 }} icon={<SafetyOutlined />} onClick={() => navigate('/defense-intelligence')}>
              进入防御情报中心
            </Button>
          </PanelCard>

          <PanelCard title="系统运行状态" hint="后端状态为真实探测结果">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {systemRows.map((row) => (
                <div key={row.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 13 }}>{row.name}</div>
                    <div className="muted">{row.detail}</div>
                  </div>
                  <Tag icon={row.ok ? <CheckCircleOutlined /> : <DisconnectOutlined />} color={row.ok ? 'success' : 'default'} style={{ height: 'fit-content', marginInlineEnd: 0 }}>
                    {row.status}
                  </Tag>
                </div>
              ))}
            </div>
            <div className="muted" style={{ marginTop: 10 }}>
              <ExperimentOutlined /> AI 引擎不可用时不影响核心管理功能；当前 AI 引擎未启用。
            </div>
          </PanelCard>
        </div>
      </div>
    </div>
  )
}
