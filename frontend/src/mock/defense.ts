import type { DefenseProduct } from '../types'

// 演示数据（DEMO DATA）— 防御情报为演示数据，未连接 UDA-Manager 只读 API。

export const defenseCapabilityKeys = [
  { key: 'threat_detection', label: '威胁检测' },
  { key: 'permission_monitor', label: '权限监控' },
  { key: 'device_monitor', label: '设备监控' },
  { key: 'network_detection', label: '网络检测' },
  { key: 'risk_alert', label: '风险告警' },
  { key: 'blocking', label: '拦截能力' },
  { key: 'log_record', label: '日志记录' },
  { key: 'remote_session', label: '远程会话安全' },
] as const

export const demoDefenseProducts: DefenseProduct[] = [
  {
    demo: true,
    id: 'dp1',
    name: 'UDA Defense Agent（演示产品）',
    version: '3.2.1',
    status: 'online',
    devices: 4,
    updatedAt: '2026-12-15 10:00',
    capabilities: {
      threat_detection: 'supported',
      permission_monitor: 'supported',
      device_monitor: 'supported',
      network_detection: 'partial',
      risk_alert: 'supported',
      blocking: 'supported',
      log_record: 'supported',
      remote_session: 'partial',
    },
  },
  {
    demo: true,
    id: 'dp2',
    name: 'UDA Defense Agent（演示产品）',
    version: '3.2.0',
    status: 'offline',
    devices: 1,
    updatedAt: '2026-11-20 09:30',
    capabilities: {
      threat_detection: 'supported',
      permission_monitor: 'supported',
      device_monitor: 'supported',
      network_detection: 'partial',
      risk_alert: 'supported',
      blocking: 'partial',
      log_record: 'supported',
      remote_session: 'unknown',
    },
  },
  {
    demo: true,
    id: 'dp3',
    name: 'UDA Defense Agent RC（演示产品）',
    version: '3.3.0-rc1',
    status: 'degraded',
    devices: 2,
    updatedAt: '2026-12-18 17:45',
    capabilities: {
      threat_detection: 'supported',
      permission_monitor: 'supported',
      device_monitor: 'supported',
      network_detection: 'supported',
      risk_alert: 'supported',
      blocking: 'supported',
      log_record: 'supported',
      remote_session: 'partial',
    },
  },
]

export interface DefenseResponse {
  demo: true
  id: string
  time: string
  product: string
  version: string
  type: string
  device: string
  taskId: string
  status: 'DETECTED' | 'BLOCKED' | 'RECEIVED' | 'UNKNOWN'
  summary: string
}

export const demoDefenseResponses: DefenseResponse[] = [
  { demo: true, id: 'dr1', time: '2026-12-20 15:30:52', product: 'UDA Defense Agent', version: '3.2.1', type: '检测事件', device: 'dev-web-01', taskId: 'TASK-2026-0102', status: 'DETECTED', summary: '演示数据：检测到测试请求行为并记录告警（未确认拦截）' },
  { demo: true, id: 'dr2', time: '2026-12-20 14:58:21', product: 'UDA Defense Agent', version: '3.2.1', type: '拦截事件', device: 'dev-android-01', taskId: 'TASK-2026-0103', status: 'BLOCKED', summary: '演示数据：测试应用权限申请被拦截' },
  { demo: true, id: 'dr3', time: '2026-12-20 14:26:30', product: 'UDA Defense Agent', version: '3.2.1', type: '安全日志', device: 'dev-web-01', taskId: 'TASK-2026-0110', status: 'RECEIVED', summary: '演示数据：测试页面访问日志已同步' },
  { demo: true, id: 'dr4', time: '2026-12-20 13:12:05', product: 'UDA Defense Agent', version: '3.2.1', type: '风险告警', device: 'dev-web-02', taskId: 'TASK-2026-0108', status: 'DETECTED', summary: '演示数据：测试消息摘要变化触发告警' },
  { demo: true, id: 'dr5', time: '2026-12-20 11:18:00', product: 'UDA Defense Agent', version: '3.2.1', type: '权限异常', device: 'dev-android-01', taskId: 'TASK-2026-0103', status: 'DETECTED', summary: '演示数据：测试设备权限变更被记录' },
  { demo: true, id: 'dr6', time: '2026-12-19 19:34:40', product: 'UDA Defense Agent', version: '3.2.1', type: '设备异常', device: 'dev-wallet-01', taskId: 'TASK-2026-0109', status: 'UNKNOWN', summary: '演示数据：快照采集失败，防御响应未获取' },
  { demo: true, id: 'dr7', time: '2026-12-19 16:22:00', product: 'UDA Defense Agent', version: '3.2.0', type: '检测事件', device: 'dev-win-01', taskId: 'TASK-2026-0107', status: 'DETECTED', summary: '演示数据：测试程序网络通信被检测' },
  { demo: true, id: 'dr8', time: '2026-12-18 17:45:00', product: 'UDA Defense Agent RC', version: '3.3.0-rc1', type: '版本变化', device: 'dev-web-01', taskId: '—', status: 'RECEIVED', summary: '演示数据：防御产品候选版本部署完成' },
  { demo: true, id: 'dr9', time: '2026-12-18 10:15:30', product: 'UDA Defense Agent', version: '3.2.1', type: '策略变化', device: 'dev-web-02', taskId: 'TASK-2026-0111', status: 'RECEIVED', summary: '演示数据：防御策略发生变更并同步记录' },
  { demo: true, id: 'dr10', time: '2026-12-17 16:40:00', product: 'UDA Defense Agent', version: '3.2.0', type: '拦截事件', device: 'dev-web-01', taskId: 'TASK-2026-0102', status: 'BLOCKED', summary: '演示数据：测试会话请求被拦截' },
]

export const demoVersionCompare = [
  { metric: '检测事件记录数（演示）', v321: '12', v330: '15' },
  { metric: '拦截事件记录数（演示）', v321: '4', v330: '5' },
  { metric: '已确认检测率（演示）', v321: '75%', v330: '80%' },
  { metric: '已确认拦截率（演示）', v321: '33%', v330: '33%' },
  { metric: '未完成验证项（演示）', v321: '3', v330: '2' },
  { metric: '防御响应异常（演示）', v321: '1', v330: '0' },
]
