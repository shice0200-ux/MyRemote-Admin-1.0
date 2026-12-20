// 演示数据（DEMO DATA）— 测试页面与访问记录均为演示数据。

export interface TestPage {
  demo: true
  id: string
  pageId: string
  name: string
  url: string
  https: boolean
  csp: 'configured' | 'missing' | 'unknown'
  redirectPolicy: 'strict' | 'loose' | 'unknown'
  approval: 'approved' | 'pending' | 'rejected'
  purpose: string
}

export const demoTestPages: TestPage[] = [
  { demo: true, id: 'tp1', pageId: 'PAGE-001', name: '重定向检查页', url: 'https://link-test.internal/redirect-check', https: true, csp: 'configured', redirectPolicy: 'strict', approval: 'approved', purpose: '授权重定向安全验证' },
  { demo: true, id: 'tp2', pageId: 'PAGE-002', name: 'HTTPS 配置检查页', url: 'https://link-test.internal/https-check', https: true, csp: 'missing', redirectPolicy: 'strict', approval: 'approved', purpose: 'HTTPS 配置与 HSTS 验证' },
  { demo: true, id: 'tp3', pageId: 'PAGE-003', name: '登录流程测试页', url: 'https://link-test.internal/login-check', https: true, csp: 'unknown', redirectPolicy: 'unknown', approval: 'pending', purpose: '登录流程安全配置验证（待批准）' },
  { demo: true, id: 'tp4', pageId: 'PAGE-004', name: '浏览器策略测试页', url: 'https://portal-test.internal/landing', https: true, csp: 'configured', redirectPolicy: 'strict', approval: 'approved', purpose: '浏览器安全策略验证' },
  { demo: true, id: 'tp5', pageId: 'PAGE-005', name: '安装引导测试页', url: 'https://app-test.internal/install-guide', https: true, csp: 'missing', redirectPolicy: 'loose', approval: 'pending', purpose: '测试应用下载引导页验证（待批准）' },
]

export interface AccessLog {
  demo: true
  id: string
  time: string
  linkId: string
  source: string
  result: 'allowed' | 'redirected' | 'blocked' | 'unknown'
  defenseResponse: string
}

export const demoAccessLogs: AccessLog[] = [
  { demo: true, id: 'al1', time: '2026-12-20 14:26:29', linkId: 'LINK-002', source: 'node-local-01（测试节点）', result: 'allowed', defenseResponse: '演示数据：日志已记录' },
  { demo: true, id: 'al2', time: '2026-12-20 14:20:10', linkId: 'LINK-002', source: 'node-local-01（测试节点）', result: 'allowed', defenseResponse: '演示数据：未产生告警' },
  { demo: true, id: 'al3', time: '2026-12-20 10:05:44', linkId: 'LINK-001', source: 'node-local-01（测试节点）', result: 'redirected', defenseResponse: '演示数据：检测到重定向并记录' },
  { demo: true, id: 'al4', time: '2026-12-19 16:30:12', linkId: 'LINK-004', source: 'node-local-01（测试节点）', result: 'allowed', defenseResponse: '演示数据：策略检查通过' },
  { demo: true, id: 'al5', time: '2026-12-19 15:55:03', linkId: 'LINK-006', source: 'node-local-01（测试节点）', result: 'blocked', defenseResponse: '演示数据：被防御策略拦截' },
  { demo: true, id: 'al6', time: '2026-12-18 11:10:20', linkId: 'LINK-004', source: 'node-local-02（测试节点）', result: 'allowed', defenseResponse: '演示数据：日志已记录' },
  { demo: true, id: 'al7', time: '2026-12-17 09:40:00', linkId: 'LINK-001', source: 'node-local-01（测试节点）', result: 'redirected', defenseResponse: '演示数据：检测到重定向' },
  { demo: true, id: 'al8', time: '2026-12-16 17:20:30', linkId: 'LINK-006', source: 'node-local-01（测试节点）', result: 'unknown', defenseResponse: '演示数据：未获取到防御响应' },
]
