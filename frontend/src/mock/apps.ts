import type { AppBuild } from '../types'

// 演示数据（DEMO DATA）— 测试应用模板与构建记录均为演示数据，未执行真实构建。

export interface AppTemplate {
  id: string
  name: string
  platform: 'Android' | 'iOS' | 'Windows'
  purpose: string
  version: string
  description: string
}

export const demoAppTemplates: AppTemplate[] = [
  { id: 'at1', name: 'Android 权限申请测试模板', platform: 'Android', purpose: '验证权限申请、权限变更与安装授权', version: '1.2.0', description: '自建测试应用模板，带明显测试身份标识，仅限测试设备安装' },
  { id: 'at2', name: 'Windows 文件完整性测试模板', platform: 'Windows', purpose: '验证本地文件保护与告警', version: '1.0.1', description: '自建测试程序模板，仅读写测试目录' },
  { id: 'at3', name: 'Android 网络通信测试模板', platform: 'Android', purpose: '验证测试程序网络通信告警', version: '0.9.0', description: '仅访问隔离测试网段' },
  { id: 'at4', name: 'iOS 身份验证测试模板', platform: 'iOS', purpose: '验证身份认证与设备识别', version: '0.4.0', description: '规划中模板，尚未提供构建能力（演示数据）' },
]

export const demoApps: AppBuild[] = [
  { demo: true, id: 'a1', appId: 'APP-2026-001', name: 'Android 权限申请测试应用', platform: 'Android', version: '1.2.0', template: 'Android 权限申请测试模板', status: 'built', signed: true, updatedAt: '2026-12-20 11:10', logs: ['[演示] 模板加载完成', '[演示] 构建测试包 app-perm-test-1.2.0.apk', '[演示] 标记测试身份标识', '[演示] 构建产物已登记（未执行真实构建）'] },
  { demo: true, id: 'a2', appId: 'APP-2026-002', name: 'Windows 文件完整性测试程序', platform: 'Windows', version: '1.0.1', template: 'Windows 文件完整性测试模板', status: 'running', signed: false, updatedAt: '2026-12-19 16:20', logs: ['[演示] 测试程序已启动', '[演示] 读取测试目录文件哈希', '[演示] 记录告警响应（演示数据）'] },
  { demo: true, id: 'a3', appId: 'APP-2026-003', name: 'Android 网络通信测试应用', platform: 'Android', version: '0.9.0', template: 'Android 网络通信测试模板', status: 'draft', signed: false, updatedAt: '2026-12-18 10:05', logs: ['[演示] 草稿已创建'] },
  { demo: true, id: 'a4', appId: 'APP-2026-004', name: 'Windows 权限申请测试程序', platform: 'Windows', version: '1.0.0', template: 'Windows 文件完整性测试模板', status: 'built', signed: true, updatedAt: '2026-12-17 14:30', logs: ['[演示] 构建完成', '[演示] 版本 1.0.0 已登记'] },
  { demo: true, id: 'a5', appId: 'APP-2026-005', name: 'Android 安装授权测试应用', platform: 'Android', version: '1.1.2', template: 'Android 权限申请测试模板', status: 'uninstalled', signed: true, updatedAt: '2026-12-15 09:00', logs: ['[演示] 已从测试设备卸载', '[演示] 保留测试日志副本（演示数据）'] },
  { demo: true, id: 'a6', appId: 'APP-2026-006', name: 'Windows 网络通信测试程序', platform: 'Windows', version: '0.8.0', template: 'Windows 文件完整性测试模板', status: 'draft', signed: false, updatedAt: '2026-12-14 11:00', logs: ['[演示] 草稿已创建'] },
]
