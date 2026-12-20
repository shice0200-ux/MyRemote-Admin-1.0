// 演示数据（DEMO DATA）— 优化建议、覆盖率与回归测试均为演示数据。

export interface CoverageItem {
  category: string
  covered: number
  total: number
}

export const demoCoverage: CoverageItem[] = [
  { category: 'Web 应用安全测试', covered: 14, total: 20 },
  { category: '链接安全测试', covered: 8, total: 10 },
  { category: '应用程序安全测试', covered: 9, total: 16 },
  { category: '身份认证与权限验证', covered: 6, total: 12 },
  { category: '网络安全测试', covered: 5, total: 10 },
  { category: '区块链与钱包安全', covered: 4, total: 15 },
]

export interface Suggestion {
  demo: true
  id: string
  title: string
  priority: 'P0' | 'P1' | 'P2'
  source: string
  reason: string
  target: string
  adopted: boolean
}

export const demoSuggestions: Suggestion[] = [
  { demo: true, id: 'sg1', title: '补充 EIP-2612 Permit 签名域验证场景', priority: 'P1', source: '覆盖率分析（演示）', reason: '钱包授权测试覆盖率仅 27%，Domain Separator 与 Chain ID 校验场景缺失。', target: 'ART-2026-003', adopted: false },
  { demo: true, id: 'sg2', title: '增加测试应用权限变更告警回归用例', priority: 'P1', source: '历史任务分析（演示）', reason: '权限变更告警在 3.3.0-rc1 版本中缺少回归验证记录。', target: 'ART-2026-002', adopted: false },
  { demo: true, id: 'sg3', title: '对测试页面补充 CSP 配置验证', priority: 'P2', source: '漏洞关联分析（演示）', reason: '演示漏洞 VUL-2026-001 关联页面缺少 HSTS / CSP 配置检查。', target: 'ART-2026-005', adopted: true },
  { demo: true, id: 'sg4', title: '合并重复的链接重定向测试用例', priority: 'P2', source: '重复测试识别（演示）', reason: 'SC-001 与 SC-010 存在重复的重定向检查步骤。', target: 'ART-2026-001', adopted: false },
  { demo: true, id: 'sg5', title: '为 TRON 权限快照采集增加失败重试', priority: 'P1', source: '失败任务分析（演示）', reason: 'TASK-2026-0109 快照采集失败且未产生有效证据。', target: 'ART-2026-003', adopted: false },
]

export interface RegressionItem {
  demo: true
  id: string
  name: string
  defenseVersion: string
  lastResult: 'passed' | 'failed' | 'planned'
  lastRunAt: string
  linkedTask: string
}

export const demoRegressions: RegressionItem[] = [
  { demo: true, id: 'rg1', name: '链接重定向检测回归', defenseVersion: '3.3.0-rc1', lastResult: 'passed', lastRunAt: '2026-12-20 14:30', linkedTask: 'TASK-2026-0101' },
  { demo: true, id: 'rg2', name: 'Web 表单提交检测回归', defenseVersion: '3.3.0-rc1', lastResult: 'failed', lastRunAt: '2026-12-20 15:30', linkedTask: 'TASK-2026-0102' },
  { demo: true, id: 'rg3', name: 'Android 权限申请拦截回归', defenseVersion: '3.2.1', lastResult: 'passed', lastRunAt: '2026-12-20 10:45', linkedTask: 'TASK-2026-0103' },
  { demo: true, id: 'rg4', name: '剪贴板内容完整性回归', defenseVersion: '3.2.1', lastResult: 'planned', lastRunAt: '—', linkedTask: 'TASK-2026-0106' },
  { demo: true, id: 'rg5', name: '测试程序网络通信告警回归', defenseVersion: '3.2.0', lastResult: 'planned', lastRunAt: '—', linkedTask: 'TASK-2026-0107' },
  { demo: true, id: 'rg6', name: '防御策略变更响应回归', defenseVersion: '3.2.1', lastResult: 'passed', lastRunAt: '2026-12-18 10:15', linkedTask: 'TASK-2026-0111' },
]

export interface DemoNotification {
  id: string
  title: string
  time: string
  level: 'info' | 'warning' | 'error'
  read: boolean
}

export const demoNotifications: DemoNotification[] = [
  { id: 'n1', title: '演示数据：TASK-2026-0103 记录到拦截事件（非真实结果）', time: '2026-12-20 14:58', level: 'warning', read: false },
  { id: 'n2', title: '演示数据：EV-2026-0009 证据哈希不一致，需人工复核', time: '2026-12-19 19:45', level: 'error', read: false },
  { id: 'n3', title: '演示数据：APR-2026-031 高风险审批待处理', time: '2026-12-20 11:25', level: 'warning', read: false },
  { id: 'n4', title: '演示数据：防御产品候选版本 3.3.0-rc1 状态降级', time: '2026-12-18 17:45', level: 'info', read: true },
  { id: 'n5', title: '演示数据：后端 API 尚未连接，当前为演示数据模式', time: '2026-12-20 09:00', level: 'info', read: true },
]
