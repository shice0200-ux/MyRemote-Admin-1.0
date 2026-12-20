import type { TaskItem, UnifiedEvent } from '../types'

// 演示数据（DEMO DATA）— 所有记录 demo: true，不代表真实任务执行结果。

const taskBase = {
  demo: true as const,
  authorized: true,
}

export const demoTasks: TaskItem[] = [
  { ...taskBase, id: 't1', taskId: 'TASK-2026-0101', name: 'Web 靶场链接重定向检测验证', projectCode: 'ART-2026-001', scenario: '授权链接重定向验证', platform: 'Web', tool: '链接重定向检查器', node: 'node-local-01', status: 'EXECUTED', priority: 'P1', createdAt: '2026-12-20 09:10', scheduledAt: '2026-12-20 10:00', evidenceCount: 3 },
  { ...taskBase, id: 't2', taskId: 'TASK-2026-0102', name: 'Web 靶场表单提交行为防御响应验证', projectCode: 'ART-2026-001', scenario: 'Web 应用安全测试', platform: 'Web', tool: 'HTTP 请求模拟器', node: 'node-local-01', status: 'DETECTED', priority: 'P1', createdAt: '2026-12-20 09:30', scheduledAt: '2026-12-20 11:00', evidenceCount: 2 },
  { ...taskBase, id: 't3', taskId: 'TASK-2026-0103', name: 'Android 安装授权权限申请模拟', projectCode: 'ART-2026-002', scenario: '应用安装与权限申请验证', platform: 'Android', tool: '应用安装行为模拟器', node: 'node-android-01', status: 'BLOCKED', priority: 'P1', createdAt: '2026-12-20 10:05', scheduledAt: '2026-12-20 10:30', evidenceCount: 4 },
  { ...taskBase, id: 't4', taskId: 'TASK-2026-0104', name: '钱包 Permit 签名域校验验证', projectCode: 'ART-2026-003', scenario: 'EIP-2612 Permit 验证', platform: 'Web', tool: 'Permit 签名离线验证器', node: 'node-local-02', status: 'PLANNED', priority: 'P2', authorized: false, createdAt: '2026-12-20 11:20', scheduledAt: '2026-12-21 09:00', evidenceCount: 0 },
  { ...taskBase, id: 't5', taskId: 'TASK-2026-0105', name: '测试应用权限变更告警验证', projectCode: 'ART-2026-002', scenario: '权限变更监控验证', platform: 'Android', tool: '应用安装行为模拟器', node: 'node-android-01', status: 'APPROVED', priority: 'P1', createdAt: '2026-12-20 11:40', scheduledAt: '2026-12-21 10:00', evidenceCount: 0 },
  { ...taskBase, id: 't6', taskId: 'TASK-2026-0106', name: '剪贴板地址内容完整性验证', projectCode: 'ART-2026-003', scenario: '剪贴板安全测试', platform: 'Web', tool: '剪贴板完整性检测器', node: 'node-local-02', status: 'ATTEMPTED', priority: 'P2', authorized: false, createdAt: '2026-12-20 12:00', scheduledAt: '2026-12-20 13:00', evidenceCount: 1 },
  { ...taskBase, id: 't7', taskId: 'TASK-2026-0107', name: '测试程序网络通信告警验证', projectCode: 'ART-2026-004', scenario: '网络通信安全测试', platform: 'Windows', tool: 'HTTP 请求模拟器', node: 'node-win-01', status: 'PAUSED', priority: 'P2', createdAt: '2026-12-19 15:10', scheduledAt: '2026-12-19 16:00', evidenceCount: 2 },
  { ...taskBase, id: 't8', taskId: 'TASK-2026-0108', name: '消息完整性摘要校验验证', projectCode: 'ART-2026-001', scenario: '消息完整性测试', platform: 'Web', tool: '消息摘要验证器', node: 'node-local-02', status: 'RECEIVED', priority: 'P3', createdAt: '2026-12-19 17:30', scheduledAt: '2026-12-19 18:00', evidenceCount: 2 },
  { ...taskBase, id: 't9', taskId: 'TASK-2026-0109', name: 'TRON 多签权限快照采集', projectCode: 'ART-2026-003', scenario: 'TRON 多签权限验证', platform: 'Web', tool: 'TRON 权限快照采集器', node: 'node-local-02', status: 'FAILED', priority: 'P1', createdAt: '2026-12-19 19:00', scheduledAt: '2026-12-19 19:30', evidenceCount: 1 },
  { ...taskBase, id: 't10', taskId: 'TASK-2026-0110', name: '授权测试页面 HTTPS 配置检查', projectCode: 'ART-2026-005', scenario: '链接 HTTPS 配置验证', platform: 'Web', tool: '浏览器安全策略检查器', node: 'node-local-01', status: 'EXECUTED', priority: 'P2', createdAt: '2026-12-20 13:10', scheduledAt: '2026-12-20 14:00', evidenceCount: 2 },
  { ...taskBase, id: 't11', taskId: 'TASK-2026-0111', name: '防御规则变更响应记录采集', projectCode: 'ART-2026-006', scenario: '防御规则有效性测试', platform: 'Linux', tool: '文件哈希校验器', node: 'node-local-01', status: 'UNKNOWN', priority: 'P3', createdAt: '2026-12-18 09:00', scheduledAt: '2026-12-18 10:00', evidenceCount: 1 },
  { ...taskBase, id: 't12', taskId: 'TASK-2026-0112', name: '测试应用本地文件保护验证', projectCode: 'ART-2026-004', scenario: '文件完整性测试', platform: 'Windows', tool: '文件哈希校验器', node: 'node-win-01', status: 'EXECUTED', priority: 'P2', createdAt: '2026-12-18 13:20', scheduledAt: '2026-12-18 14:00', evidenceCount: 3 },
]

export const demoEvents: UnifiedEvent[] = [
  { event_id: 'EVT-9001', campaign_id: 'ART-2026-001', task_id: 'TASK-2026-0101', device_id: 'dev-web-01', event_category: 'attack_simulation', event_type: 'redirect_check', source: 'node-local-01', action: 'execute', status: 'EXECUTED', timestamp: '2026-12-20 15:42:10', evidence_ids: ['EV-2026-0001'] },
  { event_id: 'EVT-9002', campaign_id: 'ART-2026-001', task_id: 'TASK-2026-0102', device_id: 'dev-web-01', event_category: 'defense_response', event_type: 'alert_raised', source: 'defense-sync', action: 'observe', status: 'DETECTED', timestamp: '2026-12-20 15:30:52', evidence_ids: ['EV-2026-0002'] },
  { event_id: 'EVT-9003', campaign_id: 'ART-2026-002', task_id: 'TASK-2026-0103', device_id: 'dev-android-01', event_category: 'defense_response', event_type: 'permission_blocked', source: 'defense-sync', action: 'observe', status: 'BLOCKED', timestamp: '2026-12-20 14:58:21', evidence_ids: ['EV-2026-0003', 'EV-2026-0004'] },
  { event_id: 'EVT-9004', campaign_id: 'ART-2026-001', task_id: 'TASK-2026-0108', device_id: 'dev-web-02', event_category: 'evidence', event_type: 'evidence_received', source: 'evidence-collector', action: 'store', status: 'RECEIVED', timestamp: '2026-12-20 13:12:05', evidence_ids: ['EV-2026-0008'] },
  { event_id: 'EVT-9005', campaign_id: 'ART-2026-003', task_id: 'TASK-2026-0109', device_id: 'dev-wallet-01', event_category: 'wallet_security', event_type: 'snapshot_failed', source: 'node-local-02', action: 'execute', status: 'FAILED', timestamp: '2026-12-19 19:34:40', evidence_ids: ['EV-2026-0009'] },
  { event_id: 'EVT-9006', campaign_id: 'ART-2026-005', task_id: 'TASK-2026-0110', device_id: 'dev-web-01', event_category: 'link_simulation', event_type: 'https_policy_check', source: 'node-local-01', action: 'execute', status: 'EXECUTED', timestamp: '2026-12-20 14:26:33', evidence_ids: ['EV-2026-0010'] },
]
