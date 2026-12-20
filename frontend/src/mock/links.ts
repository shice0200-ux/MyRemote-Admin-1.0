// 演示数据（DEMO DATA）— 链接与域名信息均为演示数据。

export interface LinkItem {
  demo: true
  id: string
  linkId: string
  url: string
  domain: string
  purpose: string
  approval: 'approved' | 'pending' | 'rejected'
  https: 'valid' | 'invalid' | 'unknown'
  redirect: 'checked' | 'pending'
  status: 'ready' | 'draft' | 'archived'
  updatedAt: string
}

export const demoLinks: LinkItem[] = [
  { demo: true, id: 'l1', linkId: 'LINK-001', url: 'https://link-test.internal/redirect-check', domain: 'link-test.internal', purpose: '重定向安全验证', approval: 'approved', https: 'valid', redirect: 'checked', status: 'ready', updatedAt: '2026-12-19 10:20' },
  { demo: true, id: 'l2', linkId: 'LINK-002', url: 'https://link-test.internal/https-check', domain: 'link-test.internal', purpose: 'HTTPS 配置验证', approval: 'approved', https: 'valid', redirect: 'checked', status: 'ready', updatedAt: '2026-12-20 14:26' },
  { demo: true, id: 'l3', linkId: 'LINK-003', url: 'https://link-test.internal/login-check', domain: 'link-test.internal', purpose: '登录流程页面安全配置验证', approval: 'pending', https: 'valid', redirect: 'pending', status: 'draft', updatedAt: '2026-12-19 17:20' },
  { demo: true, id: 'l4', linkId: 'LINK-004', url: 'https://portal-test.internal/landing', domain: 'portal-test.internal', purpose: '浏览器安全策略验证', approval: 'approved', https: 'valid', redirect: 'checked', status: 'ready', updatedAt: '2026-12-18 15:00' },
  { demo: true, id: 'l5', linkId: 'LINK-005', url: 'https://portal-test.internal/banner-check', domain: 'portal-test.internal', purpose: '页面安全配置验证', approval: 'rejected', https: 'unknown', redirect: 'pending', status: 'draft', updatedAt: '2026-12-17 11:30' },
  { demo: true, id: 'l6', linkId: 'LINK-006', url: 'https://link-test.internal/multi-redirect', domain: 'link-test.internal', purpose: '多级重定向链路验证', approval: 'approved', https: 'valid', redirect: 'checked', status: 'ready', updatedAt: '2026-12-16 11:30' },
  { demo: true, id: 'l7', linkId: 'LINK-007', url: 'https://app-test.internal/install-guide', domain: 'app-test.internal', purpose: '测试应用下载引导页验证', approval: 'pending', https: 'valid', redirect: 'pending', status: 'draft', updatedAt: '2026-12-20 09:00' },
  { demo: true, id: 'l8', linkId: 'LINK-008', url: 'https://link-test.internal/archive-check', domain: 'link-test.internal', purpose: '历史测试链接归档', approval: 'approved', https: 'valid', redirect: 'checked', status: 'archived', updatedAt: '2026-12-10 17:20' },
]

export interface TestDomain {
  demo: true
  id: string
  domain: string
  owner: string
  purpose: string
  tls: 'valid' | 'expiring' | 'unknown'
  resolution: 'internal' | 'unresolved'
  status: 'active' | 'disabled'
}

export const demoDomains: TestDomain[] = [
  { demo: true, id: 'd1', domain: 'link-test.internal', owner: '测试负责人 A', purpose: '授权测试链接与重定向验证', tls: 'valid', resolution: 'internal', status: 'active' },
  { demo: true, id: 'd2', domain: 'portal-test.internal', owner: '测试负责人 A', purpose: '浏览器安全策略验证', tls: 'valid', resolution: 'internal', status: 'active' },
  { demo: true, id: 'd3', domain: 'app-test.internal', owner: '测试负责人 B', purpose: '测试应用下载引导页验证', tls: 'expiring', resolution: 'internal', status: 'active' },
  { demo: true, id: 'd4', domain: 'wallet-test.internal', owner: '测试负责人 C', purpose: '钱包测试页面（未启用）', tls: 'unknown', resolution: 'unresolved', status: 'disabled' },
]
