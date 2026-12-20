import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Space, Tag, Timeline } from 'antd'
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
import DataSourceTag from '../components/DataSourceTag'
import StatusTag from '../components/StatusTag'
import { useBackend } from '../contexts/BackendContext'
import { useDemoAction } from '../hooks/useDemoAction'
import { errorMessage } from '../services/http'
import { listProjects } from '../services/projects'
import { listTasks } from '../services/tasks'
import { listEvidence } from '../services/evidence'
import { listEvents } from '../services/events'
import { formatDateTime, scopeEnvironment, scopeItems, scopeOwner } from '../utils/project'
import type { ApiEvidence, ApiProject, ApiTask, ApiTaskEvent } from '../types/api'
import { demoDefenseResponses } from '../mock/defense'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { state: backend, refresh } = useBackend()
  const { notifyDemo } = useDemoAction()

  const [realProjects, setRealProjects] = useState<ApiProject[]>([])
  const [projectsLoading, setProjectsLoading] = useState(true)
  const [projectsError, setProjectsError] = useState<string | null>(null)
  const [realTasks, setRealTasks] = useState<ApiTask[]>([])
  const [realEvidence, setRealEvidence] = useState<ApiEvidence[]>([])
  const [realEvents, setRealEvents] = useState<ApiTaskEvent[]>([])
  const [overviewLoading, setOverviewLoading] = useState(true)
  const [overviewError, setOverviewError] = useState<string | null>(null)

  const loadProjects = useCallback(async () => {
    setProjectsLoading(true)
    setProjectsError(null)
    try {
      setRealProjects(await listProjects())
    } catch (err) {
      setProjectsError(errorMessage(err))
    } finally {
      setProjectsLoading(false)
    }
  }, [])

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true)
    setOverviewError(null)
    try {
      const [tasks, evidence, events] = await Promise.all([listTasks(), listEvidence({ limit: 200 }), listEvents({ limit: 8 })])
      setRealTasks(tasks)
      setRealEvidence(evidence)
      setRealEvents(events)
    } catch (err) {
      setOverviewError(errorMessage(err))
    } finally {
      setOverviewLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadProjects()
    void loadOverview()
  }, [loadProjects, loadOverview])

  const currentProject = realProjects[0] ?? null
  const openProjects = realProjects.filter((p) => p.status !== 'archived' && p.status !== 'completed').length
  const runningTasks = realTasks.filter((t) => t.status === 'PAUSED').length
  const pendingApprovals = realTasks.filter((t) => t.status === 'SUBMITTED').length
  const pendingHashCount = realEvidence.filter((e) => e.hash_verification_status === 'pending').length
  const mismatchHashCount = realEvidence.filter((e) => e.hash_verification_status === 'mismatch').length

  const taskSummary = [
    { label: '待提交审批', count: realTasks.filter((t) => t.status === 'PLANNED').length, color: '#64748b' },
    { label: '待审批（SUBMITTED）', count: pendingApprovals, color: '#d97706' },
    { label: '已批准待执行', count: realTasks.filter((t) => t.status === 'APPROVED').length, color: '#2563eb' },
    { label: '已暂停', count: runningTasks, color: '#0891b2' },
    { label: '已执行', count: realTasks.filter((t) => t.status === 'EXECUTED').length, color: '#16a34a' },
    { label: '执行失败', count: realTasks.filter((t) => t.status === 'FAILED').length, color: '#dc2626' },
  ]

  const defenseSummary = [
    { label: '已检测（DETECTED）', count: demoDefenseResponses.filter((d) => d.status === 'DETECTED').length, color: 'gold' },
    { label: '已拦截（BLOCKED）', count: demoDefenseResponses.filter((d) => d.status === 'BLOCKED').length, color: 'red' },
    { label: '已接收记录（RECEIVED）', count: demoDefenseResponses.filter((d) => d.status === 'RECEIVED').length, color: 'purple' },
    { label: '结果未知（UNKNOWN）', count: demoDefenseResponses.filter((d) => d.status === 'UNKNOWN').length, color: 'default' },
  ]

  const systemRows = [
    { name: '前端管理界面', status: '运行中', ok: true, detail: '认证、项目、环境、场景、工具、证据与任务均已接入真实后端 API' },
    { name: '后端 API 服务', status: backend.connected ? '已连接' : '未连接', ok: backend.connected, detail: backend.message },
    {
      name: '数据库（SQLite）',
      status: backend.database === 'ok' ? '正常' : backend.connected ? '未知' : '未连接',
      ok: backend.database === 'ok',
      detail:
        backend.database === 'ok'
          ? '后端健康检查 /api/v1/health 报告数据库可用'
          : backend.connected
            ? '后端健康检查未报告数据库可用状态'
            : '后端不可用，无法获取数据库状态',
    },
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
            <Button
              icon={<FileSearchOutlined />}
              loading={projectsLoading}
              onClick={() => {
                void refresh()
                void loadProjects()
                void loadOverview()
                notifyDemo('刷新防御情况演示模块数据')
              }}
            >
              刷新数据
            </Button>
          </Space>
        }
      />
      <DemoBanner text="测试项目、测试任务、测试证据、最近事件与待审批数量均为后端真实数据；防御情况概览尚未接入后端 API，仍为演示数据。" />

      <div className="stat-grid">
        <StatCard
          title="测试项目"
          value={realProjects.length}
          icon={<ProjectOutlined />}
          color="#2563eb"
          foot={projectsError ? `项目加载失败：${projectsError}` : `后端真实项目，未归档/未完成 ${openProjects} 个`}
          onClick={() => navigate('/projects')}
        />
        <StatCard title="测试任务" value={realTasks.length} icon={<ThunderboltOutlined />} color="#0891b2" foot={overviewError ? `任务加载失败：${overviewError}` : `已批准待执行 ${realTasks.filter((t) => t.status === 'APPROVED').length} 个，已暂停 ${runningTasks} 个`} onClick={() => navigate('/tasks')} />
        <StatCard title="测试证据" value={realEvidence.length} icon={<FolderOpenOutlined />} color="#7c3aed" foot={overviewError ? `证据加载失败：${overviewError}` : `待校验 ${pendingHashCount} 条，哈希不一致 ${mismatchHashCount} 条`} onClick={() => navigate('/evidence')} />
        <StatCard title="待审批事项" value={pendingApprovals} icon={<ClockCircleOutlined />} color="#d97706" foot="SUBMITTED 状态任务，需超级管理员审批" onClick={() => navigate('/tasks')} />
      </div>

      <div className="two-col">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <PanelCard
            title="当前测试项目"
            hint={<DataSourceTag source="real" />}
            extra={<Button type="link" size="small" onClick={() => navigate('/projects')}>查看全部项目</Button>}
          >
            {projectsError && (
              <Alert
                type="error"
                showIcon
                style={{ marginBottom: 12 }}
                message="真实项目数据加载失败"
                description={projectsError}
                action={<Button size="small" onClick={() => void loadProjects()}>重试</Button>}
              />
            )}
            {projectsLoading && !currentProject && !projectsError && <div className="muted">正在加载真实项目数据…</div>}
            {!projectsLoading && !projectsError && !currentProject && (
              <div className="empty-hint">后端暂无测试项目，可在「测试项目管理」中创建。</div>
            )}
            {currentProject && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 600 }}>{currentProject.name}</div>
                    <div className="muted" style={{ marginTop: 4 }}>
                      项目编号：{currentProject.campaign_id} · 负责人：{scopeOwner(currentProject.scope) || '—'}
                    </div>
                  </div>
                  <Space>
                    <StatusTag status={currentProject.status} />
                  </Space>
                </div>
                <div className="kv-grid" style={{ marginTop: 14 }}>
                  <div className="kv-item"><div className="kv-label">测试环境</div><div className="kv-value">{scopeEnvironment(currentProject.scope) || '—'}</div></div>
                  <div className="kv-item"><div className="kv-label">创建时间</div><div className="kv-value">{formatDateTime(currentProject.created_at)}</div></div>
                  <div className="kv-item"><div className="kv-label">项目状态</div><div className="kv-value"><StatusTag status={currentProject.status} /></div></div>
                  <div className="kv-item"><div className="kv-label">授权范围条目</div><div className="kv-value">{scopeItems(currentProject.scope).length} 项</div></div>
                </div>
                <div className="muted" style={{ marginTop: 12 }}>
                  项目说明：{currentProject.description || '—'}
                </div>
                <div className="muted" style={{ marginTop: 8 }}>
                  授权范围：{scopeItems(currentProject.scope).join('；') || '未填写'}
                </div>
              </>
            )}
          </PanelCard>

          <PanelCard
            title="最近测试活动"
            hint={<DataSourceTag source="real" />}
            extra={<Button type="link" size="small" onClick={() => navigate('/tasks')}>查看任务与事件</Button>}
          >
            {overviewError && (
              <Alert
                type="error"
                showIcon
                style={{ marginBottom: 12 }}
                message="真实事件加载失败"
                description={overviewError}
                action={<Button size="small" onClick={() => void loadOverview()}>重试</Button>}
              />
            )}
            {overviewLoading && realEvents.length === 0 && !overviewError && <div className="muted">正在加载真实事件…</div>}
            {!overviewLoading && !overviewError && realEvents.length === 0 && (
              <div className="empty-hint">后端暂无任务事件记录，可在「测试任务管理」中创建并提交任务。</div>
            )}
            {realEvents.length > 0 && (
              <Timeline
                className="timeline-compact"
                items={realEvents.map((ev) => ({
                  color: ['FAILED', 'REJECTED', 'BLOCKED', 'CANCELLED'].includes(ev.status) ? 'red' : ['APPROVED', 'EXECUTED', 'RECEIVED'].includes(ev.status) ? 'green' : 'blue',
                  children: (
                    <div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 500 }}>{ev.event_type}</span>
                        <StatusTag status={ev.status} />
                        <span className="muted">{formatDateTime(ev.created_at)}</span>
                      </div>
                      <div className="muted" style={{ marginTop: 2 }}>
                        {ev.message || ev.action} · 任务 {ev.task_id ?? '—'} · 来源 {ev.source}
                        {ev.evidence_ids.length > 0 ? ` · 证据 ${ev.evidence_ids.join(', ')}` : ''}
                      </div>
                    </div>
                  ),
                }))}
              />
            )}
          </PanelCard>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <PanelCard title="测试任务概览" hint={<DataSourceTag source="real" />}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              {taskSummary.map((item) => (
                <div key={item.label} style={{ border: '1px solid #eef2f7', borderRadius: 6, padding: '10px 12px' }}>
                  <div className="muted">{item.label}</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: item.color }}>{item.count}</div>
                </div>
              ))}
            </div>
            {overviewError && <div className="muted" style={{ marginTop: 10 }}>任务数据加载失败：{overviewError}</div>}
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
