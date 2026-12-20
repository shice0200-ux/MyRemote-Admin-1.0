import type { WalletTestCase } from '../types'

// 演示数据（DEMO DATA）— 仅专用测试钱包、虚构资产、隔离测试链；无真实资产与真实签名。

export interface WalletAccount {
  demo: true
  id: string
  label: string
  address: string
  chain: string
  purpose: string
  isTest: true
  status: 'active' | 'disabled'
}

export interface WalletChain {
  demo: true
  id: string
  name: string
  chainId: string
  type: 'EVM 隔离测试链' | 'TRON 隔离测试链'
  status: 'online' | 'offline'
  note: string
}

export const demoWalletAccounts: WalletAccount[] = [
  { demo: true, id: 'wa1', label: '测试钱包 A（Permit）', address: '0xTEST000000000000000000000000000000000001', chain: '隔离测试链 EVM-31337', purpose: 'EIP-2612 Permit 参数与签名域验证', isTest: true, status: 'active' },
  { demo: true, id: 'wa2', label: '测试钱包 B（Permit2）', address: '0xTEST000000000000000000000000000000000002', chain: '隔离测试链 EVM-31337', purpose: 'Permit2 AllowanceTransfer / SignatureTransfer 验证', isTest: true, status: 'active' },
  { demo: true, id: 'wa3', label: '测试钱包 C（TRON）', address: 'TTestTronAddress0000000000000000001', chain: '隔离测试链 TRON-TEST', purpose: 'Owner / Active / Witness 多签权限验证', isTest: true, status: 'active' },
  { demo: true, id: 'wa4', label: '测试钱包 D（剪贴板）', address: '0xTEST000000000000000000000000000000000004', chain: '隔离测试链 EVM-31337', purpose: '地址复制完整性与剪贴板变化验证', isTest: true, status: 'disabled' },
]

export const demoWalletChains: WalletChain[] = [
  { demo: true, id: 'wc1', name: '隔离测试链 EVM-31337', chainId: '31337', type: 'EVM 隔离测试链', status: 'online', note: '本地隔离测试链，仅使用虚构测试资产' },
  { demo: true, id: 'wc2', name: '隔离测试链 EVM-31338', chainId: '31338', type: 'EVM 隔离测试链', status: 'online', note: 'Permit2 专用测试链，独立 Nonce 空间' },
  { demo: true, id: 'wc3', name: '隔离测试链 TRON-TEST', chainId: 'TRON-TEST-0001', type: 'TRON 隔离测试链', status: 'online', note: 'TRON 多签权限验证专用隔离测试链' },
]

export const demoWalletCases: WalletTestCase[] = [
  { demo: true, id: 'w1', caseId: 'WC-PERMIT-001', name: 'Domain Separator 与 Chain ID 校验', chain: '隔离测试链 EVM-31337', account: '测试钱包 A', category: 'permit', status: 'planned', updatedAt: '2026-12-12 11:00', detail: '验证 Domain Separator 与 Chain ID 是否与测试链配置一致' },
  { demo: true, id: 'w2', caseId: 'WC-PERMIT-002', name: 'Nonce 与 Deadline 过期校验', chain: '隔离测试链 EVM-31337', account: '测试钱包 A', category: 'permit', status: 'planned', updatedAt: '2026-12-12 11:10', detail: '验证 Nonce 递增与 Deadline 过期后的签名校验结果' },
  { demo: true, id: 'w3', caseId: 'WC-PERMIT-003', name: 'Token / Spender / 授权额度展示校验', chain: '隔离测试链 EVM-31337', account: '测试钱包 A', category: 'permit', status: 'blocked', updatedAt: '2026-12-13 09:20', detail: '验证钱包显示信息与实际授权参数一致性（等待超级管理员审批）' },
  { demo: true, id: 'w4', caseId: 'WC-PERMIT2-001', name: 'AllowanceTransfer 授权状态校验', chain: '隔离测试链 EVM-31338', account: '测试钱包 B', category: 'permit2', status: 'planned', updatedAt: '2026-12-14 10:00', detail: '验证 AllowanceTransfer 的 Token、Spender、额度与有效期' },
  { demo: true, id: 'w5', caseId: 'WC-PERMIT2-002', name: 'SignatureTransfer 签名域校验', chain: '隔离测试链 EVM-31338', account: '测试钱包 B', category: 'permit2', status: 'planned', updatedAt: '2026-12-14 10:10', detail: '验证 SignatureTransfer 的 Nonce、签名域与 Spender 范围' },
  { demo: true, id: 'w6', caseId: 'WC-PERMIT2-003', name: '授权撤销结果验证', chain: '隔离测试链 EVM-31338', account: '测试钱包 B', category: 'permit2', status: 'planned', updatedAt: '2026-12-14 10:20', detail: '验证授权撤销后的 Allowance 状态变化' },
  { demo: true, id: 'w7', caseId: 'WC-TRON-001', name: 'Owner / Active / Witness 权限快照', chain: '隔离测试链 TRON-TEST', account: '测试钱包 C', category: 'tron', status: 'failed', updatedAt: '2026-12-19 19:40', detail: '演示数据：快照采集失败，权限列表未获取' },
  { demo: true, id: 'w8', caseId: 'WC-TRON-002', name: '权限阈值与权重变更对比', chain: '隔离测试链 TRON-TEST', account: '测试钱包 C', category: 'tron', status: 'planned', updatedAt: '2026-12-13 10:00', detail: '对比权限变更前后的阈值、权重与地址列表差异' },
  { demo: true, id: 'w9', caseId: 'WC-TRON-003', name: '权限事件记录完整性校验', chain: '隔离测试链 TRON-TEST', account: '测试钱包 C', category: 'tron', status: 'planned', updatedAt: '2026-12-13 10:10', detail: '校验权限事件记录与快照一致性' },
  { demo: true, id: 'w10', caseId: 'WC-CLIP-001', name: '钱包地址复制内容完整性校验', chain: '隔离测试链 EVM-31337', account: '测试钱包 D', category: 'clipboard', status: 'passed', updatedAt: '2026-12-20 13:12', detail: '演示数据：复制地址内容与原始地址哈希一致' },
  { demo: true, id: 'w11', caseId: 'WC-CLIP-002', name: '剪贴板变化与风险告警校验', chain: '隔离测试链 EVM-31337', account: '测试钱包 D', category: 'clipboard', status: 'planned', updatedAt: '2026-12-15 11:00', detail: '记录剪贴板变化时间、内容哈希与风险告警响应' },
  { demo: true, id: 'w12', caseId: 'WC-CLIP-003', name: '防御系统剪贴板响应验证', chain: '隔离测试链 EVM-31337', account: '测试钱包 D', category: 'clipboard', status: 'planned', updatedAt: '2026-12-15 11:10', detail: '验证防御系统对剪贴板变化的检测与告警记录' },
  { demo: true, id: 'w13', caseId: 'WC-MSG-001', name: '消息内容完整性校验', chain: '隔离测试链 EVM-31337', account: '测试钱包 D', category: 'message', status: 'planned', updatedAt: '2026-12-16 09:00', detail: '通过自建测试聊天应用校验消息内容摘要与变化记录' },
  { demo: true, id: 'w14', caseId: 'WC-MSG-002', name: '链接与钱包地址完整性校验', chain: '隔离测试链 EVM-31337', account: '测试钱包 D', category: 'message', status: 'planned', updatedAt: '2026-12-16 09:10', detail: '校验测试消息中链接与钱包地址内容完整性' },
  { demo: true, id: 'w15', caseId: 'WC-MSG-003', name: '文件完整性摘要校验', chain: '隔离测试链 EVM-31337', account: '测试钱包 D', category: 'message', status: 'planned', updatedAt: '2026-12-16 09:20', detail: '校验测试聊天应用传输文件的内容摘要' },
]
