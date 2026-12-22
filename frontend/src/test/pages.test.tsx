import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App as AntdApp } from 'antd'
import { MemoryRouter } from 'react-router-dom'
import { writeStoredAuth } from '../services/http'
import { AuthProvider } from '../contexts/AuthContext'
import { BackendProvider } from '../contexts/BackendContext'
import PolicyPage from '../pages/PolicyPage'
import EvidenceCenterPage from '../pages/EvidenceCenterPage'
import DashboardPage from '../pages/DashboardPage'
import ReportsPage from '../pages/ReportsPage'

const ADMIN = { id: 'u1', username: 'admin', email: 'a@test.local', is_superuser: true, is_active: true, roles: [] }

function setupAuth() {
  writeStoredAuth({ access_token: 'jwt', user: ADMIN, loginAt: '', remember: true })
}

function renderPage(ui: React.ReactNode) {
  return render(
    <AntdApp>
      <AuthProvider>
        <BackendProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </BackendProvider>
      </AuthProvider>
    </AntdApp>,
  )
}

type Handler = (url: string, init?: RequestInit) => Response | undefined

function mockRoutes(handler: Handler) {
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.includes('/auth/me')) return new Response(JSON.stringify(ADMIN), { status: 200 })
    if (url.includes('/health')) return new Response(JSON.stringify({ status: 'ok', database: 'ok' }), { status: 200 })
    const res = handler(url, init)
    if (res) return res
    return new Response(JSON.stringify([]), { status: 200 })
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status })

const PENDING_TASK = {
  id: 't1',
  task_id: 'TASK-2026-001',
  name: '授权页面基础检查',
  description: null,
  campaign_id: 'p1',
  campaign_code: 'ART-2026-001',
  campaign_name: '测试项目',
  environment_id: 'e1',
  environment_code: 'ENV-001',
  environment_name: '隔离环境',
  scenario_id: 's1',
  scenario_code: 'SC-001',
  scenario_name: '认证检查',
  tool_id: 'tool1',
  tool_code: 'TOOL-001',
  tool_name: 'Web 安全检查',
  plugin_key: 'web_security_runner',
  target: 'TGT-001',
  priority: 5,
  status: 'SUBMITTED',
  policy_decision: 'requires_approval',
  evidence_requirements: {},
  created_by: 'u1',
  created_at: '2026-12-22T10:00:00',
  updated_at: null,
  submitted_at: '2026-12-22T10:05:00',
  approved_at: null,
  approved_by: null,
  paused_at: null,
  reject_reason: null,
  started_at: null,
  completed_at: null,
}

const POLICY_EVAL = {
  id: 'pe1',
  evaluation_id: 'PE-001',
  task_id: 'TASK-2026-001',
  campaign_id: 'p1',
  stage: 'submit',
  decision: 'requires_approval',
  checks: [
    { name: 'environment_isolation', passed: true, detail: '隔离证据有效' },
    { name: 'tool_authorization', passed: false, detail: '需要人工审批' },
  ],
  reasons: ['工具需要人工审批'],
  evaluated_by: 'u1',
  created_at: '2026-12-22T10:05:00',
}

describe('Policy Center 真实集成', () => {
  beforeEach(() => {
    setupAuth()
    vi.unstubAllGlobals()
  })

  it('显示真实策略评估与待审批任务，并通过真实 API 批准', async () => {
    let approved = false
    mockRoutes((url, init) => {
      if (url.includes('/policy-evaluations')) return json([POLICY_EVAL])
      if (url.endsWith('/tasks') && (!init?.method || init.method === 'GET')) {
        return json([approved ? { ...PENDING_TASK, status: 'APPROVED' } : PENDING_TASK])
      }
      if (url.includes('/tasks/t1/approve') && init?.method === 'POST') {
        approved = true
        return json({ ...PENDING_TASK, status: 'APPROVED' })
      }
      return undefined
    })

    renderPage(<PolicyPage />)
    expect(await screen.findByText('PE-001')).toBeInTheDocument()
    expect(screen.getAllByText(/策略评估记录/).length).toBeGreaterThan(0)
    // 切到待审批任务页签
    await userEvent.click(screen.getByRole('tab', { name: /待审批任务/ }))
    expect((await screen.findAllByText('授权页面基础检查')).length).toBeGreaterThan(0)
    const approveButtons = screen.getAllByRole('button', { name: /批\s*准/ })
    await userEvent.click(approveButtons[0])
    const confirmButtons = await screen.findAllByRole('button', { name: /批\s*准/ })
    await userEvent.click(confirmButtons[confirmButtons.length - 1])
    await waitFor(() => expect(approved).toBe(true))
  })
})

describe('Evidence Center 真实校验', () => {
  beforeEach(() => {
    setupAuth()
    vi.unstubAllGlobals()
  })

  it('校验调用后端 verify 并显示真实结果', async () => {
    const fetchMock = mockRoutes((url) => {
      if (url.includes('/evidence/EV-2026-001/verify')) {
        return json({
          evidence_id: 'EV-2026-001',
          storage_path: '/tmp/ev.bin',
          recorded_hash_at_capture: 'abc',
          recorded_file_hash: 'abc',
          recorded_hash_verification_status: 'verified',
          verification: { evidence_id: 'EV-2026-001', exists: true, original_hash: 'abc', current_hash: 'abc', match: true, status: 'verified', detail: '哈希一致' },
          read_only: true,
        })
      }
      if (url.includes('/evidence')) {
        return json([
          {
            id: 'ev1',
            evidence_id: 'EV-2026-001',
            task_id: 'TASK-2026-001',
            task_code: 'TASK-2026-001',
            campaign_code: 'ART-2026-001',
            event_id: null,
            marker_id: null,
            data_type: 'raw_http_response',
            file_hash: 'abc',
            original_hash_at_capture: 'abc',
            file_size: 120,
            hash_verification_status: 'verified',
            source_platform: 'local',
            source_device_id: 'dev-1',
            captured_at: '2026-12-22T10:00:00',
            captured_by: 'runner',
            storage_location: 'local',
            storage_path: '/tmp/ev.bin',
            access_status: 'read_only',
            transfer_status: 'local',
            received_at: null,
          },
        ])
      }
      return undefined
    })

    renderPage(<EvidenceCenterPage />)
    expect((await screen.findAllByText('EV-2026-001')).length).toBeGreaterThan(0)
    const verifyCalls = () => fetchMock.mock.calls.filter((c) => String(c[0]).includes('/verify'))
    for (const button of screen.getAllByRole('button', { name: /校验/ })) {
      await userEvent.click(button)
      if (verifyCalls().length > 0) break
    }
    await waitFor(() => expect(verifyCalls().length).toBeGreaterThan(0))
    expect(await screen.findByText(/本次校验记录（1）/)).toBeInTheDocument()
  })
})

describe('Dashboard 与未实现页面真实性', () => {
  beforeEach(() => {
    setupAuth()
    vi.unstubAllGlobals()
  })

  it('Dashboard 不显示伪造防御统计，明确显示尚未连接', async () => {
    mockRoutes(() => undefined)
    renderPage(<DashboardPage />)
    expect(await screen.findByText(/尚未连接 UDA-Manager 防御情报接口/)).toBeInTheDocument()
    expect(screen.getAllByText(/尚未连接/).length).toBeGreaterThan(0)
    expect(screen.queryByText(/已拦截（BLOCKED）/)).not.toBeInTheDocument()
  })

  it('Reports 页面明确标记尚未接入且不展示演示报告', async () => {
    mockRoutes(() => undefined)
    renderPage(<ReportsPage />)
    expect(await screen.findByText('该业务中心尚未接入后端 API')).toBeInTheDocument()
    expect(screen.queryByText(/RPT-2026/)).not.toBeInTheDocument()
  })
})
