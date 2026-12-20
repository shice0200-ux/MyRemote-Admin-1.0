import type { ApprovalItem, PolicyRule, ReportItem } from '../types'

// 演示数据（DEMO DATA）— 策略、审批与报告均为演示数据，未在后端生效。

export const demoPolicies: PolicyRule[] = [
  { demo: true, id: 'po1', ruleId: 'POL-001', name: '测试任务必须绑定授权范围', scope: '任务创建', condition: 'task.authorizationScope 为空或未授权', effect: 'deny', priority: 1, enabled: true, updatedAt: '2026-12-10 09:00' },
  { demo: true, id: 'po2', ruleId: 'POL-002', name: '高风险工具需超级管理员审批', scope: '工具调用', condition: 'tool.risk = high 或 tool.authRequirement = super-admin', effect: 'require-approval', priority: 2, enabled: true, updatedAt: '2026-12-10 09:05' },
  { demo: true, id: 'po3', ruleId: 'POL-003', name: '禁止访问生产网络段', scope: '环境访问', condition: 'environment.network 不属于隔离测试网段', effect: 'deny', priority: 1, enabled: true, updatedAt: '2026-12-10 09:10' },
  { demo: true, id: 'po4', ruleId: 'POL-004', name: '测试链接页面需超级管理员批准', scope: '链接模拟', condition: 'link.page.approvalStatus != approved', effect: 'require-approval', priority: 2, enabled: true, updatedAt: '2026-12-11 14:20' },
  { demo: true, id: 'po5', ruleId: 'POL-005', name: '禁止真实钱包资产与真实签名', scope: '钱包安全', condition: 'wallet.account.isTest = false', effect: 'deny', priority: 1, enabled: true, updatedAt: '2026-12-11 14:30' },
  { demo: true, id: 'po6', ruleId: 'POL-006', name: '允许已登记低风险工具自动执行', scope: '工具调用', condition: 'tool.risk = low 且 tool.enabled = true 且 task.status = APPROVED', effect: 'allow', priority: 5, enabled: true, updatedAt: '2026-12-12 10:00' },
  { demo: true, id: 'po7', ruleId: 'POL-007', name: 'AI 工具调用必须经过策略检查', scope: 'AI 辅助', condition: 'ai.enabled = true 且 ai.toolCall = true', effect: 'require-approval', priority: 3, enabled: true, updatedAt: '2026-12-12 10:10' },
  { demo: true, id: 'po8', ruleId: 'POL-008', name: '证据原始文件禁止修改', scope: '证据中心', condition: 'action = modify 或 delete 原始证据', effect: 'deny', priority: 1, enabled: true, updatedAt: '2026-12-12 10:20' },
]

export const demoApprovals: ApprovalItem[] = [
  { demo: true, id: 'ap1', requestId: 'APR-2026-031', type: '钱包测试授权', requester: '测试负责人 C', target: 'ART-2026-003 / 专用测试钱包', risk: 'critical', reason: '需启用隔离测试链上的 Permit 签名验证场景（演示数据）', createdAt: '2026-12-20 11:25', status: 'pending' },
  { demo: true, id: 'ap2', requestId: 'APR-2026-032', type: '高风险工具调用', requester: '测试负责人 B', target: 'TOOL-010 网络流量记录分析器', risk: 'high', reason: '申请在隔离网段执行流量记录验证（演示数据）', createdAt: '2026-12-20 10:40', status: 'pending' },
  { demo: true, id: 'ap3', requestId: 'APR-2026-033', type: '测试页面批准', requester: '测试负责人 A', target: 'link-test.internal/login-check', risk: 'high', reason: '新增授权测试页面用于登录流程验证（演示数据）', createdAt: '2026-12-19 17:20', status: 'pending' },
  { demo: true, id: 'ap4', requestId: 'APR-2026-030', type: '测试范围扩展', requester: '测试负责人 B', target: 'ART-2026-002', risk: 'high', reason: '增加一台专用测试设备（演示数据）', createdAt: '2026-12-19 09:10', status: 'approved' },
  { demo: true, id: 'ap5', requestId: 'APR-2026-029', type: '高风险工具调用', requester: '测试负责人 A', target: 'TOOL-004 剪贴板完整性检测器', risk: 'high', reason: '验证剪贴板地址完整性（演示数据）', createdAt: '2026-12-18 16:30', status: 'rejected' },
]

export const demoReports: ReportItem[] = [
  { demo: true, id: 'r1', reportId: 'RPT-2026-012', title: 'Web 应用防护能力验证报告（演示）', projectCode: 'ART-2026-001', type: 'defense-evaluation', status: 'completed', author: '测试负责人 A', createdAt: '2026-12-20 16:00', pages: 18, summary: '演示报告：汇总 Web 测试场景的检测、拦截与证据情况，区分检测与拦截结论。' },
  { demo: true, id: 'r2', reportId: 'RPT-2026-011', title: 'Android 安装授权验证阶段报告（演示）', projectCode: 'ART-2026-002', type: 'task-summary', status: 'completed', author: '测试负责人 B', createdAt: '2026-12-20 11:40', pages: 12, summary: '演示报告：阶段任务执行情况与防御响应摘要。' },
  { demo: true, id: 'r3', reportId: 'RPT-2026-010', title: '钱包 Permit 授权机制验证报告（演示）', projectCode: 'ART-2026-003', type: 'wallet-security', status: 'draft', author: '测试负责人 C', createdAt: '2026-12-19 21:00', pages: 0, summary: '演示报告草稿：等待授权审批与测试执行后补充结果。' },
  { demo: true, id: 'r4', reportId: 'RPT-2026-009', title: '测试链接 HTTPS 配置检查报告（演示）', projectCode: 'ART-2026-005', type: 'vulnerability', status: 'completed', author: '测试负责人 A', createdAt: '2026-12-20 15:00', pages: 9, summary: '演示报告：授权测试页面配置检查与漏洞验证结果摘要。' },
  { demo: true, id: 'r5', reportId: 'RPT-2026-008', title: 'Windows 测试应用告警能力报告（演示）', projectCode: 'ART-2026-004', type: 'defense-evaluation', status: 'generating', author: '测试负责人 B', createdAt: '2026-12-19 17:30', pages: 0, summary: '演示报告：生成流程未接入后端，当前仅展示生成中状态。' },
  { demo: true, id: 'r6', reportId: 'RPT-2026-007', title: '2026 Q4 防御版本回归报告（演示）', projectCode: 'ART-2026-006', type: 'defense-evaluation', status: 'archived', author: '测试负责人 C', createdAt: '2026-11-30 18:20', pages: 24, summary: '演示归档报告：防御版本回归对比结论。' },
  { demo: true, id: 'r7', reportId: 'RPT-2026-006', title: '漏洞验证汇总报告（演示）', projectCode: 'ART-2026-001', type: 'vulnerability', status: 'completed', author: '测试负责人 A', createdAt: '2026-12-18 16:10', pages: 14, summary: '演示报告：漏洞验证状态与证据索引汇总。' },
  { demo: true, id: 'r8', reportId: 'RPT-2026-005', title: '测试消息完整性验证报告（演示）', projectCode: 'ART-2026-001', type: 'task-summary', status: 'draft', author: '测试负责人 A', createdAt: '2026-12-17 10:00', pages: 0, summary: '演示报告草稿：等待补充证据索引。' },
]
