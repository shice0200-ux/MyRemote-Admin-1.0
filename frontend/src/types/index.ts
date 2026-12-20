// 统一状态枚举（对应 PROJECT_ARCHITECTURE 第九章）
export type UnifiedStatus =
  | 'PLANNED'
  | 'APPROVED'
  | 'ATTEMPTED'
  | 'EXECUTED'
  | 'DETECTED'
  | 'BLOCKED'
  | 'RECEIVED'
  | 'FAILED'
  | 'UNKNOWN'

// 统一事件结构（对应 PROJECT_ARCHITECTURE 第九章）
export interface UnifiedEvent {
  event_id: string
  campaign_id: string
  task_id: string
  device_id: string
  event_category: string
  event_type: string
  source: string
  action: string
  status: UnifiedStatus
  timestamp: string
  evidence_ids: string[]
}

export interface DemoRecord {
  /** 所有演示数据均标记为 true，便于后续替换为真实 API 数据 */
  demo: true
}

export interface Project extends DemoRecord {
  id: string
  code: string
  name: string
  description: string
  environment: string
  status: 'active' | 'planning' | 'paused' | 'archived'
  authorization: 'authorized' | 'pending' | 'expired'
  owner: string
  createdAt: string
  lastRunAt: string
  progress: number
  scope: string[]
}

export interface TestEnvironment extends DemoRecord {
  id: string
  name: string
  type: 'isolated-network' | 'container' | 'vm' | 'device-lab'
  status: 'online' | 'offline' | 'maintenance'
  isolation: 'strict' | 'standard'
  network: string
  defenseVersion: string
  devices: number
  linkedTasks: number
  lastCheckAt: string
  description: string
}

export interface TaskItem extends DemoRecord {
  id: string
  taskId: string
  name: string
  projectCode: string
  scenario: string
  platform: 'Android' | 'iOS' | 'Windows' | 'Web' | 'Linux'
  tool: string
  node: string
  status: UnifiedStatus | 'PAUSED'
  priority: 'P0' | 'P1' | 'P2' | 'P3'
  authorized: boolean
  createdAt: string
  scheduledAt: string
  evidenceCount: number
}

export interface Scenario extends DemoRecord {
  id: string
  scenarioId: string
  name: string
  category: string
  target: string
  environment: string
  authorization: 'authorized' | 'pending' | 'not-required'
  status: 'draft' | 'ready' | 'running' | 'completed' | 'archived'
  steps: string[]
  expectedResult: string
  updatedAt: string
}

export interface ToolItem extends DemoRecord {
  id: string
  toolId: string
  name: string
  category: string
  version: string
  source: 'builtin' | 'external' | 'custom' | 'mcp'
  runtime: string
  os: string[]
  permissions: string[]
  allowedResources: string
  risk: 'low' | 'medium' | 'high'
  authRequirement: 'none' | 'task-approval' | 'super-admin'
  enabled: boolean
  usageCount: number
  lastUsedAt: string
}

export interface EvidenceItem extends DemoRecord {
  id: string
  evidenceId: string
  taskId: string
  projectCode: string
  type: string
  source: string
  capturedAt: string
  storedAt: string
  sha256: string
  originalSha256: string
  size: string
  integrity: 'verified' | 'pending' | 'mismatch'
  storageLocation: string
  summary: string
}

export interface VulnerabilityItem extends DemoRecord {
  id: string
  vulnId: string
  name: string
  projectCode: string
  module: string
  category: string
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info'
  status: 'suspected' | 'confirmed' | 'not-reproducible' | 'fixed' | 'retest' | 'closed'
  discoveredAt: string
  linkedTask: string
  evidenceId: string
  impact: string
  remediation: string
}

export interface DefenseProduct extends DemoRecord {
  id: string
  name: string
  version: string
  status: 'online' | 'offline' | 'degraded'
  devices: number
  capabilities: Record<string, 'supported' | 'partial' | 'unknown'>
  updatedAt: string
}

export interface ReportItem extends DemoRecord {
  id: string
  reportId: string
  title: string
  projectCode: string
  type: 'defense-evaluation' | 'vulnerability' | 'task-summary' | 'wallet-security'
  status: 'draft' | 'generating' | 'completed' | 'archived'
  author: string
  createdAt: string
  pages: number
  summary: string
}

export interface PolicyRule extends DemoRecord {
  id: string
  ruleId: string
  name: string
  scope: string
  condition: string
  effect: 'allow' | 'deny' | 'require-approval'
  priority: number
  enabled: boolean
  updatedAt: string
}

export interface ApprovalItem extends DemoRecord {
  id: string
  requestId: string
  type: string
  requester: string
  target: string
  risk: 'high' | 'critical'
  reason: string
  createdAt: string
  status: 'pending' | 'approved' | 'rejected'
}

export interface WalletTestCase extends DemoRecord {
  id: string
  caseId: string
  name: string
  chain: string
  account: string
  category: 'permit' | 'permit2' | 'tron' | 'clipboard' | 'message'
  status: 'planned' | 'running' | 'passed' | 'failed' | 'blocked'
  updatedAt: string
  detail: string
}

export interface AppBuild extends DemoRecord {
  id: string
  appId: string
  name: string
  platform: 'Android' | 'iOS' | 'Windows'
  version: string
  template: string
  status: 'draft' | 'built' | 'running' | 'uninstalled'
  signed: boolean
  updatedAt: string
  logs: string[]
}
